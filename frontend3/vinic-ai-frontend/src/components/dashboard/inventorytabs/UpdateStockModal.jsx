import { useState, useEffect } from 'react';
import { X, Package, AlertCircle } from 'lucide-react';

const UpdateStockModal = ({ alert, onClose, onUpdateStock }) => {
  const [quantity, setQuantity] = useState(1);
  const [currentStock, setCurrentStock] = useState(0);
  const [optimalStock, setOptimalStock] = useState(0);
  
  useEffect(() => {
    if (alert) {
      const current = alert.material?.quantity || alert.product?.quantity || 0;
      const optimal = alert.material?.optimal_quantity || alert.product?.min_stock_level || 0;
      
      setCurrentStock(current);
      setOptimalStock(optimal);
      
      // Set a reasonable default if both are 0
      const recommended = optimal > current ? optimal - current : 10;
      setQuantity(recommended);
    }
  }, [alert]);
  
  if (!alert) return null;
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-gray-900">Update Stock</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <div className="space-y-4">
          <div className="bg-blue-50 p-4 rounded-xl">
            <p className="text-sm text-blue-800">
              Current stock: <span className="font-semibold">{currentStock}</span>
            </p>
            <p className="text-sm text-blue-800">
              Recommended stock level: <span className="font-semibold">{optimalStock || 10}</span>
            </p>
            <p className="text-sm text-blue-800">
              Recommended quantity to add: <span className="font-semibold">{optimalStock > currentStock ? optimalStock - currentStock : 10}</span>
            </p>
            
            {(currentStock === 0 && optimalStock === 0) && (
              <div className="mt-2 flex items-center text-yellow-700">
                <AlertCircle className="w-4 h-4 mr-1" />
                <span className="text-xs">Using default recommended values</span>
              </div>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Quantity to Add
            </label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Enter quantity"
            />
            <p className="text-xs text-gray-500 mt-1">
              New total: {currentStock + quantity}
            </p>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              onClick={() => onUpdateStock(quantity)}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
            >
              Update Stock
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpdateStockModal;