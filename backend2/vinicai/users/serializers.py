from rest_framework import serializers
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth.hashers import make_password
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.exceptions import AuthenticationFailed
from .models import CustomUser

User = get_user_model()

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    login_as_role = serializers.CharField(required=False, allow_blank=True)
    
    def validate(self, attrs):
        from datetime import datetime, timezone
        
        try:
            data = super().validate(attrs)
            
            # Check if user is approved
            if not self.user.is_approved:
                raise serializers.ValidationError({
                    "detail": "Your account is pending admin approval"
                })
            
            # Handle role selection for login
            login_as_role = attrs.get('login_as_role', '')
            current_role = self.user.role
            
            # Check if user has valid admin privileges
            has_admin_privileges = False
            if hasattr(self.user, 'admin_expiry') and self.user.admin_expiry:
                has_admin_privileges = self.user.admin_expiry > datetime.now(timezone.utc)
            
            # Check if user is permanent admin
            is_permanent_admin = (current_role == 'admin' and 
                                self.user.email == 'abakarm974@gmail.com')
            
            # Check if user has any admin privileges (permanent or temporary)
            has_any_admin_access = (current_role == 'admin' or has_admin_privileges)
            
            # Determine effective role based on login choice
            if login_as_role == 'admin':
                # Allow admin login if user has any admin privileges
                if has_any_admin_access:
                    effective_role = 'admin'
                else:
                    # User has no admin privileges
                    effective_role = self.user.original_role or current_role
            elif login_as_role == 'original':
                # User explicitly wants their original role
                effective_role = self.user.original_role or current_role
            else:
                # Default behavior - if user has admin privileges, use admin, otherwise original role
                if has_any_admin_access:
                    effective_role = 'admin'
                else:
                    effective_role = self.user.original_role or current_role
            
            # Add custom claims
            data.update({
                'role': effective_role,
                'original_role': self.user.original_role or current_role,
                'current_db_role': current_role,
                'username': self.user.username,
                'is_approved': self.user.is_approved,
                'has_admin_privileges': has_admin_privileges,
                'is_permanent_admin': is_permanent_admin,
                'has_any_admin_access': has_any_admin_access
            })
            return data
        except AuthenticationFailed as e:
            raise serializers.ValidationError({
                "detail": "Invalid username or password"
            }) from e
        except Exception as e:
            raise serializers.ValidationError({
                "detail": "Unable to log in with provided credentials"
            }) from e
            
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 
                  'role', 'phone', 'is_staff', 'is_approved', 'is_active', 'last_login', 'date_joined', 'permissions', 'admin_expiry', 'original_role']
        read_only_fields = ['is_staff']

class SignupSerializer(serializers.ModelSerializer):
    confirm_password = serializers.CharField(write_only=True)
    
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'confirm_password', 
                  'first_name', 'last_name', 'phone', 'role']
        extra_kwargs = {'password': {'write_only': True}}
    
    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError({"password": ["Password fields didn't match."]})
        
        # Auto-approve customers and admins only
        if data.get('role') in ['customer', 'admin']:
            data['is_approved'] = True
            
        return data

            
    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(["A user with that email already exists."])
        return value
    
    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError(["A user with that username already exists."])
        return value
    
    def create(self, validated_data):
        validated_data.pop('confirm_password')
        role = validated_data['role']
        
        # Set approval and active status based on role
        is_approved = role in ['customer', 'admin']
        is_active = role == 'admin'  # Only admin is always active
        
        user = User(
            username=validated_data['username'],
            email=validated_data['email'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            phone=validated_data.get('phone', ''),
            role=role,
            is_approved=is_approved,
            is_active=is_active
        )
        user.set_password(validated_data['password'])
        user.save()
        return user

class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        if not User.objects.filter(email=value).exists():
            raise serializers.ValidationError(["User with this email does not exist"])
        return value

class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True)