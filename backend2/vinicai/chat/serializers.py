from rest_framework import serializers
from .models import ChatRoom, Message
from users.models import CustomUser

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'first_name', 'last_name', 'role']

class MessageSerializer(serializers.ModelSerializer):
    sender = UserSerializer(read_only=True)
    
    class Meta:
        model = Message
        fields = ['id', 'room', 'content', 'image', 'sender', 'timestamp', 'is_read', 'read_at']
        extra_kwargs = {
            'content': {'required': False, 'allow_blank': True},
            'image': {'required': False, 'allow_blank': True},
            'read_at': {'read_only': True}
        }
    
    def validate(self, data):
        content = data.get('content', '').strip()
        image = data.get('image', '').strip()
        if not content and not image:
            raise serializers.ValidationError("Either content or image must be provided.")
        return data

class ChatRoomSerializer(serializers.ModelSerializer):
    participants = UserSerializer(many=True, read_only=True)
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    
    class Meta:
        model = ChatRoom
        fields = ['id', 'name', 'participants', 'created_at', 'last_message', 'unread_count']
    
    def get_last_message(self, obj):
        last_message = obj.messages.last()
        return MessageSerializer(last_message).data if last_message else None
    
    def get_unread_count(self, obj):
        user = self.context.get('request').user
        return obj.messages.filter(is_read=False).exclude(sender=user).count()