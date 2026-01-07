import React, { useState, useMemo } from 'react';
import { Plus, Edit, Trash, Wine, TrendingUp, FileText, Beaker, Search } from 'lucide-react';
import DataTable from './DataTable';
import { generateWineProductReport } from '../../../utils/pdfReports';
import WineProductCreation from '../WineProductCreation';

const WineProductsTab = ({
  wineProducts,
  openProductModal,
  deleteProduct,
  getWineTypeDisplay,
  formatCurrency,
  user,
  onRefresh
}) => {
  console.log('WineProductsTab received user:', user);
  const [reportFilter, setReportFilter] = useState('all');
  const [showWineCreation, setShowWineCreation] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredWineProducts = useMemo(() => {
    if (!searchTerm) return wineProducts;
    
    return wineProducts.filter(product => 
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getWineTypeDisplay(product.wine_type).toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.vintage?.toString().includes(searchTerm)
    );
  }, [wineProducts, searchTerm, getWineTypeDisplay]);
  return (
    <div className="space-y-6 pt-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Wine Products</h2>
          <p className="text-gray-600 mt-1">Manage your wine product inventory</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex items-center space-x-3">
            <select
              value={reportFilter}
              onChange={(e) => setReportFilter(e.target.value)}
              className="px-5 py-3.5 border-2 border-gray-200 rounded-2xl text-base font-medium bg-white shadow-sm hover:border-purple-300 focus:ring-4 focus:ring-purple-100 focus:border-purple-500 transition-all duration-200"
            >
              <option value="all">📊 All Time</option>
              <option value="today">📅 Today</option>
              <option value="week">📈 This Week</option>
              <option value="month">📆 This Month</option>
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
                  generateWineProductReport(wineProducts, { name: userName }, reportFilter);
                } catch (error) {
                  generateWineProductReport(wineProducts, { name: 'Current User' }, reportFilter);
                }
              }}
              className="px-6 py-3.5 border-2 border-gray-200 rounded-2xl hover:bg-gray-50 hover:border-gray-300 flex items-center space-x-3 transition-all duration-200 shadow-sm hover:shadow-md font-medium"
            >
              <FileText className="w-6 h-6" />
              <span className="text-base">Generate Report</span>
            </button>
          </div>
          <button
            onClick={() => setShowWineCreation(true)}
            className="px-8 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl hover:from-blue-700 hover:to-indigo-700 flex items-center space-x-3 transition-all duration-200 shadow-lg hover:shadow-xl font-semibold text-base"
          >
            <Beaker className="w-6 h-6" />
            <span>Create from Batch</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          placeholder="Search wine products by name, type, or vintage..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="block w-full pl-12 pr-6 py-4 border border-gray-300 rounded-xl leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
        />
      </div>

      {/* Wine Products Near Expiration Warning */}
      {(() => {
        const today = new Date();
        const warningDays = 30; // Show warning for wines expiring within 30 days
        const expiringWines = filteredWineProducts.filter(wine => {
          if (!wine.expiration_date) return false;
          const expirationDate = new Date(wine.expiration_date);
          const daysUntilExpiration = Math.ceil((expirationDate - today) / (1000 * 60 * 60 * 24));
          return daysUntilExpiration <= warningDays && daysUntilExpiration >= 0;
        });
        
        if (expiringWines.length > 0) {
          return (
            <div className="bg-gradient-to-r from-orange-50 to-red-50 border-l-4 border-orange-400 p-4 rounded-xl">
              <div className="flex items-center">
                <Wine className="w-6 h-6 text-orange-600 mr-3" />
                <div>
                  <h3 className="text-lg font-semibold text-orange-800">Wine Products Near Expiration</h3>
                  <p className="text-orange-700 mt-1">{expiringWines.length} wine products expire within 30 days</p>
                  <div className="mt-2 space-y-1">
                    {expiringWines.slice(0, 3).map(wine => {
                      const daysLeft = Math.ceil((new Date(wine.expiration_date) - today) / (1000 * 60 * 60 * 24));
                      return (
                        <p key={wine.id} className="text-sm text-orange-600">
                          • {wine.name} ({getWineTypeDisplay(wine.wine_type)} {wine.vintage}) - {daysLeft} days left
                        </p>
                      );
                    })}
                    {expiringWines.length > 3 && (
                      <p className="text-sm text-orange-600">
                        ...and {expiringWines.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        }
        return null;
      })()}

      <DataTable
        headers={['Wine', 'Type & Vintage', 'Current Stock', 'AI Predicted Demand', 'Unit Price', 'Actions']}
        data={filteredWineProducts}
        emptyMessage="No wine products found"
        renderRow={(product) => (
          <tr key={product.id} className="hover:bg-gray-50 transition-colors duration-200">
            <td className="px-6 py-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-50 rounded-lg">
                  <Wine className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{product.name}</p>
                  <p className="text-sm text-gray-500">Stock Level: {product.min_stock_level}</p>
                </div>
              </div>
            </td>
            <td className="px-6 py-4">
              <div className="flex items-center space-x-2">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                  product.wine_type === 'RD' ? 'bg-red-100 text-red-800' :
                  product.wine_type === 'WT' ? 'bg-yellow-100 text-yellow-800' :
                  product.wine_type === 'RS' ? 'bg-pink-100 text-pink-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {getWineTypeDisplay(product.wine_type)}
                </span>
                <span className="text-gray-900 font-semibold">{product.vintage}</span>
              </div>
            </td>
            <td className="px-6 py-4">
              <div className="flex items-center space-x-2">
                <span className="text-lg font-semibold text-gray-900">
                  {product.quantity?.toLocaleString() || 0}
                </span>
                <span className="text-sm text-gray-500">bottles</span>
              </div>
            </td>
            <td className="px-6 py-4">
              <div className="flex items-center space-x-2">
                <span className="text-lg font-semibold text-purple-600">
                  {product.predicted_demand?.toLocaleString() || 0}
                </span>
                <TrendingUp className="w-4 h-4 text-purple-500" />
              </div>
            </td>
            <td className="px-6 py-4">
              <span className="text-lg font-semibold text-green-600">
                {formatCurrency(product.unit_price || 0)}
              </span>
            </td>
            <td className="px-6 py-4">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => openProductModal(product)}
                  className="p-3 text-purple-600 hover:text-purple-800 hover:bg-purple-50 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md"
                  title="Edit product"
                >
                  <Edit className="w-6 h-6" />
                </button>
                <button
                  onClick={() => deleteProduct(product.id)}
                  className="p-3 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md"
                  title="Delete product"
                >
                  <Trash className="w-6 h-6" />
                </button>
              </div>
            </td>
          </tr>
        )}
      />
      
      {showWineCreation && (
        <WineProductCreation
          onSave={() => {
            setShowWineCreation(false);
            if (onRefresh) onRefresh();
          }}
          onCancel={() => setShowWineCreation(false)}
        />
      )}
    </div>
  );
};

export default WineProductsTab;