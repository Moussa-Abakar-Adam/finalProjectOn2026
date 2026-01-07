from rest_framework import viewsets, generics, status, serializers
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser, AllowAny, IsAuthenticated
from .permissions import IsAdminOrHasAdminPrivileges, IsOwnerOrAdmin
from rest_framework.decorators import action
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.core.mail import send_mail
from django.conf import settings
from .models import CustomUser
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
import logging
logger = logging.getLogger(__name__)
User = get_user_model()
from .serializers import (
    UserSerializer,
    CustomTokenObtainPairSerializer,
    SignupSerializer,
    PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer
)
from rest_framework_simplejwt.views import TokenObtainPairView

User = get_user_model()


class UserApprovalView(generics.UpdateAPIView):
    permission_classes = [IsAdminOrHasAdminPrivileges]
    queryset = User.objects.filter(is_approved=False)
    serializer_class = UserSerializer
    
    def perform_update(self, serializer):
        serializer.save(is_approved=True)


class SignupView(generics.CreateAPIView):
    permission_classes = [AllowAny]
    serializer_class = SignupSerializer
    
    def create(self, request, *args, **kwargs):
        logger.info(f"Signup request data: {request.data}")
        try:
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            user = serializer.save()
            logger.info(f"User created: {user.username}")
            return Response(
                {"detail": "User created successfully. Awaiting admin approval."},
                status=status.HTTP_201_CREATED
            )
        except serializers.ValidationError as e:
            logger.error(f"Validation error: {e.detail}")
            return Response(e.detail, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.exception("Server error during registration")
            return Response(
                {"detail": "An error occurred during registration"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class UserViewSet(viewsets.ModelViewSet):
    queryset = CustomUser.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated, IsAdminOrHasAdminPrivileges]
    
    def list(self, request, *args, **kwargs):
        logger.info(f"User {request.user.username} (role: {request.user.role}, is_staff: {request.user.is_staff}, admin_expiry: {getattr(request.user, 'admin_expiry', None)}) accessing user list")
        return super().list(request, *args, **kwargs)

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def me(self, request):
        """Return the authenticated user's own profile."""
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def pending_users(self, request):
        pending_users = CustomUser.objects.filter(is_approved=False)
        serializer = self.get_serializer(pending_users, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def approve_user(self, request, pk=None):
        user = self.get_object()
        user.is_approved = True
        user.save()
        return Response({'status': 'user approved'}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'])
    def reject_user(self, request, pk=None):
        user = self.get_object()
        user.delete()
        return Response({'status': 'user rejected'}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'])
    def all_users(self, request):
        users = CustomUser.objects.all()
        serializer = self.get_serializer(users, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['put'])
    def update_role(self, request, pk=None):
        user = self.get_object()
        new_role = request.data.get('role')
        
        if new_role not in [choice[0] for choice in CustomUser.ROLE_CHOICES]:
            return Response({'error': 'Invalid role'}, status=status.HTTP_400_BAD_REQUEST)
        
        user.role = new_role
        user.save()
        return Response({'status': 'role updated'}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['put'])
    def update_approval(self, request, pk=None):
        user = self.get_object()
        is_approved = request.data.get('is_approved', False)
        user.is_approved = is_approved
        user.save()
        return Response({'status': 'approval status updated'}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['put'])
    def update_status(self, request, pk=None):
        user = self.get_object()
        is_active = request.data.get('is_active', False)
        user.is_active = is_active
        if is_active:
            user.is_approved = True
        user.save()
        return Response({'status': 'user status updated'}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        total_users = CustomUser.objects.count()
        active_users = CustomUser.objects.filter(is_active=True, is_approved=True).count()
        pending_users = CustomUser.objects.filter(is_approved=False, is_active=True).count()
        inactive_users = CustomUser.objects.filter(is_active=False).count()
        return Response({
            'total_users': total_users,
            'active_users': active_users,
            'pending_users': pending_users,
            'inactive_users': inactive_users
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['put'])
    def update_permissions(self, request, pk=None):
        user = self.get_object()
        permissions = request.data.get('permissions', {})
        user.permissions = permissions
        user.save()
        return Response({'status': 'permissions updated'}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['put'])
    def assign_admin(self, request, pk=None):
        from datetime import datetime
        user = self.get_object()
        expiry_date = request.data.get('expiry_date')
        
        logger.info(f"Assigning admin to user {user.id}: current_role={user.role}, original_role={user.original_role}")
        
        # Always store original role if user is not already admin
        if user.role != 'admin':
            user.original_role = user.role
            logger.info(f"Stored original role: {user.original_role}")
        
        user.role = 'admin'
        user.is_active = True
        user.is_approved = True
        
        if expiry_date:
            try:
                user.admin_expiry = datetime.fromisoformat(expiry_date.replace('Z', '+00:00'))
            except ValueError:
                return Response({'error': 'Invalid date format'}, status=status.HTTP_400_BAD_REQUEST)
        
        user.save()
        logger.info(f"After assign: role={user.role}, original_role={user.original_role}, admin_expiry={user.admin_expiry}")
        
        return Response({
            'status': 'admin privileges assigned',
            'original_role': user.original_role,
            'new_role': user.role
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['put'])
    def revoke_admin(self, request, pk=None):
        user = self.get_object()
        
        logger.info(f"Revoking admin for user {user.id}: role={user.role}, admin_expiry={user.admin_expiry}, original_role={user.original_role}")
        
        # Check if this is the permanent admin (abakarm974@gmail.com)
        if user.email == 'abakarm974@gmail.com':
            return Response({'error': 'Cannot revoke privileges from permanent admin'}, status=status.HTTP_400_BAD_REQUEST)
        
        # If user has no original role and no expiry, they might be permanent admin
        if user.role == 'admin' and not user.admin_expiry and not user.original_role:
            return Response({'error': 'Cannot revoke privileges from permanent admin'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Clear admin expiry (this revokes temporary admin privileges)
        user.admin_expiry = None
        
        # Revert to original role
        if user.original_role:
            restored_role = user.original_role
            user.role = restored_role
            user.original_role = None  # Clear the original role field
            logger.info(f"Restored to original role: {restored_role}")
        else:
            # If no original role stored, this shouldn't happen, but default to viewer
            user.role = 'viewer'
            logger.warning(f"No original role found for user {user.id}, defaulting to viewer")
        
        user.save()
        
        logger.info(f"After revoke: role={user.role}, admin_expiry={user.admin_expiry}, original_role={user.original_role}")
        
        return Response({
            'status': 'admin privileges revoked',
            'new_role': user.role,
            'user_id': user.id
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['get'])
    def check_admin_status(self, request, pk=None):
        from datetime import datetime, timezone
        user = self.get_object()
        
        has_admin_privileges = False
        admin_expired = False
        
        if user.admin_expiry:
            if user.admin_expiry > datetime.now(timezone.utc):
                has_admin_privileges = True
            else:
                admin_expired = True
        
        return Response({
            'has_admin_privileges': has_admin_privileges,
            'admin_expired': admin_expired,
            'admin_expiry': user.admin_expiry,
            'current_role': user.role
        }, status=status.HTTP_200_OK)


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class PasswordResetRequestView(generics.GenericAPIView):
    serializer_class = PasswordResetRequestSerializer
    permission_classes = []

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        email = serializer.validated_data['email']
        
        try:
            user = CustomUser.objects.get(email=email)
        except CustomUser.DoesNotExist:
            # Don't reveal if user doesn't exist
            return Response(
                {"detail": "If an account exists with this email, a reset link has been sent."},
                status=status.HTTP_200_OK
            )
        
        try:
            # Generate password reset token
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            
            reset_link = f"{settings.FRONTEND_URL}/reset-password/{uid}/{token}/"
            
            # Send email
            send_mail(
                'Password Reset Request',
                f'Click the link to reset your password: {reset_link}',
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=False,
            )
            
            return Response(
                {"detail": "Password reset instructions have been sent to your email."},
                status=status.HTTP_200_OK
            )
        except Exception as e:
            logger.error(f"Password reset error: {str(e)}")
            return Response(
                {"detail": "Failed to send reset email. Please try again later."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class PasswordResetConfirmView(generics.GenericAPIView):
    serializer_class = PasswordResetConfirmSerializer
    permission_classes = []

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            uid = force_str(urlsafe_base64_decode(serializer.validated_data['uid']))
            user = CustomUser.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, CustomUser.DoesNotExist):
            user = None
        
        if user and default_token_generator.check_token(user, serializer.validated_data['token']):
            user.set_password(serializer.validated_data['new_password'])
            user.save()
            return Response(
                {"detail": "Password has been reset successfully"},
                status=status.HTTP_200_OK
            )
        
        return Response(
            {"detail": "Invalid reset link"},
            status=status.HTTP_400_BAD_REQUEST
        )


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

class PasswordResetConfirmView(generics.GenericAPIView):
    permission_classes = [AllowAny]
    serializer_class = PasswordResetConfirmSerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            uid = force_str(urlsafe_base64_decode(serializer.validated_data['uid']))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            user = None
        
        if user and default_token_generator.check_token(user, serializer.validated_data['token']):
            user.set_password(serializer.validated_data['new_password'])
            user.save()
            return Response({"detail": "Password has been reset successfully"}, status=status.HTTP_200_OK)
        
        return Response({"detail": "Invalid reset link"}, status=status.HTTP_400_BAD_REQUEST)
