import { Clock, Activity, Box, Package, AlertCircle } from 'lucide-react';
import { useState } from 'react';
import UpdateStockModal from './UpdateStockModal';

const AlertCard = ({ alert, onResolve, getAlertIcon, onUpdateStock }) => {
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  
  const handleResolve = async () => {
    setIsResolving(true);
    await onResolve(alert.id);
    setIsResolving(false);
  };
  
  const handleUpdateStock = (quantity) => {
    onUpdateStock(alert, quantity);
    setShowUpdateModal(false);
  };

  const getPriorityStyles = (priority) => {
    switch (priority) {
      case 3:
        return {
          border: 'border-l-red-500',
          bg: 'bg-red-50',
          badge: 'bg-red-100 text-red-800'
        };
      case 2:
        return {
          border: 'border-l-orange-500',
          bg: 'bg-orange-50',
          badge: 'bg-orange-100 text-orange-800'
        };
      default:
        return {
          border: 'border-l-blue-500',
          bg: 'bg-blue-50',
          badge: 'bg-blue-100 text-blue-800'
        };
    }
  };

  const styles = getPriorityStyles(alert.priority);

  const getAlertTitle = (type) => {
    switch (type) {
      case 'low_stock': return 'Low Stock Alert';
      case 'expiring': return 'Expiring Soon';
      case 'high_demand': return 'High Demand Prediction';
      default: return 'Inventory Alert';
    }
  };

  const getItemType = () => {
    if (alert.material) return { type: 'Material', icon: Box };
    if (alert.product) return { type: 'Product', icon: Package };
    return { type: 'General', icon: AlertCircle };
  };

  const itemInfo = getItemType();
  const ItemIcon = itemInfo.icon;

  return (
    <>
      <div className={`border-l-4 ${styles.border} ${styles.bg} rounded-r-lg p-4 hover:shadow-md transition-shadow duration-200`}>
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3 flex-1">
            <div className="p-2 bg-white rounded-lg shadow-sm">
              {getAlertIcon(alert.alert_type)}
            </div>
            
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <h4 className="font-semibold text-gray-900">
                  {getAlertTitle(alert.alert_type)}
                </h4>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles.badge}`}>
                  Priority {alert.priority}
                </span>
              </div>
              
              <p className="text-sm text-gray-700 mb-3">{alert.message}</p>
              
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center px-2 py-1 bg-white rounded-md text-xs font-medium text-gray-600 border">
                  <Clock className="w-3 h-3 mr-1" />
                  {new Date(alert.created_at).toLocaleDateString()}
                </span>
                <span className="inline-flex items-center px-2 py-1 bg-white rounded-md text-xs font-medium text-gray-600 border">
                  <ItemIcon className="w-3 h-3 mr-1" />
                  {itemInfo.type}
                </span>
                <span className="inline-flex items-center px-2 py-1 bg-white rounded-md text-xs font-medium text-gray-600 border">
                  <Activity className="w-3 h-3 mr-1" />
                  AI Detected
                </span>
              </div>
            </div>
          </div>
          

        </div>
      </div>
      
      {showUpdateModal && (
        <UpdateStockModal
          alert={alert}
          onClose={() => setShowUpdateModal(false)}
          onUpdateStock={handleUpdateStock}
        />
      )}
    </>
  );
};

export default AlertCard;