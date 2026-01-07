// src/components/inventorytabs/RawMaterialsTab.js
import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, Plus, Edit, Trash, Package, TrendingUp, Filter, X, 
  FileText, Upload, RefreshCw, BarChart3, AlertCircle 
} from 'lucide-react';
import DataTable from './DataTable';
import ErrorDisplay from '../../common/ErrorDisplay';
import { RawMaterialsAPI, SuppliersAPI, MaterialTypesAPI } from '../../../api/inventoryAPI';
import { generateRawMaterialReport } from '../../../utils/pdfReports';

const RawMaterialsTab = () => {
  // State management
  const [rawMaterials, setRawMaterials] = useState([]);
  const [filteredMaterials, setFilteredMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [materialTypes, setMaterialTypes] = useState([]);
  const [reportFilter, setReportFilter] = useState('all');
  const [validationErrors, setValidationErrors] = useState([]);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [showAllExpiring, setShowAllExpiring] = useState(false);
  
  // Filter states
  const [filters, setFilters] = useState({
    material_type: '',
    supplier: '',
    needs_reorder: '',
    min_quantity: '',
    max_quantity: '',
    min_cost: '',
    max_cost: ''
  });

  // API base URL and auth headers
  const API_BASE_URL = 'http://localhost:8000/api';

  const getAuthHeaders = () => {
    const token = localStorage.getItem('access_token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  };

  // Fetch data on component mount
  useEffect(() => {
    fetchData();
  }, []);

  // Apply filters whenever filters or search term change
  useEffect(() => {
    applyFilters();
  }, [rawMaterials, filters, searchTerm]);

  // Fetch all necessary data
  const fetchData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchRawMaterials(),
        fetchSuppliers(),
        fetchMaterialTypes()
      ]);
      setError(null);
    } catch (err) {
      setError(`Failed to fetch data: ${err.message}`);
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch raw materials from API with detailed error handling
  const fetchRawMaterials = async () => {
    try {
      console.log("Fetching raw materials...");
      const data = await RawMaterialsAPI.getRawMaterials();
      console.log("Raw materials response:", data);
      
      if (!Array.isArray(data)) {
        throw new Error(`Expected array but got: ${typeof data}`);
      }
      
      setRawMaterials(data);
    } catch (err) {
      console.error('Error fetching raw materials:', err);
      throw new Error(`Failed to fetch raw materials: ${err.message}`);
    }
  };

  // In your fetchSuppliers function, change the endpoint
const fetchSuppliers = async () => {
  try {
    console.log("Fetching suppliers and harvests...");
    
    // Fetch regular suppliers
    const suppliersResponse = await fetch(`${API_BASE_URL}/inventory/suppliers/`, {
      headers: getAuthHeaders(),
    });
    
    let suppliersList = [];
    if (suppliersResponse.ok) {
      const suppliersData = await suppliersResponse.json();
      suppliersList = Array.isArray(suppliersData) ? suppliersData : (suppliersData.results || []);
    } else {
      console.error('Failed to fetch suppliers:', suppliersResponse.status);
    }
    
    // Fetch harvest suppliers - CORRECTED ENDPOINT
    const harvestsResponse = await fetch(`${API_BASE_URL}/inventory/harvest-suppliers/`, {
      headers: getAuthHeaders(),
    });
    
    let harvestsList = [];
    if (harvestsResponse.ok) {
      const harvestsData = await harvestsResponse.json();
      harvestsList = Array.isArray(harvestsData) ? harvestsData : [];
    } else {
      console.error('Failed to fetch harvests:', harvestsResponse.status);
    }
    
    // Combine suppliers and harvests
    const combinedSuppliers = [
      ...suppliersList.map(s => ({ ...s, is_harvest: false })),
      ...harvestsList.map(h => ({ 
        ...h, 
        is_harvest: true, 
        name: h.name || `Harvest: ${h.vineyard_name || 'Local Production'}` 
      }))
    ];
    
    console.log("Combined suppliers and harvests:", combinedSuppliers);
    setSuppliers(combinedSuppliers);
  } catch (err) {
    console.error('Error fetching suppliers and harvests:', err);
    throw new Error(`Failed to fetch suppliers and harvests: ${err.message}`);
  }
};
const fetchMaterialTypes = async () => {
  try {
    console.log("Fetching material types...");
    // Use the CORRECT endpoint for harvest-related materials
    const response = await fetch(`${API_BASE_URL}/inventory/harvest-materials/`, {
      headers: getAuthHeaders(),
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log("Material types response:", data);
      
      // Add "Grapes" if not already in the list
      const grapesMaterial = data.find(m => m.name.toLowerCase().includes('grape'));
      if (!grapesMaterial) {
        data.push({
          id: 'grape',
          name: 'Grapes',
          unit: 'kg',
          shelf_life: 30
        });
      }
      
      setMaterialTypes(data);
    } else {
      const errorText = await response.text();
      console.error('Failed to load material types:', response.status, errorText);
      // Fallback to default materials
      setMaterialTypes([
        { id: 1, name: 'Grapes', unit: 'kg', shelf_life: 30 },
        { id: 2, name: 'Yeast', unit: 'g', shelf_life: 365 },
        { id: 3, name: 'Oak Chips', unit: 'kg', shelf_life: 730 }
      ]);
    }
  } catch (err) {
    console.error('Error fetching material types:', err);
    // Fallback to default materials
    setMaterialTypes([
      { id: 1, name: 'Grapes', unit: 'kg', shelf_life: 30 },
      { id: 2, name: 'Yeast', unit: 'g', shelf_life: 365 },
      { id: 3, name: 'Oak Chips', unit: 'kg', shelf_life: 730 }
    ]);
  }
};

  // Apply filters to materials
  const applyFilters = useCallback(() => {
    if (!Array.isArray(rawMaterials)) {
      console.error('rawMaterials is not an array:', rawMaterials);
      setFilteredMaterials([]);
      return;
    }
    
    let result = [...rawMaterials];
    
    // Apply search term filter
    if (searchTerm) {
      result = result.filter(material => {
        const materialName = material.material_type?.name || 'Unknown Material';
        // Determine supplier name with better logic
        let supplierName = 'No Supplier';
        if (material.harvest?.vineyard?.name) {
          supplierName = material.harvest.vineyard.name;
        } else if (material.harvest_source) {
          supplierName = material.harvest_source;
        } else if (material.supplier?.name) {
          supplierName = material.supplier.name;
        } else if (material.is_harvest_material) {
          supplierName = 'Local Vineyard';
        }
        const materialId = material.id?.toString() || '';
        
        return (
          materialName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          materialId.includes(searchTerm)
        );
      });
    }
    
    // Apply material type filter
    if (filters.material_type) {
      result = result.filter(material => 
        material.material_type?.id === parseInt(filters.material_type)
      );
    }
    
    // Apply supplier filter
    if (filters.supplier) {
      result = result.filter(material => 
        material.supplier?.id === parseInt(filters.supplier) ||
        (material.harvest_source && filters.supplier === 'harvest')
      );
    }
    
    // Apply needs_reorder filter
    if (filters.needs_reorder !== '') {
      const needsReorder = filters.needs_reorder === 'true';
      result = result.filter(material => material.needs_reorder === needsReorder);
    }
    
    // Apply quantity range filter
    if (filters.min_quantity) {
      result = result.filter(material => material.quantity >= parseFloat(filters.min_quantity));
    }
    if (filters.max_quantity) {
      result = result.filter(material => material.quantity <= parseFloat(filters.max_quantity));
    }
    
    // Apply cost range filter
    if (filters.min_cost) {
      result = result.filter(material => material.unit_cost >= parseFloat(filters.min_cost));
    }
    if (filters.max_cost) {
      result = result.filter(material => material.unit_cost <= parseFloat(filters.max_cost));
    }
    
    setFilteredMaterials(result);
  }, [rawMaterials, filters, searchTerm]);

  // Handle filter changes
  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
  };

  // Reset all filters
  const resetFilters = () => {
    setFilters({
      material_type: '',
      supplier: '',
      needs_reorder: '',
      min_quantity: '',
      max_quantity: '',
      min_cost: '',
      max_cost: ''
    });
    setSearchTerm('');
  };

  // Get stock status for display
  const getStockStatus = (quantity, optimalQuantity) => {
    if (!optimalQuantity || optimalQuantity === 0) {
      return { status: 'Unknown', color: 'bg-gray-100 text-gray-800', dotColor: 'bg-gray-500' };
    }
    
    const percentage = (quantity / optimalQuantity) * 100;
    
    if (percentage < 20) {
      return { status: 'Critical', color: 'bg-red-100 text-red-800', dotColor: 'bg-red-500' };
    } else if (percentage < 50) {
      return { status: 'Low', color: 'bg-yellow-100 text-yellow-800', dotColor: 'bg-yellow-500' };
    } else if (percentage < 80) {
      return { status: 'Adequate', color: 'bg-blue-100 text-blue-800', dotColor: 'bg-blue-500' };
    } else {
      return { status: 'Optimal', color: 'bg-green-100 text-green-800', dotColor: 'bg-green-500' };
    }
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  // Open modal for creating/editing material
  const openMaterialModal = (material = null) => {
    setSelectedMaterial(material);
    setIsModalOpen(true);
  };
const handleSubmitMaterial = async (materialData) => {
  try {
    // First, validate that the material type exists
    const selectedMaterialType = materialTypes.find(
      type => type.id.toString() === materialData.material_type.toString()
    );
    
    if (!selectedMaterialType) {
      throw new Error(`Selected material type does not exist. Available types: ${JSON.stringify(materialTypes)}`);
    }
    
    // Prepare data for API
    const submitData = {
      material_type_id: materialData.material_type, // Use material_type_id for the backend
      quantity: parseFloat(materialData.quantity),
      unit_cost: parseFloat(materialData.unit_cost),
    };
    
    // Handle supplier vs harvest selection
    if (materialData.supplier) {
      if (materialData.supplier.toString().includes('harvest_')) {
        // This is a harvest material
        const harvestId = materialData.supplier.toString().replace('harvest_', '');
        submitData.harvest_id = parseInt(harvestId);
        submitData.supplier_id = null; // Explicitly set to null
      } else {
        // This is a regular supplier
        submitData.supplier_id = parseInt(materialData.supplier);
        submitData.harvest_id = null; // Explicitly set to null
      }
    } else {
      // If no supplier selected, explicitly set both to null
      submitData.supplier_id = null;
      submitData.harvest_id = null;
    }
    
    // Add dates if provided
    if (materialData.received_date) {
      submitData.received_date = materialData.received_date;
    }
    if (materialData.expiration_date) {
      submitData.expiration_date = materialData.expiration_date;
    }
    
    console.log("Final submit data:", JSON.stringify(submitData, null, 2));
    
    let response;
    if (materialData.id) {
      // Update existing material
      response = await RawMaterialsAPI.updateRawMaterial(materialData.id, submitData);
    } else {
      // Create new material
      response = await RawMaterialsAPI.createRawMaterial(submitData);
    }
    
    setIsModalOpen(false);
    setSelectedMaterial(null);
    fetchData(); // Refresh the data
    return response;
  } catch (err) {
    console.error('Error creating material:', err);
    setError(`Failed to ${materialData.id ? 'update' : 'create'} material: ${err.message}`);
    throw err;
  }
};
const deleteMaterial = async (id) => {
  try {
    console.log(`Attempting to delete raw material with ID: ${id}`);
    
    // Use the API call
    const result = await RawMaterialsAPI.deleteRawMaterial(id);
    console.log('Delete result:', result);
    
    // Close modal and clear selection
    setIsDeleteConfirmOpen(false);
    setSelectedMaterial(null);
    setError(null); // Clear any previous errors
    
    // Show success message if available
    if (result && result.message) {
      console.log('Success:', result.message);
    }
    
    // Refresh the data
    await fetchData();
    
    console.log('Material deleted successfully');
  } catch (err) {
    console.error('Error deleting material:', err);
    console.error('Error details:', {
      message: err.message,
      stack: err.stack,
      materialId: id
    });
    
    // Close modal but show error
    setIsDeleteConfirmOpen(false);
    setSelectedMaterial(null);
    
    // Set user-friendly error message
    let errorMessage = 'Failed to delete material';
    if (err.message.includes('fermentation batches')) {
      errorMessage = 'Cannot delete this material as it is currently being used in active fermentation batches.';
    } else if (err.message.includes('Network error')) {
      errorMessage = 'Network error: Please check your connection and try again.';
    } else {
      errorMessage = `Failed to delete material: ${err.message}`;
    }
    
    setError(errorMessage);
  }
};
  const confirmDelete = (material) => {
    if (!material || !material.id) {
      console.error('Cannot delete material: Invalid material or missing ID', material);
      setError('Cannot delete material: Invalid material data');
      return;
    }
    
    console.log('Confirming delete for material:', material);
    setSelectedMaterial(material);
    setIsDeleteConfirmOpen(true);
  };

  // Export data to CSV
  const exportToCSV = () => {
    const headers = ['ID', 'Material Type', 'Supplier', 'Quantity', 'Unit Cost', 'Total Value', 'Status'];
    const csvData = filteredMaterials.map(material => [
      material.id,
      material.material_type?.name || 'Unknown Material',
      // Determine supplier name with better logic
      (() => {
        if (material.supplier?.name) return material.supplier.name;
        if (material.harvest_source) return material.harvest_source;
        if (material.harvest) return `Harvest: ${material.harvest.vineyard?.name || 'Local Production'}`;
        if (material.is_harvest_material) return 'Local Vineyard';
        return 'No Supplier';
      })(),
      material.quantity,
      material.unit_cost,
      material.quantity * material.unit_cost,
      getStockStatus(material.quantity, material.optimal_quantity).status
    ]);
    
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', 'raw_materials_export.csv');
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Render loading state
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading raw materials...</span>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <AlertCircle className="h-5 w-5 text-red-400" />
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error</h3>
            <div className="mt-2 text-sm text-red-700">
              <p>{error}</p>
            </div>
            <div className="mt-4">
              <button
                onClick={fetchData}
                className="text-sm font-medium text-red-700 hover:text-red-600"
              >
                Try again <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pt-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Raw Materials</h2>
          <p className="text-gray-600 mt-1">Manage your winery's raw materials inventory</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="flex gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-4 py-2.5 border border-gray-300 rounded-xl hover:bg-gray-50 flex items-center space-x-2 transition-all duration-200"
            >
              <Filter className="w-5 h-5" />
              <span>Filters</span>
            </button>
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
                onClick={async () => {
                  try {
                    const token = localStorage.getItem('access_token');
                    const response = await fetch('http://localhost:8000/api/inventory/current-user/', {
                      headers: { 'Authorization': `Bearer ${token}` }
                    });
                    const userData = await response.json();
                    const userName = userData.first_name || userData.username || userData.email || 'Current User';
                    generateRawMaterialReport(filteredMaterials, { name: userName }, reportFilter);
                  } catch (error) {
                    generateRawMaterialReport(filteredMaterials, { name: 'Current User' }, reportFilter);
                  }
                }}
                className="px-4 py-2.5 border border-gray-300 rounded-xl hover:bg-gray-50 flex items-center space-x-2 transition-all duration-200"
              >
                <FileText className="w-5 h-5" />
                <span>Generate Report</span>
              </button>
            </div>
            <button
              onClick={fetchData}
              className="px-4 py-2.5 border border-gray-300 rounded-xl hover:bg-gray-50 flex items-center space-x-2 transition-all duration-200"
            >
              <RefreshCw className="w-5 h-5" />
              <span>Refresh</span>
            </button>
            <button
              onClick={() => openMaterialModal()}
              className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 flex items-center space-x-2 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <Plus className="w-5 h-5" />
              <span>Add Material</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      {showFilters && (
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Material Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Material Type</label>
              <select
                value={filters.material_type}
                onChange={(e) => handleFilterChange('material_type', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Types</option>
                {materialTypes.map(type => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </div>

            {/* Supplier Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Supplier/Vineyard</label>
              <select
                value={filters.supplier}
                onChange={(e) => handleFilterChange('supplier', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Suppliers/Vineyards</option>
                <option value="harvest">Vineyard Harvests</option>
                {suppliers.filter(s => !s.is_harvest).map(supplier => (
                  <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                ))}
              </select>
            </div>

            {/* Reorder Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reorder Status</label>
              <select
                value={filters.needs_reorder}
                onChange={(e) => handleFilterChange('needs_reorder', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Statuses</option>
                <option value="true">Needs Reorder</option>
                <option value="false">Doesn't Need Reorder</option>
              </select>
            </div>

            {/* Quantity Range Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity Range</label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={filters.min_quantity}
                  onChange={(e) => handleFilterChange('min_quantity', e.target.value)}
                  className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={filters.max_quantity}
                  onChange={(e) => handleFilterChange('max_quantity', e.target.value)}
                  className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Cost Range Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cost Range</label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Min $"
                  value={filters.min_cost}
                  onChange={(e) => handleFilterChange('min_cost', e.target.value)}
                  className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Max $"
                  value={filters.max_cost}
                  onChange={(e) => handleFilterChange('max_cost', e.target.value)}
                  className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Filter Actions */}
          <div className="mt-4 flex justify-end">
            <button
              onClick={resetFilters}
              className="px-4 py-2 text-gray-700 hover:text-gray-900 flex items-center space-x-1"
            >
              <X className="w-4 h-4" />
              <span>Clear All Filters</span>
            </button>
          </div>
        </div>
      )}

      {/* Search Field */}
      <div className="relative w-full">
        <Search className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Search materials by name, supplier, or ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-12 pr-6 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 text-lg font-medium bg-white shadow-sm hover:shadow-md"
        />
      </div>

      {/* Expiration Warning */}
      {(() => {
        const today = new Date();
        const warningDays = 30; // Show warning for materials expiring within 30 days
        const expiringMaterials = filteredMaterials.filter(m => {
          if (!m.expiration_date) return false;
          const expirationDate = new Date(m.expiration_date);
          const daysUntilExpiration = Math.ceil((expirationDate - today) / (1000 * 60 * 60 * 24));
          return daysUntilExpiration <= warningDays && daysUntilExpiration >= 0;
        });
        
        if (expiringMaterials.length > 0) {
          return (
            <div className="bg-gradient-to-r from-orange-50 to-red-50 border-l-4 border-orange-400 p-4 rounded-xl">
              <div className="flex items-center">
                <AlertCircle className="w-6 h-6 text-orange-600 mr-3" />
                <div>
                  <h3 className="text-lg font-semibold text-orange-800">Materials Near Expiration</h3>
                  <p className="text-orange-700 mt-1">{expiringMaterials.length} materials expire within 30 days</p>
                  <div className="mt-2 space-y-1">
                    {(showAllExpiring ? expiringMaterials : expiringMaterials.slice(0, 3)).map(material => {
                      const daysLeft = Math.ceil((new Date(material.expiration_date) - today) / (1000 * 60 * 60 * 24));
                      return (
                        <p key={material.id} className="text-sm text-orange-600">
                          • {material.material_type?.name || 'Unknown'} - {daysLeft} days left by ID #{material.id}
                        </p>
                      );
                    })}
                    {!showAllExpiring && expiringMaterials.length > 3 && (
                      <button
                        onClick={() => setShowAllExpiring(true)}
                        className="text-sm text-orange-600 hover:text-orange-800 underline cursor-pointer"
                      >
                        ...and {expiringMaterials.length - 3} more
                      </button>
                    )}
                    {showAllExpiring && expiringMaterials.length > 3 && (
                      <button
                        onClick={() => setShowAllExpiring(false)}
                        className="text-sm text-orange-600 hover:text-orange-800 underline cursor-pointer"
                      >
                        Show less
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        }
        return null;
      })()}

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center">
            <div className="p-2 bg-blue-50 rounded-lg">
              <Package className="w-5 h-5 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Materials</p>
              <p className="text-2xl font-bold text-gray-900">{filteredMaterials.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center">
            <div className="p-2 bg-red-50 rounded-lg">
              <TrendingUp className="w-5 h-5 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Need Reorder</p>
              <p className="text-2xl font-bold text-red-600">
                {filteredMaterials.filter(m => m.needs_reorder).length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center">
            <div className="p-2 bg-orange-50 rounded-lg">
              <AlertCircle className="w-5 h-5 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Expiring Soon</p>
              <p className="text-2xl font-bold text-orange-600">
                {(() => {
                  const today = new Date();
                  return filteredMaterials.filter(m => {
                    if (!m.expiration_date) return false;
                    const daysLeft = Math.ceil((new Date(m.expiration_date) - today) / (1000 * 60 * 60 * 24));
                    return daysLeft <= 30 && daysLeft >= 0;
                  }).length;
                })()}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center">
            <div className="p-2 bg-green-50 rounded-lg">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Value</p>
              <p className="text-2xl font-bold text-green-600">
                {formatCurrency(filteredMaterials.reduce((sum, m) => sum + (m.quantity * m.unit_cost), 0))}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <DataTable
        headers={['Material', 'Supplier/Vineyard', 'Current Stock', 'AI Optimal', 'Unit Cost', 'Total Value', 'Status', 'Actions']}
        data={filteredMaterials}
        emptyMessage="No materials found matching your filters"
        renderRow={(material) => {
          const status = getStockStatus(material.quantity, material.optimal_quantity);
          const totalValue = material.quantity * material.unit_cost;
          // Determine supplier name with better logic
          let supplierName = 'No Supplier';
          if (material.harvest?.vineyard?.name) {
            supplierName = material.harvest.vineyard.name;
          } else if (material.harvest_source) {
            supplierName = material.harvest_source;
          } else if (material.supplier?.name) {
            supplierName = material.supplier.name;
          } else if (material.is_harvest_material) {
            supplierName = 'Local Vineyard';
          }
          
          return (
            <tr key={material.id} className="hover:bg-gray-50 transition-colors duration-200">
              <td className="px-6 py-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <Package className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {material.material_type?.name || 'Unknown Material'}
                    </p>
                    <p className="text-sm text-gray-500">ID: {material.id}</p>
                  </div>
                </div>
              </td>
              <td className="px-6 py-4">
                <p className="text-gray-900">{supplierName}</p>
                <p className="text-sm text-gray-500">
                  {material.supplier?.contact_person || 
                   (material.is_harvest_material || material.harvest_source ? 'Vineyard Production' : 'No Contact')}
                </p>
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center space-x-2">
                  <span className="text-lg font-semibold text-gray-900">
                    {material.quantity?.toLocaleString() || 0}
                  </span>
                  <span className="text-sm text-gray-500">{material.material_type?.unit || 'units'}</span>
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center space-x-2">
                  <span className="text-lg font-semibold text-blue-600">
                    {material.optimal_quantity?.toLocaleString() || 'N/A'}
                  </span>
                  <div className="flex items-center">
                    <TrendingUp className="w-4 h-4 text-blue-500 ml-1" />
                  </div>
                </div>
              </td>
              <td className="px-6 py-4">
                <span className="text-lg font-semibold text-gray-900">
                  {formatCurrency(material.unit_cost)}
                </span>
              </td>
              <td className="px-6 py-4">
                <span className="text-lg font-semibold text-green-600">
                  {formatCurrency(totalValue)}
                </span>
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${status.dotColor}`}></div>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${status.color}`}>
                    {status.status}
                  </span>
                  {material.needs_reorder && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      Reorder
                    </span>
                  )}
                  {(() => {
                    if (!material.expiration_date) return null;
                    const today = new Date();
                    const daysLeft = Math.ceil((new Date(material.expiration_date) - today) / (1000 * 60 * 60 * 24));
                    if (daysLeft <= 30 && daysLeft >= 0) {
                      return (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                          {daysLeft}d left
                        </span>
                      );
                    }
                    return null;
                  })()}
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => openMaterialModal(material)}
                    className="p-3 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md"
                    title="Edit material"
                  >
                    <Edit className="w-6 h-6" />
                  </button>
                  <button
                    onClick={() => confirmDelete(material)}
                    className="p-3 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md"
                    title="Delete material"
                  >
                    <Trash className="w-6 h-6" />
                  </button>
                </div>
              </td>
            </tr>
          );
        }}
      />

      {/* Material Modal */}
      {isModalOpen && (
        <MaterialModal
          material={selectedMaterial}
          suppliers={suppliers}
          materialTypes={materialTypes}
          onSubmit={handleSubmitMaterial}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedMaterial(null);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteConfirmOpen && (
        <DeleteConfirmationModal
          material={selectedMaterial}
          onConfirm={() => deleteMaterial(selectedMaterial.id)}
          onClose={() => {
            setIsDeleteConfirmOpen(false);
            setSelectedMaterial(null);
          }}
        />
      )}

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

const MaterialModal = ({ material, suppliers, materialTypes, onSubmit, onClose }) => {
  const [formData, setFormData] = useState({
    material_type: material?.material_type?.id || '',
    supplier: material?.supplier?.id || (material?.harvest_source ? 'harvest' : ''),
    quantity: material?.quantity || 0,
    unit_cost: material?.unit_cost || 0,
    received_date: material?.received_date || '',
    expiration_date: material?.expiration_date || ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);
  const [showErrorModal, setShowErrorModal] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  
  // Validate dates
  const today = new Date().toISOString().split('T')[0];
  const errors = [];
  
  if (formData.received_date && formData.received_date > today) {
    errors.push('Received date cannot be in the future');
  }
  
  if (formData.expiration_date && formData.received_date && formData.expiration_date <= formData.received_date) {
    errors.push('Expiration date must be after received date');
  }
  
  if (errors.length > 0) {
    setValidationErrors(errors);
    setShowErrorModal(true);
    return;
  }
  
  setSubmitting(true);
  try {
    await onSubmit({
      ...formData,
      id: material?.id
    });
  } catch (err) {
    // Error is already handled in handleSubmitMaterial
    console.error('Error in modal submit:', err);
  } finally {
    setSubmitting(false);
  }
};
  return (
    <div className="fixed inset-0 bg-gradient-to-br from-black/60 to-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[95vh] overflow-hidden border border-gray-100">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-8 py-6">
          <div className="absolute inset-0 bg-gradient-to-r from-green-600/10 to-blue-600/10"></div>
          <div className="relative flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                <Package className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">
                  {material ? 'Edit Raw Material' : 'Add New Raw Material'}
                </h2>
                <p className="text-slate-300 text-sm mt-1">
                  Manage your winery's raw material inventory
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-all duration-200 hover:scale-105"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <div className="overflow-y-auto max-h-[calc(95vh-200px)]">
          <div className="px-8 py-6">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Material Type Section */}
              <div className="bg-gradient-to-br from-green-50/50 to-blue-50/50 rounded-2xl p-6 border border-green-100">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-600 rounded-lg flex items-center justify-center">
                    <Package className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Material Information</h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">Material Type *</label>
                    <select
                      name="material_type"
                      value={formData.material_type}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-green-100 focus:border-green-500 hover:border-gray-300"
                      required
                    >
                      <option value="">Select material type...</option>
                      {materialTypes.map(type => (
                        <option key={type.id} value={type.id}>{type.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">Supplier/Vineyard</label>
                    <select
                      name="supplier"
                      value={formData.supplier}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-green-100 focus:border-green-500 hover:border-gray-300"
                    >
                      <option value="">Select supplier or vineyard...</option>
                      {suppliers.filter(s => s.is_harvest).map(supplier => (
                        <option key={supplier.id} value={supplier.id}>
                          🍇 {supplier.name}
                        </option>
                      ))}
                      <option disabled>--- Regular Suppliers ---</option>
                      {suppliers.filter(s => !s.is_harvest).map(supplier => (
                        <option key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Quantity & Cost Section */}
              <div className="bg-gradient-to-br from-blue-50/50 to-purple-50/50 rounded-2xl p-6 border border-blue-100">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Quantity & Pricing</h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">Quantity *</label>
                    <input
                      type="number"
                      name="quantity"
                      value={formData.quantity}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 hover:border-gray-300"
                      placeholder="Enter quantity"
                      required
                      min="0"
                      step="0.01"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">Unit Cost ($) *</label>
                    <input
                      type="number"
                      step="0.01"
                      name="unit_cost"
                      value={formData.unit_cost}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 hover:border-gray-300"
                      placeholder="Enter unit cost"
                      required
                      min="0"
                    />
                  </div>
                </div>
              </div>

              {/* Dates Section */}
              <div className="bg-gradient-to-br from-purple-50/50 to-pink-50/50 rounded-2xl p-6 border border-purple-100">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-600 rounded-lg flex items-center justify-center">
                    <Package className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Date Information</h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">Received Date</label>
                    <input
                      type="date"
                      name="received_date"
                      value={formData.received_date}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-800">Expiration Date</label>
                    <input
                      type="date"
                      name="expiration_date"
                      value={formData.expiration_date}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 hover:border-gray-300"
                    />
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-6 bg-gradient-to-r from-gray-50 to-slate-50 border-t border-gray-100">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 bg-white border-2 border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 flex items-center space-x-2"
              disabled={submitting}
            >
              <X size={18} />
              <span>Cancel</span>
            </button>
            
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-8 py-3 bg-gradient-to-r from-green-600 to-blue-600 text-white rounded-xl font-semibold hover:from-green-700 hover:to-blue-700 transition-all duration-200 flex items-center space-x-2 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {submitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Package size={18} />
                  <span>{material ? 'Update' : 'Create'} Material</span>
                </>
              )}
            </button>
          </div>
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

// Delete Confirmation Modal
const DeleteConfirmationModal = ({ material, onConfirm, onClose }) => {
  const supplierName = material?.supplier?.name || material?.harvest_source || 'Unknown Source';
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Confirm Deletion</h3>
        </div>
        
        <div className="px-6 py-4">
          <p className="text-gray-700">
            Are you sure you want to delete <strong>{material?.material_type?.name || 'Unknown Material'}</strong> from <strong>{supplierName}</strong>?
          </p>
          <p className="text-sm text-gray-500 mt-2">This action cannot be undone.</p>
        </div>
        
        <div className="px-6 py-4 bg-gray-50 rounded-b-xl flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:text-gray-900 border border-gray-300 rounded-lg"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            disabled={!material?.id}
          >
            Delete Material
          </button>
        </div>
      </div>
    </div>
  );
};

export default RawMaterialsTab;