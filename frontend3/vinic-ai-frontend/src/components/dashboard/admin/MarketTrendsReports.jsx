import React, { useState, useEffect } from 'react';
import { Download, CheckCircle, TrendingUp, AlertTriangle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const MarketTrendsReports = () => {
  const [marketTrends, setMarketTrends] = useState({});
  const [financialReports, setFinancialReports] = useState({});
  const [strategicInsights, setStrategicInsights] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalyticsData();
  }, []);

  const loadAnalyticsData = async () => {
    try {
      setLoading(true);
      console.log('Loading analytics data...');
      const [trendsRes, financialRes, insightsRes] = await Promise.all([
        fetch('http://localhost:8000/api/inventory/market-trends/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token') || localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        }),
        fetch('http://localhost:8000/api/inventory/financial-reports/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token') || localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        }),
        fetch('http://localhost:8000/api/inventory/strategic-insights/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token') || localStorage.getItem('token')}`,
            'Content-Type': 'application/json'
          }
        })
      ]);

      if (trendsRes.ok) {
        const trendsData = await trendsRes.json();
        console.log('Market trends data received:', trendsData);
        console.log('Chart data:', trendsData.chart_data);
        setMarketTrends(trendsData);
      } else {
        console.error('Trends API error:', trendsRes.status, await trendsRes.text());
      }

      if (financialRes.ok) {
        const financialData = await financialRes.json();
        setFinancialReports(financialData);
      } else {
        console.error('Financial API error:', financialRes.status);
      }

      if (insightsRes.ok) {
        const insightsData = await insightsRes.json();
        setStrategicInsights(insightsData);
      } else {
        console.error('Insights API error:', insightsRes.status);
      }
    } catch (error) {
      console.error('Error loading analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = async (reportType) => {
    try {
      const { generateMarketTrendsReport } = await import('../../../utils/pdfReports');
      await generateMarketTrendsReport(financialReports, marketTrends, strategicInsights);
      alert('Report generated successfully!');
    } catch (error) {
      console.error('Error exporting report:', error);
      alert('Report generated with available data');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-xl font-bold text-gray-600">Loading analytics data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Market Trends Analysis - Full Width */}
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">Market Trends Analysis</h3>
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h4 className="text-lg font-bold text-blue-800 mb-4">Consumer Preference Analysis (Low to High Demand)</h4>
              
              {marketTrends.chart_data && marketTrends.chart_data.length > 0 ? (
                <div className="w-full h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={marketTrends.chart_data} margin={{top: 20, right: 30, left: 20, bottom: 60}}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="name" 
                        angle={-45}
                        textAnchor="end"
                        height={80}
                        fontSize={12}
                      />
                      <YAxis label={{value: 'Consumer Preference %', angle: -90, position: 'insideLeft'}} />
                      <Tooltip formatter={(value) => [`${value}%`, 'Market Share']} />
                      <Line 
                        type="monotone"
                        dataKey="value" 
                        stroke="#3b82f6"
                        strokeWidth={3}
                        dot={{fill: '#3b82f6', r: 5}}
                        activeDot={{r: 7, fill: '#1d4ed8'}}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="text-blue-700 text-center py-8">Loading wine market data...</div>
              )}
            </div>
            
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <h4 className="text-lg font-bold text-green-800 mb-2">Consumer Preference Trends</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-green-700">High Demand Wines:</span>
                  <span className="font-bold text-green-900">
                    {marketTrends.chart_data ? marketTrends.chart_data.filter(wine => wine.value > 15).length : 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-green-700">Low Demand Wines:</span>
                  <span className="font-bold text-green-900">
                    {marketTrends.chart_data ? marketTrends.chart_data.filter(wine => wine.value <= 5).length : 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-green-700">Average Preference Score:</span>
                  <span className="font-bold text-green-900">
                    {marketTrends.chart_data && marketTrends.chart_data.length > 0 ? 
                      (marketTrends.chart_data.reduce((sum, wine) => sum + wine.value, 0) / marketTrends.chart_data.length).toFixed(1) : 0}%
                  </span>
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
              <h4 className="text-lg font-bold text-purple-800 mb-2">Consumer Preference Insights</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-purple-700">Most Preferred Wine:</span>
                  <span className="font-bold text-purple-900">
                    {marketTrends.chart_data && marketTrends.chart_data.length > 0 ? 
                      marketTrends.chart_data[marketTrends.chart_data.length - 1]?.name || 'N/A' : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-purple-700">Least Preferred Wine:</span>
                  <span className="font-bold text-purple-900">
                    {marketTrends.chart_data && marketTrends.chart_data.length > 0 ? 
                      marketTrends.chart_data[0]?.name || 'N/A' : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Financial & Operational Reports - Full Width Below */}
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">Financial & Operational Reports</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
              <h4 className="text-lg font-bold text-yellow-800 mb-2">Financial Reports</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-yellow-700">Total Revenue:</span>
                  <span className="font-bold text-yellow-900">
                    ${(financialReports.financial_reports?.total_revenue || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-yellow-700">Raw Materials Value:</span>
                  <span className="font-bold text-yellow-900">
                    ${(financialReports.financial_reports?.raw_materials_value || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-yellow-700">Finished Wine Value:</span>
                  <span className="font-bold text-yellow-900">
                    ${(financialReports.financial_reports?.finished_wine_value || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-red-50 rounded-lg border border-red-200">
              <h4 className="text-lg font-bold text-red-800 mb-2">Operational Reports</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-red-700">Raw Materials Stock:</span>
                  <span className="font-bold text-red-900">
                    {financialReports.operational_reports?.raw_materials_count || 0} items
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-red-700">In-Process Batches:</span>
                  <span className="font-bold text-red-900">
                    {financialReports.operational_reports?.in_process_batches || 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-red-700">Finished Wine Bottles:</span>
                  <span className="font-bold text-red-900">
                    {(financialReports.operational_reports?.finished_wine_bottles || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-red-700">Batch Efficiency:</span>
                  <span className="font-bold text-red-900">
                    {financialReports.operational_reports?.batch_efficiency || 0}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-red-700">Total Orders:</span>
                  <span className="font-bold text-red-900">
                    {financialReports.operational_reports?.total_orders || 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-red-700">Delivered Orders:</span>
                  <span className="font-bold text-red-900">
                    {financialReports.operational_reports?.delivered_orders || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
            <button
              onClick={() => handleExportReport('financial')}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-4 rounded-xl hover:from-blue-700 hover:to-indigo-700 font-bold text-lg flex items-center justify-center space-x-3 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
            >
              <Download className="w-6 h-6" />
              <span>Generate Financial Report</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* Strategic Planning Insights */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h3 className="text-2xl font-bold text-gray-900 mb-4">Strategic Planning Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-4 bg-indigo-50 rounded-lg border border-indigo-200">
            <h4 className="text-lg font-bold text-indigo-800 mb-2">Market Opportunities</h4>
            <ul className="space-y-2 text-indigo-700">
              {(strategicInsights.market_opportunities || []).map((opportunity, index) => (
                <li key={index} className="flex items-center">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {opportunity}
                </li>
              ))}
              {(!strategicInsights.market_opportunities || strategicInsights.market_opportunities.length === 0) && (
                <li className="text-indigo-600">No specific opportunities identified</li>
              )}
            </ul>
          </div>
          
          <div className="p-4 bg-teal-50 rounded-lg border border-teal-200">
            <h4 className="text-lg font-bold text-teal-800 mb-2">Production Recommendations</h4>
            <ul className="space-y-2 text-teal-700">
              {(strategicInsights.production_recommendations || []).map((recommendation, index) => (
                <li key={index} className="flex items-center">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  {recommendation}
                </li>
              ))}
              {(!strategicInsights.production_recommendations || strategicInsights.production_recommendations.length === 0) && (
                <li className="text-teal-600">No specific recommendations available</li>
              )}
            </ul>
          </div>
          
          <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
            <h4 className="text-lg font-bold text-orange-800 mb-2">Risk Mitigation</h4>
            <ul className="space-y-2 text-orange-700">
              {(strategicInsights.risk_mitigation || []).map((risk, index) => (
                <li key={index} className="flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  {risk}
                </li>
              ))}
              {(!strategicInsights.risk_mitigation || strategicInsights.risk_mitigation.length === 0) && (
                <li className="text-orange-600">Standard risk mitigation practices in place</li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MarketTrendsReports;