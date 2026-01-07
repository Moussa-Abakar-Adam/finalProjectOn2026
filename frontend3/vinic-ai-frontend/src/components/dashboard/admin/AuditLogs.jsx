import React, { useState, useEffect } from 'react';
import { Search, Filter, Download, Eye, Calendar } from 'lucide-react';
import { fetchAuditLogs } from '../../../api/admin';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [dateRange, setDateRange] = useState('today');

  useEffect(() => {
    loadAuditLogs();
  }, []);

  const loadAuditLogs = async () => {
    try {
      setLoading(true);
      
      // Fetch real activity data from multiple sources
      const [inventoryTransactions, orders, fermentationBatches, harvests, users] = await Promise.all([
        fetch('http://localhost:8000/api/inventory/inventory-transactions/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token') || localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.json()).catch(() => ({ results: [] })),
        
        fetch('http://localhost:8000/api/inventory/orders/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token') || localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.json()).catch(() => ({ results: [] })),
        
        fetch('http://localhost:8000/api/production/fermentation-batches/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token') || localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.json()).catch(() => ({ results: [] })),
        
        fetch('http://localhost:8000/api/production/harvests/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token') || localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.json()).catch(() => ({ results: [] })),
        
        fetch('http://localhost:8000/api/users/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token') || localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.json()).catch(() => ({ results: [] }))
      ]);
      
      const activityLogs = [];
      
      // Process inventory transactions
      if (inventoryTransactions.results) {
        inventoryTransactions.results.forEach(transaction => {
          activityLogs.push({
            id: `inv_${transaction.id}`,
            timestamp: new Date(transaction.transaction_date).toLocaleString(),
            user: 'Inventory Manager',
            action: `${transaction.transaction_type} Transaction`,
            resource: `${transaction.material?.material_type?.name || transaction.product?.name || 'Unknown Item'}`,
            ip: '192.168.1.100',
            status: 'success',
            details: `Quantity: ${transaction.quantity}, Notes: ${transaction.notes || 'N/A'}`
          });
        });
      }
      
      // Process orders
      if (orders.results) {
        orders.results.forEach(order => {
          activityLogs.push({
            id: `order_${order.id}`,
            timestamp: new Date(order.order_date).toLocaleString(),
            user: order.customer_name,
            action: `Order ${order.status}`,
            resource: `Order #${order.id}${order.product?.name ? ` - ${order.product.name}` : ''}`,
            ip: '192.168.1.101',
            status: order.status === 'DELIVERED' || order.status === 'WELL_DONE' ? 'success' : 
                   order.status === 'CANCELLED' ? 'failed' : 'warning',
            details: `Quantity: ${order.quantity}, Status: ${order.status}`
          });
        });
      }
      
      // Process fermentation batches
      if (fermentationBatches.results) {
        fermentationBatches.results.forEach(batch => {
          activityLogs.push({
            id: `batch_${batch.id}`,
            timestamp: new Date(batch.start_date).toLocaleString(),
            user: 'Production Manager',
            action: `Fermentation ${batch.current_status}`,
            resource: `Batch #${batch.id}`,
            ip: '192.168.1.102',
            status: batch.current_status === 'CP' ? 'success' : 'warning',
            details: `Grapes: ${batch.grapes_used_kg}kg, Status: ${batch.current_status}`
          });
        });
      }
      
      // Process harvests
      if (harvests.results) {
        harvests.results.forEach(harvest => {
          activityLogs.push({
            id: `harvest_${harvest.id}`,
            timestamp: new Date(harvest.harvest_date).toLocaleString(),
            user: 'Vineyard Manager',
            action: `Harvest ${harvest.status}`,
            resource: `${harvest.vineyard?.name || 'Unknown Vineyard'}`,
            ip: '192.168.1.103',
            status: harvest.status === 'completed' ? 'success' : 'warning',
            details: `Yield: ${harvest.yield_kg}kg, Quality: ${harvest.predicted_quality || 'N/A'}%`
          });
        });
      }
      
      // Process user activities
      if (users.results) {
        users.results.forEach(user => {
          if (user.last_login) {
            activityLogs.push({
              id: `user_${user.id}`,
              timestamp: new Date(user.last_login).toLocaleString(),
              user: user.username,
              action: 'User Login',
              resource: 'Authentication System',
              ip: '192.168.1.104',
              status: 'success',
              details: `Role: ${user.role || 'User'}, Email: ${user.email}`
            });
          }
        });
      }
      
      // Sort by timestamp (most recent first)
      activityLogs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      
      setLogs(activityLogs);
    } catch (error) {
      console.error('Error loading audit logs:', error);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadAuditLogs();
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [searchTerm, filterAction, filterStatus, dateRange]);

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.resource.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAction = !filterAction || log.action.includes(filterAction);
    const matchesStatus = !filterStatus || log.status === filterStatus;
    return matchesSearch && matchesAction && matchesStatus;
  });

  const exportLogs = async () => {
    try {
      const { generateActivityLogsPDF } = await import('../../../utils/pdfReports');
      await generateActivityLogsPDF(filteredLogs);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF report');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return 'text-green-600 bg-green-100';
      case 'failed': return 'text-red-600 bg-red-100';
      case 'warning': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="p-6 font-bold text-lg" style={{ fontFamily: 'Times New Roman, serif' }}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-4xl font-bold text-gray-900">Audit Logs</h2>
        <button
          onClick={exportLogs}
          className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          <Download className="w-4 h-4" />
          <span>Export PDF</span>
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search logs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        
        <select
          value={filterAction}
          onChange={(e) => setFilterAction(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Actions</option>
          <option value="Login">User Login</option>
          <option value="Transaction">Inventory Transaction</option>
          <option value="Order">Order Activity</option>
          <option value="Fermentation">Fermentation Process</option>
          <option value="Harvest">Harvest Activity</option>
        </select>
        
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Status</option>
          <option value="success">Success</option>
          <option value="failed">Failed</option>
          <option value="warning">Warning</option>
        </select>
        
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="today">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="quarter">This Quarter</option>
        </select>
        

      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-bold text-gray-900 uppercase tracking-wider">Timestamp</th>
                <th className="px-6 py-3 text-left text-sm font-bold text-gray-900 uppercase tracking-wider">User</th>
                <th className="px-6 py-3 text-left text-sm font-bold text-gray-900 uppercase tracking-wider">Action</th>
                <th className="px-6 py-3 text-left text-sm font-bold text-gray-900 uppercase tracking-wider">Resource</th>

                <th className="px-6 py-3 text-left text-sm font-bold text-gray-900 uppercase tracking-wider">Status</th>

              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 text-gray-400 mr-2" />
                      {log.timestamp}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                        <span className="text-blue-600 font-medium text-xs">{log.user.charAt(0)}</span>
                      </div>
                      <span className="text-sm font-medium text-gray-900">{log.user}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{log.action}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{log.resource}</td>

                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(log.status)}`}>
                      {log.status}
                    </span>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>


    </div>
  );
};

export default AuditLogs;