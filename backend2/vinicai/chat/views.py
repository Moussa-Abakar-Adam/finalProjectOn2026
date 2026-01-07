from rest_framework import viewsets, status, serializers
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from users.models import CustomUser
from .models import ChatRoom, Message
from .serializers import ChatRoomSerializer, MessageSerializer, UserSerializer

class ChatRoomViewSet(viewsets.ModelViewSet):
    serializer_class = ChatRoomSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return ChatRoom.objects.filter(participants=self.request.user, is_active=True)
    
    @action(detail=False, methods=['post'])
    def create_private_room(self, request):
        recipient_id = request.data.get('recipient_id')
        try:
            recipient = CustomUser.objects.get(id=recipient_id)
            
            existing_room = ChatRoom.objects.filter(
                room_type='private',
                participants=request.user
            ).filter(participants=recipient).first()
            
            if existing_room:
                serializer = self.get_serializer(existing_room)
                return Response(serializer.data)
            
            room = ChatRoom.objects.create(
                name=f"{request.user.username} & {recipient.username}",
                room_type='private'
            )
            room.participants.add(request.user, recipient)
            
            serializer = self.get_serializer(room)
            return Response(serializer.data)
        except CustomUser.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=False, methods=['get'])
    def users(self, request):
        search = request.query_params.get('search', '')
        users = CustomUser.objects.exclude(id=request.user.id).filter(is_active=True)
        if search:
            users = users.filter(
                Q(first_name__icontains=search) | 
                Q(last_name__icontains=search) | 
                Q(username__icontains=search)
            )
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def conversations(self, request):
        from django.db.models import Count, Max, Q
        
        # Get users who have sent messages to current user or received messages from current user
        user_conversations = CustomUser.objects.filter(
            Q(sent_messages__recipient=request.user) | 
            Q(received_messages__sender=request.user)
        ).exclude(id=request.user.id).distinct()
        
        conversation_data = []
        for user in user_conversations:
            # Get unread count for messages from this user to current user
            unread_count = Message.objects.filter(
                sender=user,
                recipient=request.user,
                is_read=False,
                is_deleted=False
            ).count()
            
            # Get last message between these users
            last_message = Message.objects.filter(
                Q(sender=user, recipient=request.user) |
                Q(sender=request.user, recipient=user),
                is_deleted=False
            ).order_by('-timestamp').first()
            
            # Only include users with unread messages or recent conversations
            if unread_count > 0 or last_message:
                user_data = UserSerializer(user).data
                user_data['unread_count'] = unread_count
                user_data['last_message'] = last_message.content if last_message else None
                user_data['last_message_time'] = last_message.timestamp if last_message else None
                conversation_data.append(user_data)
        
        # Sort by unread count first, then by last message time
        conversation_data.sort(key=lambda x: (x['unread_count'] == 0, -(x['last_message_time'].timestamp() if x['last_message_time'] else 0)))
        
        return Response(conversation_data)

class MessageViewSet(viewsets.ModelViewSet):
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        room_id = self.request.query_params.get('room_id')
        if room_id:
            # Mark messages as read when fetching them
            messages = Message.objects.filter(
                room_id=room_id, 
                room__participants=self.request.user,
                is_deleted=False
            )
            # Mark unread messages from other users as read
            messages.filter(
                recipient=self.request.user,
                is_read=False
            ).update(is_read=True)
            
            return messages
        return Message.objects.filter(sender=self.request.user, is_deleted=False)
    
    def destroy(self, request, *args, **kwargs):
        message = self.get_object()
        # Only allow sender to delete their own messages
        if message.sender != request.user:
            return Response({'error': 'You can only delete your own messages'}, status=status.HTTP_403_FORBIDDEN)
        
        # Soft delete instead of hard delete
        message.soft_delete()
        return Response({'status': 'message deleted'}, status=status.HTTP_204_NO_CONTENT)
    
    def perform_create(self, serializer):
        room = serializer.validated_data['room']
        
        # Validate user has access to this room
        if not room.participants.filter(id=self.request.user.id).exists():
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You don't have access to this room.")
        
        recipient = None
        if room.room_type == 'private':
            recipient = room.participants.exclude(id=self.request.user.id).first()
        
        serializer.save(sender=self.request.user, recipient=recipient)
        
        # Mark messages from recipient as read when user sends a message
        if recipient:
            Message.objects.filter(
                sender=recipient,
                recipient=self.request.user,
                is_read=False,
                is_deleted=False
            ).update(is_read=True)
    
    @action(detail=False, methods=['post'])
    def mark_read(self, request):
        room_id = request.data.get('room_id')
        if room_id:
            messages = Message.objects.filter(
                room_id=room_id,
                recipient=request.user,
                is_read=False,
                is_deleted=False
            )
            messages.update(is_read=True)
            return Response({'status': 'messages marked as read'})
        return Response({'error': 'room_id required'}, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['get'])
    def unread_count(self, request):
        count = Message.objects.filter(
            recipient=request.user,
            is_read=False,
            is_deleted=False
        ).count()
        return Response({'unread_count': count})
    
    @action(detail=True, methods=['post'])
    def mark_message_read(self, request, pk=None):
        message = self.get_object()
        if message.recipient == request.user:
            message.is_read = True
            message.save()
            return Response({'status': 'message marked as read'})
        return Response({'error': 'Not authorized'}, status=status.HTTP_403_FORBIDDEN)