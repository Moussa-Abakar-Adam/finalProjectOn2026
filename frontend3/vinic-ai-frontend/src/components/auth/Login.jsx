import React, { useState } from 'react';
import { Eye, EyeOff, Wine, Sun, Lock, User, ArrowRight, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import Logo from '../common/Logo';

const Login = () => {
  const [credentials, setCredentials] = useState({ username: '', password: '', login_as_role: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState({ text: '', type: '' });
  const [showRoleSelection, setShowRoleSelection] = useState(false);
  const [errors, setErrors] = useState({});

  // XSS Prevention
  const sanitizeInput = (input) => {
    return input.replace(/<script[^>]*>.*?<\/script>/gi, '')
                .replace(/<[^>]*>/g, '')
                .replace(/javascript:/gi, '')
                .replace(/on\w+=/gi, '');
  };

  // Validation functions
  const validateUsername = (username) => {
    if (!username.trim()) return 'Username is required';
    if (username.length < 3) return 'Username must be at least 3 characters';
    if (username.length > 50) return 'Username must be less than 50 characters';
    return null;
  };

  const validatePassword = (password) => {
    if (!password) return 'Password is required';
    if (password.length < 6) return 'Password must be at least 6 characters';
    return null;
  };

  const validateEmail = (email) => {
    if (!email.trim()) return 'Email is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return 'Please enter a valid email address';
    return null;
  };

  const handleInputChange = (field, value) => {
    const sanitizedValue = field === 'login_as_role' ? value : sanitizeInput(value);
    setCredentials(prev => ({ ...prev, [field]: sanitizedValue }));
    
    // Real-time validation
    let error = null;
    if (field === 'username') error = validateUsername(sanitizedValue);
    if (field === 'password') error = validatePassword(sanitizedValue);
    
    setErrors(prev => ({ ...prev, [field]: error }));
  };

  const handleForgotEmailChange = (value) => {
    const sanitizedValue = sanitizeInput(value);
    setForgotEmail(sanitizedValue);
    
    const error = validateEmail(sanitizedValue);
    setErrors(prev => ({ ...prev, forgotEmail: error }));
  };
  
  const { login, requestPasswordReset } = useAuth();
  const navigate = useNavigate();
  const location = useLocation(); // Now properly defined

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate all fields
    const usernameError = validateUsername(credentials.username);
    const passwordError = validatePassword(credentials.password);
    
    const newErrors = {
      username: usernameError,
      password: passwordError
    };
    
    // Remove null errors
    Object.keys(newErrors).forEach(key => {
      if (newErrors[key] === null) delete newErrors[key];
    });
    
    setErrors(newErrors);
    
    if (Object.keys(newErrors).length > 0) {
      setError('Please fix the errors below');
      return;
    }
    
    setLoading(true);
    setError('');

    try {
      const result = await login(credentials);
      
      if (result.success) {
        // Route based on the effective role
        const effectiveRole = result.role || result.user?.role;
        const hasAdminAccess = result.has_any_admin_access;
        
        let dashboardPath = '/';
        if (effectiveRole === 'admin' && hasAdminAccess) {
          dashboardPath = '/admin-dashboard';
        } else {
          dashboardPath = '/dashboard';
        }
        
        // Show message if user tried to access admin but was redirected
        if (credentials.login_as_role === 'admin' && !hasAdminAccess) {
          alert('You do not have administrator privileges. You have been redirected to your role dashboard.');
        }
        
        const from = location.state?.from?.pathname || dashboardPath;
        navigate(from, { replace: true });
      } else {
        setError(result.error || 'Login failed. Please check your credentials.');
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const emailError = validateEmail(forgotEmail);
    
    if (emailError) {
      setForgotMessage({ text: emailError, type: 'error' });
      setErrors(prev => ({ ...prev, forgotEmail: emailError }));
      return;
    }

    setForgotLoading(true);
    setForgotMessage({ text: '', type: '' });

    try {
      const result = await requestPasswordReset(forgotEmail);
      
      if (result.success) {
        setForgotMessage({
          text: result.message || 'Password reset instructions have been sent to your email.',
          type: 'success'
        });
        setTimeout(() => {
          setShowForgotPassword(false);
          setForgotEmail('');
          setForgotMessage({ text: '', type: '' });
        }, 5000);
      } else {
        setForgotMessage({
          text: result.error || 'Failed to send reset email. Please try again.',
          type: 'error'
        });
      }
    } catch (err) {
      setForgotMessage({
        text: 'An unexpected error occurred. Please try again.',
        type: 'error'
      });
      console.error('Password reset error:', err);
    } finally {
      setForgotLoading(false);
    }
  };

  if (showForgotPassword) {
    return (
      <div className="min-h-screen flex">
        {/* Left Panel */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#D68474] via-[#C57363] to-[#B56353] p-12 flex-col justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-black/10 to-black/20"></div>
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full transform translate-x-1/2 -translate-y-1/2 backdrop-blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full transform -translate-x-1/2 translate-y-1/2 backdrop-blur-3xl"></div>
          
          <div className="relative z-10">
            <div className="flex items-center mb-12">
              <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-xl border border-white/30">
                <Wine className="w-8 h-8 text-white" />
              </div>
            </div>
            
            <div className="mb-12">
              <div className="flex items-center mb-6">
                <div className="w-16 h-1 bg-white/60 mr-4"></div>
                <Shield className="w-6 h-6 text-white/80" />
              </div>
              <h2 className="text-5xl font-bold text-white mb-6 leading-tight">
                Secure Account
                <br />
                <span className="text-white/80">Recovery</span>
              </h2>
              <p className="text-white/90 text-xl leading-relaxed max-w-md">
                Reset your password securely and get back to managing your winery operations
              </p>
            </div>

            <div className="flex items-center justify-center">
              <div className="w-20 h-20 bg-gradient-to-br from-yellow-200 to-yellow-400 rounded-full flex items-center justify-center">
                <Lock className="w-10 h-10 text-yellow-700" />
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - Forgot Password */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-10 bg-gradient-to-br from-gray-50 to-white">
          <div className="w-full max-w-lg">
            <div className="flex items-center justify-between mb-12">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gradient-to-br from-[#D68474] to-[#C57363] rounded-xl flex items-center justify-center mr-4">
                  <Wine className="w-7 h-7 text-white" />
                </div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-[#D68474] to-[#C57363] bg-clip-text text-transparent">
                  Vinic AI
                </h1>
              </div>
              <button 
                onClick={() => setShowForgotPassword(false)}
                className="text-lg text-gray-600 hover:text-[#D68474] font-medium transition-colors duration-200"
              >
                ← Back to Login
              </button>
            </div>

            <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-12">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Lock className="w-8 h-8 text-blue-600" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-3">Forgot Password?</h2>
                <p className="text-gray-600 text-lg">Enter your email address and we'll send you instructions to reset your password.</p>
              </div>
              
              {forgotMessage.text && (
                <div className={`mb-6 p-4 rounded-xl text-lg font-medium ${
                  forgotMessage.type === 'success' 
                    ? 'bg-green-50 border border-green-200 text-green-700' 
                    : 'bg-red-50 border border-red-200 text-red-700'
                }`}>
                  {forgotMessage.text}
                </div>
              )}

              <div className="space-y-8">
                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-3" htmlFor="email">Email Address</label>
                  <div className="relative">
                    <input
                      id="email"
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => handleForgotEmailChange(e.target.value)}
                      className={`w-full px-6 py-4 text-lg border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 pl-14 ${
                        errors.forgotEmail ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-200 focus:border-[#D68474] focus:ring-[#D68474]/20'
                      }`}
                      placeholder="Enter your email address"
                      required
                    />
                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-6 h-6 text-gray-400" />
                  </div>
                  {errors.forgotEmail && <p className="text-red-500 text-sm mt-1">{errors.forgotEmail}</p>}
                </div>

                <button
                  onClick={handleForgotPassword}
                  disabled={forgotLoading || errors.forgotEmail || !forgotEmail}
                  className="w-full text-xl bg-gradient-to-r from-[#D68474] to-[#C57363] text-white py-4 px-8 rounded-xl hover:from-[#C57363] hover:to-[#B56353] focus:outline-none focus:ring-4 focus:ring-[#D68474]/30 transition-all duration-300 font-semibold disabled:opacity-50 flex items-center justify-center shadow-lg"
                >
                  {forgotLoading ? (
                    <>
                      <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin mr-3"></div>
                      Sending Instructions...
                    </>
                  ) : (
                    <>
                      Send Reset Instructions
                      <ArrowRight className="w-6 h-6 ml-2" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#D68474] via-[#C57363] to-[#B56353] p-12 flex-col justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-black/10 to-black/20"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full transform translate-x-1/2 -translate-y-1/2 backdrop-blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full transform -translate-x-1/2 translate-y-1/2 backdrop-blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center mb-12">
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-xl border border-white/30">
              <Wine className="w-8 h-8 text-white" />
            </div>
          </div>
          
          <div className="mb-12">
            <div className="flex items-center mb-6">
              <div className="w-16 h-1 bg-white/60 mr-4"></div>
              <div className="text-white/80 text-lg">⚡</div>
            </div>
            <h2 className="text-5xl font-bold text-white mb-6 leading-tight">
              Great to have
              <br />
              <span className="text-white/80">you back!</span>
            </h2>
            <p className="text-white/90 text-xl leading-relaxed max-w-md">
              Smart winery management at your fingertips. Continue where you left off.
            </p>
          </div>

          <div className="flex items-center justify-center">
            <div className="w-20 h-20 bg-gradient-to-br from-yellow-200 to-yellow-400 rounded-full flex items-center justify-center animate-pulse">
              <Sun className="w-10 h-10 text-yellow-700" />
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-10 bg-gradient-to-br from-gray-50 to-white">
        <div className="w-full max-w-lg">
          <div className="flex items-center justify-between mb-12">
            <div className="flex items-center">
              <Logo className="h-16 w-auto mr-4" />
              <h1 className="text-4xl font-bold bg-gradient-to-r from-[#D68474] to-[#C57363] bg-clip-text text-transparent">
                Vinic AI
              </h1>
            </div>
            <div className="text-lg text-gray-600">
              No account? 
              <button 
                onClick={() => navigate('/signup')}
                className="text-[#D68474] hover:text-[#B56353] font-semibold ml-2 transition-colors duration-200 hover:underline"
              >
                Sign up
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Welcome Back</h2>
            <p className="text-gray-600 text-lg mb-10">Sign in to your account to continue</p>
            
            {error && (
              <div className="mb-8 p-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-xl text-lg font-medium">
                {error}
              </div>
            )}

            <div className="space-y-8">
              <div>
                <label className="block text-lg font-semibold text-gray-700 mb-3">Username</label>
                <div className="relative">
                  <input
                    type="text"
                    value={credentials.username}
                    onChange={(e) => handleInputChange('username', e.target.value)}
                    className={`w-full px-6 py-4 text-lg border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 pl-14 ${
                      errors.username ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-200 focus:border-[#D68474] focus:ring-[#D68474]/20'
                    }`}
                    placeholder="Enter your username"
                    required
                    maxLength="50"
                  />
                  <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-6 h-6 text-gray-400" />
                </div>
                {errors.username && <p className="text-red-500 text-sm mt-1">{errors.username}</p>}
              </div>

              <div>
                <label className="block text-lg font-semibold text-gray-700 mb-3">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={credentials.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    className={`w-full px-6 py-4 text-lg border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 pl-14 pr-14 ${
                      errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-200 focus:border-[#D68474] focus:ring-[#D68474]/20'
                    }`}
                    placeholder="Enter your password"
                    required
                  />
                  <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-6 h-6 text-gray-400" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                  >
                    {showPassword ? 
                      <EyeOff className="w-6 h-6" /> : 
                      <Eye className="w-6 h-6" />}
                  </button>
                </div>
                {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-5 h-5 text-[#D68474] border-2 border-gray-300 rounded focus:ring-[#D68474] focus:ring-2"
                    />
                    <span className="ml-3 text-lg text-gray-700 font-medium">Remember me</span>
                  </label>
                  <button 
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="text-lg text-[#D68474] hover:text-[#B56353] font-semibold transition-colors duration-200 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showRoleSelection}
                      onChange={(e) => setShowRoleSelection(e.target.checked)}
                      className="w-5 h-5 text-[#D68474] border-2 border-gray-300 rounded focus:ring-[#D68474] focus:ring-2"
                    />
                    <span className="ml-3 text-lg text-gray-700 font-medium">Login with specific role</span>
                  </label>
                  <Shield className="w-5 h-5 text-gray-400" />
                </div>

                {showRoleSelection && (
                  <div>
                    <label className="block text-lg font-semibold text-gray-700 mb-3">Login As</label>
                    <select
                      value={credentials.login_as_role}
                      onChange={(e) => setCredentials({...credentials, login_as_role: e.target.value})}
                      className="w-full px-4 py-3 text-lg border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#D68474] focus:ring-4 focus:ring-[#D68474]/20 transition-all duration-200"
                    >
                      <option value="">Default Role</option>
                      <option value="admin">Administrator</option>
                      <option value="retailer">Retailer/Distributor</option>
                      <option value="original">My Original Role</option>
                    </select>
                    <p className="text-sm text-gray-500 mt-2">
                      <strong>Administrator:</strong> For users with admin privileges<br/>
                      <strong>My Original Role:</strong> Use your base role dashboard<br/>
                      <strong>Default:</strong> Automatic role selection
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={handleSubmit}
                disabled={loading || errors.username || errors.password || !credentials.username || !credentials.password}
                className="w-full text-xl bg-gradient-to-r from-[#D68474] to-[#C57363] text-white py-4 px-8 rounded-xl hover:from-[#C57363] hover:to-[#B56353] focus:outline-none focus:ring-4 focus:ring-[#D68474]/30 transition-all duration-300 font-semibold disabled:opacity-50 flex items-center justify-center shadow-lg"
              >
                {loading ? (
                  <>
                    <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin mr-3"></div>
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="w-6 h-6 ml-2" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;