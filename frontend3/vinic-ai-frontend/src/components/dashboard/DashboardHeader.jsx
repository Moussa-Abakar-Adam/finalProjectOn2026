import React, { useState } from 'react';
import { Wine, LogOut, ChevronDown, User, Settings, Bell, Grape, Search, Globe, Zap, TrendingUp, Shield } from 'lucide-react';
import Logo from '../common/Logo';

const DashboardHeader = ({ 
  user, 
  notifications = 0, 
  onLogout = () => {}, 
  onProfileClick = () => {},
  onSettingsClick = () => {},
  onNotificationClick = () => {}
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogout = () => {
    setDropdownOpen(false);
    onLogout();
  };

  const handleProfileClick = () => {
    setDropdownOpen(false);
    onProfileClick();
  };

  const handleSettingsClick = () => {
    setDropdownOpen(false);
    onSettingsClick();
  };

  const handleNotificationClick = () => {
    onNotificationClick();
  };

  // Enhanced Wine Production Logo Component
  const WineProductionLogo = () => (
    <div className="relative group cursor-pointer">
      <div className="absolute inset-0 bg-gradient-to-br from-red-600/30 via-purple-600/20 to-red-800/30 rounded-3xl blur-2xl opacity-0 group-hover:opacity-100 transition-all duration-700 scale-110"></div>
      
      <div className="relative bg-gradient-to-br from-red-600 via-red-700 to-red-900 p-5 rounded-3xl shadow-2xl shadow-red-900/40 border border-red-500/30 group-hover:shadow-red-900/60 transition-all duration-500 group-hover:scale-105 overflow-hidden">
        
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.3) 1px, transparent 1px), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.2) 1px, transparent 1px)',
            backgroundSize: '20px 20px'
          }}></div>
        </div>

        <div className="relative w-12 h-12 transform group-hover:rotate-6 group-hover:scale-110 transition-all duration-500">
          <svg viewBox="0 0 120 120" className="w-full h-full">
            <defs>
              <linearGradient id="bottleGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95"/>
                <stop offset="30%" stopColor="#f1f5f9" stopOpacity="0.8"/>
                <stop offset="70%" stopColor="#e2e8f0" stopOpacity="0.7"/>
                <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0.8"/>
              </linearGradient>
              
              <linearGradient id="wineGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#dc2626" stopOpacity="0.9"/>
                <stop offset="50%" stopColor="#b91c1c" stopOpacity="0.8"/>
                <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0.9"/>
              </linearGradient>
              
              <linearGradient id="grapeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#16a34a"/>
                <stop offset="50%" stopColor="#15803d"/>
                <stop offset="100%" stopColor="#14532d"/>
              </linearGradient>

              <linearGradient id="leafGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#22c55e"/>
                <stop offset="100%" stopColor="#16a34a"/>
              </linearGradient>

              <radialGradient id="bubbleGradient" cx="30%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8"/>
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.2"/>
              </radialGradient>

              <filter id="dropShadow" x="-50%" y="-50%" width="200%" height="200%">
                <feDropShadow dx="1" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.3"/>
              </filter>
            </defs>

            <g filter="url(#dropShadow)">
              <rect x="52" y="15" width="16" height="25" fill="url(#bottleGradient)" rx="3"/>
              <rect x="49" y="10" width="22" height="12" fill="#d97706" rx="3"/>
              <rect x="51" y="12" width="18" height="8" fill="#f59e0b" rx="2"/>
              
              <path d="M45 40 Q45 35 50 35 L70 35 Q75 35 75 40 L75 85 Q75 95 65 95 L55 95 Q45 95 45 85 Z" 
                    fill="url(#bottleGradient)" stroke="#e5e7eb" strokeWidth="0.8"/>
              
              <path d="M48 45 Q48 42 51 42 L69 42 Q72 42 72 45 L72 85 Q72 90 67 90 L53 90 Q48 90 48 85 Z" 
                    fill="url(#wineGradient)"/>
              
              <rect x="50" y="55" width="20" height="25" fill="#ffffff" opacity="0.25" rx="3"/>
              <rect x="52" y="60" width="16" height="2" fill="#ffffff" opacity="0.4" rx="1"/>
              <rect x="54" y="65" width="12" height="1" fill="#ffffff" opacity="0.3" rx="0.5"/>
              <rect x="55" y="68" width="10" height="1" fill="#ffffff" opacity="0.3" rx="0.5"/>
              
              <path d="M50 40 Q50 37 52 37 L55 37 Q57 37 57 40 L57 85 Q57 88 55 88 L52 88 Q50 88 50 85 Z" 
                    fill="#ffffff" opacity="0.4"/>
              
              <circle cx="58" cy="75" r="1.5" fill="url(#bubbleGradient)" opacity="0.6"/>
              <circle cx="62" cy="70" r="1" fill="url(#bubbleGradient)" opacity="0.5"/>
              <circle cx="55" cy="80" r="1" fill="url(#bubbleGradient)" opacity="0.4"/>
            </g>

            <g transform="translate(85, 30)">
              <path d="M0 -5 Q-2 -12 0 -18 Q2 -15 0 -10" stroke="url(#leafGradient)" strokeWidth="2" fill="none"/>
              
              <circle cx="0" cy="0" r="4" fill="url(#grapeGradient)" filter="url(#dropShadow)"/>
              <circle cx="6" cy="3" r="3.5" fill="url(#grapeGradient)" filter="url(#dropShadow)"/>
              <circle cx="-6" cy="3" r="3.5" fill="url(#grapeGradient)" filter="url(#dropShadow)"/>
              <circle cx="3" cy="7" r="3.5" fill="url(#grapeGradient)" filter="url(#dropShadow)"/>
              <circle cx="-3" cy="7" r="3.5" fill="url(#grapeGradient)" filter="url(#dropShadow)"/>
              <circle cx="0" cy="11" r="3.5" fill="url(#grapeGradient)" filter="url(#dropShadow)"/>
              <circle cx="5" cy="11" r="3" fill="url(#grapeGradient)" filter="url(#dropShadow)"/>
              <circle cx="-5" cy="11" r="3" fill="url(#grapeGradient)" filter="url(#dropShadow)"/>
              <circle cx="2" cy="15" r="3" fill="url(#grapeGradient)" filter="url(#dropShadow)"/>
              <circle cx="-2" cy="15" r="3" fill="url(#grapeGradient)" filter="url(#dropShadow)"/>
              
              <circle cx="-1" cy="-1" r="1.5" fill="#ffffff" opacity="0.4"/>
              <circle cx="4" cy="1" r="1" fill="#ffffff" opacity="0.3"/>
              <circle cx="-4" cy="1" r="1" fill="#ffffff" opacity="0.3"/>
              
              <g transform="translate(-8, -12)">
                <path d="M0 0 Q-8 -4 -10 -8 Q-8 -12 -4 -10 Q0 -8 2 -4 Q0 -2 0 0" 
                      fill="url(#leafGradient)" opacity="0.8"/>
                <path d="M0 0 Q-2 -2 -3 -5 Q-1 -7 1 -6 Q2 -4 1 -2 Q0 -1 0 0" 
                      fill="#ffffff" opacity="0.2"/>
              </g>
              
              <g transform="translate(8, -8)">
                <path d="M0 0 Q8 -2 10 -6 Q8 -10 4 -8 Q0 -6 -2 -2 Q0 0 0 0" 
                      fill="url(#leafGradient)" opacity="0.7"/>
              </g>
            </g>

            <g transform="translate(25, 75)" opacity="0.6">
              <circle cx="0" cy="0" r="8" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1"/>
              <circle cx="0" cy="0" r="4" fill="#e2e8f0"/>
              
              <g>
                <rect x="-1" y="-10" width="2" height="4" fill="#94a3b8"/>
                <rect x="-10" y="-1" width="4" height="2" fill="#94a3b8"/>
                <rect x="6" y="-1" width="4" height="2" fill="#94a3b8"/>
                <rect x="-1" y="6" width="2" height="4" fill="#94a3b8"/>
              </g>
            </g>

            <g transform="translate(30, 25)" opacity="0.4">
              <circle cx="0" cy="0" r="2" fill="#10b981"/>
              <circle cx="8" cy="0" r="1.5" fill="#10b981"/>
              <circle cx="4" cy="6" r="1.5" fill="#10b981"/>
              <line x1="2" y1="0" x2="6.5" y2="0" stroke="#10b981" strokeWidth="1"/>
              <line x1="4" y1="1.5" x2="4" y2="4.5" stroke="#10b981" strokeWidth="1"/>
            </g>

            <g className="animate-pulse" style={{animationDuration: '3s'}}>
              <circle cx="20" cy="35" r="1.5" fill="#fbbf24" opacity="0.8"/>
              <circle cx="100" cy="55" r="1" fill="#fbbf24" opacity="0.6"/>
              <circle cx="30" cy="100" r="1.2" fill="#fbbf24" opacity="0.7"/>
              <circle cx="90" cy="20" r="0.8" fill="#fbbf24" opacity="0.5"/>
            </g>

            <g transform="translate(95, 85)">
              <circle cx="0" cy="0" r="12" fill="#f59e0b" stroke="#d97706" strokeWidth="1.5"/>
              <text x="0" y="1" textAnchor="middle" className="fill-white text-xs font-bold">AI</text>
            </g>
          </svg>
        </div>
        
        <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full shadow-xl animate-bounce" style={{animationDuration: '2s'}}></div>
        <div className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-gradient-to-br from-emerald-400 to-green-500 rounded-full opacity-80 animate-pulse"></div>
        <div className="absolute top-1 right-6 w-2 h-2 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-full opacity-60"></div>
      </div>
    </div>
  );

  // Loading state if no user data
  if (!user) {
    return (
      <header className="relative bg-gradient-to-br from-white via-slate-50/80 to-white backdrop-blur-2xl border-b border-slate-200/40 shadow-2xl shadow-slate-900/5">
        <div className="relative z-10 px-8 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-br from-slate-200 to-slate-300 rounded-3xl animate-pulse"></div>
              <div className="space-y-2">
                <div className="w-36 h-7 bg-slate-200 rounded-lg animate-pulse"></div>
                <div className="w-24 h-3 bg-slate-200 rounded animate-pulse"></div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-slate-200 rounded-2xl animate-pulse"></div>
              <div className="w-20 h-10 bg-slate-200 rounded-xl animate-pulse"></div>
            </div>
          </div>
        </div>
      </header>
    );
  }

  const getRoleColor = (role) => {
    const colors = {
      'viewer': 'bg-gradient-to-r from-sky-50 to-blue-100 text-sky-800 border-sky-200/60 shadow-sky-100/50',
      'production': 'bg-gradient-to-r from-emerald-50 to-green-100 text-emerald-800 border-emerald-200/60 shadow-emerald-100/50',
      'inventory': 'bg-gradient-to-r from-violet-50 to-purple-100 text-violet-800 border-violet-200/60 shadow-violet-100/50',
      'analytics': 'bg-gradient-to-r from-amber-50 to-orange-100 text-amber-800 border-amber-200/60 shadow-amber-100/50'
    };
    const roleKey = role?.toLowerCase().split(' ')[0] || 'viewer';
    return colors[roleKey] || colors.viewer;
  };

  const getInitials = (firstName, lastName) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  return (
    <header className="relative bg-gradient-to-br from-[#487574] via-[#5a8a87] to-[#487574] backdrop-blur-2xl border-b border-slate-700/50 shadow-2xl">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-8 -left-8 w-40 h-40 bg-gradient-to-br from-red-500/20 via-purple-500/15 to-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -top-4 -right-12 w-48 h-48 bg-gradient-to-br from-amber-400/15 via-red-400/10 to-pink-400/10 rounded-full blur-3xl" style={{animationDelay: '2s'}}></div>
        
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'linear-gradient(90deg, #ffffff 1px, transparent 1px), linear-gradient(180deg, #ffffff 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }}></div>
        
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#487574]/50 to-transparent"></div>
      </div>

      <div className="relative z-10 px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center group cursor-pointer">
            <div className="mr-6">
              <Logo className="h-16 w-auto" />
            </div>
            
            <div className="flex items-center">
              <div>
                <h1 className="text-4xl font-black bg-gradient-to-r from-white via-red-200 to-amber-200 bg-clip-text text-transparent tracking-tight leading-none">
                  Vinic AI
                </h1>
                <div className="flex items-center space-x-4 mt-2">
                  <div className="flex items-center space-x-1">
                    <div className="h-1 w-8 bg-gradient-to-r from-red-500 to-red-400 rounded-full shadow-lg"></div>
                    <div className="h-1 w-6 bg-gradient-to-r from-red-400 to-amber-400 rounded-full shadow-md"></div>
                    <div className="h-1 w-4 bg-gradient-to-r from-amber-400 to-yellow-400 rounded-full shadow-sm"></div>
                  </div>
                  <span className="text-sm text-slate-300 font-semibold tracking-wider uppercase flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" />
                    Wine Production Intelligence
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-white font-medium">Admin</span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>



        <div className="absolute bottom-0 left-0 right-0">
          <div className="h-px bg-gradient-to-r from-transparent via-red-400/60 to-transparent"></div>
          <div className="h-px bg-gradient-to-r from-transparent via-amber-400/40 to-transparent translate-y-0.5"></div>
          <div className="h-0.5 bg-gradient-to-r from-red-500/30 via-amber-500/20 to-red-500/30 translate-y-1 blur-sm"></div>
        </div>
      </div>
      

    </header>
  );
};

export default DashboardHeader;