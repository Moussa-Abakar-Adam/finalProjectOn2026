import React from 'react';
import { ShoppingCart, Package, DollarSign, Truck, TrendingUp, BarChart3 } from 'lucide-react';

const OverviewTab = ({ dashboardData, formatCurrency, orders = [], wineCatalog = [] }) => {
  return (
    <div className="w-full px-4 pt-4 pb-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Retailer Overview</h1>
        <p className="text-gray-600">Manage your wine distribution business</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Orders</p>
              <p className="text-2xl font-bold text-gray-900">{dashboardData.total_orders || 0}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-xl">
              <ShoppingCart className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pending Orders</p>
              <p className="text-2xl font-bold text-gray-900">{dashboardData.pending_orders || 0}</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-xl">
              <Package className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Spent</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(dashboardData.total_spent || 0)}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-xl">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Shipments</p>
              <p className="text-2xl font-bold text-gray-900">{dashboardData.active_shipments || 0}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-xl">
              <Truck className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Order Status Chart */}
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center space-x-3 mb-6">
            <BarChart3 className="w-6 h-6 text-blue-600" />
            <h3 className="text-xl font-semibold text-gray-900">Order Status Distribution</h3>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Pending</span>
              <div className="flex items-center space-x-3">
                <div className="w-32 bg-gray-200 rounded-full h-3">
                  <div className="bg-yellow-500 h-3 rounded-full" style={{width: `${((dashboardData.pending_orders || 0) / Math.max(dashboardData.total_orders || 1, 1)) * 100}%`}}></div>
                </div>
                <span className="text-sm font-medium text-gray-900 w-8">{dashboardData.pending_orders || 0}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Processing</span>
              <div className="flex items-center space-x-3">
                <div className="w-32 bg-gray-200 rounded-full h-3">
                  <div className="bg-blue-500 h-3 rounded-full" style={{width: `${(((dashboardData.total_orders || 0) - (dashboardData.pending_orders || 0)) / Math.max(dashboardData.total_orders || 1, 1)) * 60}%`}}></div>
                </div>
                <span className="text-sm font-medium text-gray-900 w-8">{Math.floor(((dashboardData.total_orders || 0) - (dashboardData.pending_orders || 0)) * 0.6)}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Delivered</span>
              <div className="flex items-center space-x-3">
                <div className="w-32 bg-gray-200 rounded-full h-3">
                  <div className="bg-green-500 h-3 rounded-full" style={{width: `${(((dashboardData.total_orders || 0) - (dashboardData.pending_orders || 0)) / Math.max(dashboardData.total_orders || 1, 1)) * 40}%`}}></div>
                </div>
                <span className="text-sm font-medium text-gray-900 w-8">{Math.floor(((dashboardData.total_orders || 0) - (dashboardData.pending_orders || 0)) * 0.4)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Wine Types Distribution */}
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center space-x-3 mb-6">
            <TrendingUp className="w-6 h-6 text-green-600" />
            <h3 className="text-xl font-semibold text-gray-900">Wine Types in Catalog</h3>
          </div>
          <div className="space-y-4">
            {(() => {
              const wineTypes = {};
              wineCatalog.forEach(wine => {
                const type = wine.wine_type || 'Unknown';
                wineTypes[type] = (wineTypes[type] || 0) + 1;
              });
              const maxValue = Math.max(...Object.values(wineTypes), 1);
              return Object.entries(wineTypes).map(([type, count]) => (
                <div key={type} className="flex items-center justify-between">
                  <span className="text-gray-600 w-16">{type}</span>
                  <div className="flex items-center space-x-3">
                    <div className="w-40 bg-gray-200 rounded-full h-4">
                      <div className="bg-gradient-to-r from-blue-500 to-purple-600 h-4 rounded-full transition-all duration-500" style={{width: `${(count / maxValue) * 100}%`}}></div>
                    </div>
                    <span className="text-sm font-medium text-gray-900 w-8">{count}</span>
                  </div>
                </div>
              ));
            })()}
          </div>
        </div>
      </div>

      {/* Order Value Distribution */}
      <div className="mt-8">
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center space-x-3 mb-6">
            <DollarSign className="w-6 h-6 text-emerald-600" />
            <h3 className="text-xl font-semibold text-gray-900">Recent Orders Value</h3>
          </div>
          <div className="grid grid-cols-5 gap-2 h-48">
            {orders.slice(0, 5).map((order, index) => {
              const orderValue = order.total_amount || (order.quantity * 50); // fallback calculation
              const maxValue = Math.max(...orders.slice(0, 5).map(o => o.total_amount || (o.quantity * 50)), 1);
              const height = (orderValue / maxValue) * 80 + 20;
              return (
                <div key={order.id} className="flex flex-col items-center">
                  <div className="flex-1 flex items-end mb-2">
                    <div 
                      className="w-full bg-gradient-to-t from-emerald-500 to-teal-400 rounded-t-lg transition-all duration-700 hover:from-emerald-600 hover:to-teal-500"
                      style={{height: `${height}%`}}
                      title={`Order #${order.id}: ${formatCurrency(orderValue)}`}
                    ></div>
                  </div>
                  <span className="text-xs text-gray-600">#{order.id}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewTab;