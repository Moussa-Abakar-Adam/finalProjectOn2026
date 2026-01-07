import { useState, useCallback } from 'react';
import { apiCall as baseApiCall } from '../utils/api';

export const useChat = () => {
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const apiCall = useCallback(async (endpoint, options = {}) => {
    try {
      return await baseApiCall(`/chat${endpoint}`, options);
    } catch (error) {
      console.error(`Chat API Error for ${endpoint}:`, error);
      throw error;
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await apiCall('/rooms/users/');
      setUsers(data || []);
    } catch (error) {
      setUsers([]);
    }
  }, [apiCall]);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const data = await apiCall('/messages/unread_count/');
      setUnreadCount(data.unread_count || 0);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  }, [apiCall]);

  const createRoom = useCallback(async (recipientId) => {
    return await apiCall('/rooms/create_private_room/', {
      method: 'POST',
      body: JSON.stringify({ recipient_id: recipientId })
    });
  }, [apiCall]);

  const fetchMessages = useCallback(async (roomId) => {
    if (!roomId) return;
    try {
      const data = await apiCall(`/messages/?room_id=${roomId}`);
      setMessages(data?.results || data || []);
    } catch (error) {
      setMessages([]);
    }
  }, [apiCall]);

  const sendMessage = useCallback(async (roomId, content) => {
    if (!roomId || !content?.trim()) return false;
    
    try {
      await apiCall('/messages/', {
        method: 'POST',
        body: JSON.stringify({
          room: roomId,
          content: content.trim()
        })
      });
      return true;
    } catch (error) {
      console.error('Send error:', error);
      return false;
    }
  }, [apiCall]);

  const markAsRead = useCallback(async (roomId) => {
    if (!roomId) return;
    try {
      await apiCall('/messages/mark_read/', {
        method: 'POST',
        body: JSON.stringify({ room_id: roomId })
      });
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  }, [apiCall]);

  const deleteMessage = useCallback(async (messageId) => {
    if (!messageId) return false;
    try {
      await apiCall(`/messages/${messageId}/`, {
        method: 'DELETE'
      });
      return true;
    } catch (error) {
      console.error('Error deleting message:', error);
      return false;
    }
  }, [apiCall]);

  return {
    users,
    messages,
    unreadCount,
    fetchUsers,
    fetchUnreadCount,
    createRoom,
    fetchMessages,
    sendMessage,
    markAsRead,
    deleteMessage
  };
};