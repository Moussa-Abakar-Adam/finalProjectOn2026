import React, { useState, useEffect } from 'react';
import { Wine, Plus, Minus, User, Mail, MapPin, ShoppingCart, Package, Truck, Phone, Clock, AlertTriangle, CheckCircle, Zap, DollarSign, Navigation } from 'lucide-react';

const OrdersTab = ({ orders = [], wineCatalog = [], formatCurrency, onCreateOrder, onRefresh }) => {
  // EAC locations with real coordinates
  const eacLocations = {
    'Rwanda': [
      { name: 'Kigali', lat: -1.9441, lon: 30.0619 },
      { name: 'Musanze', lat: -1.4983, lon: 29.6356 },
      { name: 'Huye', lat: -2.5967, lon: 29.7394 },
      { name: 'Rubavu', lat: -1.6792, lon: 29.2661 },
      { name: 'Nyagatare', lat: -1.2928, lon: 30.3256 }
    ],
    'Uganda': [
      { name: 'Kampala', lat: 0.3476, lon: 32.5825 },
      { name: 'Entebbe', lat: 0.0514, lon: 32.4634 },
      { name: 'Jinja', lat: 0.4312, lon: 33.2041 },
      { name: 'Mbarara', lat: -0.6103, lon: 30.6481 },
      { name: 'Gulu', lat: 2.7856, lon: 32.2989 }
    ],
    'Kenya': [
      { name: 'Nairobi', lat: -1.2921, lon: 36.8219 },
      { name: 'Mombasa', lat: -4.0435, lon: 39.6682 },
      { name: 'Kisumu', lat: -0.0917, lon: 34.7680 },
      { name: 'Nakuru', lat: -0.3031, lon: 36.0800 },
      { name: 'Eldoret', lat: 0.5143, lon: 35.2698 }
    ],
    'Tanzania': [
      { name: 'Dar es Salaam', lat: -6.7924, lon: 39.2083 },
      { name: 'Dodoma', lat: -6.1630, lon: 35.7516 },
      { name: 'Arusha', lat: -3.3869, lon: 36.6830 },
      { name: 'Mwanza', lat: -2.5164, lon: 32.9175 },
      { name: 'Zanzibar', lat: -6.1659, lon: 39.2026 }
    ],
    'Burundi': [
      { name: 'Bujumbura', lat: -3.3614, lon: 29.3599 },
      { name: 'Gitega', lat: -3.4264, lon: 29.9306 },
      { name: 'Ngozi', lat: -2.9075, lon: 29.8306 }
    ],
    'South Sudan': [
      { name: 'Juba', lat: 4.8594, lon: 31.5713 },
      { name: 'Wau', lat: 7.7028, lon: 28.0219 }
    ],
    'DRC': [
      { name: 'Goma', lat: -1.6792, lon: 29.2228 },
      { name: 'Bukavu', lat: -2.5081, lon: 28.8608 },
      { name: 'Uvira', lat: -3.3975, lon: 29.1378 }
    ]
  };
  
  const getCitiesForCountry = (country) => {
    return eacLocations[country] || [];
  };
  
  const getVehicleOptions = (quantity, distance) => {
    const vehicles = [
      {
        type: 'Small Van',
        capacity: 50,
        costPerKm: 0.8,
        speedFactor: 1.1,
        fuelEfficiency: 12,
        description: 'Best for small orders, faster delivery'
      },
      {
        type: 'Medium Truck',
        capacity: 200,
        costPerKm: 1.0,
        speedFactor: 1.0,
        fuelEfficiency: 8,
        description: 'Balanced cost and capacity'
      },
      {
        type: 'Large Truck',
        capacity: 500,
        costPerKm: 1.2,
        speedFactor: 0.9,
        fuelEfficiency: 6,
        description: 'Best for large orders, most economical per unit'
      }
    ];
    
    // Calculate costs for each vehicle
    return vehicles.map(vehicle => {
      const canCarry = quantity <= vehicle.capacity;
      const fuelCost = (distance / vehicle.fuelEfficiency) * 1.2;
      const estimatedHours = (distance / (45 * vehicle.speedFactor)) + 2;
      const driverCost = estimatedHours * 5;
      const vehicleCost = distance * vehicle.costPerKm;
      const totalCost = fuelCost + driverCost + vehicleCost;
      
      return {
        ...vehicle,
        canCarry,
        totalCost,
        estimatedHours,
        costPerUnit: totalCost / quantity
      };
    }).filter(v => v.canCarry);
  };
  
  const getRecommendedVehicle = (options) => {
    if (options.length === 0) return null;
    // Recommend based on best cost per unit
    return options.reduce((best, current) => 
      current.costPerUnit < best.costPerUnit ? current : best
    );
  };
  
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };
  const [showOrderForm, setShowOrderForm] = useState(true);
  const [formData, setFormData] = useState({
    product: '',
    quantity: 1,
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    country: '',
    city: '',
    street_address: '',
    shipping_address: '',
    vehicle_type: ''
  });
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [routeAnalysis, setRouteAnalysis] = useState(null);
  const [vehicleOptions, setVehicleOptions] = useState([]);
  const [recommendedVehicle, setRecommendedVehicle] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(false);

  useEffect(() => {
    if (formData.product) {
      const product = wineCatalog.find(p => p.id === parseInt(formData.product));
      setSelectedProduct(product);
    } else {
      setSelectedProduct(null);
    }
  }, [formData.product, wineCatalog]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const newFormData = { ...formData, [name]: value };
    
    // Reset city when country changes
    if (name === 'country') {
      newFormData.city = '';
    }
    
    // Update shipping_address when location changes
    if (name === 'country' || name === 'city' || name === 'street_address') {
      const parts = [];
      if (newFormData.street_address) parts.push(newFormData.street_address);
      if (newFormData.city) parts.push(newFormData.city);
      if (newFormData.country) parts.push(newFormData.country);
      newFormData.shipping_address = parts.join(', ');
    }
    
    setFormData(newFormData);
  };

  const handleQuantityChange = (amount) => {
    const newQuantity = Math.max(1, formData.quantity + amount);
    setFormData({ ...formData, quantity: newQuantity });
  };

  const analyzeRoute = async () => {
    if (!formData.country || !formData.city) {
      alert('Please select country and city first');
      return;
    }
    
    setLoadingRoute(true);
    try {
      // Get real coordinates for selected city
      const cityData = getCitiesForCountry(formData.country).find(c => c.name === formData.city);
      const warehouseCoords = { lat: -1.9441, lon: 30.0619 }; // Kigali warehouse
      
      if (!cityData) {
        throw new Error('City coordinates not found');
      }
      
      // Calculate real distance
      const distance = calculateDistance(
        warehouseCoords.lat, warehouseCoords.lon,
        cityData.lat, cityData.lon
      );
      
      // Simulate AI processing
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Cross-border factors
      const isCrossBorder = formData.country !== 'Rwanda';
      const borderDelay = isCrossBorder ? {
        'Uganda': 3, 'Kenya': 4, 'Tanzania': 5,
        'Burundi': 2, 'South Sudan': 6, 'DRC': 4
      }[formData.country] || 4 : 0;
      
      const customsCost = isCrossBorder ? {
        'Uganda': 50, 'Kenya': 75, 'Tanzania': 100,
        'Burundi': 40, 'South Sudan': 120, 'DRC': 80
      }[formData.country] || 60 : 0;
      
      // Get vehicle options
      const options = getVehicleOptions(formData.quantity, distance);
      const recommended = getRecommendedVehicle(options);
      
      setVehicleOptions(options);
      setRecommendedVehicle(recommended);
      
      // Use selected vehicle or recommended
      const selectedVehicle = formData.vehicle_type ? 
        options.find(v => v.type === formData.vehicle_type) : recommended;
      
      if (!selectedVehicle) {
        throw new Error('No suitable vehicle available for this quantity');
      }
      
      // Calculate time and cost with selected vehicle
      const baseSpeed = 45;
      const estimatedHours = (distance / (baseSpeed * selectedVehicle.speedFactor)) + 2 + borderDelay;
      const totalCost = selectedVehicle.totalCost + customsCost;
      
      const analysis = {
        estimated_hours: estimatedHours,
        estimated_cost: totalCost,
        distance_km: distance,
        vehicle_type: selectedVehicle.type,
        confidence: isCrossBorder ? 85 : 95,
        route_type: isCrossBorder ? 'Cross-Border' : 'Domestic',
        fuel_cost: (distance / selectedVehicle.fuelEfficiency) * 1.2,
        traffic_factor: 0.9,
        border_delay: borderDelay,
        customs_cost: customsCost,
        destination_country: formData.country,
        vehicle_options: options,
        recommended_vehicle: recommended
      };
      
      setRouteAnalysis(analysis);
    } catch (error) {
      alert('Failed to analyze route: ' + error.message);
    } finally {
      setLoadingRoute(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.product || !formData.customer_name || !formData.customer_email || !formData.country || !formData.city) {
      alert('Please fill in all required fields including country and city');
      return;
    }
    
    if (vehicleOptions.length > 0 && !formData.vehicle_type) {
      alert('Please select a vehicle type');
      return;
    }
    
    if (selectedProduct && formData.quantity > selectedProduct.quantity) {
      alert(`Insufficient stock! Only ${selectedProduct.quantity} units available.`);
      return;
    }

    try {
      const orderData = {
        product: parseInt(formData.product),
        quantity: formData.quantity,
        customer_name: formData.customer_name,
        customer_email: formData.customer_email,
        customer_phone: formData.customer_phone || '',
        shipping_address: formData.shipping_address,
        vehicle_type: formData.vehicle_type || 'Medium Truck'
      };
      
      const result = await onCreateOrder(orderData);
      
      setFormData({
        product: '',
        quantity: 1,
        customer_name: '',
        customer_email: '',
        customer_phone: '',
        country: '',
        city: '',
        street_address: '',
        shipping_address: '',
        vehicle_type: ''
      });
      setSelectedProduct(null);
      setRouteAnalysis(null);
      onRefresh();
      
      alert('Order created successfully!');
    } catch (error) {
      alert('Failed to create order: ' + error.message);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'PENDING': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'PROCESSING': 'bg-blue-100 text-blue-800 border-blue-200',
      'SHIPPED': 'bg-purple-100 text-purple-800 border-purple-200',
      'DELIVERED': 'bg-green-100 text-green-800 border-green-200',
      'CANCELLED': 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'PENDING': return <Clock className="w-4 h-4" />;
      case 'PROCESSING': return <Package className="w-4 h-4" />;
      case 'SHIPPED': return <Truck className="w-4 h-4" />;
      case 'DELIVERED': return <CheckCircle className="w-4 h-4" />;
      case 'CANCELLED': return <AlertTriangle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  return (
      <div className="w-full min-h-screen p-6 space-y-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center">
                <ShoppingCart className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">Create New Order</h1>
                <p className="text-blue-100 mt-1">AI-powered wine distribution system</p>
              </div>
            </div>

          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Product Selection */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 px-8 py-6 border-b border-gray-100">
              <div className="flex items-center space-x-3">
                <Wine className="w-6 h-6 text-emerald-600" />
                <h3 className="text-xl font-semibold text-gray-900">Wine Selection</h3>
              </div>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Wine Product *</label>
                  <select
                    name="product"
                    value={formData.product}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select a wine</option>
                    {wineCatalog.map(product => (
                      <option key={product.id} value={product.id}>
                        {product.name} ({product.wine_type} {product.vintage})
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                  <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(-1)}
                      className="px-4 py-3 text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                      <Minus className="w-5 h-5" />
                    </button>
                    <input
                      type="number"
                      name="quantity"
                      value={formData.quantity}
                      onChange={handleChange}
                      min="1"
                      className="flex-1 text-center py-3 border-0 focus:outline-none text-lg font-semibold"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => handleQuantityChange(1)}
                      className="px-4 py-3 text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>

              {selectedProduct && (
                <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-6 border border-gray-200">
                  <h4 className="font-semibold text-gray-900 mb-4">Product Details</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{selectedProduct.quantity}</div>
                      <div className="text-sm text-gray-600">Units Available</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-emerald-600">{formatCurrency(selectedProduct.unit_price)}</div>
                      <div className="text-sm text-gray-600">Unit Price</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {formatCurrency(selectedProduct.unit_price * formData.quantity)}
                      </div>
                      <div className="text-sm text-gray-600">Total Value</div>
                    </div>
                  </div>
                  {formData.quantity > selectedProduct.quantity && (
                    <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-red-700 flex items-center">
                        <AlertTriangle className="w-5 h-5 mr-2" />
                        Insufficient stock! Only {selectedProduct.quantity} units available.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Customer Information */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 px-8 py-6 border-b border-gray-100">
              <div className="flex items-center space-x-3">
                <User className="w-6 h-6 text-blue-600" />
                <h3 className="text-xl font-semibold text-gray-900">Customer Information</h3>
              </div>
            </div>
            
            <div className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Customer Name *</label>
                  <input
                    type="text"
                    name="customer_name"
                    placeholder="Enter full name"
                    value={formData.customer_name}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email Address *</label>
                  <input
                    type="email"
                    name="customer_email"
                    placeholder="customer@example.com"
                    value={formData.customer_email}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                  <input
                    type="tel"
                    name="customer_phone"
                    placeholder="+250 788 123 456"
                    value={formData.customer_phone}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Shipping & AI Route Analysis */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="bg-gradient-to-r from-orange-50 to-red-50 px-8 py-6 border-b border-gray-100">
              <div className="flex items-center space-x-3">
                <Truck className="w-6 h-6 text-orange-600" />
                <h3 className="text-xl font-semibold text-gray-900">Delivery & AI Route Analysis</h3>
              </div>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Country *</label>
                    <select
                      name="country"
                      value={formData.country || ''}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      required
                    >
                      <option value="">Select Country</option>
                      <option value="Rwanda">🇷🇼 Rwanda</option>
                      <option value="Uganda">🇺🇬 Uganda</option>
                      <option value="Kenya">🇰🇪 Kenya</option>
                      <option value="Tanzania">🇹🇿 Tanzania</option>
                      <option value="Burundi">🇧🇮 Burundi</option>
                      <option value="South Sudan">🇸🇸 South Sudan</option>
                      <option value="DRC">🇨🇩 DRC</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">City *</label>
                    <select
                      name="city"
                      value={formData.city || ''}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      required
                      disabled={!formData.country}
                    >
                      <option value="">Select City</option>
                      {getCitiesForCountry(formData.country).map(city => (
                        <option key={city.name} value={city.name}>{city.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Street Address</label>
                  <input
                    type="text"
                    name="street_address"
                    placeholder="Enter street address, district, or landmark"
                    value={formData.street_address || ''}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={analyzeRoute}
                  disabled={!formData.country || !formData.city || loadingRoute}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 transition-all"
                >
                  {loadingRoute ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Analyzing Route...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-5 h-5" />
                      <span>AI Route Analysis</span>
                    </>
                  )}
                  </button>
                  
                  {vehicleOptions.length > 0 && !formData.vehicle_type && (
                    <div className="px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-sm">
                      ⚠️ Please select a vehicle type to continue
                    </div>
                  )}
                </div>
              </div>

              {routeAnalysis && (
                <div className="space-y-6">
                  {/* Vehicle Selection */}
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                    <div className="flex items-center space-x-2 mb-4">
                      <Truck className="w-5 h-5 text-blue-600" />
                      <h4 className="font-semibold text-gray-900">Vehicle Selection</h4>
                      {routeAnalysis.recommended_vehicle && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                          AI Recommends: {routeAnalysis.recommended_vehicle.type}
                        </span>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {routeAnalysis.vehicle_options.map(vehicle => (
                        <div 
                          key={vehicle.type}
                          className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                            formData.vehicle_type === vehicle.type
                              ? 'border-blue-500 bg-blue-50'
                              : vehicle.type === routeAnalysis.recommended_vehicle?.type
                              ? 'border-green-400 bg-green-50'
                              : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                          onClick={() => setFormData({...formData, vehicle_type: vehicle.type})}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-semibold text-gray-900">{vehicle.type}</h5>
                            {vehicle.type === routeAnalysis.recommended_vehicle?.type && (
                              <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                                Recommended
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mb-3">{vehicle.description}</p>
                          <div className="space-y-1 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Capacity:</span>
                              <span className="font-medium">{vehicle.capacity} units</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Total Cost:</span>
                              <span className="font-medium text-green-600">${vehicle.totalCost.toFixed(0)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Time:</span>
                              <span className="font-medium">{vehicle.estimatedHours.toFixed(1)}h</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Cost/Unit:</span>
                              <span className="font-medium">${vehicle.costPerUnit.toFixed(2)}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {/* Route Analysis */}
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-200">
                    <div className="flex items-center space-x-2 mb-4">
                      <Navigation className="w-5 h-5 text-purple-600" />
                      <h4 className="font-semibold text-gray-900">AI Route Analysis</h4>
                      <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                        {routeAnalysis.confidence.toFixed(0)}% Confidence
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600">
                          {routeAnalysis.estimated_hours.toFixed(1)}h
                        </div>
                        <div className="text-sm text-gray-600">Delivery Time</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">
                          ${routeAnalysis.estimated_cost.toFixed(0)}
                        </div>
                        <div className="text-sm text-gray-600">Total Cost</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">
                          {routeAnalysis.distance_km.toFixed(0)}km
                        </div>
                        <div className="text-sm text-gray-600">Distance</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-bold text-orange-600">
                          {routeAnalysis.vehicle_type}
                        </div>
                        <div className="text-sm text-gray-600">Selected Vehicle</div>
                      </div>
                    </div>
                    
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between text-sm text-gray-600">
                        <span>Route Type: {routeAnalysis.route_type}</span>
                        <span>Fuel Cost: ${routeAnalysis.fuel_cost.toFixed(0)}</span>
                        <span>Destination: {routeAnalysis.destination_country}</span>
                      </div>
                      {routeAnalysis.border_delay > 0 && (
                        <div className="flex items-center justify-between text-sm text-orange-600">
                          <span>Border Delay: {routeAnalysis.border_delay}h</span>
                          <span>Customs Fee: ${routeAnalysis.customs_cost}</span>
                          <span className="px-2 py-1 bg-orange-100 rounded-full text-xs">Cross-Border</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={selectedProduct && formData.quantity > selectedProduct.quantity || (vehicleOptions.length > 0 && !formData.vehicle_type)}
              className="px-8 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 transition-all"
            >
              <ShoppingCart className="w-5 h-5" />
              <span>Place Order</span>
            </button>
          </div>
        </form>
      </div>
    );
};

export default OrdersTab;