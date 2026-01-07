import React, { useState } from 'react';
import { X, Save } from 'lucide-react';

const AddReadingForm = ({ batch, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    temperature: '',
    humidity: '',
    sugar_content: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Validation functions
  const validateTemperature = (temp) => {
    if (!temp) return 'Temperature is required';
    const value = parseFloat(temp);
    if (isNaN(value)) return 'Temperature must be a valid number';
    if (value < 10) return 'Temperature must be at least 10°C';
    if (value > 35) return 'Temperature must not exceed 35°C';
    return null;
  };

  const validateHumidity = (humidity) => {
    if (!humidity) return 'Humidity is required';
    const value = parseFloat(humidity);
    if (isNaN(value)) return 'Humidity must be a valid number';
    if (value < 30) return 'Humidity must be at least 30%';
    if (value > 95) return 'Humidity must not exceed 95%';
    return null;
  };

  const validateSugarContent = (sugar) => {
    if (!sugar) return null; // Optional field
    const value = parseFloat(sugar);
    if (isNaN(value)) return 'Sugar content must be a valid number';
    if (value < 0) return 'Sugar content cannot be negative';
    if (value > 30) return 'Sugar content must not exceed 30°Bx';
    return null;
  };

  const validateField = (name, value) => {
    switch (name) {
      case 'temperature':
        return validateTemperature(value);
      case 'humidity':
        return validateHumidity(value);
      case 'sugar_content':
        return validateSugarContent(value);
      default:
        return null;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate all fields
    const tempError = validateTemperature(formData.temperature);
    const humidityError = validateHumidity(formData.humidity);
    const sugarError = validateSugarContent(formData.sugar_content);
    
    const newErrors = {
      temperature: tempError,
      humidity: humidityError,
      sugar_content: sugarError
    };
    
    // Remove null errors
    Object.keys(newErrors).forEach(key => {
      if (newErrors[key] === null) delete newErrors[key];
    });
    
    setErrors(newErrors);
    
    if (Object.keys(newErrors).length > 0) {
      return;
    }
    
    setLoading(true);
    
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:8000/api/production/fermentation-readings/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...formData,
          batch: batch.id,
          temperature: parseFloat(formData.temperature),
          humidity: parseFloat(formData.humidity),
          sugar_content: formData.sugar_content ? parseFloat(formData.sugar_content) : null
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create reading');
      }

      onSave();
      setFormData({ temperature: '', humidity: '', sugar_content: '' });
    } catch (error) {
      console.error('Error creating reading:', error);
      alert('Failed to create reading: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    setFormData({
      ...formData,
      [name]: value
    });
    
    // Real-time validation
    const error = validateField(name, value);
    setErrors(prev => ({ ...prev, [name]: error }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Add Reading for Batch #{batch.id}</h3>
          <button onClick={onCancel} className="text-gray-500 hover:text-gray-700">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Temperature (°C)
            </label>
            <input
              type="number"
              step="0.1"
              name="temperature"
              value={formData.temperature}
              onChange={handleChange}
              min="10"
              max="35"
              className={`w-full p-3 border-2 rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 ${
                errors.temperature ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-100'
              }`}
              placeholder="e.g., 22.5"
              required
            />
            {errors.temperature && <p className="text-red-500 text-sm mt-1">{errors.temperature}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Humidity (%)
            </label>
            <input
              type="number"
              step="0.1"
              name="humidity"
              value={formData.humidity}
              onChange={handleChange}
              min="30"
              max="95"
              className={`w-full p-3 border-2 rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 ${
                errors.humidity ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-100'
              }`}
              placeholder="e.g., 65.0"
              required
            />
            {errors.humidity && <p className="text-red-500 text-sm mt-1">{errors.humidity}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sugar Content (°Bx) - Optional
            </label>
            <input
              type="number"
              step="0.1"
              name="sugar_content"
              value={formData.sugar_content}
              onChange={handleChange}
              min="0"
              max="30"
              className={`w-full p-3 border-2 rounded-lg focus:outline-none focus:ring-2 transition-all duration-200 ${
                errors.sugar_content ? 'border-red-500 focus:border-red-500 focus:ring-red-100' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-100'
              }`}
              placeholder="e.g., 12.5"
            />
            {errors.sugar_content && <p className="text-red-500 text-sm mt-1">{errors.sugar_content}</p>}
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || errors.temperature || errors.humidity || errors.sugar_content || !formData.temperature || !formData.humidity}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center"
            >
              <Save size={16} className="mr-1" />
              {loading ? 'Saving...' : 'Save Reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddReadingForm;