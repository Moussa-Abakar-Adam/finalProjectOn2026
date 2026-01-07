import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageCircle, 
  Send, 
  X, 
  Bell, 
  BellOff, 
  CheckCheck, 
  Clock,
  AlertTriangle,
  Info,
  Settings,
  Minimize2,
  Maximize2,
  Image,
  Users
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

// Mock data for VinicAI winery operations
const mockWineryMessages = [
  {
    id: 1,
    content: "🚨 URGENT: Batch #127 temperature has exceeded optimal range (25.2°C). Immediate attention required for fermentation control.",
    sender: { id: 'system', name: 'VinicAI System', avatar: null },
    timestamp: new Date(Date.now() - 300000).toISOString(),
    category: 'urgent',
    isRead: false
  },
  {
    id: 2,
    content: "📦 Inventory Alert: Sulfur dioxide levels are running low (12 units remaining). Consider reordering soon.",
    sender: { id: 'system', name: 'Inventory System', avatar: null },
    timestamp: new Date(Date.now() - 600000).toISOString(),
    category: 'info',
    isRead: false
  },
  {
    id: 3,
    content: "✅ Quality check completed for Batch #125. All parameters within acceptable range. pH: 3.4, Alcohol: 12.5%",
    sender: { id: 'system', name: 'Quality Control', avatar: null },
    timestamp: new Date(Date.now() - 900000).toISOString(),
    category: 'system',
    isRead: true
  }
];

const ChatBox = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState(mockWineryMessages);
  const [newMessage, setNewMessage] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [unreadCount, setUnreadCount] = useState(2);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [room, setRoom] = useState({ id: 'winery_general', name: 'Winery Operations' });
  const messagesEndRef = useRef(null);
  const { user } = useAuth();

  // Quick action buttons for winery operations
  const quickActions = [
    { id: 'production', label: 'Production Alert', icon: AlertTriangle, color: 'bg-red-500 hover:bg-red-600' },
    { id: 'inventory', label: 'Inventory Issue', icon: Info, color: 'bg-blue-500 hover:bg-blue-600' },
    { id: 'quality', label: 'Quality Check', icon: Settings, color: 'bg-green-500 hover:bg-green-600' }
  ];

  useEffect(() => {
    if (isOpen) {
      fetchRoom();
      const interval = setInterval(fetchMessages, 5000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Simulate real-time winery updates
    const interval = setInterval(() => {
      if (Math.random() > 0.97 && !isOpen) { // 3% chance every 5 seconds when closed
        addWinerySystemMessage();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [isOpen]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const playNotificationSound = () => {
    if (!soundEnabled) return;
    
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.1, audioContext.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.3);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
      console.log('Audio not supported');
    }
  };

  const addWinerySystemMessage = () => {
    const systemMessages = [
      "🌡️ Fermentation temperature stable at 22.5°C for Batch #128",
      "🍇 Harvest quality assessment completed - Grade A grapes processed",
      "🧽 Automated cleaning cycle initiated for Tank #3",
      "⚗️ pH levels adjusted for optimal fermentation conditions",
      "📊 Daily production report: 2,450L processed today",
      "🔍 Quality inspection scheduled for Batch #126 tomorrow"
    ];

    const categories = ['system', 'info', 'urgent'];
    const randomCategory = categories[Math.floor(Math.random() * categories.length)];

    const newMsg = {
      id: Date.now(),
      content: systemMessages[Math.floor(Math.random() * systemMessages.length)],
      sender: { id: 'system', name: 'VinicAI System', avatar: null },
      timestamp: new Date().toISOString(),
      category: randomCategory,
      isRead: false
    };

    setMessages(prev => [...prev, newMsg]);
    setUnreadCount(prev => prev + 1);
    playNotificationSound();
  };

  const fetchRoom = async () => {
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        // Use mock data if no token
        setMessages(mockWineryMessages);
        return;
      }
      
      const response = await fetch('http://localhost:8000/api/chat/rooms/general_room/', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setRoom(data);
        setUnreadCount(data.unread_count || 0);
        fetchMessages();
      } else {
        // Fallback to mock data
        setMessages(mockWineryMessages);
      }
    } catch (error) {
      console.error('Error fetching room:', error);
      setMessages(mockWineryMessages);
    }
  };

  const fetchMessages = async () => {
    if (!room) return;
    try {
      const token = localStorage.getItem('access_token');
      if (!token) return;
      
      const response = await fetch(`http://localhost:8000/api/chat/messages/?room_id=${room.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setMessages(data.results || []);
        
        if (isOpen) {
          markMessagesAsRead();
        }
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const markMessagesAsRead = async () => {
    if (!room) return;
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        // Mock mark as read
        setMessages(prev => prev.map(msg => ({ ...msg, isRead: true })));
        setUnreadCount(0);
        return;
      }
      
      await fetch('http://localhost:8000/api/chat/messages/mark_read/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ room_id: room.id })
      });
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking messages as read:', error);
      setUnreadCount(0);
    }
  };

  const markAllAsRead = () => {
    setMessages(prev => prev.map(msg => ({ ...msg, isRead: true })));
    setUnreadCount(0);
    markMessagesAsRead();
  };

  const sendMessage = async () => {
    if (!newMessage.trim() && !selectedImage) return;
    
    const message = {
      id: Date.now(),
      content: newMessage,
      sender: { id: user?.id || 'current_user', name: user?.name || 'You', avatar: null },
      timestamp: new Date().toISOString(),
      category: 'info',
      isRead: true,
      image: selectedImage
    };

    setMessages(prev => [...prev, message]);
    setNewMessage('');
    setSelectedImage(null);

    // Simulate typing and response
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      const response = {
        id: Date.now() + 1,
        content: "Thank you for your message regarding winery operations. Our team will review and respond shortly.",
        sender: { id: 'admin', name: 'VinicAI Support', avatar: null },
        timestamp: new Date().toISOString(),
        category: 'info',
        isRead: false
      };
      setMessages(prev => [...prev, response]);
      setUnreadCount(prev => prev + 1);
      playNotificationSound();
    }, 2000);

    // Try to send to backend if available
    try {
      const token = localStorage.getItem('access_token');
      if (token && room) {
        const messageData = {
          room: room.id,
          content: newMessage,
          image: selectedImage
        };

        await fetch('http://localhost:8000/api/chat/messages/', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(messageData)
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleQuickAction = (action) => {
    const actionMessages = {
      production: "🚨 Production Alert: Please check fermentation parameters for immediate attention. Batch monitoring required.",
      inventory: "📦 Inventory Issue: Stock levels need review and potential reordering. Please check inventory dashboard.",
      quality: "🔍 Quality Check: Requesting quality assessment for current batch. Lab analysis needed."
    };

    const message = {
      id: Date.now(),
      content: actionMessages[action.id],
      sender: { id: user?.id || 'current_user', name: user?.name || 'You', avatar: null },
      timestamp: new Date().toISOString(),
      category: action.id === 'production' ? 'urgent' : 'info',
      isRead: true
    };

    setMessages(prev => [...prev, message]);
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => setSelectedImage(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'urgent': return 'border-l-red-500 bg-red-50';
      case 'info': return 'border-l-blue-500 bg-blue-50';
      case 'system': return 'border-l-gray-500 bg-gray-50';
      default: return 'border-l-gray-300 bg-white';
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'urgent': return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'info': return <Info className="w-4 h-4 text-blue-500" />;
      case 'system': return <Settings className="w-4 h-4 text-gray-500" />;
      default: return null;
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now - date) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <>
      {/* Enhanced Chat Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative bg-gradient-to-r from-[#487574] to-[#5a8a87] text-white p-4 rounded-full shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-110 group"
        >
          <MessageCircle className="w-6 h-6 group-hover:animate-pulse" />
          {unreadCount > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full min-w-6 h-6 flex items-center justify-center animate-bounce font-bold border-2 border-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-[#487574] to-[#5a8a87] opacity-0 group-hover:opacity-20 animate-ping"></div>
        </button>
      </div>

      {/* Enhanced Chat Window */}
      {isOpen && (
        <div className={`fixed z-50 transition-all duration-300 ease-in-out ${
          typeof window !== 'undefined' && window.innerWidth <= 768 
            ? 'bottom-0 left-0 right-0 h-full' 
            : 'bottom-24 right-6 w-96'
        } ${isMinimized ? 'h-16' : typeof window !== 'undefined' && window.innerWidth <= 768 ? 'h-full' : 'h-[32rem]'}`}>
          
          <div className="bg-white rounded-t-2xl md:rounded-2xl shadow-2xl border border-gray-200 h-full flex flex-col overflow-hidden">
            
            {/* Enhanced Header */}
            <div className="bg-gradient-to-r from-[#487574] to-[#5a8a87] text-white p-4 rounded-t-2xl md:rounded-t-2xl flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">VinicAI Support</h3>
                  <p className="text-xs text-white/80">Winery Operations Chat</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className="hover:bg-white/20 p-2 rounded-lg transition-colors"
                  title={soundEnabled ? 'Disable notifications' : 'Enable notifications'}
                >
                  {soundEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                </button>
                
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="hover:bg-white/20 p-2 rounded-lg transition-colors"
                    title="Mark all as read"
                  >
                    <CheckCheck className="w-4 h-4" />
                  </button>
                )}
                
                <button
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="hover:bg-white/20 p-2 rounded-lg transition-colors md:hidden"
                >
                  {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
                </button>
                
                <button
                  onClick={() => setIsOpen(false)}
                  className="hover:bg-white/20 p-2 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Enhanced Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.sender.id === (user?.id || 'current_user') ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-xs lg:max-w-sm ${
                        message.sender.id === (user?.id || 'current_user')
                          ? 'bg-gradient-to-r from-[#487574] to-[#5a8a87] text-white'
                          : `bg-white border-l-4 ${getCategoryColor(message.category)} shadow-sm`
                      } rounded-lg p-3`}>
                        
                        {message.sender.id !== (user?.id || 'current_user') && (
                          <div className="flex items-center gap-2 mb-2">
                            {getCategoryIcon(message.category)}
                            <span className="text-xs font-semibold text-gray-600">
                              {message.sender.name}
                            </span>
                          </div>
                        )}
                        
                        {message.image && (
                          <img src={message.image} alt="Shared" className="w-full rounded mb-2" />
                        )}
                        
                        <div className={`text-sm ${
                          message.sender.id === (user?.id || 'current_user') ? 'text-white' : 'text-gray-800'
                        }`}>
                          {message.content}
                        </div>
                        
                        <div className={`flex items-center justify-between mt-2 text-xs ${
                          message.sender.id === (user?.id || 'current_user') ? 'text-white/70' : 'text-gray-500'
                        }`}>
                          <span>{formatTime(message.timestamp)}</span>
                          {!message.isRead && message.sender.id !== (user?.id || 'current_user') && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {isTyping && (
                    <div className="flex justify-start">
                      <div className="bg-white rounded-lg p-3 shadow-sm border-l-4 border-l-gray-300">
                        <div className="flex items-center space-x-1">
                          <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                          </div>
                          <span className="text-xs text-gray-500 ml-2">VinicAI is typing...</span>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Actions for Winery Operations */}
                <div className="px-4 py-2 bg-white border-t border-gray-200">
                  <div className="flex gap-2 mb-3 overflow-x-auto">
                    {quickActions.map((action) => {
                      const Icon = action.icon;
                      return (
                        <button
                          key={action.id}
                          onClick={() => handleQuickAction(action)}
                          className={`flex items-center gap-1 px-3 py-1.5 ${action.color} text-white text-xs rounded-full transition-colors whitespace-nowrap`}
                        >
                          <Icon className="w-3 h-3" />
                          {action.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Image Preview */}
                {selectedImage && (
                  <div className="p-4 border-t bg-white">
                    <div className="relative inline-block">
                      <img src={selectedImage} alt="Preview" className="w-20 h-20 object-cover rounded" />
                      <button
                        onClick={() => setSelectedImage(null)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Enhanced Input */}
                <div className="p-4 bg-white border-t border-gray-200 rounded-b-2xl">
                  <div className="flex items-center space-x-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="hidden"
                      id="chat-image"
                    />
                    <label htmlFor="chat-image" className="cursor-pointer text-gray-500 hover:text-[#487574] transition-colors">
                      <Image className="w-5 h-5" />
                    </label>
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                      placeholder="Ask about winery operations, production, or quality..."
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-[#487574] focus:border-transparent"
                    />
                    <button
                      onClick={sendMessage}
                      disabled={!newMessage.trim() && !selectedImage}
                      className="bg-gradient-to-r from-[#487574] to-[#5a8a87] text-white p-2 rounded-full hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default ChatBox;