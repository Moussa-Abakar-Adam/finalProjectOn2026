import React, { useState, useEffect, useRef } from 'react';
import { Send, X, Users, ArrowLeft, MessageSquare, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiCall } from '../../utils/api';
import { ROLE_DISPLAY } from '../../utils/constants';
import { formatTime } from '../../utils/api';

const ChatModal = ({ isOpen, onClose }) => {
  const [selectedUser, setSelectedUser] = useState(null);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [conversationUsers, setConversationUsers] = useState([]);
  const messagesEndRef = useRef(null);
  const { user } = useAuth();

  useEffect(() => {
    if (isOpen) {
      fetchConversationUsers();
    }
  }, [isOpen]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim()) {
        searchUsers(searchQuery);
      } else {
        setSearchResults([]);
      }
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  useEffect(() => {
    if (currentRoom) {
      fetchMessages();
      const interval = setInterval(fetchMessages, 10000); // Reduced frequency
      return () => clearInterval(interval);
    }
  }, [currentRoom]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const searchUsers = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const data = await apiCall(`/chat/rooms/users/?search=${encodeURIComponent(query)}`);
      setSearchResults(data?.results || data || []);
    } catch (error) {
      console.error('Error searching users:', error);
      setSearchResults([]);
    }
  };

  const fetchConversationUsers = async () => {
    try {
      console.log('Fetching conversation users...');
      
      // Get all users first
      const usersData = await apiCall('/chat/rooms/users/');
      const allUsers = usersData?.results || usersData || [];
      console.log('All users:', allUsers.length);
      
      if (allUsers.length === 0) {
        setConversationUsers([]);
        return;
      }
      
      // Check each user for unread messages
      const usersWithUnreadCount = await Promise.all(
        allUsers.map(async (user) => {
          try {
            // Get or create room with this user
            const room = await apiCall('/chat/rooms/create_private_room/', {
              method: 'POST',
              body: JSON.stringify({ recipient_id: user.id })
            });
            
            if (room && room.id) {
              // Get messages for this room
              const messagesData = await apiCall(`/chat/messages/?room_id=${room.id}`);
              const messages = messagesData?.results || messagesData || [];
              
              console.log(`Room ${room.id} with user ${user.username}:`, messages.length, 'messages');
              
              // Count unread messages from this user (messages they sent that you haven't read)
              const unreadCount = messages.filter(msg => {
                const isFromThisUser = msg.sender && msg.sender.id === user.id;
                const isUnread = msg.is_read === false; // Explicitly check for false
                return isFromThisUser && isUnread;
              }).length;
              
              const lastMessage = messages.length > 0 ? messages[0] : null;
              const hasMessages = messages.length > 0;
              
              return {
                ...user,
                last_message: lastMessage ? lastMessage.content : null,
                last_message_time: lastMessage ? lastMessage.timestamp : null,
                unread_count: unreadCount,
                room_id: room.id,
                has_messages: hasMessages
              };
            }
            
            return {
              ...user,
              last_message: 'Start a conversation',
              last_message_time: new Date().toISOString(),
              unread_count: 0
            };
          } catch (error) {
            console.log(`Error checking messages for user ${user.id}:`, error);
            return {
              ...user,
              last_message: null,
              last_message_time: null,
              unread_count: 0,
              has_messages: false
            };
          }
        })
      );
      
      // Sort by unread count first, then by last message time
      usersWithUnreadCount.sort((a, b) => {
        if (a.unread_count !== b.unread_count) {
          return b.unread_count - a.unread_count; // Users with unread messages first
        }
        return new Date(b.last_message_time) - new Date(a.last_message_time);
      });
      
      console.log('Final users with unread counts:', usersWithUnreadCount);
      setConversationUsers(usersWithUnreadCount);
      
    } catch (error) {
      console.error('Error fetching conversation users:', error);
      setConversationUsers([]);
    }
  };

  const fetchMessages = async () => {
    if (!currentRoom) return;
    try {
      const data = await apiCall(`/chat/messages/?room_id=${currentRoom.id}`);
      setMessages(data?.results || data || []);
      
      // Only mark as read when user is actively viewing messages
      if (selectedUser) {
        await markMessagesAsRead();
      }
      
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const markMessagesAsRead = async () => {
    if (!currentRoom) return;
    try {
      await apiCall('/chat/messages/mark_read/', {
        method: 'POST',
        body: JSON.stringify({ room_id: currentRoom.id })
      });
      
      // Update local unread count immediately
      setConversationUsers(prev => 
        prev.map(user => 
          user.id === selectedUser?.id 
            ? { ...user, unread_count: 0 }
            : user
        )
      );
      
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  const createRoom = async (recipientId) => {
    try {
      const data = await apiCall('/chat/rooms/create_private_room/', {
        method: 'POST',
        body: JSON.stringify({ recipient_id: recipientId })
      });
      return data;
    } catch (error) {
      console.error('Error creating room:', error);
      return null;
    }
  };

  const sendMessage = async (roomId, content) => {
    try {
      await apiCall('/chat/messages/', {
        method: 'POST',
        body: JSON.stringify({
          room: roomId,
          content: content
        })
      });
      return true;
    } catch (error) {
      console.error('Error sending message:', error);
      return false;
    }
  };

  const selectUser = async (selectedUser) => {
    const room = await createRoom(selectedUser.id);
    if (room) {
      setCurrentRoom(room);
      setSelectedUser(selectedUser);
      
      // Immediately mark this user's messages as read in local state
      setConversationUsers(prev => 
        prev.map(user => 
          user.id === selectedUser.id 
            ? { ...user, unread_count: 0 }
            : user
        )
      );
      
      // Refresh conversation users after selecting a user
      setTimeout(() => fetchConversationUsers(), 1000);
    }
  };

  const handleBackToUsers = () => {
    setSelectedUser(null);
    setCurrentRoom(null);
    setNewMessage('');
    setMessages([]);
    setSearchQuery('');
    setSearchResults([]);
    fetchConversationUsers();
  };

  const handleSendMessage = async () => {
    if (!currentRoom || !newMessage.trim()) return;
    
    const success = await sendMessage(currentRoom.id, newMessage.trim());
    if (success) {
      setNewMessage('');
      
      // Add message to local state immediately for better UX
      const tempMessage = {
        id: Date.now(),
        content: newMessage.trim(),
        sender: { id: user.id, username: user.username },
        timestamp: new Date().toISOString(),
        room: currentRoom.id
      };
      setMessages(prev => [...prev, tempMessage]);
      
      // Fetch messages to get the real message from server
      setTimeout(() => fetchMessages(), 500);
      
      // Update conversation users to show this user at top with latest message
      setConversationUsers(prev => {
        const updatedUsers = prev.map(u => 
          u.id === selectedUser?.id 
            ? { ...u, last_message: newMessage.trim(), last_message_time: new Date().toISOString() }
            : u
        );
        
        // Move current user to top
        const currentUserIndex = updatedUsers.findIndex(u => u.id === selectedUser?.id);
        if (currentUserIndex > 0) {
          const currentUser = updatedUsers.splice(currentUserIndex, 1)[0];
          updatedUsers.unshift(currentUser);
        }
        
        return updatedUsers;
      });
      
      // Refresh conversation users after sending message
      setTimeout(() => fetchConversationUsers(), 1000);
    }
  };

  const getRoleDisplay = (role) => ROLE_DISPLAY[role] || role;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl h-[700px] flex overflow-hidden border border-gray-200">
        
        {/* Search Panel */}
        <div className={`${selectedUser ? 'hidden' : 'block'} w-full lg:w-96 bg-gradient-to-b from-gray-50 to-gray-100 border-r border-gray-200`}>
          <div className="p-6 border-b bg-gradient-to-r from-blue-600 to-blue-700 text-white flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <MessageSquare className="w-6 h-6" />
              <h3 className="font-bold text-lg">Messages</h3>
            </div>
            <button 
              onClick={onClose} 
              className="hover:bg-white/20 p-2 rounded-full transition-colors duration-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          {/* Search Input */}
          <div className="p-4 border-b">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users by name..."
                className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              />
            </div>
          </div>

          {/* Content Area */}
          <div className="overflow-y-auto h-full">
            {/* Search Results */}
            {searchQuery && (
              <div className="p-4 space-y-2">
                <h4 className="text-sm font-semibold text-gray-600 mb-3">Search Results</h4>
                {searchResults.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-gray-500">
                    <Users className="w-8 h-8 mb-2 opacity-50" />
                    <p className="text-sm">No users found</p>
                  </div>
                ) : (
                  searchResults.map((chatUser) => (
                    <button
                      key={chatUser.id}
                      onClick={() => selectUser(chatUser)}
                      className="w-full p-4 text-left hover:bg-white hover:shadow-md rounded-xl transition-all duration-200 transform hover:scale-[1.02] border border-transparent hover:border-blue-200 group"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="relative">
                          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg">
                            {chatUser.username.charAt(0).toUpperCase()}
                          </div>
                          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                            {chatUser.first_name} {chatUser.last_name}
                          </p>
                          <p className="text-sm text-gray-500 truncate">
                            {getRoleDisplay(chatUser.role)}
                          </p>
                          <p className="text-xs text-green-600 font-medium">Online</p>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}

            {/* Conversation Users */}
            <div className="p-4 space-y-2">
              {!searchQuery && (
                <h4 className="text-sm font-semibold text-gray-600 mb-3">Recent Conversations</h4>
              )}
              
              {!searchQuery && conversationUsers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-gray-500">
                  <MessageSquare className="w-12 h-12 mb-3 opacity-50" />
                  <p className="text-sm font-medium">No conversations yet</p>
                  <p className="text-xs text-gray-400">Search for users to start chatting</p>
                </div>
              ) : (
                !searchQuery && conversationUsers
                  .filter(user => user.has_messages || user.unread_count > 0) // Only show users with actual conversations
                  .map((chatUser) => (
                  <button
                    key={chatUser.id}
                    onClick={() => selectUser(chatUser)}
                    className={`w-full p-4 text-left rounded-xl transition-all duration-200 transform hover:scale-[1.02] border-2 group ${
                      chatUser.unread_count > 0 
                        ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-300 hover:border-blue-400 shadow-md hover:shadow-lg'
                        : chatUser.has_messages
                        ? 'bg-white hover:bg-gray-50 border-gray-200 hover:border-gray-300 shadow-sm hover:shadow-md'
                        : 'bg-gray-50 hover:bg-gray-100 border-gray-100 hover:border-gray-200'
                    }`}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="relative">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg ${
                          chatUser.unread_count > 0
                            ? 'bg-gradient-to-br from-blue-500 to-indigo-600 animate-pulse'
                            : chatUser.has_messages
                            ? 'bg-gradient-to-br from-green-500 to-blue-600'
                            : 'bg-gradient-to-br from-gray-400 to-gray-500'
                        }`}>
                          {chatUser.username.charAt(0).toUpperCase()}
                        </div>
                        {chatUser.unread_count > 0 && (
                          <div className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center animate-bounce">
                            <span className="text-xs text-white font-bold">{chatUser.unread_count}</span>
                          </div>
                        )}
                        {chatUser.has_messages && chatUser.unread_count === 0 && (
                          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`font-semibold truncate transition-colors ${
                          chatUser.unread_count > 0
                            ? 'text-blue-700 group-hover:text-blue-800'
                            : chatUser.has_messages
                            ? 'text-gray-900 group-hover:text-blue-600'
                            : 'text-gray-600 group-hover:text-gray-700'
                        }`}>
                          {chatUser.first_name} {chatUser.last_name}
                        </p>
                        <p className={`text-sm truncate ${
                          chatUser.unread_count > 0
                            ? 'text-blue-600 font-medium'
                            : chatUser.has_messages
                            ? 'text-gray-600'
                            : 'text-gray-500'
                        }`}>
                          {chatUser.last_message || getRoleDisplay(chatUser.role)}
                        </p>
                        {chatUser.last_message_time && chatUser.last_message_time !== 'Start a conversation' && (
                          <p className={`text-xs mt-1 ${
                            chatUser.unread_count > 0
                              ? 'text-blue-500 font-medium'
                              : 'text-gray-400'
                          }`}>
                            {formatTime(chatUser.last_message_time)}
                          </p>
                        )}
                      </div>
                      {chatUser.unread_count > 0 && (
                        <div className="flex flex-col items-end">
                          <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse mb-1"></div>
                          <span className="text-xs text-blue-600 font-bold">NEW</span>
                        </div>
                      )}
                    </div>
                  </button>
                ))
              )}
              
              {/* Show users without conversations at the bottom */}
              {!searchQuery && conversationUsers
                .filter(user => !user.has_messages && user.unread_count === 0)
                .length > 0 && (
                <div className="mt-6">
                  <h4 className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Available Users</h4>
                  {conversationUsers
                    .filter(user => !user.has_messages && user.unread_count === 0)
                    .slice(0, 3)
                    .map((chatUser) => (
                    <button
                      key={chatUser.id}
                      onClick={() => selectUser(chatUser)}
                      className="w-full p-3 text-left hover:bg-gray-50 rounded-lg transition-all duration-200 border border-gray-100 hover:border-gray-200 mb-2"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-gray-400 to-gray-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                          {chatUser.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-700 truncate text-sm">
                            {chatUser.first_name} {chatUser.last_name}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {getRoleDisplay(chatUser.role)}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Chat Area */}
        <div className={`${selectedUser ? 'flex' : 'hidden'} flex-1 flex-col bg-white`}>
          {selectedUser ? (
            <>
              {/* Chat Header with Back Button */}
              <div className="p-6 border-b bg-gradient-to-r from-white to-gray-50 flex items-center justify-between shadow-sm">
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg">
                      {selectedUser.username.charAt(0).toUpperCase()}
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-gray-900">
                      {selectedUser.first_name} {selectedUser.last_name}
                    </h3>
                    <p className="text-sm text-gray-500">{getRoleDisplay(selectedUser.role)}</p>
                    <p className="text-xs text-green-600 font-medium">Online now</p>
                  </div>
                </div>
                <button 
                  onClick={handleBackToUsers}
                  className="bg-blue-100 hover:bg-blue-200 p-3 rounded-full transition-colors duration-200 border-2 border-blue-300"
                  title="Back to users"
                >
                  <ArrowLeft className="w-6 h-6 text-blue-600" />
                </button>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gradient-to-b from-gray-50 to-white">
                {messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center p-8 bg-white rounded-2xl shadow-sm border border-gray-100">
                      <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-600 font-medium mb-2">No messages yet</p>
                      <p className="text-gray-400 text-sm">Start a conversation with {selectedUser.first_name}</p>
                    </div>
                  </div>
                ) : (
                  messages.map((message, index) => {
                    const isOwn = message.sender.id === user.id;
                    const showAvatar = index === 0 || messages[index - 1].sender.id !== message.sender.id;
                    
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isOwn ? 'justify-end' : 'justify-start'} items-end space-x-2`}
                      >
                        {!isOwn && (
                          <div className={`w-8 h-8 rounded-full flex-shrink-0 ${showAvatar ? 'visible' : 'invisible'}`}>
                            <div className="w-8 h-8 bg-gradient-to-br from-gray-400 to-gray-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                              {message.sender.username.charAt(0).toUpperCase()}
                            </div>
                          </div>
                        )}
                        <div className={`max-w-md px-4 py-3 rounded-2xl shadow-sm transform transition-all duration-200 hover:scale-[1.02] ${
                          isOwn 
                            ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-br-md' 
                            : 'bg-white text-gray-800 border border-gray-200 rounded-bl-md'
                        }`}>
                          <p className="text-sm leading-relaxed">{message.content}</p>
                          <p className={`text-xs mt-2 ${
                            isOwn ? 'text-blue-100' : 'text-gray-500'
                          }`}>
                            {formatTime(message.timestamp)}
                          </p>
                        </div>
                        {isOwn && (
                          <div className={`w-8 h-8 rounded-full flex-shrink-0 ${showAvatar ? 'visible' : 'invisible'}`}>
                            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                              {user.username.charAt(0).toUpperCase()}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="p-6 border-t bg-white">
                <div className="flex items-end space-x-3">
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                      placeholder="Type your message..."
                      className="w-full px-6 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-gray-50 hover:bg-white"
                    />
                    {newMessage.trim() && (
                      <button
                        onClick={() => setNewMessage('')}
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                        title="Clear message"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim()}
                    className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4 rounded-2xl hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-105 shadow-lg"
                    title="Send message"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-2 text-center">Press Enter to send • Shift + Enter for new line</p>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-50 to-white">
              <div className="text-center p-12 bg-white rounded-3xl shadow-sm border border-gray-100 max-w-md">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <MessageSquare className="w-10 h-10 text-blue-500" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Welcome to Messages</h3>
                <p className="text-gray-500 mb-6">Select a user from the sidebar to start a conversation</p>
                <div className="flex items-center justify-center space-x-2 text-sm text-gray-400">
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                  <span>Real-time messaging</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatModal;