import React, { useState, useEffect } from 'react';
import { X, Save, Wine, Calculator, Package, AlertCircle, CheckCircle } from 'lucide-react';

const WineProductCreation = ({ onSave, onCancel }) => {
  const [completedBatches, setCompletedBatches] = useState([]);
  const [formData, setFormData] = useState({
    batch_id: '',
    name: '',
    wine_type: 'RD',
    vintage: new Date().getFullYear(),
    unit_price: '',
    min_stock_level: 100,
    expiration_date: '',
    bottle_configurations: [
      { size_ml: 750, quantity: 0 }
    ]
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const bottleSizes = [
    { value: 375, label: '375ml (Half Bottle)' },
    { value: 750, label: '750ml (Standard)' },
    { value: 1500, label: '1.5L (Magnum)' }
  ];

  const wineTypes = [
    { value: 'RD', label: 'Red Wine' },
    { value: 'WT', label: 'White Wine' },
    { value: 'RS', label: 'Rosé Wine' },
    { value: 'SP', label: 'Sparkling Wine' }
  ];

  useEffect(() => {
    fetchCompletedBatches();
  }, []);

  const fetchCompletedBatches = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:8000/api/production/fermentation-batches/', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        const allBatches = data.results || data;
        // Filter for completed batches that haven't been fully converted
        const availableBatches = allBatches.filter(batch => {
          if (batch.current_status !== 'CP') return false;
          
          // Check if batch has remaining volume
          const estimatedVolume = getEstimatedVolume(batch);
          const usedVolume = batch.volume_used || 0;
          const remainingVolume = estimatedVolume - usedVolume;
          
          // Only show batches with significant remaining volume (more than 1L)
          return remainingVolume > 1.0;
        });
        setCompletedBatches(availableBatches);
      }
    } catch (error) {
      console.error('Error fetching completed batches:', error);
    }
  };

  const calculateBottles = (batch, bottleSizeMl) => {
    if (!batch || !bottleSizeMl) return 0;
    // Calculate volume from grapes used (assuming 70% yield and 1kg grapes = ~0.7L wine)
    // If no grapes_used_kg, use a default of 100kg for estimation
    const grapesUsed = batch.grapes_used_kg || 100;
    const estimatedVolumeLiters = grapesUsed * 0.7;
    return Math.floor((estimatedVolumeLiters * 1000) / bottleSizeMl);
  };

  const getEstimatedVolume = (batch) => {
    if (!batch) return 0;
    // If no grapes_used_kg, use a default of 100kg for estimation
    const grapesUsed = batch.grapes_used_kg || 100;
    return grapesUsed * 0.7;
  };

  const handleBatchChange = (e) => {
    const batchId = e.target.value;
    const selectedBatch = completedBatches.find(b => b.id == batchId);
    
    if (selectedBatch) {
      const updatedConfigs = formData.bottle_configurations.map(config => ({
        ...config,
        quantity: calculateBottles(selectedBatch, config.size_ml)
      }));

      setFormData(prev => ({
        ...prev,
        batch_id: batchId,
        name: `${selectedBatch.grape_variety || 'Premium'} ${selectedBatch.wine_type} Wine`,
        wine_type: selectedBatch.wine_type === 'red' ? 'RD' : 
                  selectedBatch.wine_type === 'white' ? 'WT' :
                  selectedBatch.wine_type === 'rose' ? 'RS' : 'SP',
        bottle_configurations: updatedConfigs
      }));
    }
  };

  const handleBottleConfigChange = (index, field, value) => {
    const selectedBatch = completedBatches.find(b => b.id == formData.batch_id);
    const updatedConfigs = [...formData.bottle_configurations];
    
    if (field === 'size_ml') {
      updatedConfigs[index] = {
        ...updatedConfigs[index],
        size_ml: parseInt(value),
        quantity: selectedBatch ? calculateBottles(selectedBatch, parseInt(value)) : 0
      };
    } else {
      updatedConfigs[index][field] = value;
    }
    
    setFormData(prev => ({ ...prev, bottle_configurations: updatedConfigs }));
  };

  const addBottleConfiguration = () => {
    const selectedBatch = completedBatches.find(b => b.id == formData.batch_id);
    setFormData(prev => ({
      ...prev,
      bottle_configurations: [
        ...prev.bottle_configurations,
        { 
          size_ml: 750, 
          quantity: selectedBatch ? calculateBottles(selectedBatch, 750) : 0 
        }
      ]
    }));
  };

  const removeBottleConfiguration = (index) => {
    setFormData(prev => ({
      ...prev,
      bottle_configurations: prev.bottle_configurations.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      // Validate form
      const newErrors = {};
      if (!formData.batch_id) newErrors.batch_id = 'Please select a completed batch';
      if (!formData.name.trim()) newErrors.name = 'Product name is required';
      if (!formData.unit_price || parseFloat(formData.unit_price) <= 0) {
        newErrors.unit_price = 'Valid unit price is required';
      }
      
      // Validate vintage year
      const currentYear = new Date().getFullYear();
      if (!formData.vintage || formData.vintage < 1900 || formData.vintage > currentYear) {
        newErrors.vintage = `Vintage year must be between 1900 and ${currentYear}`;
      }
      
      // Validate expiration date
      if (formData.expiration_date) {
        const expirationDate = new Date(formData.expiration_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (expirationDate <= today) {
          newErrors.expiration_date = 'Expiration date must be in the future';
        }
        
        // Check if expiration date is reasonable based on wine type
        const vintageDate = new Date(formData.vintage, 0, 1);
        const maxShelfLife = {
          'RD': 10, // Red wine: 10 years
          'WT': 5,  // White wine: 5 years
          'SP': 5,  // Sparkling wine: 5 years
          'RS': 3   // Rosé wine: 3 years
        };
        
        const maxExpirationDate = new Date(vintageDate);
        maxExpirationDate.setFullYear(maxExpirationDate.getFullYear() + maxShelfLife[formData.wine_type]);
        
        if (expirationDate > maxExpirationDate) {
          const wineTypeName = wineTypes.find(t => t.value === formData.wine_type)?.label || 'this wine type';
          newErrors.expiration_date = `Expiration date too far in future. ${wineTypeName} typically lasts ${maxShelfLife[formData.wine_type]} years from vintage year.`;
        }
      }

      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        setLoading(false);
        return;
      }

      // Create wine products for each bottle configuration
      const token = localStorage.getItem('access_token');
      
      for (const config of formData.bottle_configurations) {
        if (config.quantity > 0) {
          const productData = {
            name: `${formData.name} (${config.size_ml}ml)`,
            wine_type: formData.wine_type,
            vintage: formData.vintage,
            quantity: config.quantity,
            unit_price: parseFloat(formData.unit_price),
            min_stock_level: formData.min_stock_level,
            bottle_size_ml: config.size_ml,
            expiration_date: formData.expiration_date || null
          };

          const response = await fetch('http://localhost:8000/api/inventory/wine-products/', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(productData)
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to create wine product');
          }
        }
      }

      // Update batch volume usage
      try {
        const totalVolumeUsed = formData.bottle_configurations.reduce((sum, config) => 
          sum + (config.quantity * config.size_ml), 0) / 1000;
        
        const selectedBatch = completedBatches.find(b => b.id == formData.batch_id);
        const currentUsed = selectedBatch?.volume_used || 0;
        const newTotalUsed = currentUsed + totalVolumeUsed;
        
        await fetch(`http://localhost:8000/api/production/fermentation-batches/${formData.batch_id}/`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ volume_used: newTotalUsed })
        });
      } catch (batchError) {
        console.warn('Could not update batch volume usage:', batchError);
      }

      alert('Wine products created successfully!');
      onSave();
    } catch (error) {
      console.error('Error creating wine products:', error);
      setErrors({ submit: error.message });
    } finally {
      setLoading(false);
    }
  };

  const selectedBatch = completedBatches.find(b => b.id == formData.batch_id);
  const totalBottles = formData.bottle_configurations.reduce((sum, config) => sum + (config.quantity || 0), 0);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[95vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <Wine className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Create Wine Products</h3>
                <p className="text-purple-100 text-sm">Convert completed batch to wine products</p>
              </div>
            </div>
            <button 
              onClick={onCancel} 
              className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center hover:bg-white/30 transition-colors"
            >
              <X size={18} className="text-white" />
            </button>
          </div>
        </div>

        {/* Form */}
        <div className="overflow-y-auto max-h-[calc(95vh-140px)]">
          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            {errors.submit && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl">
                <div className="flex items-center">
                  <AlertCircle className="w-5 h-5 text-red-500 mr-3" />
                  <p className="text-red-700 font-medium">{errors.submit}</p>
                </div>
              </div>
            )}

            {/* Batch Selection */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">Select Completed Batch</h4>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    Available Completed Batches *
                  </label>
                  <select
                    value={formData.batch_id}
                    onChange={handleBatchChange}
                    className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 ${
                      errors.batch_id ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                    required
                  >
                    <option value="">Select a completed batch...</option>
                    {completedBatches.map(batch => (
                      <option key={batch.id} value={batch.id}>
                        Batch #{batch.id} - {batch.grape_variety || 'Premium Grapes'} ({getEstimatedVolume(batch).toFixed(1)}L est.) - {new Date(batch.start_date).toLocaleDateString()}
                      </option>
                    ))}
                  </select>
                  {errors.batch_id && (
                    <p className="text-sm text-red-600 flex items-center mt-1">
                      <AlertCircle size={14} className="mr-1" />
                      {errors.batch_id}
                    </p>
                  )}
                </div>

                {selectedBatch && (
                  <div className="bg-white rounded-xl p-4 border border-gray-200">
                    <h5 className="font-semibold text-gray-900 mb-2">Batch Details</h5>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Volume:</span>
                        <span className="ml-2 font-medium">{getEstimatedVolume(selectedBatch).toFixed(1)}L (estimated)</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Wine Type:</span>
                        <span className="ml-2 font-medium capitalize">{selectedBatch.wine_type}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Grape Variety:</span>
                        <span className="ml-2 font-medium">{selectedBatch.grape_variety || 'Not specified'}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Completion:</span>
                        <span className="ml-2 font-medium text-green-600">100%</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Product Details */}
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-100">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">Product Information</h4>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 ${
                      errors.name ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                    placeholder="Enter product name"
                    required
                  />
                  {errors.name && (
                    <p className="text-sm text-red-600 flex items-center mt-1">
                      <AlertCircle size={14} className="mr-1" />
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    Wine Type
                  </label>
                  <select
                    value={formData.wine_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, wine_type: e.target.value }))}
                    className="w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 border-gray-200 hover:border-gray-300"
                  >
                    {wineTypes.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    Vintage Year *
                  </label>
                  <input
                    type="number"
                    value={formData.vintage}
                    onChange={(e) => setFormData(prev => ({ ...prev, vintage: parseInt(e.target.value) }))}
                    className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 ${
                      errors.vintage ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                    min="1900"
                    max={new Date().getFullYear()}
                    required
                  />
                  {errors.vintage && (
                    <p className="text-sm text-red-600 flex items-center mt-1">
                      <AlertCircle size={14} className="mr-1" />
                      {errors.vintage}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    Unit Price ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.unit_price}
                    onChange={(e) => setFormData(prev => ({ ...prev, unit_price: e.target.value }))}
                    className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 ${
                      errors.unit_price ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                    placeholder="0.00"
                    required
                  />
                  {errors.unit_price && (
                    <p className="text-sm text-red-600 flex items-center mt-1">
                      <AlertCircle size={14} className="mr-1" />
                      {errors.unit_price}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    Expiration Date
                  </label>
                  <input
                    type="date"
                    value={formData.expiration_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, expiration_date: e.target.value }))}
                    className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 ${
                      errors.expiration_date ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                    min={new Date().toISOString().split('T')[0]}
                  />
                  {errors.expiration_date && (
                    <p className="text-sm text-red-600 flex items-center mt-1">
                      <AlertCircle size={14} className="mr-1" />
                      {errors.expiration_date}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    Leave empty for automatic calculation based on wine type
                  </p>
                </div>
              </div>
            </div>

            {/* Bottle Configurations */}
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-100">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-semibold text-gray-900">Bottle Configurations</h4>
                <button
                  type="button"
                  onClick={addBottleConfiguration}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
                >
                  <Package size={16} />
                  <span>Add Size</span>
                </button>
              </div>

              <div className="space-y-4">
                {formData.bottle_configurations.map((config, index) => (
                  <div key={index} className="bg-white rounded-xl p-4 border border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                      <h5 className="font-semibold text-gray-900">Configuration {index + 1}</h5>
                      {formData.bottle_configurations.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeBottleConfiguration(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Bottle Size
                        </label>
                        <select
                          value={config.size_ml}
                          onChange={(e) => handleBottleConfigChange(index, 'size_ml', e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        >
                          {bottleSizes.map(size => (
                            <option key={size.value} value={size.value}>
                              {size.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Calculated Bottles
                        </label>
                        <div className="flex items-center space-x-2">
                          <input
                            type="number"
                            value={config.quantity}
                            readOnly
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-700"
                          />
                          <Calculator size={16} className="text-gray-400" />
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Volume Used
                        </label>
                        <div className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-700">
                          {selectedBatch ? ((config.quantity * config.size_ml) / 1000).toFixed(1) : 0}L
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {selectedBatch && (
                <div className="mt-4 bg-white rounded-xl p-4 border border-gray-200">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Total Bottles:</span>
                    <span className="font-semibold text-green-600">{totalBottles.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-1">
                    <span className="text-gray-600">Total Volume Used:</span>
                    <span className="font-semibold text-blue-600">
                      {(formData.bottle_configurations.reduce((sum, config) => 
                        sum + (config.quantity * config.size_ml), 0) / 1000).toFixed(1)}L / {getEstimatedVolume(selectedBatch).toFixed(1)}L
                      {((formData.bottle_configurations.reduce((sum, config) => 
                        sum + (config.quantity * config.size_ml), 0) / 1000) >= getEstimatedVolume(selectedBatch)) && 
                        <span className="ml-2 text-green-600 font-bold">(100% Used)</span>
                      }
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={onCancel}
                className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !formData.batch_id}
                className="px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all duration-200 flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Creating Products...</span>
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    <span>Create Wine Products</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default WineProductCreation;