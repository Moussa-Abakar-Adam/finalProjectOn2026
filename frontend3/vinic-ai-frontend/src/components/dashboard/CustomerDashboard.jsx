// src/components/dashboard/CustomerDashboard.jsx
import React from 'react';
import { Wine, Package, BarChart3, ShoppingCart, User } from 'lucide-react';
import DashboardHeader from './DashboardHeader';
import ChatButton from '../chat/ChatButton';
import ChatModal from '../chat/ChatModal';

const CustomerDashboard = ({ user, onLogout }) => {
  const [isChatOpen, setIsChatOpen] = React.useState(false);
  
  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader user={user} onLogout={onLogout} />
      
      <div className="p-6">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Customer Dashboard</h2>
          <p className="text-gray-600">Welcome to your customer portal</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center">
              <ShoppingCart className="w-8 h-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Orders</p>
                <p className="text-2xl font-bold text-gray-900">12</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center">
              <Package className="w-8 h-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Wishlist</p>
                <p className="text-2xl font-bold text-gray-900">8</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center">
              <BarChart3 className="w-8 h-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Loyalty Points</p>
                <p className="text-2xl font-bold text-gray-900">1,250</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center">
              <User className="w-8 h-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Account Status</p>
                <p className="text-2xl font-bold text-gray-900">Active</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Orders</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span>Cabernet Sauvignon 2020</span>
                <span className="text-green-600 font-medium">Delivered</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span>Chardonnay Reserve 2019</span>
                <span className="text-blue-600 font-medium">Processing</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span>Merlot Collection</span>
                <span className="text-yellow-600 font-medium">Pending</span>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Welcome to VinicAI</h3>
            <p className="text-gray-600 mb-4">
              As a valued customer, you have access to our premium wine selection, order tracking, 
              and exclusive offers.
            </p>
            <button className="bg-[#8B5A5A] text-white px-4 py-2 rounded-lg hover:bg-[#A0645A] transition-colors">
              Browse Wines
            </button>
          </div>
        </div>
      </div>
      <ChatButton onOpenChat={() => setIsChatOpen(true)} />
      <ChatModal isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
    </div>
  );
};

export default CustomerDashboard;