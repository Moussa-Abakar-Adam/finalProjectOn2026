import React, { useState, useEffect } from 'react';
import { X, Save, Plus, Edit, Trash2, CheckCircle, AlertCircle, Calendar, Thermometer, Droplets, Package, Grape, Beaker } from 'lucide-react';

const BatchForm = ({ batch, onSave, onCancel, harvests = [], rawMaterials = [] }) => {
  const [formData, setFormData] = useState({
    harvest: batch?.harvest?.id || '',
    raw_material: batch?.raw_material?.id || '',
    grapes_used_kg: batch?.grapes_used_kg || 0,
    volume_liters: batch?.volume_liters || 500,
    target_temperature: batch?.target_temperature || 22,
    target_humidity: batch?.target_humidity || 75,
    wine_type: batch?.wine_type || 'red',
    grape_variety: batch?.grape_variety || '',
    current_status: batch?.current_status || 'PR',
    start_date: batch?.start_date ? new Date(batch.start_date).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16),
    expected_completion_date: batch?.expected_completion_date || ''
  });

  const [errors, setErrors] = useState({});
  const [availableGrapes, setAvailableGrapes] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);

  const statusOptions = [
    { value: 'PR', label: 'Primary Fermentation', color: 'from-blue-500 to-blue-600', bg: 'bg-blue-50', text: 'text-blue-700' },
    { value: 'ML', label: 'Malolactic Fermentation', color: 'from-purple-500 to-purple-600', bg: 'bg-purple-50', text: 'text-purple-700' },
    { value: 'AG', label: 'Aging', color: 'from-amber-500 to-amber-600', bg: 'bg-amber-50', text: 'text-amber-700' },
    { value: 'CP', label: 'Completed', color: 'from-emerald-500 to-emerald-600', bg: 'bg-emerald-50', text: 'text-emerald-700' }
  ];

  const volumeOptions = [
    { value: 500, label: '500 L' },
    { value: 1000, label: '1,000 L' },
    { value: 2000, label: '2,000 L' },
    { value: 5000, label: '5,000 L' },
    { value: 10000, label: '10,000 L' },
    { value: 20000, label: '20,000 L' }
  ];

  useEffect(() => {
    if (formData.raw_material) {
      const selectedMaterial = rawMaterials.find(rm => rm.id == formData.raw_material);
      setAvailableGrapes(selectedMaterial ? selectedMaterial.quantity : 0);
    }
  }, [formData.raw_material, rawMaterials]);

  const validateField = (name, value) => {
    const newErrors = { ...errors };
    
    switch (name) {
      case 'grapes_used_kg':
        const grapes = parseFloat(value);
        if (!value || grapes <= 0) newErrors.grapes_used_kg = 'Grapes quantity must be greater than 0';
        else if (grapes > availableGrapes) newErrors.grapes_used_kg = `Not enough grapes available. Only ${availableGrapes}kg left`;
        else if (grapes > 10000) newErrors.grapes_used_kg = 'Quantity cannot exceed 10,000kg';
        else delete newErrors.grapes_used_kg;
        break;
      case 'target_temperature':
        const temp = parseFloat(value);
        if (temp < 10 || temp > 35) newErrors.target_temperature = 'Temperature must be between 10°C and 35°C';
        else delete newErrors.target_temperature;
        break;
      case 'target_humidity':
        const humidity = parseFloat(value);
        if (humidity < 30 || humidity > 95) newErrors.target_humidity = 'Humidity must be between 30% and 95%';
        else delete newErrors.target_humidity;
        break;
      case 'start_date':
        const startDate = new Date(value);
        const now = new Date();
        const oneYearAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
        if (startDate > now) newErrors.start_date = 'Start date cannot be in the future';
        else if (startDate < oneYearAgo) newErrors.start_date = 'Start date cannot be more than 1 year ago';
        else delete newErrors.start_date;
        break;
      case 'expected_completion_date':
        if (value) {
          const completionDate = new Date(value);
          const startDate = new Date(formData.start_date);
          const maxDate = new Date(startDate.getTime() + (365 * 24 * 60 * 60 * 1000)); // 1 year from start
          if (completionDate <= startDate) newErrors.expected_completion_date = 'Completion date must be after start date';
          else if (completionDate > maxDate) newErrors.expected_completion_date = 'Completion date cannot be more than 1 year from start date';
          else delete newErrors.expected_completion_date;
        }
        break;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const sanitizedValue = typeof value === 'string' ? value.replace(/<script[^>]*>.*?<\/script>/gi, '').trim() : value;
    
    setFormData(prev => ({
      ...prev,
      [name]: sanitizedValue
    }));
    
    validateField(name, sanitizedValue);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Validate all fields
    const fieldsToValidate = ['grapes_used_kg', 'target_temperature', 'target_humidity', 'start_date', 'expected_completion_date'];
    let hasErrors = false;
    
    fieldsToValidate.forEach(field => {
      if (!validateField(field, formData[field])) {
        hasErrors = true;
      }
    });
    
    // Check required fields
    const newErrors = { ...errors };
    if (!formData.harvest) {
      newErrors.harvest = 'Harvest is required';
      hasErrors = true;
    }
    
    // Raw material is optional, but if provided, validate it
    if (formData.raw_material && !rawMaterials.find(rm => rm.id == formData.raw_material)) {
      newErrors.raw_material = 'Selected raw material is not available';
      hasErrors = true;
    }
    
    // Additional validation for grapes quantity
    if (!formData.grapes_used_kg || parseFloat(formData.grapes_used_kg) <= 0) {
      newErrors.grapes_used_kg = 'Grapes quantity is required and must be greater than 0';
      hasErrors = true;
    }
    
    if (hasErrors) {
      setErrors(newErrors);
      setIsSubmitting(false);
      return;
    }
    
    try {
      await onSave(formData);
    } catch (error) {
      console.error('Batch form submission error:', error);
      const errorMessage = error.message || 'An unexpected error occurred';
      setErrors({ submit: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = [
    { id: 1, name: 'Source Selection', icon: Package },
    { id: 2, name: 'Process Parameters', icon: Thermometer },
    { id: 3, name: 'Schedule & Status', icon: Calendar }
  ];

  const getCurrentStatus = () => {
    return statusOptions.find(status => status.value === formData.current_status) || statusOptions[0];
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-black/60 to-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[95vh] overflow-hidden border border-gray-100">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-8 py-6">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-purple-600/10"></div>
          <div className="relative flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Grape className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">
                  {batch ? 'Edit Fermentation Batch' : 'Create New Batch'}
                </h2>
                <p className="text-slate-300 text-sm mt-1">
                  Configure your wine fermentation process parameters
                </p>
              </div>
            </div>
            <button
              onClick={onCancel}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-all duration-200 hover:scale-105"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="px-8 py-6 bg-gradient-to-r from-gray-50 to-slate-50 border-b border-gray-100">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = currentStep >= step.id;
              const isCurrent = currentStep === step.id;
              
              return (
                <div key={step.id} className="flex items-center flex-1">
                  <div className="flex items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                      isActive 
                        ? isCurrent 
                          ? 'bg-gradient-to-r from-blue-500 to-purple-600 shadow-lg' 
                          : 'bg-emerald-500'
                        : 'bg-gray-200'
                    }`}>
                      {isActive && !isCurrent ? (
                        <CheckCircle size={20} className="text-white" />
                      ) : (
                        <Icon size={20} className={isActive ? 'text-white' : 'text-gray-500'} />
                      )}
                    </div>
                    <div className="ml-3">
                      <p className={`text-sm font-medium ${isActive ? 'text-gray-900' : 'text-gray-500'}`}>
                        Step {step.id}
                      </p>
                      <p className={`text-xs ${isActive ? 'text-gray-700' : 'text-gray-400'}`}>
                        {step.name}
                      </p>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-4 transition-all duration-500 ${
                      currentStep > step.id ? 'bg-emerald-400' : 'bg-gray-200'
                    }`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Content */}
        <div className="overflow-y-auto max-h-[calc(95vh-200px)]">
          <div className="px-8 py-6">
            {errors.submit && (
              <div className="mb-6 bg-gradient-to-r from-red-50 to-red-100 border-l-4 border-red-500 p-4 rounded-r-xl">
                <div className="flex items-center">
                  <AlertCircle className="w-5 h-5 text-red-500 mr-3" />
                  <p className="text-red-700 font-medium">{errors.submit}</p>
                </div>
              </div>
            )}

            <div className="space-y-8">
              {/* Source Selection Section */}
              <div className="bg-gradient-to-br from-blue-50/50 to-indigo-50/50 rounded-2xl p-6 border border-blue-100">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                    <Package className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Source Selection</h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">
                      Harvest Source *
                    </label>
                    <select
                      name="harvest"
                      value={formData.harvest}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 ${
                        errors.harvest ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <option value="">Select harvest source...</option>
                      {harvests.map(harvest => (
                        <option key={harvest.id} value={harvest.id}>
                          {harvest.vineyard?.name || 'Unknown Vineyard'} - {new Date(harvest.harvest_date).toLocaleDateString()}
                        </option>
                      ))}
                    </select>
                    {errors.harvest && (
                      <p className="text-sm text-red-600 flex items-center">
                        <AlertCircle size={14} className="mr-1" />
                        {errors.harvest}
                      </p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">
                      Raw Material (Grapes) *
                    </label>
                    <select
                      name="raw_material"
                      value={formData.raw_material}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 ${
                        errors.raw_material ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <option value="">Select grape variety (optional)...</option>
                      {rawMaterials.map(material => (
                        <option key={material.id} value={material.id}>
                          {material.material_type?.name || 'Unknown Type'} - {material.quantity}kg available
                        </option>
                      ))}
                    </select>
                    {errors.raw_material && (
                      <p className="text-sm text-red-600 flex items-center">
                        <AlertCircle size={14} className="mr-1" />
                        {errors.raw_material}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">
                      Batch Volume *
                    </label>
                    <select
                      name="volume_liters"
                      value={formData.volume_liters}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 border-gray-200 hover:border-gray-300"
                      required
                    >
                      {volumeOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">
                      Grapes Used (kg) *
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        name="grapes_used_kg"
                        value={formData.grapes_used_kg}
                        onChange={handleChange}
                        step="0.1"
                        min="0"
                        max={availableGrapes}
                        className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 ${
                          errors.grapes_used_kg ? 'border-red-500 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                        }`}
                        placeholder="Enter amount in kg"
                        required
                      />
                      <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                        <Grape className="w-5 h-5 text-gray-400" />
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <p className="text-sm text-emerald-600 font-medium">
                        Available: {availableGrapes}kg
                      </p>
                      {errors.grapes_used_kg && (
                        <p className="text-sm text-red-600 flex items-center">
                          <AlertCircle size={14} className="mr-1" />
                          {errors.grapes_used_kg}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Process Parameters Section */}
              <div className="bg-gradient-to-br from-purple-50/50 to-pink-50/50 rounded-2xl p-6 border border-purple-100">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                    <Thermometer className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Process Parameters</h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">
                      Wine Type *
                    </label>
                    <select
                      name="wine_type"
                      value={formData.wine_type}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300 border-gray-200"
                      required
                    >
                      <option value="red">Red Wine</option>
                      <option value="white">White Wine</option>
                      <option value="rose">Rosé Wine</option>
                      <option value="sparkling">Sparkling Wine</option>
                    </select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">
                      Target Temperature (°C)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        name="target_temperature"
                        value={formData.target_temperature}
                        onChange={handleChange}
                        step="0.1"
                        className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300 ${
                          errors.target_temperature ? 'border-red-500 bg-red-50' : 'border-gray-200'
                        }`}
                        placeholder="e.g., 22.0"
                        min="10"
                        max="35"
                      />
                      <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                        <Thermometer className="w-5 h-5 text-gray-400" />
                      </div>
                    </div>
                    {errors.target_temperature && (
                      <p className="text-sm text-red-600 flex items-center mt-1">
                        <AlertCircle size={14} className="mr-1" />
                        {errors.target_temperature}
                      </p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">
                      Target Humidity (%)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        name="target_humidity"
                        value={formData.target_humidity}
                        onChange={handleChange}
                        step="0.1"
                        min="30"
                        max="95"
                        className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300 ${
                          errors.target_humidity ? 'border-red-500 bg-red-50' : 'border-gray-200'
                        }`}
                        placeholder="e.g., 75.0"
                      />
                      <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                        <Droplets className="w-5 h-5 text-gray-400" />
                      </div>
                    </div>
                    {errors.target_humidity && (
                      <p className="text-sm text-red-600 flex items-center mt-1">
                        <AlertCircle size={14} className="mr-1" />
                        {errors.target_humidity}
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="mt-6">
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    Grape Variety
                  </label>
                  <input
                    type="text"
                    name="grape_variety"
                    value={formData.grape_variety}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300 border-gray-200"
                    placeholder="e.g., Cabernet Sauvignon, Chardonnay"
                  />
                </div>
              </div>

              {/* Schedule & Status Section */}
              <div className="bg-gradient-to-br from-emerald-50/50 to-teal-50/50 rounded-2xl p-6 border border-emerald-100">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Schedule & Status</h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">
                      Start Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      name="start_date"
                      value={formData.start_date}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-emerald-100 focus:border-emerald-500 hover:border-gray-300 ${
                        errors.start_date ? 'border-red-500 bg-red-50' : 'border-gray-200'
                      }`}
                      required
                    />
                    {errors.start_date && (
                      <p className="text-sm text-red-600 flex items-center mt-1">
                        <AlertCircle size={14} className="mr-1" />
                        {errors.start_date}
                      </p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">
                      Expected Completion Date
                    </label>
                    <input
                      type="date"
                      name="expected_completion_date"
                      value={formData.expected_completion_date}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-emerald-100 focus:border-emerald-500 hover:border-gray-300 ${
                        errors.expected_completion_date ? 'border-red-500 bg-red-50' : 'border-gray-200'
                      }`}
                    />
                    {errors.expected_completion_date && (
                      <p className="text-sm text-red-600 flex items-center mt-1">
                        <AlertCircle size={14} className="mr-1" />
                        {errors.expected_completion_date}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-6">
                  <label className="block text-sm font-semibold text-gray-800 mb-3">
                    Fermentation Status
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {statusOptions.map(status => (
                      <label key={status.value} className="cursor-pointer">
                        <input
                          type="radio"
                          name="current_status"
                          value={status.value}
                          checked={formData.current_status === status.value}
                          onChange={handleChange}
                          className="sr-only"
                        />
                        <div className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                          formData.current_status === status.value
                            ? `bg-gradient-to-br ${status.color} text-white shadow-lg border-transparent transform scale-105`
                            : `${status.bg} ${status.text} border-gray-200 hover:border-gray-300 hover:shadow-md`
                        }`}>
                          <div className="text-center">
                            <p className="font-semibold text-sm">{status.label}</p>
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-8 py-6 bg-gradient-to-r from-gray-50 to-slate-50 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onCancel}
                className="px-6 py-3 bg-white border-2 border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 flex items-center space-x-2"
              >
                <X size={18} />
                <span>Cancel</span>
              </button>
              
              <button
                type="submit"
                disabled={isSubmitting}
                onClick={handleSubmit}
                className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-200 flex items-center space-x-2 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    <span>{batch ? 'Update Batch' : 'Create Batch'}</span>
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

export default BatchForm;