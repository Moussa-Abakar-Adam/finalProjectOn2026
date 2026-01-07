import React, { useState, useMemo } from 'react';
import { Wine, Search, ShoppingCart } from 'lucide-react';

const CatalogTab = ({ wineCatalog, formatCurrency, onAddToCart }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');

  const filteredProducts = useMemo(() => {
    let filtered = wineCatalog;
    
    if (searchTerm) {
      filtered = filtered.filter(product => 
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.wine_type.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (selectedType !== 'all') {
      filtered = filtered.filter(product => product.wine_type === selectedType);
    }
    
    return filtered;
  }, [wineCatalog, searchTerm, selectedType]);

  const getWineTypeDisplay = (type) => {
    const types = {
      'RD': 'Red',
      'WT': 'White', 
      'RS': 'Rosé',
      'SP': 'Sparkling'
    };
    return types[type] || type;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Wine Catalog</h2>
          <p className="text-gray-600 mt-1">Browse available wines from the winery</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search wines..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-12 pr-6 py-4 border border-gray-300 rounded-xl leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
          />
        </div>
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="px-4 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500"
        >
          <option value="all">All Types</option>
          <option value="RD">Red Wine</option>
          <option value="WT">White Wine</option>
          <option value="RS">Rosé Wine</option>
          <option value="SP">Sparkling Wine</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((product) => (
          <div key={product.id} className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-shadow">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-green-50 rounded-lg">
                <Wine className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{product.name}</h3>
                <p className="text-sm text-gray-500">{getWineTypeDisplay(product.wine_type)} • {product.vintage}</p>
              </div>
            </div>
            
            <div className="space-y-2 mb-4">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Available Stock:</span>
                <span className="text-sm font-medium">{product.quantity} bottles</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Unit Price:</span>
                <span className="text-sm font-bold text-green-600">{formatCurrency(product.unit_price)}</span>
              </div>
            </div>

            <button
              onClick={() => onAddToCart(product)}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              Add to Order
            </button>
          </div>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <Wine className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">No wines found matching your criteria</p>
        </div>
      )}
    </div>
  );
};

export default CatalogTab;