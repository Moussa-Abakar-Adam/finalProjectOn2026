import React, { useState, useEffect } from 'react';
import { Wine, Plus, Minus, Edit, Trash2, Clock, User, Mail, MapPin, Zap, ShoppingCart, Package, Truck, Phone, CheckCircle2, BarChart3, Download, Calendar } from 'lucide-react';
import ErrorDisplay from '../../common/ErrorDisplay';
import { OrderDeliveryAPI } from '../../../api/api';
import { generateOrderReport } from '../../../utils/pdfReports';

const OrderForm = ({ wineProducts, onOrderPlaced, formatCurrency }) => {
  const [orders, setOrders] = useState([]);
  const [formData, setFormData] = useState({
    product: '',
    quantity: 1,
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    country: '',
    city: '',
    district: '',
    street_address: ''
  });
  
  const [availableCities, setAvailableCities] = useState([]);
  const [availableDistricts, setAvailableDistricts] = useState([]);
  
  const eacLocations = {
    'Rwanda': {
      'Kigali': ['Gasabo', 'Kicukiro', 'Nyarugenge'],
      'Eastern': ['Rwamagana', 'Nyagatare', 'Gatsibo', 'Kayonza', 'Kirehe', 'Ngoma', 'Bugesera'],
      'Northern': ['Musanze', 'Gicumbi', 'Rulindo', 'Gakenke', 'Burera'],
      'Southern': ['Huye', 'Nyanza', 'Muhanga', 'Ruhango', 'Nyamagabe', 'Gisagara', 'Nyaruguru', 'Kamonyi'],
      'Western': ['Rubavu', 'Nyabihu', 'Ngororero', 'Rusizi', 'Nyamasheke', 'Rutsiro', 'Karongi']
    },
    'Uganda': {
      'Central': ['Kampala', 'Wakiso', 'Mpigi', 'Mukono', 'Luwero'],
      'Eastern': ['Mbale', 'Soroti', 'Tororo', 'Busia', 'Iganga', 'Jinja'],
      'Northern': ['Gulu', 'Kitgum', 'Lira', 'Apac', 'Arua'],
      'Western': ['Mbarara', 'Bushenyi', 'Ntungamo', 'Kabale', 'Kisoro']
    },
    'Kenya': {
      'Nairobi': ['Nairobi Central', 'Westlands', 'Kasarani', 'Embakasi'],
      'Central': ['Nyeri', 'Kirinyaga', 'Murang\'a', 'Kiambu'],
      'Coast': ['Mombasa', 'Kwale', 'Kilifi', 'Lamu'],
      'Eastern': ['Machakos', 'Kitui', 'Makueni', 'Embu', 'Meru'],
      'Western': ['Kakamega', 'Vihiga', 'Bungoma', 'Busia']
    },
    'Tanzania': {
      'Dar es Salaam': ['Kinondoni', 'Ilala', 'Temeke'],
      'Arusha': ['Arusha City', 'Arusha Rural', 'Karatu'],
      'Kilimanjaro': ['Moshi Municipal', 'Moshi Rural', 'Hai'],
      'Mwanza': ['Nyamagana', 'Ilemela', 'Sengerema']
    },
    'Burundi': {
      'Bujumbura': ['Bujumbura Mairie', 'Bujumbura Rural'],
      'Gitega': ['Gitega', 'Gishubi', 'Itaba'],
      'Ngozi': ['Ngozi', 'Busiga', 'Kiremba']
    }
  };
  const [fieldErrors, setFieldErrors] = useState({});
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [routeRecommendations, setRouteRecommendations] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [loadingRoutes, setLoadingRoutes] = useState(false);
  const [showRoutes, setShowRoutes] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedReportType, setSelectedReportType] = useState('summary');
  const [reportDateRange, setReportDateRange] = useState('month');
  const [validationErrors, setValidationErrors] = useState([]);
  const [showErrorModal, setShowErrorModal] = useState(false);

  const handleGenerateReport = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:8000/api/auth/user/', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const currentUser = response.ok ? await response.json() : null;
      const userName = currentUser?.first_name || currentUser?.username || 'Current User';
      generateOrderReport(orders, { username: userName }, reportDateRange, selectedReportType);
    } catch (error) {
      generateOrderReport(orders, { username: 'Current User' }, reportDateRange, selectedReportType);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    if (formData.product) {
      const product = wineProducts.find(p => p.id === parseInt(formData.product));
      setSelectedProduct(product);
    } else {
      setSelectedProduct(null);
    }
  }, [formData.product, wineProducts]);

  const loadOrders = async () => {
    try {
      const ordersData = await OrderDeliveryAPI.getOrders();
      setOrders(ordersData.results || ordersData);
    } catch (error) {
      console.error('Error loading orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const validateField = (name, value) => {
    const errors = { ...fieldErrors };
    
    switch (name) {
      case 'customer_name':
        if (!value.trim()) {
          errors.customer_name = 'Customer name is required';
        } else if (value.length < 2) {
          errors.customer_name = 'Name must be at least 2 characters';
        } else if (value.length > 100) {
          errors.customer_name = 'Name must be less than 100 characters';
        } else if (!/^[a-zA-Z\s]+$/.test(value)) {
          errors.customer_name = 'Name can only contain letters and spaces';
        } else {
          delete errors.customer_name;
        }
        break;
      case 'customer_email':
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        const fakeEmailPatterns = [
          /test@test\.com/i, /fake@fake\.com/i, /example@example\.com/i,
          /admin@admin\.com/i, /user@user\.com/i, /temp@temp\.com/i
        ];
        if (!value.trim()) {
          errors.customer_email = 'Email is required';
        } else if (!emailRegex.test(value)) {
          errors.customer_email = 'Please enter a valid email address (example@domain.com)';
        } else if (fakeEmailPatterns.some(pattern => pattern.test(value))) {
          errors.customer_email = 'Please provide a real email address';
        } else {
          delete errors.customer_email;
        }
        break;
      case 'customer_phone':
        const phoneRegex = /^\+(?:250|256|254|255|257|211|243|252)\s?[0-9]{8,9}$/;
        if (!value.trim()) {
          errors.customer_phone = 'Phone number is required';
        } else if (!phoneRegex.test(value.replace(/\s/g, ''))) {
          errors.customer_phone = 'Valid EAC phone required (e.g., +250 788 123 456)';
        } else {
          delete errors.customer_phone;
        }
        break;
      case 'country':
        if (!value.trim()) {
          errors.country = 'Country is required';
        } else {
          delete errors.country;
        }
        break;
      case 'city':
        if (!value.trim()) {
          errors.city = 'Province/Region is required';
        } else {
          delete errors.city;
        }
        break;
      case 'district':
        if (!value.trim()) {
          errors.district = 'City/District is required';
        } else {
          delete errors.district;
        }
        break;
      case 'street_address':
        if (!value.trim()) {
          errors.street_address = 'Street address is required';
        } else if (value.length < 5) {
          errors.street_address = 'Address must be at least 5 characters';
        } else {
          delete errors.street_address;
        }
        break;
      case 'quantity':
        const qty = parseInt(value);
        if (!value || qty < 1) {
          errors.quantity = 'Quantity must be at least 1';
        } else if (qty > 1000) {
          errors.quantity = 'Quantity cannot exceed 1000';
        } else {
          delete errors.quantity;
        }
        break;
    }
    
    setFieldErrors(errors);
    const isValid = !errors[name];
    console.log(`Validation for ${name}: ${value} -> ${isValid ? 'VALID' : 'INVALID'}`, errors[name] || 'No error');
    return isValid;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const sanitizedValue = value.replace(/<script[^>]*>.*?<\/script>/gi, '');
    
    if (name === 'country') {
      setAvailableCities(Object.keys(eacLocations[value] || {}));
      setAvailableDistricts([]);
      setFormData({ ...formData, country: sanitizedValue, city: '', district: '' });
    } else if (name === 'city') {
      setAvailableDistricts(eacLocations[formData.country]?.[value] || []);
      setFormData({ ...formData, city: sanitizedValue, district: '' });
    } else {
      setFormData({ ...formData, [name]: sanitizedValue });
    }
    
    validateField(name, sanitizedValue);
  };

  const handleQuantityChange = (amount) => {
    const newQuantity = Math.max(1, formData.quantity + amount);
    setFormData({
      ...formData,
      quantity: newQuantity
    });
  };

  const getRouteRecommendations = async () => {
    if (!formData.country || !formData.city || !formData.district) {
      alert('Please complete the delivery address first');
      return;
    }
    
    setLoadingRoutes(true);
    try {
      console.log('Route request:', { country: formData.country, city: formData.city, district: formData.district });
      
      // Import and use ML model
      const { routeTrainingData, RoutePredictor } = await import('../../../data/routeTrainingData');
      const predictor = new RoutePredictor(routeTrainingData);
      
      // Get AI predictions based on training data
      const predictions = predictor.predict(formData.country, formData.city, formData.district);
      
      console.log('Route predictions:', predictions);
      
      if (!predictions || !predictions.routes || predictions.routes.length === 0) {
        throw new Error('No route predictions generated');
      }
      
      setRouteRecommendations(predictions);
      setSelectedRoute(predictions.recommended_route);
      setShowRoutes(true);
    } catch (error) {
      console.error('Error getting route recommendations:', error);
      alert(`Failed to get route recommendations: ${error.message}`);
    } finally {
      setLoadingRoutes(false);
    }
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      await fetch(`http://localhost:8000/api/inventory/orders/${orderId}/update_status/`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });
      loadOrders();
      alert(`Order status updated to ${newStatus}`);
    } catch (error) {
      console.error('Error updating order status:', error);
      alert('Failed to update order status');
    }
  };

  const cancelOrder = async (orderId) => {
    if (window.confirm('Are you sure you want to cancel this order?')) {
      try {
        await fetch(`http://localhost:8000/api/inventory/orders/${orderId}/cancel_order/`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
            'Content-Type': 'application/json'
          }
        });
        loadOrders();
        alert('Order cancelled successfully');
      } catch (error) {
        console.error('Error cancelling order:', error);
        alert('Failed to cancel order');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Reset errors and validate all fields
    const newErrors = {};
    const fieldsToValidate = ['customer_name', 'customer_email', 'customer_phone', 'country', 'city', 'district', 'street_address', 'quantity'];
    
    // Validate each field and collect errors
    fieldsToValidate.forEach(field => {
      const fieldValue = formData[field];
      
      switch (field) {
        case 'customer_name':
          if (!fieldValue.trim()) newErrors.customer_name = 'Customer name is required';
          else if (fieldValue.length < 2) newErrors.customer_name = 'Name must be at least 2 characters';
          else if (!/^[a-zA-Z\s]+$/.test(fieldValue)) newErrors.customer_name = 'Name can only contain letters and spaces';
          break;
        case 'customer_email':
          const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
          if (!fieldValue.trim()) newErrors.customer_email = 'Email is required';
          else if (!emailRegex.test(fieldValue)) newErrors.customer_email = 'Please enter a valid email address';
          break;
        case 'customer_phone':
          const phoneRegex = /^\+(?:250|256|254|255|257|211|243|252)\s?[0-9]{8,9}$/;
          if (!fieldValue.trim()) newErrors.customer_phone = 'Phone number is required';
          else if (!phoneRegex.test(fieldValue.replace(/\s/g, ''))) newErrors.customer_phone = 'Valid EAC phone required (e.g., +250 788 123 456)';
          break;
        case 'country':
          if (!fieldValue.trim()) newErrors.country = 'Country is required';
          break;
        case 'city':
          if (!fieldValue.trim()) newErrors.city = 'Province/Region is required';
          break;
        case 'district':
          if (!fieldValue.trim()) newErrors.district = 'City/District is required';
          break;
        case 'street_address':
          if (!fieldValue.trim()) newErrors.street_address = 'Street address is required';
          else if (fieldValue.length < 5) newErrors.street_address = 'Address must be at least 5 characters';
          break;
        case 'quantity':
          const qty = parseInt(fieldValue);
          if (!fieldValue || qty < 1) newErrors.quantity = 'Quantity must be at least 1';
          else if (qty > 1000) newErrors.quantity = 'Quantity cannot exceed 1000';
          break;
      }
    });
    
    // Check product selection
    if (!formData.product) {
      newErrors.product = 'Product is required';
    }
    
    // Check stock availability
    if (selectedProduct && formData.quantity > selectedProduct.quantity) {
      newErrors.quantity = 'Insufficient stock available';
    }
    
    // Update errors state
    setFieldErrors(newErrors);
    
    // Check if there are any errors
    if (Object.keys(newErrors).length > 0) {
      console.log('Validation errors found:', newErrors);
      setValidationErrors(Object.values(newErrors));
      setShowErrorModal(true);
      return;
    }
    
    console.log('=== ALL VALIDATIONS PASSED ===');
    
    try {
      const payload = {
        ...formData,
        product: parseInt(formData.product),
        shipping_address: `${formData.street_address}, ${formData.district}, ${formData.city}, ${formData.country}`
      };
      
      // Remove individual address fields since we're sending combined shipping_address
      delete payload.street_address;
      delete payload.country;
      delete payload.city;
      delete payload.district;
      
      console.log('=== SENDING ORDER TO BACKEND ===');
      console.log('Payload:', payload);
      
      const orderData = await OrderDeliveryAPI.createOrder(payload);
      
      console.log('=== ORDER CREATED SUCCESSFULLY ===');
      console.log('Order data:', orderData);
      
      // If route is selected, confirm with route
      if (selectedRoute) {
        await fetch(`http://localhost:8000/api/inventory/orders/${orderData.id}/confirm_with_route/`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            estimated_time: selectedRoute.estimated_time,
            estimated_cost: selectedRoute.estimated_cost,
            distance_km: selectedRoute.distance_km,
            vehicle_type: selectedRoute.vehicle_type
          })
        });
      }
      
      setOrders([...orders, orderData]);
      onOrderPlaced();
      
      // Reset form
      setFormData({
        product: '',
        quantity: 1,
        customer_name: '',
        customer_email: '',
        customer_phone: '',
        country: '',
        city: '',
        district: '',
        street_address: ''
      });
      setAvailableCities([]);
      setAvailableDistricts([]);
      setRouteRecommendations(null);
      setSelectedRoute(null);
      setShowRoutes(false);
      setFieldErrors({});
      
      loadOrders();
      
      const successMessage = selectedRoute 
        ? `Order created successfully! Route: ${selectedRoute.vehicle_type} - ${selectedRoute.estimated_time}h delivery for $${selectedRoute.estimated_cost}`
        : 'Order created successfully!';
      alert(successMessage);
    } catch (error) {
      console.error('=== ORDER CREATION FAILED ===');
      console.error('Error details:', error);
      console.error('Error message:', error.message);
      
      // Try to parse error response for more details
      if (error.message) {
        try {
          const errorData = JSON.parse(error.message);
          console.error('Parsed error data:', errorData);
          alert('Error creating order: ' + JSON.stringify(errorData, null, 2));
        } catch (parseError) {
          alert('Error creating order: ' + error.message);
        }
      } else {
        alert('Error creating order: Unknown error occurred');
      }
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'DELIVERED': return 'bg-green-100 text-green-800';
      case 'PROCESSING': return 'bg-blue-100 text-blue-800';
      case 'SHIPPED': return 'bg-yellow-100 text-yellow-800';
      case 'CANCELLED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Place New Order Section */}
      <div className="bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/50 rounded-3xl shadow-xl border border-blue-100/50 overflow-hidden">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-red-900 via-red-800 to-red-900 px-8 py-6">
          <div className="absolute inset-0 bg-gradient-to-r from-red-600/10 to-red-700/10"></div>
          <div className="relative flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg">
              <ShoppingCart className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white" style={{fontFamily: 'Times New Roman, serif'}}>Place New Order</h2>
              <p className="text-red-200 text-sm mt-6">Create and manage wine orders with AI-powered delivery optimization</p>
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="px-8 py-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Product Selection Section */}
            <div className="bg-gradient-to-br from-blue-50/50 to-indigo-50/50 rounded-2xl p-6 border border-blue-100">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                  <Package className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900" style={{fontFamily: 'Times New Roman, serif'}}>Product Selection</h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-800">Wine Product *</label>
                  <div className="relative">
                    <Wine className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
                    <select
                      name="product"
                      value={formData.product}
                      onChange={handleChange}
                      className={`w-full pl-10 pr-4 py-3 bg-white border-2 ${fieldErrors.product ? 'border-red-500' : 'border-gray-200'} rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 hover:border-gray-300`}
                      required
                    >
                      <option value="">Select a wine product</option>
                      {wineProducts.map(product => (
                        <option key={product.id} value={product.id}>
                          {product.name} ({product.wine_type} {product.vintage})
                        </option>
                      ))}
                    </select>
                  </div>
                  {fieldErrors.product && (
                    <p className="text-red-500 text-sm mt-1 flex items-center space-x-1">
                      <span>⚠️</span><span>{fieldErrors.product}</span>
                    </p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-800">Quantity</label>
                  <div className="flex items-center bg-white rounded-xl border-2 border-gray-200 hover:border-gray-300 transition-all duration-200">
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(-1)}
                      className="p-3 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-l-xl transition-all duration-200"
                    >
                      <Minus className="w-5 h-5" />
                    </button>
                    <input
                      type="number"
                      name="quantity"
                      value={formData.quantity}
                      onChange={handleChange}
                      min="1"
                      max="1000"
                      className={`flex-1 text-center border-0 py-3 font-semibold text-lg focus:outline-none ${
                        fieldErrors.quantity ? 'text-red-600' : ''
                      }`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(1)}
                      className="p-3 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-r-xl transition-all duration-200"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                  {fieldErrors.quantity && (
                    <p className="text-red-500 text-sm mt-1 flex items-center space-x-1">
                      <span>⚠️</span><span>{fieldErrors.quantity}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {selectedProduct && (
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 p-6 rounded-2xl border border-emerald-200">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center">
                    <Wine className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="font-semibold text-emerald-800" style={{fontFamily: 'Times New Roman, serif'}}>Product Information</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white/60 p-4 rounded-xl">
                    <div className="text-xs text-emerald-700 font-medium mb-1">Current Stock</div>
                    <div className="text-lg font-bold text-emerald-900">{selectedProduct.quantity} units</div>
                  </div>
                  <div className="bg-white/60 p-4 rounded-xl">
                    <div className="text-xs text-emerald-700 font-medium mb-1">Unit Price</div>
                    <div className="text-lg font-bold text-emerald-900">{formatCurrency(selectedProduct.unit_price)}</div>
                  </div>
                  <div className="bg-white/60 p-4 rounded-xl">
                    <div className="text-xs text-emerald-700 font-medium mb-1">Total Value</div>
                    <div className="text-lg font-bold text-emerald-900">{formatCurrency(selectedProduct.unit_price * formData.quantity)}</div>
                  </div>
                </div>
                {formData.quantity > selectedProduct.quantity && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl">
                    <p className="text-red-700 text-sm font-medium flex items-center space-x-2">
                      <span>⚠️</span>
                      <span>Insufficient stock! Available: {selectedProduct.quantity} units</span>
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Customer Information Section */}
            <div className="bg-gradient-to-br from-purple-50/50 to-pink-50/50 rounded-2xl p-6 border border-purple-100">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900" style={{fontFamily: 'Times New Roman, serif'}}>Customer Information</h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-800">Customer Name *</label>
                  <div className="relative">
                    <User className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
                    <input
                      type="text"
                      name="customer_name"
                      placeholder="John Doe (Full name required)"
                      value={formData.customer_name}
                      onChange={handleChange}
                      className={`w-full pl-10 pr-4 py-3 bg-white border-2 ${fieldErrors.customer_name ? 'border-red-500' : 'border-gray-200'} rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300`}
                      required
                      maxLength="100"
                    />
                  </div>
                  {fieldErrors.customer_name && (
                    <p className="text-red-500 text-sm mt-1 flex items-center space-x-1">
                      <span>⚠️</span><span>{fieldErrors.customer_name}</span>
                    </p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-800">Customer Email *</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
                    <input
                      type="email"
                      name="customer_email"
                      placeholder="customer@example.com"
                      value={formData.customer_email}
                      onChange={handleChange}
                      className={`w-full pl-10 pr-4 py-3 bg-white border-2 ${fieldErrors.customer_email ? 'border-red-500' : 'border-gray-200'} rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300`}
                      required
                      maxLength="255"
                    />
                  </div>
                  {fieldErrors.customer_email && (
                    <p className="text-red-500 text-sm mt-1 flex items-center space-x-1">
                      <span>⚠️</span><span>{fieldErrors.customer_email}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-800">Phone Number *</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
                    <input
                      type="tel"
                      name="customer_phone"
                      placeholder="+250 788 123 456"
                      value={formData.customer_phone}
                      onChange={handleChange}
                      className={`w-full pl-10 pr-4 py-3 bg-white border-2 ${fieldErrors.customer_phone ? 'border-red-500' : 'border-gray-200'} rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300`}
                      required
                      maxLength="20"
                    />
                  </div>
                  {fieldErrors.customer_phone && (
                    <p className="text-red-500 text-sm mt-1 flex items-center space-x-1">
                      <span>⚠️</span><span>{fieldErrors.customer_phone}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Shipping Information Section */}
            <div className="bg-gradient-to-br from-orange-50/50 to-amber-50/50 rounded-2xl p-6 border border-orange-100">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-amber-600 rounded-lg flex items-center justify-center">
                  <Truck className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900" style={{fontFamily: 'Times New Roman, serif'}}>Shipping Information</h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-800">Country *</label>
                  <select
                    name="country"
                    value={formData.country}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-orange-100 focus:border-orange-500 hover:border-gray-300"
                    required
                  >
                    <option value="">Select Country</option>
                    {Object.keys(eacLocations).map(country => (
                      <option key={country} value={country}>{country}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-800">Province/Region *</label>
                  <select
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    disabled={!formData.country}
                    className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-orange-100 focus:border-orange-500 hover:border-gray-300 disabled:bg-gray-100"
                    required
                  >
                    <option value="">Select Province/Region</option>
                    {availableCities.map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-800">City/District *</label>
                  <select
                    name="district"
                    value={formData.district}
                    onChange={handleChange}
                    disabled={!formData.city}
                    className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-orange-100 focus:border-orange-500 hover:border-gray-300 disabled:bg-gray-100"
                    required
                  >
                    <option value="">Select City/District</option>
                    {availableDistricts.map(district => (
                      <option key={district} value={district}>{district}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-800">Street Address *</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
                    <input
                      type="text"
                      name="street_address"
                      placeholder="Enter street address"
                      value={formData.street_address}
                      onChange={handleChange}
                      className="w-full pl-10 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-orange-100 focus:border-orange-500 hover:border-gray-300"
                      required
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* AI Route Recommendations */}
            {formData.country && formData.city && formData.district && (
              <div className="bg-gradient-to-br from-slate-50 to-blue-50/30 rounded-2xl p-6 border border-slate-200 shadow-lg">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-md">
                      <Zap className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900" style={{fontFamily: 'Times New Roman, serif'}}>AI Route Optimization</h3>
                      <p className="text-slate-600 text-sm">Smart delivery route recommendations</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={getRouteRecommendations}
                    disabled={loadingRoutes}
                    className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 font-semibold transition-all duration-200 shadow-lg hover:shadow-xl"
                  >
                    {loadingRoutes ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <Zap className="w-4 h-4" />
                    )}
                    <span>{loadingRoutes ? 'Analyzing Routes...' : 'Get Smart Routes'}</span>
                  </button>
                </div>
              
                {showRoutes && routeRecommendations && (
                  <div className="space-y-5">
                    {/* Analysis Summary */}
                    {routeRecommendations.analysis && (
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                        <div className="flex items-center space-x-2 mb-4">
                          <BarChart3 className="w-5 h-5 text-blue-600" />
                          <h4 className="font-bold text-gray-900">Route Analysis</h4>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="text-center p-3 bg-slate-50 rounded-lg">
                            <div className="text-2xl font-bold text-slate-700">{routeRecommendations.analysis.distance_km}</div>
                            <div className="text-xs text-slate-600 font-medium">Distance (km)</div>
                          </div>
                          <div className="text-center p-3 bg-slate-50 rounded-lg">
                            <div className="text-lg font-bold text-slate-700">{routeRecommendations.analysis.traffic_conditions}</div>
                            <div className="text-xs text-slate-600 font-medium">Traffic</div>
                          </div>
                          <div className="text-center p-3 bg-slate-50 rounded-lg">
                            <div className="text-lg font-bold text-slate-700">{routeRecommendations.analysis.time_of_day}</div>
                            <div className="text-xs text-slate-600 font-medium">Time</div>
                          </div>
                          <div className="text-center p-3 bg-slate-50 rounded-lg">
                            <div className="text-lg font-bold text-slate-700">{routeRecommendations.analysis.source}</div>
                            <div className="text-xs text-slate-600 font-medium">Source</div>
                          </div>
                        </div>
                      </div>
                    )}
                  
                    {/* Route Options */}
                    <div>
                      <div className="flex items-center space-x-2 mb-4">
                        <Truck className="w-5 h-5 text-slate-600" />
                        <h4 className="font-bold text-gray-900">Available Routes</h4>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {routeRecommendations.routes.map((route) => (
                          <div
                            key={route.id}
                            onClick={() => setSelectedRoute(route)}
                            className={`relative p-5 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                              selectedRoute?.id === route.id
                                ? 'border-blue-500 bg-blue-50 shadow-lg transform scale-105'
                                : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                            }`}
                          >
                            {selectedRoute?.id === route.id && (
                              <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                                <CheckCircle2 className="w-4 h-4 text-white" />
                              </div>
                            )}
                            
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center space-x-2">
                                <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center">
                                  <Truck className="w-4 h-4 text-slate-600" />
                                </div>
                                <span className="font-bold text-gray-900">{route.vehicle_type}</span>
                              </div>
                              {route.recommended && (
                                <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs rounded-full font-semibold">AI Pick</span>
                              )}
                            </div>
                            
                            <div className="space-y-3">
                              <div className="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                                <div className="flex items-center space-x-2">
                                  <Clock className="w-4 h-4 text-slate-500" />
                                  <span className="text-slate-600 text-sm">Time</span>
                                </div>
                                <span className="font-bold text-slate-800">{route.estimated_time}h</span>
                              </div>
                              <div className="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                                <div className="flex items-center space-x-2">
                                  <span className="text-slate-500">💰</span>
                                  <span className="text-slate-600 text-sm">Cost</span>
                                </div>
                                <span className="font-bold text-slate-800">${route.estimated_cost}</span>
                              </div>
                              <div className="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                                <div className="flex items-center space-x-2">
                                  <MapPin className="w-4 h-4 text-slate-500" />
                                  <span className="text-slate-600 text-sm">Distance</span>
                                </div>
                                <span className="font-bold text-slate-800">{route.distance_km}km</span>
                              </div>
                              {route.capacity && (
                                <div className="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                                  <div className="flex items-center space-x-2">
                                    <Package className="w-4 h-4 text-slate-500" />
                                    <span className="text-slate-600 text-sm">Capacity</span>
                                  </div>
                                  <span className="font-bold text-slate-800">{route.capacity} units</span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  
                    {/* Quick Comparison */}
                    {routeRecommendations.cheapest_route && routeRecommendations.fastest_route && (
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                        <h4 className="font-bold text-gray-900 mb-4">Quick Comparison</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="text-center p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                            <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-2">
                              <span className="text-white text-sm font-bold">💰</span>
                            </div>
                            <h5 className="font-bold text-emerald-800 mb-1">Cheapest</h5>
                            <p className="text-sm text-emerald-700 font-medium">{routeRecommendations.cheapest_route.vehicle_type}</p>
                            <p className="text-lg font-bold text-emerald-900">${routeRecommendations.cheapest_route.estimated_cost}</p>
                          </div>
                          <div className="text-center p-4 bg-amber-50 rounded-lg border border-amber-200">
                            <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center mx-auto mb-2">
                              <span className="text-white text-sm font-bold">⚡</span>
                            </div>
                            <h5 className="font-bold text-amber-800 mb-1">Fastest</h5>
                            <p className="text-sm text-amber-700 font-medium">{routeRecommendations.fastest_route.vehicle_type}</p>
                            <p className="text-lg font-bold text-amber-900">{routeRecommendations.fastest_route.estimated_time}h</p>
                          </div>
                          <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-2">
                              <span className="text-white text-sm font-bold">🎯</span>
                            </div>
                            <h5 className="font-bold text-blue-800 mb-1">AI Recommended</h5>
                            <p className="text-sm text-blue-700 font-medium">{routeRecommendations.recommended_route.vehicle_type}</p>
                            <p className="text-sm font-bold text-blue-900">Best Balance</p>
                          </div>
                        </div>
                      </div>
                    )}
                  
                    {/* Selected Route Summary */}
                    {selectedRoute && (
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-5 rounded-xl border-2 border-blue-200 shadow-md">
                        <div className="flex items-center space-x-2 mb-4">
                          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="w-5 h-5 text-white" />
                          </div>
                          <h4 className="font-bold text-blue-900">Selected Route Details</h4>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="text-center p-3 bg-white/60 rounded-lg">
                            <Truck className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                            <div className="text-xs text-blue-700 font-medium">Vehicle</div>
                            <div className="font-bold text-blue-900">{selectedRoute.vehicle_type}</div>
                          </div>
                          <div className="text-center p-3 bg-white/60 rounded-lg">
                            <Clock className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                            <div className="text-xs text-blue-700 font-medium">Time</div>
                            <div className="font-bold text-blue-900">{selectedRoute.estimated_time}h</div>
                          </div>
                          <div className="text-center p-3 bg-white/60 rounded-lg">
                            <span className="text-blue-600 text-lg block mb-1">💰</span>
                            <div className="text-xs text-blue-700 font-medium">Cost</div>
                            <div className="font-bold text-blue-900">${selectedRoute.estimated_cost}</div>
                          </div>
                          <div className="text-center p-3 bg-white/60 rounded-lg">
                            <MapPin className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                            <div className="text-xs text-blue-700 font-medium">Distance</div>
                            <div className="font-bold text-blue-900">{selectedRoute.distance_km} km</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Submit Button */}
            <div className="flex justify-center pt-4">
              <button
                type="submit"
                disabled={selectedProduct && formData.quantity > selectedProduct.quantity}
                className="bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 text-white py-4 px-12 rounded-2xl hover:from-emerald-700 hover:via-green-700 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-lg transition-all duration-300 shadow-2xl hover:shadow-3xl transform hover:scale-105 disabled:transform-none"
                style={{fontFamily: 'Times New Roman, serif'}}
              >
                {selectedRoute ? (
                  <span className="flex items-center space-x-3">
                    <Truck className="w-5 h-5" />
                    <span>Accept Route & Place Order</span>
                    <span className="text-sm bg-white bg-opacity-20 px-3 py-1 rounded-full font-medium">
                      ${selectedRoute.estimated_cost}
                    </span>
                  </span>
                ) : (
                  <span className="flex items-center space-x-3">
                    <ShoppingCart className="w-5 h-5" />
                    <span>Place Order Now</span>
                  </span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Order History Section */}
      <div className="bg-gradient-to-br from-white via-slate-50/30 to-gray-50/50 rounded-3xl shadow-xl border border-slate-100/50 overflow-hidden">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-8 py-6">
          <div className="absolute inset-0 bg-gradient-to-r from-slate-600/10 to-gray-600/10"></div>
          <div className="relative flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-slate-500 to-gray-600 rounded-xl flex items-center justify-center shadow-lg">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white" style={{fontFamily: 'Times New Roman, serif'}}>Order History</h2>
                <p className="text-slate-300 text-sm mt-1">Track and manage your wine orders</p>
              </div>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={handleGenerateReport}
                className="flex items-center space-x-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-6 py-3 rounded-xl hover:from-emerald-700 hover:to-teal-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 font-semibold"
              >
                <Download className="w-5 h-5" />
                <span>📊 Generate Report</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="px-8 py-8">

        
          {orders.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8 text-gray-500" />
              </div>
              <p className="text-gray-500 text-lg font-medium" style={{fontFamily: 'Times New Roman, serif'}}>No orders found</p>
              <p className="text-gray-400 text-sm mt-2">Your order history will appear here</p>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map(order => (
                <div key={order.id} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-200">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h4 className="font-medium text-gray-900">Order #{order.id}</h4>
                    <p className="text-sm text-gray-500">
                      {new Date(order.order_date).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                    {order.status}
                  </span>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                  <div>
                    <p className="font-medium">Product: {order.product_name || `Product #${order.product}`}</p>
                    <p>Quantity: {order.quantity}</p>
                  </div>
                  <div>
                    <p className="font-medium">Customer: {order.customer_name}</p>
                    <p>{order.customer_email}</p>
                  </div>
                </div>
                
                <div className="mt-2 text-sm text-gray-500">
                  Shipping: {order.shipping_address}
                </div>
                
                {/* Order Actions */}
                <div className="mt-3 flex space-x-2">
                  {order.status === 'PENDING' && (
                    <>
                      <button
                        onClick={() => updateOrderStatus(order.id, 'PROCESSING')}
                        className="px-3 py-1 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700"
                      >
                        Process
                      </button>
                      <button
                        onClick={() => cancelOrder(order.id)}
                        className="px-3 py-1 bg-red-600 text-white text-xs rounded-lg hover:bg-red-700"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  {order.status === 'PROCESSING' && (
                    <button
                      onClick={() => updateOrderStatus(order.id, 'SHIPPED')}
                      className="px-3 py-1 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700"
                    >
                      Ship
                    </button>
                  )}

                </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Error Display Modal */}
      <ErrorDisplay
        errors={validationErrors}
        onClose={() => {
          setShowErrorModal(false);
          setValidationErrors([]);
        }}
      />
    </div>
  );
};

export default OrderForm;