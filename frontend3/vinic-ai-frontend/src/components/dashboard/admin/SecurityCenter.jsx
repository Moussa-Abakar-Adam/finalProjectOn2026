import React, { useState, useEffect } from 'react';
import { 
  Shield, AlertTriangle, CheckCircle, Clock, FileText, 
  Users, TrendingUp, Calendar, Bell, Settings, Download,
  Eye, Edit, Trash2, Plus, Filter, Search, RefreshCw
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { apiCall } from '../../../utils/api';

const SecurityCenter = () => {

  return (
    <div className="p-6 font-bold text-lg" style={{ fontFamily: 'Times New Roman, serif' }}>
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-red-600 via-orange-600 to-red-800 bg-clip-text text-transparent mb-4">
          Compliance Management
        </h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto">
          Ensure regulatory compliance and maintain industry standards
        </p>
      </div>

      {/* Content */}
      <div className="min-h-[600px]">
        <div className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-4xl font-bold text-gray-800 mb-2">Industry Compliance Standards</h2>
              <p className="text-gray-600 text-xl font-bold">Regulatory frameworks and requirements for wine production</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* HACCP */}
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl shadow-xl p-8 border border-green-200 hover:shadow-2xl transition-all duration-300">
                <div className="flex items-center space-x-4 mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                    <Shield className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-green-800 mb-1">HACCP</h3>
                    <span className="px-4 py-2 bg-green-100 text-green-800 rounded-full text-sm font-bold shadow-sm">
                      Compliant
                    </span>
                  </div>
                </div>
                <h4 className="text-xl font-bold text-gray-800 mb-3">Hazard Analysis Critical Control</h4>
                <p className="text-gray-700 text-base leading-relaxed">
                  International food safety management system for identifying and controlling production hazards in wine manufacturing.
                </p>
              </div>

              {/* Fermentation Quality */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl shadow-xl p-8 border border-blue-200 hover:shadow-2xl transition-all duration-300">
                <div className="flex items-center space-x-4 mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                    <TrendingUp className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-blue-800 mb-1">Fermentation Quality</h3>
                    <span className="px-4 py-2 bg-blue-100 text-blue-800 rounded-full text-sm font-bold shadow-sm">
                      Monitored
                    </span>
                  </div>
                </div>
                <h4 className="text-xl font-bold text-gray-800 mb-3">Temperature & Environment Standards</h4>
                <p className="text-gray-700 text-base leading-relaxed">
                  Temperature control (18-28°C for red wines, 12-18°C for white wines), humidity (60-80%), and sugar progression monitoring.
                </p>
              </div>

              {/* Production Traceability */}
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl shadow-xl p-8 border border-purple-200 hover:shadow-2xl transition-all duration-300">
                <div className="flex items-center space-x-4 mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                    <FileText className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-purple-800 mb-1">Production Traceability</h3>
                    <span className="px-4 py-2 bg-purple-100 text-purple-800 rounded-full text-sm font-bold shadow-sm">
                      Active
                    </span>
                  </div>
                </div>
                <h4 className="text-xl font-bold text-gray-800 mb-3">Batch Tracking System</h4>
                <p className="text-gray-700 text-base leading-relaxed">
                  Complete batch tracking from vineyard harvest through fermentation to ensure product quality and safety.
                </p>
              </div>

              {/* Chemical Composition */}
              <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl shadow-xl p-8 border border-orange-200 hover:shadow-2xl transition-all duration-300">
                <div className="flex items-center space-x-4 mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center shadow-lg">
                    <CheckCircle className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-orange-800 mb-1">Chemical Composition</h3>
                    <span className="px-4 py-2 bg-orange-100 text-orange-800 rounded-full text-sm font-bold shadow-sm">
                      Controlled
                    </span>
                  </div>
                </div>
                <h4 className="text-xl font-bold text-gray-800 mb-3">Quality Control Standards</h4>
                <p className="text-gray-700 text-base leading-relaxed">
                  Monitoring alcohol content, pH levels (3.1-3.8), and sulfite limits to meet industry quality standards.
                </p>
              </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default SecurityCenter;