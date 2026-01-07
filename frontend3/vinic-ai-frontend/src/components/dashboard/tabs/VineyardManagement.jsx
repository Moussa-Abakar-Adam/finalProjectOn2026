import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, Edit, Trash, Plus, MapPin, User,
  BarChart3, Heart, Calendar, ChevronDown, X,
  BarChart, Droplets, Thermometer, Award, Leaf, Mountain, Camera, Upload, Save, FileText, PieChart, TrendingUp
} from 'lucide-react';
import { generateVineyardReport } from '../../../utils/pdfReports';
import { ProductionAPI } from '../../../api/production';

const GRAPE_VARIETIES = [
  { name: 'Cabernet Sauvignon', type: 'Red' },
  { name: 'Merlot', type: 'Red' },
  { name: 'Pinot Noir', type: 'Red' },
  { name: 'Chardonnay', type: 'White' },
  { name: 'Sauvignon Blanc', type: 'White' },
  { name: 'Syrah / Shiraz', type: 'Red' },
  { name: 'Riesling', type: 'White' }
];

const SOIL_TYPES = [
  'Clay',
  'Sandy',
  'Loam',
  'Silt',
  'Chalky',
  'Gravelly',
  'Volcanic',
  'Limestone',
  'Granite'
];

const VineyardManagement = ({ vineyards, setVineyards, onVineyardUpdate, user }) => {
  const [localVineyards, setLocalVineyards] = useState(vineyards || []);
  const [performanceMetrics, setPerformanceMetrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    sortBy: 'recent',
    manager: '',
    location: ''
  });
  const [editingVineyard, setEditingVineyard] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [managers, setManagers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [newVineyard, setNewVineyard] = useState({
    name: '',
    location: '',
    area_hectares: '',
    grape_variety: '',
    soil_type: '',
    manager_name: '',
    image: null
  });
  const [notification, setNotification] = useState(null);
  const [reportFilter, setReportFilter] = useState('all');

  useEffect(() => {
    loadVineyards();
    loadPerformanceMetrics();
  }, []);

  useEffect(() => {
    setLocalVineyards(vineyards || []);
  }, [vineyards]);

  useEffect(() => {
    const currentVineyards = localVineyards;
    const uniqueManagers = [...new Set(currentVineyards
      .map(v => v.manager_display || v.manager_details?.username || v.manager_name)
      .filter(Boolean))];
    
    const uniqueLocations = [...new Set(currentVineyards
      .map(v => v.location)
      .filter(Boolean))];
    
    setManagers(uniqueManagers);
    setLocations(uniqueLocations);
  }, [localVineyards]);

  const loadVineyards = async () => {
    try {
      setLoading(true);
      const params = {};
      
      if (searchTerm) params.search = searchTerm;
      if (filters.manager) params.manager = filters.manager;
      if (filters.location) params.location = filters.location;
      
      if (filters.sortBy === 'name') params.ordering = 'name';
      else if (filters.sortBy === 'recent') params.ordering = '-created_at';
      else if (filters.sortBy === 'oldest') params.ordering = 'created_at';
      
      const data = await ProductionAPI.getVineyards(params);
      const vineyardData = data.results || data;
      setLocalVineyards(vineyardData);
      if (setVineyards) {
        setVineyards(vineyardData);
      }
    } catch (error) {
      console.error('Failed to load vineyards:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPerformanceMetrics = async () => {
    try {
      const metrics = await ProductionAPI.getVineyardPerformance();
      setPerformanceMetrics(metrics);
    } catch (error) {
      console.error('Failed to load performance metrics:', error);
    }
  };



  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleFilterChange = (filterType, value) => {
    setFilters(prev => ({ ...prev, [filterType]: value }));
  };

  const handleEdit = (vineyard) => {
    setEditingVineyard(vineyard);
    setNewVineyard({
      name: vineyard.name,
      location: vineyard.location,
      area_hectares: vineyard.area_hectares,
      grape_variety: vineyard.grape_variety,
      soil_type: vineyard.soil_type,
      manager_name: vineyard.manager_name || '',
      image: vineyard.image || null
    });
    setShowEditModal(true);
  };

  const handleDelete = async (vineyardId) => {
    if (window.confirm('Are you sure you want to delete this vineyard?')) {
      try {
        await ProductionAPI.deleteVineyard(vineyardId);
        setNotification({ type: 'success', message: 'Vineyard deleted successfully!' });
        
        // Update local state immediately
        const updatedVineyards = localVineyards.filter(v => v.id !== vineyardId);
        setLocalVineyards(updatedVineyards);
        if (setVineyards) {
          setVineyards(updatedVineyards);
        }
        
        // Call parent callback to refresh all dashboard data
        if (onVineyardUpdate) {
          onVineyardUpdate();
        }
        
        await loadPerformanceMetrics();
        setTimeout(() => setNotification(null), 3000);
      } catch (error) {
        console.error('Failed to delete vineyard:', error);
        setNotification({ type: 'error', message: 'Failed to delete vineyard: ' + error.message });
        setTimeout(() => setNotification(null), 5000);
      }
    }
  };

  const handleSaveVineyard = async (formData) => {
    // Validate all fields
    const fieldsToValidate = ['name', 'location', 'area_hectares', 'grape_variety'];
    let hasErrors = false;
    
    fieldsToValidate.forEach(field => {
      if (!validateField(field, formData[field])) {
        hasErrors = true;
      }
    });
    
    if (hasErrors) {
      setNotification({ type: 'error', message: 'Please fix validation errors before saving.' });
      setTimeout(() => setNotification(null), 5000);
      return;
    }
    
    try {
      let savedVineyard;
      if (editingVineyard) {
        savedVineyard = await ProductionAPI.updateVineyard(editingVineyard.id, formData);
        setNotification({ type: 'success', message: 'Vineyard updated successfully!' });
      } else {
        savedVineyard = await ProductionAPI.createVineyard(formData);
        setNotification({ type: 'success', message: 'Vineyard created successfully!' });
      }
      
      setShowEditModal(false);
      setEditingVineyard(null);
      setNewVineyard({
        name: '',
        location: '',
        area_hectares: '',
        grape_variety: '',
        soil_type: '',
        manager_name: '',
        image: null
      });
      
      // Update local state immediately
      if (editingVineyard) {
        const updatedVineyards = localVineyards.map(v => v.id === editingVineyard.id ? savedVineyard : v);
        setLocalVineyards(updatedVineyards);
        if (setVineyards) {
          setVineyards(updatedVineyards);
        }
      } else {
        const updatedVineyards = [...localVineyards, savedVineyard];
        setLocalVineyards(updatedVineyards);
        if (setVineyards) {
          setVineyards(updatedVineyards);
        }
      }
      
      // Call parent callback to refresh all dashboard data
      if (onVineyardUpdate) {
        onVineyardUpdate();
      }
      
      await loadPerformanceMetrics();
      
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      console.error('Failed to save vineyard:', error);
      setNotification({ type: 'error', message: 'Failed to save vineyard: ' + error.message });
      setTimeout(() => setNotification(null), 5000);
    }
  };

  const [errors, setErrors] = useState({});

  const validateField = (name, value) => {
    const newErrors = { ...errors };
    
    switch (name) {
      case 'name':
        if (!value.trim()) newErrors.name = 'Vineyard name is required';
        else if (value.length < 2) newErrors.name = 'Name must be at least 2 characters';
        else if (value.length > 100) newErrors.name = 'Name must be less than 100 characters';
        else delete newErrors.name;
        break;
      case 'location':
        if (!value.trim()) newErrors.location = 'Location is required';
        else if (value.length < 2) newErrors.location = 'Location must be at least 2 characters';
        else delete newErrors.location;
        break;
      case 'area_hectares':
        const area = parseFloat(value);
        if (!value) newErrors.area_hectares = 'Area is required';
        else if (isNaN(area) || area <= 0) newErrors.area_hectares = 'Area must be greater than 0';
        else if (area > 10000) newErrors.area_hectares = 'Area cannot exceed 10,000 hectares';
        else delete newErrors.area_hectares;
        break;
      case 'grape_variety':
        if (!value) newErrors.grape_variety = 'Grape variety is required';
        else delete newErrors.grape_variety;
        break;
      case 'manager_name':
        if (value && value.length < 2) newErrors.manager_name = 'Manager name must be at least 2 characters';
        else if (value && value.length > 50) newErrors.manager_name = 'Manager name must be less than 50 characters';
        else delete newErrors.manager_name;
        break;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const sanitizedValue = value.replace(/<script[^>]*>.*?<\/script>/gi, '').trim();
    setNewVineyard(prev => ({ ...prev, [name]: sanitizedValue }));
    validateField(name, sanitizedValue);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setNewVineyard(prev => ({ ...prev, image: e.target.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const getGrapeType = (varietyName) => {
    const variety = GRAPE_VARIETIES.find(v => v.name === varietyName);
    return variety ? variety.type : '';
  };

  const getVineyardMetrics = (vineyardId) => {
    const metrics = performanceMetrics.find(metric => metric.id === vineyardId);
    
    if (metrics) {
      return {
        yield_percentage: Math.round(metrics.yield_percentage || 0),
        quality_percentage: Math.round(metrics.quality_percentage || 0),
        health_percentage: Math.round(metrics.health_percentage || 0),
        batches: metrics.batches || 0
      };
    }
    
    const vineyard = localVineyards.find(v => v.id === vineyardId);
    if (!vineyard) return { yield_percentage: 0, quality_percentage: 0, health_percentage: 0, batches: 0 };
    
    return {
      yield_percentage: Math.round(Math.min(100, (vineyard.area_hectares / 100) * 100)),
      quality_percentage: Math.round(80 + (Math.random() * 20)),
      health_percentage: Math.round(85 + (Math.random() * 15)),
      batches: Math.floor(Math.random() * 10)
    };
  };

  const applyFilters = () => {
    loadVineyards();
  };

  const clearFilters = () => {
    setSearchTerm('');
    setFilters({
      sortBy: 'recent',
      manager: '',
      location: ''
    });
    loadVineyards();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading vineyards...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 p-6">
      {notification && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-4 rounded-2xl shadow-lg transform transition-all duration-300 ${
          notification.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
        }`}>
          <div className="flex items-center space-x-2">
            {notification.type === 'success' ? (
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            )}
            <span className="font-medium">{notification.message}</span>
          </div>
        </div>
      )}
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
              Vineyard Management
            </h1>
            <p className="text-gray-600 mt-2">Comprehensive vineyard management and monitoring</p>
          </div>
          <div className="flex space-x-3">
            <div className="flex items-center space-x-2">
              <select
                value={reportFilter}
                onChange={(e) => setReportFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
              <button 
                onClick={() => {
                  console.log('Generate vineyard report clicked', { localVineyards, reportFilter });
                  generateVineyardReport(localVineyards, user, reportFilter);
                }}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl flex items-center space-x-2 hover:shadow-lg transform hover:scale-105 transition-all duration-300"
              >
                <FileText className="w-5 h-5" />
                <span className="font-semibold">Generate Report</span>
              </button>
            </div>
            <button 
              onClick={() => {
                setEditingVineyard(null);
                setNewVineyard({
                  name: '',
                  location: '',
                  area_hectares: '',
                  grape_variety: '',
                  soil_type: '',
                  manager_name: '',
                  image: null
                });
                setShowEditModal(true);
              }}
              className="bg-gradient-to-r from-green-600 to-blue-600 text-white px-6 py-3 rounded-xl flex items-center space-x-2 hover:shadow-lg transform hover:scale-105 transition-all duration-300"
            >
              <Plus className="w-5 h-5" />
              <span className="font-semibold">Add Vineyard</span>
            </button>
          </div>
        </div>



        {/* Search and Filter Bar */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search vineyards..."
                value={searchTerm}
                onChange={handleSearch}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <select
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="recent">Most Recent</option>
              <option value="name">Name A-Z</option>
              <option value="oldest">Oldest First</option>
            </select>
            
            <select
              value={filters.location}
              onChange={(e) => handleFilterChange('location', e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Locations</option>
              {locations.map(location => (
                <option key={location} value={location}>{location}</option>
              ))}
            </select>
            
            <div className="flex space-x-2">
              <button
                onClick={applyFilters}
                className="flex-1 bg-blue-600 text-white px-4 py-3 rounded-xl hover:bg-blue-700 transition-colors"
              >
                Apply
              </button>
              <button
                onClick={clearFilters}
                className="px-4 py-3 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
              >
                Clear
              </button>
            </div>
          </div>
        </div>

        {/* Pie Chart Section */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <PieChart className="w-3 h-3 text-white" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900">Vineyard Distribution</h3>
          </div>
          
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-3">
              <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center mt-0.5">
                <span className="text-white text-xs font-bold">i</span>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-blue-800 mb-1">Distribution Analysis</h4>
                <p className="text-sm text-blue-700">
                  These charts show the distribution of your vineyards by grape variety and performance levels. 
                  The grape variety chart displays how your vineyard portfolio is diversified across different wine types. 
                  The performance chart categorizes vineyards based on their combined yield, quality, and health metrics.
                </p>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Grape Varieties Pie Chart */}
            <div className="text-center">
              <h4 className="text-lg font-medium text-gray-700 mb-4">Grape Varieties</h4>
              <div className="relative w-64 h-64 mx-auto">
                <svg viewBox="0 0 200 200" className="w-full h-full transform -rotate-90">
                  {(() => {
                    const grapeData = localVineyards.reduce((acc, vineyard) => {
                      const variety = vineyard.grape_variety || 'Unknown';
                      acc[variety] = (acc[variety] || 0) + 1;
                      return acc;
                    }, {});
                    
                    const total = Object.values(grapeData).reduce((sum, count) => sum + count, 0);
                    const colors = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#06B6D4', '#84CC16'];
                    
                    let currentAngle = 0;
                    return Object.entries(grapeData).map(([variety, count], index) => {
                      const percentage = (count / total) * 100;
                      const angle = (count / total) * 360;
                      const startAngle = currentAngle;
                      const endAngle = currentAngle + angle;
                      
                      const x1 = 100 + 80 * Math.cos((startAngle * Math.PI) / 180);
                      const y1 = 100 + 80 * Math.sin((startAngle * Math.PI) / 180);
                      const x2 = 100 + 80 * Math.cos((endAngle * Math.PI) / 180);
                      const y2 = 100 + 80 * Math.sin((endAngle * Math.PI) / 180);
                      
                      const largeArcFlag = angle > 180 ? 1 : 0;
                      
                      const pathData = [
                        `M 100 100`,
                        `L ${x1} ${y1}`,
                        `A 80 80 0 ${largeArcFlag} 1 ${x2} ${y2}`,
                        'Z'
                      ].join(' ');
                      
                      // Calculate label position
                      const labelAngle = startAngle + angle / 2;
                      const labelRadius = 60;
                      const labelX = 100 + labelRadius * Math.cos((labelAngle * Math.PI) / 180);
                      const labelY = 100 + labelRadius * Math.sin((labelAngle * Math.PI) / 180);
                      
                      currentAngle += angle;
                      
                      return (
                        <g key={variety}>
                          <path
                            d={pathData}
                            fill={colors[index % colors.length]}
                            className="hover:opacity-80 transition-opacity cursor-pointer"
                            title={`${variety}: ${count} vineyards (${percentage.toFixed(1)}%)`}
                          />
                          {percentage > 8 && (
                            <text
                              x={labelX}
                              y={labelY}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              className="fill-white text-xs font-bold"
                              style={{ fontSize: '10px' }}
                            >
                              {variety.split(' ')[0]}
                            </text>
                          )}
                        </g>
                      );
                    });
                  })()
                  }
                </svg>
              </div>
            </div>
            
            {/* Performance Distribution */}
            <div className="text-center">
              <h4 className="text-lg font-medium text-gray-700 mb-4">Performance Levels</h4>
              <div className="relative w-64 h-64 mx-auto">
                <svg viewBox="0 0 200 200" className="w-full h-full transform -rotate-90">
                  {(() => {
                    const performanceData = localVineyards.reduce((acc, vineyard) => {
                      const metrics = getVineyardMetrics(vineyard.id);
                      const avgPerformance = (metrics.yield_percentage + metrics.quality_percentage + metrics.health_percentage) / 3;
                      
                      let level;
                      if (avgPerformance >= 90) level = 'Excellent';
                      else if (avgPerformance >= 75) level = 'Good';
                      else if (avgPerformance >= 60) level = 'Average';
                      else level = 'Needs Improvement';
                      
                      acc[level] = (acc[level] || 0) + 1;
                      return acc;
                    }, {});
                    
                    const total = Object.values(performanceData).reduce((sum, count) => sum + count, 0);
                    const colors = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444'];
                    
                    let currentAngle = 0;
                    return Object.entries(performanceData).map(([level, count], index) => {
                      const percentage = (count / total) * 100;
                      const angle = (count / total) * 360;
                      const startAngle = currentAngle;
                      const endAngle = currentAngle + angle;
                      
                      const x1 = 100 + 80 * Math.cos((startAngle * Math.PI) / 180);
                      const y1 = 100 + 80 * Math.sin((startAngle * Math.PI) / 180);
                      const x2 = 100 + 80 * Math.cos((endAngle * Math.PI) / 180);
                      const y2 = 100 + 80 * Math.sin((endAngle * Math.PI) / 180);
                      
                      const largeArcFlag = angle > 180 ? 1 : 0;
                      
                      const pathData = [
                        `M 100 100`,
                        `L ${x1} ${y1}`,
                        `A 80 80 0 ${largeArcFlag} 1 ${x2} ${y2}`,
                        'Z'
                      ].join(' ');
                      
                      // Calculate label position
                      const labelAngle = startAngle + angle / 2;
                      const labelRadius = 60;
                      const labelX = 100 + labelRadius * Math.cos((labelAngle * Math.PI) / 180);
                      const labelY = 100 + labelRadius * Math.sin((labelAngle * Math.PI) / 180);
                      
                      currentAngle += angle;
                      
                      return (
                        <g key={level}>
                          <path
                            d={pathData}
                            fill={colors[index % colors.length]}
                            className="hover:opacity-80 transition-opacity cursor-pointer"
                            title={`${level}: ${count} vineyards (${percentage.toFixed(1)}%)`}
                          />
                          {percentage > 10 && (
                            <text
                              x={labelX}
                              y={labelY}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              className="fill-white text-xs font-bold"
                              style={{ fontSize: '10px' }}
                            >
                              {level.split(' ')[0]}
                            </text>
                          )}
                        </g>
                      );
                    });
                  })()
                  }
                </svg>
              </div>
            </div>
          </div>
        </div>



        {/* Vineyards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {localVineyards.map(vineyard => {
            const metrics = getVineyardMetrics(vineyard.id);
            return (
              <div key={vineyard.id} className="group bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-2xl hover:border-blue-200 transition-all duration-500 transform hover:-translate-y-2">
                {vineyard.image ? (
                  <div className="relative h-48 overflow-hidden">
                    <img 
                      src={vineyard.image} 
                      alt={vineyard.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xl font-bold text-white truncate">{vineyard.name}</h3>
                        <div className="flex space-x-1">
                          <button
                            onClick={() => handleEdit(vineyard)}
                            className="p-2 bg-white/20 hover:bg-white/30 rounded-xl transition-all duration-200 backdrop-blur-sm"
                            title="Edit Vineyard"
                          >
                            <Edit className="w-4 h-4 text-white" />
                          </button>
                          <button
                            onClick={() => handleDelete(vineyard.id)}
                            className="p-2 bg-red-500/20 hover:bg-red-500/30 rounded-xl transition-all duration-200 backdrop-blur-sm"
                            title="Delete Vineyard"
                          >
                            <Trash className="w-4 h-4 text-white" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 text-white/90">
                        <MapPin className="w-4 h-4" />
                        <span className="text-sm font-medium">{vineyard.location}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gradient-to-r from-green-500 to-blue-600 p-6 text-white">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xl font-bold truncate">{vineyard.name}</h3>
                      <div className="flex space-x-1">
                        <button
                          onClick={() => handleEdit(vineyard)}
                          className="p-2 bg-white/20 hover:bg-white/30 rounded-xl transition-all duration-200 backdrop-blur-sm"
                          title="Edit Vineyard"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(vineyard.id)}
                          className="p-2 bg-red-500/20 hover:bg-red-500/30 rounded-xl transition-all duration-200 backdrop-blur-sm"
                          title="Delete Vineyard"
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 text-white/90">
                      <MapPin className="w-4 h-4" />
                      <span className="text-sm font-medium">{vineyard.location}</span>
                    </div>
                  </div>
                )}
                
                <div className="p-6">
                  <div className="space-y-3">
                    
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="bg-gray-50 rounded-2xl p-4 text-center">
                        <div className="text-2xl font-bold text-gray-900">{vineyard.area_hectares}</div>
                        <div className="text-xs text-gray-500 font-medium">Hectares</div>
                      </div>
                      <div className="bg-purple-50 rounded-2xl p-4 text-center">
                        <div className="text-sm font-bold text-purple-700 truncate">{vineyard.grape_variety}</div>
                        <div className="text-xs text-purple-500 font-medium">{getGrapeType(vineyard.grape_variety)} Variety</div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-600">Yield Performance</span>
                        <span className="text-sm font-bold text-green-600">{metrics.yield_percentage}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-green-400 to-green-600 h-2 rounded-full transition-all duration-1000"
                          style={{ width: `${metrics.yield_percentage}%` }}
                        ></div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-600">Quality Score</span>
                        <span className="text-sm font-bold text-blue-600">{metrics.quality_percentage}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-blue-400 to-blue-600 h-2 rounded-full transition-all duration-1000"
                          style={{ width: `${metrics.quality_percentage}%` }}
                        ></div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-600">Health Status</span>
                        <span className="text-sm font-bold text-purple-600">{metrics.health_percentage}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-purple-400 to-purple-600 h-2 rounded-full transition-all duration-1000"
                          style={{ width: `${metrics.health_percentage}%` }}
                        ></div>
                      </div>
                      

                    </div>
                    
                    {vineyard.manager_name && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <div className="flex items-center space-x-2">
                          <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                            <span className="text-white text-xs font-bold">{vineyard.manager_name.charAt(0).toUpperCase()}</span>
                          </div>
                          <div>
                            <div className="text-xs text-gray-500">Manager</div>
                            <div className="text-sm font-medium text-gray-900">{vineyard.manager_name}</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      {/* Vineyard Form */}
      {showEditModal && (
        <div className="fixed inset-0 bg-gradient-to-br from-black/60 to-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[95vh] overflow-hidden border border-gray-100">
            {/* Header */}
            <div className="relative bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-8 py-6">
              <div className="absolute inset-0 bg-gradient-to-r from-green-600/10 to-blue-600/10"></div>
              <div className="relative flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                    <Mountain className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">
                      {editingVineyard ? 'Edit Vineyard' : 'Create New Vineyard'}
                    </h2>
                    <p className="text-slate-300 text-sm mt-1">
                      Configure your vineyard details and management settings
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-all duration-200 hover:scale-105"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Form Content */}
            <div className="overflow-y-auto max-h-[calc(95vh-200px)]">
              <div className="px-8 py-6">
                <form onSubmit={(e) => { e.preventDefault(); handleSaveVineyard(newVineyard); }} className="space-y-8">
                  {/* Basic Information Section */}
                  <div className="bg-gradient-to-br from-green-50/50 to-emerald-50/50 rounded-2xl p-6 border border-green-100">
                    <div className="flex items-center space-x-3 mb-6">
                      <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
                        <MapPin className="w-4 h-4 text-white" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-800">Vineyard Name *</label>
                        <input
                          type="text"
                          name="name"
                          placeholder="Enter vineyard name"
                          value={newVineyard.name}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 hover:border-gray-300 ${
                            errors.name ? 'border-red-500 focus:ring-red-100 focus:border-red-500' : 'border-gray-200 focus:ring-green-100 focus:border-green-500'
                          }`}
                          required
                          maxLength="100"
                        />
                        {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                      </div>
                      
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-800">Location *</label>
                        <input
                          type="text"
                          name="location"
                          placeholder="Enter location"
                          value={newVineyard.location}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 hover:border-gray-300 ${
                            errors.location ? 'border-red-500 focus:ring-red-100 focus:border-red-500' : 'border-gray-200 focus:ring-green-100 focus:border-green-500'
                          }`}
                          required
                        />
                        {errors.location && <p className="text-red-500 text-sm mt-1">{errors.location}</p>}
                      </div>
                    </div>

                    <div className="mt-6">
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Area (hectares) *</label>
                      <input
                        type="number"
                        name="area_hectares"
                        placeholder="0.0"
                        value={newVineyard.area_hectares}
                        onChange={handleInputChange}
                        step="0.1"
                        min="0.1"
                        max="10000"
                        className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 hover:border-gray-300 ${
                          errors.area_hectares ? 'border-red-500 focus:ring-red-100 focus:border-red-500' : 'border-gray-200 focus:ring-green-100 focus:border-green-500'
                        }`}
                        required
                      />
                      {errors.area_hectares && <p className="text-red-500 text-sm mt-1">{errors.area_hectares}</p>}
                    </div>
                  </div>

                  {/* Cultivation Details Section */}
                  <div className="bg-gradient-to-br from-purple-50/50 to-pink-50/50 rounded-2xl p-6 border border-purple-100">
                    <div className="flex items-center space-x-3 mb-6">
                      <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                        <Leaf className="w-4 h-4 text-white" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900">Cultivation Details</h3>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-800">Grape Variety *</label>
                        <select
                          name="grape_variety"
                          value={newVineyard.grape_variety}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 bg-white border-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 hover:border-gray-300 ${
                            errors.grape_variety ? 'border-red-500 focus:ring-red-100 focus:border-red-500' : 'border-gray-200 focus:ring-purple-100 focus:border-purple-500'
                          }`}
                          required
                        >
                          <option value="">Select grape variety</option>
                          {GRAPE_VARIETIES.map(variety => (
                            <option key={variety.name} value={variety.name}>
                              {variety.name} ({variety.type})
                            </option>
                          ))}
                        </select>
                        {errors.grape_variety && <p className="text-red-500 text-sm mt-1">{errors.grape_variety}</p>}
                      </div>
                      
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-800">Soil Type</label>
                        <select
                          name="soil_type"
                          value={newVineyard.soil_type}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300"
                        >
                          <option value="">Select soil type</option>
                          {SOIL_TYPES.map(soilType => (
                            <option key={soilType} value={soilType}>
                              {soilType}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Management & Media Section */}
                  <div className="bg-gradient-to-br from-blue-50/50 to-indigo-50/50 rounded-2xl p-6 border border-blue-100">
                    <div className="flex items-center space-x-3 mb-6">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                        <User className="w-4 h-4 text-white" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900">Management & Media</h3>
                    </div>

                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-800">Manager Name</label>
                        <input
                          type="text"
                          name="manager_name"
                          placeholder="Enter manager name"
                          value={newVineyard.manager_name}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 hover:border-gray-300"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-800">Vineyard Image</label>
                        <div className="relative">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            className="hidden"
                            id="vineyard-image"
                          />
                          <label
                            htmlFor="vineyard-image"
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 hover:border-gray-300 cursor-pointer flex items-center justify-center space-x-2 hover:bg-gray-50"
                          >
                            <Upload className="w-5 h-5 text-gray-400" />
                            <span className="text-gray-600">
                              {newVineyard.image ? 'Change Image' : 'Upload Image'}
                            </span>
                          </label>
                          {newVineyard.image && (
                            <div className="mt-4">
                              <img
                                src={newVineyard.image}
                                alt="Preview"
                                className="w-full h-48 object-cover rounded-xl border-2 border-gray-200"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </form>
              </div>

              {/* Footer */}
              <div className="px-8 py-6 bg-gradient-to-r from-gray-50 to-slate-50 border-t border-gray-100">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-6 py-3 bg-white border-2 border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 flex items-center space-x-2"
                  >
                    <X size={18} />
                    <span>Cancel</span>
                  </button>
                  
                  <button
                    type="submit"
                    onClick={(e) => { e.preventDefault(); handleSaveVineyard(newVineyard); }}
                    className="px-8 py-3 bg-gradient-to-r from-green-600 to-blue-600 text-white rounded-xl font-semibold hover:from-green-700 hover:to-blue-700 transition-all duration-200 flex items-center space-x-2 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    <Save size={18} />
                    <span>{editingVineyard ? 'Update Vineyard' : 'Create Vineyard'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VineyardManagement;