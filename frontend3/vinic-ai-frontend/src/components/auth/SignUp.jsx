import React, { useState } from 'react';
import { Eye, EyeOff, Wine, Sun, User, Mail, Phone, Shield, ArrowRight, CheckCircle, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Logo from '../common/Logo';
const SignUp = () => { // Removed the onSwitchToLogin prop
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirm_password: '',
    first_name: '',
    last_name: '',
    phone: '',
    role: 'viewer'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [currentStep, setCurrentStep] = useState(1);

  // XSS Prevention
  const sanitizeInput = (input) => {
    return input.replace(/<script[^>]*>.*?<\/script>/gi, '')
                .replace(/<[^>]*>/g, '')
                .replace(/javascript:/gi, '')
                .replace(/on\w+=/gi, '');
  };

  // Validation functions
  const validateName = (name, fieldName) => {
    if (!name.trim()) return `${fieldName} is required`;
    if (name.length < 2) return `${fieldName} must be at least 2 characters`;
    if (name.length > 50) return `${fieldName} must be less than 50 characters`;
    if (!/^[a-zA-Z\s]+$/.test(name)) return `${fieldName} can only contain letters and spaces`;
    return null;
  };

  const validateEmail = (email) => {
    if (!email.trim()) return 'Email is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return 'Please enter a valid email address';
    return null;
  };

  const validatePhone = (phone) => {
    if (!phone.trim()) return 'Phone number is required';
    const phoneRegex = /^[\+]?[1-9][\d\s\-\(\)]{8,15}$/;
    if (!phoneRegex.test(phone.replace(/\s/g, ''))) return 'Please enter a valid phone number';
    return null;
  };

  const validateUsername = (username) => {
    if (!username.trim()) return 'Username is required';
    if (username.length < 3) return 'Username must be at least 3 characters';
    if (username.length > 30) return 'Username must be less than 30 characters';
    if (!/^[a-zA-Z0-9_]+$/.test(username)) return 'Username can only contain letters, numbers, and underscores';
    return null;
  };

  const validatePassword = (password) => {
    if (!password) return 'Password is required';
    if (password.length < 8) return 'Password must be at least 8 characters';
    if (!/(?=.*[a-z])/.test(password)) return 'Password must contain at least one lowercase letter';
    if (!/(?=.*[A-Z])/.test(password)) return 'Password must contain at least one uppercase letter';
    if (!/(?=.*\d)/.test(password)) return 'Password must contain at least one number';
    if (!/(?=.*[!@#$%^&*])/.test(password)) return 'Password must contain at least one special character (!@#$%^&*)';
    return null;
  };

  const validateConfirmPassword = (confirmPassword, password) => {
    if (!confirmPassword) return 'Please confirm your password';
    if (confirmPassword !== password) return 'Passwords do not match';
    return null;
  };

  const validateField = (name, value) => {
    switch (name) {
      case 'first_name':
        return validateName(value, 'First name');
      case 'last_name':
        return validateName(value, 'Last name');
      case 'email':
        return validateEmail(value);
      case 'phone':
        return validatePhone(value);
      case 'username':
        return validateUsername(value);
      case 'password':
        return validatePassword(value);
      case 'confirm_password':
        return validateConfirmPassword(value, formData.password);
      default:
        return null;
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const sanitizedValue = ['first_name', 'last_name', 'email', 'username'].includes(name) 
      ? sanitizeInput(value) 
      : value;
    
    setFormData(prev => ({ ...prev, [name]: sanitizedValue }));
    
    // Real-time validation
    const error = validateField(name, sanitizedValue);
    setErrors(prev => ({ ...prev, [name]: error }));
    
    // Special case for confirm_password when password changes
    if (name === 'password' && formData.confirm_password) {
      const confirmError = validateConfirmPassword(formData.confirm_password, sanitizedValue);
      setErrors(prev => ({ ...prev, confirm_password: confirmError }));
    }
  };

  const validateStep = (step) => {
    const newErrors = {};
    
    if (step === 1) {
      newErrors.first_name = validateField('first_name', formData.first_name);
      newErrors.last_name = validateField('last_name', formData.last_name);
      newErrors.email = validateField('email', formData.email);
      newErrors.phone = validateField('phone', formData.phone);
    } else {
      newErrors.username = validateField('username', formData.username);
      newErrors.password = validateField('password', formData.password);
      newErrors.confirm_password = validateField('confirm_password', formData.confirm_password);
    }
    
    // Remove null errors
    Object.keys(newErrors).forEach(key => {
      if (newErrors[key] === null) delete newErrors[key];
    });
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const { signup } = useAuth();
  const navigate = useNavigate(); // Use the hook
  const handleSubmit = async () => {
    setLoading(true);
    setErrors({});
    setMessage('');
    const result = await signup(formData);
    
    if (result.success) {
      setMessage(result.message);
      setFormData({
        username: '',
        email: '',
        password: '',
        confirm_password: '',
        first_name: '',
        last_name: '',
        phone: '',
        role: 'viewer'
      });
      setCurrentStep(1);
    } else {
      setErrors(result.error);
    }
    setLoading(false);
  };
  const handleNext = () => {
    if (currentStep === 1) {
      if (validateStep(1)) {
        setCurrentStep(2);
      }
    } else {
      if (validateStep(2)) {
        handleSubmit();
      }
    }
  };
  const isStep1Valid = formData.first_name && formData.last_name && formData.email && formData.phone && 
    !errors.first_name && !errors.last_name && !errors.email && !errors.phone;
  const isStep2Valid = formData.username && formData.password && formData.confirm_password && 
    !errors.username && !errors.password && !errors.confirm_password;
  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#8B5A5A] via-[#A0645A] to-[#B76E5A] p-12 flex-col justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-black/10 to-black/20"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full transform translate-x-1/2 -translate-y-1/2 backdrop-blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full transform -translate-x-1/2 translate-y-1/2 backdrop-blur-3xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center mb-12">
            <Logo className="h-16 w-auto mr-4" />
            <h1 className="text-3xl font-bold text-white">Vinic AI</h1>
          </div>
          
          <div className="mb-12">
            <div className="flex items-center mb-6">
              <div className="w-16 h-1 bg-white/60 mr-4"></div>
              <div className="text-white/80 text-lg">&lt;/&gt;</div>
            </div>
            <h2 className="text-5xl font-bold text-white mb-6 leading-tight italic">
              Welcome to
              <br />
              <span className="text-white/90">Vinic AI</span>
            </h2>
            <p className="text-white/90 text-xl leading-relaxed max-w-md">
              Join the future of smart winery management. Streamline operations, optimize production, and maximize your harvest potential.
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
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-gradient-to-br from-gray-50 to-white">
        <div className="w-full max-w-lg">
          <div className="lg:hidden flex items-center justify-center mb-8">
            <Logo className="h-14 w-auto mr-3" />
            <h1 className="text-3xl font-bold bg-gradient-to-r from-[#8B5A5A] to-[#A0645A] bg-clip-text text-transparent">Vinic AI</h1>
          </div>
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-10">
            {/* Progress Steps */}
            <div className="flex items-center justify-center mb-8">
              <div className="flex items-center space-x-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                  currentStep >= 1 ? 'bg-[#8B5A5A] text-white' : 'bg-gray-200 text-gray-500'
                }`}>
                  {currentStep > 1 ? <CheckCircle className="w-5 h-5" /> : '1'}
                </div>
                <div className={`w-16 h-1 ${currentStep >= 2 ? 'bg-[#8B5A5A]' : 'bg-gray-200'}`}></div>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                  currentStep >= 2 ? 'bg-[#8B5A5A] text-white' : 'bg-gray-200 text-gray-500'
                }`}>
                  2
                </div>
              </div>
            </div>
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Create Your Account</h2>
              <p className="text-gray-600 text-lg">
                {currentStep === 1 ? 'Personal Information' : 'Account Credentials'}
              </p>
            </div>
            
            {message && (
              <div className="mb-6 p-4 bg-green-50 border-2 border-green-200 text-green-700 rounded-xl text-lg font-medium">
                {message}
              </div>
            )}
            {currentStep === 1 ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-lg font-semibold text-gray-700 mb-2">First Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        name="first_name"
                        value={formData.first_name}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-3 text-lg border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 pl-12 ${
                          errors.first_name ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-200 focus:border-[#8B5A5A] focus:ring-[#8B5A5A]/20'
                        }`}
                        placeholder="John"
                        maxLength="50"
                      />
                      <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    </div>
                    {errors.first_name && <p className="text-red-500 text-sm mt-1">{errors.first_name}</p>}
                  </div>
                  <div>
                    <label className="block text-lg font-semibold text-gray-700 mb-2">Last Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        name="last_name"
                        value={formData.last_name}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-3 text-lg border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 pl-12 ${
                          errors.last_name ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-200 focus:border-[#8B5A5A] focus:ring-[#8B5A5A]/20'
                        }`}
                        placeholder="Doe"
                        maxLength="50"
                      />
                      <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    </div>
                    {errors.last_name && <p className="text-red-500 text-sm mt-1">{errors.last_name}</p>}
                  </div>
                </div>
                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-2">Email Address</label>
                  <div className="relative">
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3 text-lg border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 pl-12 ${
                        errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-200 focus:border-[#8B5A5A] focus:ring-[#8B5A5A]/20'
                      }`}
                      placeholder="john.doe@example.com"
                    />
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  </div>
                  {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
                </div>
                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-2">Phone Number</label>
                  <div className="relative">
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3 text-lg border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 pl-12 ${
                        errors.phone ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-200 focus:border-[#8B5A5A] focus:ring-[#8B5A5A]/20'
                      }`}
                      placeholder="+1 (555) 123-4567"
                    />
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  </div>
                  {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
                </div>
                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-2">Role</label>
                  <div className="relative">
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({...formData, role: e.target.value})}
                      className="w-full px-4 py-3 text-lg border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#8B5A5A] focus:ring-4 focus:ring-[#8B5A5A]/20 transition-all duration-200 pl-12 bg-white"
                    >
                      <option value="viewer">Viewer</option>
                      <option value="production">Production Manager</option>
                      <option value="inventory">Inventory Manager</option>
                      <option value="analytics">Analytics Manager</option>
                      <option value="retailer">Retailer/Distributor</option>
                      <option value="customer">Customer</option>
                    </select>
                    <UserCheck className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-2">Username</label>
                  <div className="relative">
                    <input
                      type="text"
                      name="username"
                      value={formData.username}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3 text-lg border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 pl-12 ${
                        errors.username ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-200 focus:border-[#8B5A5A] focus:ring-[#8B5A5A]/20'
                      }`}
                      placeholder="Choose a username"
                      maxLength="30"
                    />
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  </div>
                  {errors.username && <p className="text-red-500 text-sm mt-1">{errors.username}</p>}
                </div>
                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-2">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3 text-lg border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 pl-12 pr-12 ${
                        errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-200 focus:border-[#8B5A5A] focus:ring-[#8B5A5A]/20'
                      }`}
                      placeholder="Create a secure password"
                    />
                    <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
                </div>
                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-2">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      name="confirm_password"
                      value={formData.confirm_password}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3 text-lg border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 pl-12 pr-12 ${
                        errors.confirm_password ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-200 focus:border-[#8B5A5A] focus:ring-[#8B5A5A]/20'
                      }`}
                      placeholder="Confirm your password"
                    />
                    <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  {errors.confirm_password && <p className="text-red-500 text-sm mt-1">{errors.confirm_password}</p>}
                </div>
              </div>
            )}
            <div className="mt-8 space-y-4">
              <button
                onClick={handleNext}
                disabled={loading || (currentStep === 1 ? !isStep1Valid : !isStep2Valid)}
                className="w-full text-xl bg-gradient-to-r from-[#8B5A5A] to-[#A0645A] text-white py-4 px-8 rounded-xl hover:from-[#A0645A] hover:to-[#B76E5A] focus:outline-none focus:ring-4 focus:ring-[#8B5A5A]/30 transition-all duration-300 font-semibold disabled:opacity-50 flex items-center justify-center shadow-lg"
              >
                {loading ? (
                  <>
                    <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin mr-3"></div>
                    Creating Account...
                  </>
                ) : (
                  <>
                    {currentStep === 1 ? 'Continue' : 'Create Account'}
                    <ArrowRight className="w-6 h-6 ml-2" />
                  </>
                )}
              </button>
              {currentStep === 2 && (
                <button
                  onClick={() => setCurrentStep(1)}
                  className="w-full text-lg text-gray-600 hover:text-[#8B5A5A] font-semibold transition-colors duration-200"
                >
                  ← Back to Personal Information
                </button>
              )}
            </div>
            <div className="mt-8 text-center">
              <span className="text-lg text-gray-600">Already have an account? </span>
              <button 
                onClick={() => navigate('/login')} // Use navigate here
                className="text-lg text-[#8B5A5A] hover:text-[#A0645A] font-semibold transition-colors duration-200 hover:underline"
              >
                Sign in
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default SignUp;