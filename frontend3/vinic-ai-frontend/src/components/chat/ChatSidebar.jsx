import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, Send, Image, X, Users, Bell, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ChatSidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const messagesEndRef = useRef(null);
  const { user } = useAuth();

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
      fetchUnreadCount();
      const interval = setInterval(() => {
        fetchUnreadCount();
        if (currentRoom) fetchMessages();
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [isOpen, currentRoom]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:8000/api/chat/rooms/users/', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:8000/api/chat/messages/unread_count/', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setUnreadCount(data.unread_count || 0);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  const selectUser = async (selectedUser) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:8000/api/chat/rooms/create_private_room/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ recipient_id: selectedUser.id })
      });
      const room = await response.json();
      setCurrentRoom(room);
      setSelectedUser(selectedUser);
      fetchMessages();
    } catch (error) {
      console.error('Error creating room:', error);
    }
  };

  const fetchMessages = async () => {
    if (!currentRoom) return;
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:8000/api/chat/messages/?room_id=${currentRoom.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setMessages(data.results || []);
      markMessagesAsRead();
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const markMessagesAsRead = async () => {
    if (!currentRoom) return;
    try {
      const token = localStorage.getItem('access_token');
      await fetch('http://localhost:8000/api/chat/messages/mark_read/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ room_id: currentRoom.id })
      });
      fetchUnreadCount();
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() && !selectedImage) return;
    
    try {
      const token = localStorage.getItem('access_token');
      const messageData = {
        room: currentRoom.id,
        content: newMessage,
        image: selectedImage
      };

      const response = await fetch('http://localhost:8000/api/chat/messages/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(messageData)
      });

      if (response.ok) {
        setNewMessage('');
        setSelectedImage(null);
        fetchMessages();
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => setSelectedImage(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getRoleDisplay = (role) => {
    const roles = {
      'admin': 'Admin',
      'production': 'Production Manager',
      'inventory': 'Inventory Manager',
      'analytics': 'Analytics Manager',
      'viewer': 'Viewer',
      'customer': 'Customer'
    };
    return roles[role] || role;
  };

  return (
    <>
      <div className="p-4 border-t border-white/30">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative w-full flex items-center justify-center gap-3 px-4 py-3 bg-white/90 hover:bg-white rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg"
        >
          <MessageCircle className="w-5 h-5 text-blue-600" />
          <span className="font-medium text-gray-800">Messages</span>
          {unreadCount > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {isOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[600px] flex overflow-hidden">
            
            {/* Users List */}
            <div className="w-80 bg-gradient-to-b from-slate-50 to-gray-100 border-r border-gray-200">
              <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Select User to Chat</h3>
                  <button onClick={() => setIsOpen(false)} className="hover:bg-white/20 p-1 rounded">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
              <div className="overflow-y-auto h-full">
                {users.map((chatUser) => (
                  <button
                    key={chatUser.id}
                    onClick={() => selectUser(chatUser)}
                    className={`w-full p-4 text-left hover:bg-blue-50 transition-colors border-b border-gray-100 ${
                      selectedUser?.id === chatUser.id ? 'bg-blue-100 border-l-4 border-l-blue-500' : ''
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                        {chatUser.username.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {chatUser.first_name} {chatUser.last_name}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          {getRoleDisplay(chatUser.role)}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col">
              {selectedUser ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-slate-50">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                        {selectedUser.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {selectedUser.first_name} {selectedUser.last_name}
                        </h3>
                        <p className="text-sm text-gray-500">{getRoleDisplay(selectedUser.role)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.sender.id === user.id ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                          message.sender.id === user.id 
                            ? 'bg-blue-500 text-white' 
                            : 'bg-white text-gray-800 shadow-sm border'
                        }`}>
                          {message.image && (
                            <img src={message.image} alt="Shared" className="w-full rounded-lg mb-2" />
                          )}
                          {message.content && (
                            <p className="text-sm">{message.content}</p>
                          )}
                          <p className={`text-xs mt-1 ${
                            message.sender.id === user.id ? 'text-blue-100' : 'text-gray-500'
                          }`}>
                            {formatTime(message.timestamp)}
                          </p>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Image Preview */}
                  {selectedImage && (
                    <div className="p-4 border-t bg-gray-50">
                      <div className="relative inline-block">
                        <img src={selectedImage} alt="Preview" className="w-20 h-20 object-cover rounded-lg" />
                        <button
                          onClick={() => setSelectedImage(null)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Input */}
                  <div className="p-4 border-t bg-white flex items-center space-x-3">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="hidden"
                      id="chat-image"
                    />
                    <label htmlFor="chat-image" className="cursor-pointer text-gray-500 hover:text-blue-500 p-2">
                      <Image className="w-5 h-5" />
                    </label>
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                      placeholder="Type your message..."
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                      onClick={sendMessage}
                      className="bg-blue-500 text-white p-2 rounded-full hover:bg-blue-600 transition-colors"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center bg-gray-50">
                  <div className="text-center">
                    <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Select a user to start chatting</h3>
                    <p className="text-gray-500">Choose someone from the list to begin your conversation</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatSidebar;