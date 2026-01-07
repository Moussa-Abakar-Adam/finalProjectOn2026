import React, { useEffect, useState } from 'react';
import { MessageCircle, Bell, MessageSquare } from 'lucide-react';
import { useChat } from '../../hooks/useChat';
import { apiCall } from '../../utils/api';

const ChatButton = ({ onOpenChat }) => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Use notification sound hook
  useNotificationSound(unreadCount);

  const fetchUnreadCount = async () => {
    try {
      const data = await apiCall('/chat/messages/unread_count/');
      const newCount = data.unread_count || 0;
      setUnreadCount(newCount);
      return newCount;
    } catch (error) {
      console.error('Error fetching unread count:', error);
      return 0;
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 3000); // Check every 3 seconds
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (unreadCount > 0) {
      setIsAnimating(true);
      const timer = setTimeout(() => setIsAnimating(false), 1500);
      return () => clearTimeout(timer);
    }
  }, [unreadCount]);

  const handleOpenChat = () => {
    onOpenChat();
    // Reset unread count when opening chat
    setTimeout(() => {
      fetchUnreadCount();
    }, 1000);
  };

  return (
    <div className="p-4 border-t border-white/30">
      <button
        onClick={handleOpenChat}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`relative w-full flex items-center justify-center gap-3 px-6 py-4 rounded-2xl transition-all duration-300 transform hover:scale-105 shadow-xl backdrop-blur-sm ${
          unreadCount > 0 
            ? 'bg-gradient-to-r from-blue-500 via-purple-500 to-blue-600 text-white hover:from-blue-600 hover:via-purple-600 hover:to-blue-700 shadow-blue-500/25' 
            : 'bg-white/95 hover:bg-white text-gray-800 shadow-gray-200/50'
        } ${isAnimating ? 'animate-bounce' : ''} ${isHovered ? 'shadow-2xl' : ''} border border-white/20`}
      >
        <div className="relative">
          <div className={`p-2 rounded-full transition-all duration-200 ${
            unreadCount > 0 ? 'bg-white/20' : 'bg-blue-50'
          }`}>
            <MessageSquare className={`w-5 h-5 ${unreadCount > 0 ? 'text-white' : 'text-blue-600'}`} />
          </div>
          {unreadCount > 0 && (
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center animate-pulse">
              <Bell className="w-2.5 h-2.5 text-yellow-800" />
            </div>
          )}
        </div>
        <div className="flex flex-col items-start">
          <span className={`font-semibold text-sm ${unreadCount > 0 ? 'text-white' : 'text-gray-800'}`}>
            Messages
          </span>
          {unreadCount > 0 && (
            <span className="text-xs text-white/80">
              {unreadCount} new message{unreadCount > 1 ? 's' : ''}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <div className="absolute -top-2 -right-2 bg-gradient-to-r from-red-500 to-red-600 text-white text-xs rounded-full min-w-7 h-7 flex items-center justify-center animate-pulse shadow-lg border-2 border-white font-bold">
            {unreadCount > 99 ? '99+' : unreadCount}
          </div>
        )}
        
        {/* Enhanced glow effect for unread messages */}
        {unreadCount > 0 && (
          <>
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-blue-400/20 to-purple-400/20 animate-pulse"></div>
            <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-blue-500/10 to-purple-500/10 blur-sm animate-pulse"></div>
          </>
        )}
        
        {/* Hover effect */}
        {isHovered && (
          <div className="absolute inset-0 rounded-2xl bg-white/10 animate-pulse"></div>
        )}
      </button>
    </div>
  );
};

// Enhanced notification sound effect
const playNotificationSound = () => {
  try {
    // Create a more pleasant notification sound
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
    // Fallback to simple audio if Web Audio API is not available
    try {
      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT');
      audio.volume = 0.1;
      audio.play().catch(() => {});
    } catch (fallbackError) {
      // Ignore audio errors completely
    }
  }
};

// Call notification sound when unread count increases
let previousUnreadCount = 0;
export const useNotificationSound = (unreadCount) => {
  useEffect(() => {
    if (unreadCount > previousUnreadCount && previousUnreadCount >= 0) {
      playNotificationSound();
    }
    previousUnreadCount = unreadCount;
  }, [unreadCount]);
};

export default ChatButton;

// Add custom CSS for enhanced animations
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes messageGlow {
      0%, 100% { box-shadow: 0 0 20px rgba(59, 130, 246, 0.3); }
      50% { box-shadow: 0 0 30px rgba(59, 130, 246, 0.5); }
    }
    
    .message-glow {
      animation: messageGlow 2s ease-in-out infinite;
    }
  `;
  document.head.appendChild(style);
}