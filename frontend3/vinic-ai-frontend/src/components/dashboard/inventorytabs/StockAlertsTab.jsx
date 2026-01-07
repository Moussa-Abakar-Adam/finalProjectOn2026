import { Bell, TrendingUp, CheckCircle } from 'lucide-react';
import { useState } from 'react';
import AlertCard from './AlertCard';

const StockAlertsTab = ({
  stockAlerts,
  resolveAlert,
  getAlertIcon,
  runDailyAnalysis,
  fetchStockAlerts
}) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleUpdateStock = async (alert, quantity) => {
    setIsUpdating(true);
    try {
      const token = localStorage.getItem('access_token');
      
      // Update the stock
      if (alert.material) {
        await fetch(`http://localhost:8000/api/inventory/raw-materials/${alert.material.id}/`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ quantity: alert.material.quantity + quantity })
        });
      } else if (alert.product) {
        await fetch(`http://localhost:8000/api/inventory/wine-products/${alert.product.id}/`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ quantity: alert.product.quantity + quantity })
        });
      }
      
      // Resolve the alert
      await resolveAlert(alert.id);
      
      // Refresh alerts if function exists
      if (fetchStockAlerts) {
        fetchStockAlerts();
      }
    } catch (error) {
      console.error('Error updating stock:', error);
      alert('Error updating stock. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      await runDailyAnalysis();
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6 pt-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">AI Alerts</h2>
          <p className="text-gray-600">Artificial intelligence predictions and recommendations</p>
        </div>
        <div className="flex items-center space-x-4">
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
            stockAlerts.length > 0 
              ? 'bg-red-100 text-red-800' 
              : 'bg-green-100 text-green-800'
          }`}>
            <Bell className="w-4 h-4 mr-1" />
            {stockAlerts.length} active alerts
          </span>
          <button
            onClick={handleAnalysis}
            disabled={isAnalyzing}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
          >
            <TrendingUp className="w-4 h-4" />
            <span>{isAnalyzing ? 'Analyzing...' : 'Run Analysis'}</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {stockAlerts.map((alert) => (
          <AlertCard
            key={alert.id}
            alert={alert}
            onResolve={resolveAlert}
            onUpdateStock={handleUpdateStock}
            getAlertIcon={getAlertIcon}
          />
        ))}
        
        {stockAlerts.length === 0 && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-green-900 mb-2">All Systems Green!</h3>
            <p className="text-green-700">No active alerts detected by AI analysis</p>
            <p className="text-green-600 text-sm mt-1">Your inventory is optimally managed</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StockAlertsTab;