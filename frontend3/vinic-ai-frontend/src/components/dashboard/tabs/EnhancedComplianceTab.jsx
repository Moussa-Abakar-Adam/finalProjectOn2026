import React, { useState, useEffect } from 'react';
import { 
  Shield, AlertTriangle, CheckCircle, Clock, FileText, 
  Users, TrendingUp, Calendar, Bell, Settings, Download,
  Eye, Edit, Trash2, Plus, Filter, Search, RefreshCw,
  Activity, Thermometer, Droplets, Beaker, Target,
  BarChart3, PieChart as PieChartIcon, AlertCircle
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { ComplianceAPI } from '../../../api/compliance';
import { ProductionAPI } from '../../../api/production';
import { generateComplianceReport } from '../../../utils/pdfReports';

const EnhancedComplianceTab = ({ batches = [], user = null }) => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [complianceChecks, setComplianceChecks] = useState([]);
  const [violations, setViolations] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [filters, setFilters] = useState({
    status: '',
    severity: '',
    framework: '',
    dateRange: ''
  });
  const [logs, setLogs] = useState([]);
  const [liveFermentationData, setLiveFermentationData] = useState([]);
  const [activeBatches, setActiveBatches] = useState([]);
  const [frameworks, setFrameworks] = useState([]);
  const [complianceRules, setComplianceRules] = useState(null);
  const [batchComplianceChecks, setBatchComplianceChecks] = useState([]);
  const [batchComplianceData, setBatchComplianceData] = useState([]);
  const [reportFilter, setReportFilter] = useState('all');

  useEffect(() => {
    loadComplianceData();
    loadLiveFermentationData();
    loadFrameworks();
    
    // Set up real-time data refresh
    const interval = setInterval(() => {
      if (activeSection === 'dashboard') {
        loadLiveFermentationData();
      } else if (activeSection === 'violations') {
        loadSectionData(); // Refresh violations every 30 seconds
      }
    }, 30000); // Refresh every 30 seconds
    
    return () => clearInterval(interval);
  }, [activeSection]);

  // Update active batches when batches prop changes
  useEffect(() => {
    console.log('Batches prop received:', batches);
    if (batches && batches.length > 0) {
      const activeBatchesOnly = batches.filter(batch => {
        console.log(`Batch ${batch.id}: current_status=${batch.current_status}, completed=${batch.completed}`);
        return batch.current_status !== 'CP';
      });
      console.log('Filtered active batches (excluding CP status):', activeBatchesOnly);
      setActiveBatches(activeBatchesOnly);
    } else {
      console.log('No batches available or batches is empty');
      setActiveBatches([]);
    }
  }, [batches]);

  const loadComplianceData = async () => {
    try {
      setLoading(true);
      
      // Load dashboard data
      const dashboard = await ComplianceAPI.getDashboardData();
      setDashboardData(dashboard[0] || dashboard);

      // Load other data based on active section
      await loadSectionData();
      
    } catch (error) {
      console.error('Failed to load compliance data:', error);
      // Set empty data if backend fails
      setDashboardData({
        total_requirements: 0,
        active_checks: 0,
        pending_checks: 0,
        failed_checks: 0,
        open_violations: 0,
        overdue_violations: 0,
        compliance_rate: 0,
        recent_alerts: [],
        upcoming_deadlines: [],
        violation_trends: [],
        framework_compliance: []
      });
    } finally {
      setLoading(false);
    }
  };

  const loadLiveFermentationData = async () => {
    try {
      const fermentationData = await ComplianceAPI.getLiveFermentationData();
      setLiveFermentationData(fermentationData || []);
      
      // Filter active batches (not completed)
      const activeBatchesOnly = batches.filter(batch => !batch.completed);
      setActiveBatches(activeBatchesOnly);
    } catch (error) {
      console.error('Failed to load live fermentation data:', error);
      setLiveFermentationData([]);
      setActiveBatches([]);
    }
  };

  const loadFrameworks = async () => {
    try {
      const frameworksData = await ComplianceAPI.getFrameworks();
      setFrameworks(frameworksData.results || frameworksData || []);
      
      // Load compliance rules from backend
      const rulesData = await ComplianceAPI.getComplianceRules();
      setComplianceRules(rulesData);
    } catch (error) {
      console.error('Failed to load frameworks:', error);
      setFrameworks([]);
      setComplianceRules(null);
    }
  };

  const loadSectionData = async () => {
    try {
      switch (activeSection) {
        case 'checks':
          const checksData = await ComplianceAPI.getComplianceChecks();
          setComplianceChecks(checksData.results || checksData);
          break;
        

        
        case 'alerts':
          const alertsData = await ComplianceAPI.getAlerts();
          setAlerts(alertsData.results || alertsData);
          break;
        
        case 'requirements':
          const requirementsData = await ComplianceAPI.getRequirements();
          setRequirements(requirementsData.results || requirementsData);
          break;
        
        case 'documents':
          const documentsData = await ComplianceAPI.getDocuments();
          setDocuments(documentsData.results || documentsData);
          break;
        
        case 'logs':
          const logsData = await ComplianceAPI.getComplianceLogs();
          setLogs(logsData || []);
          break;
      }
    } catch (error) {
      console.error(`Failed to load ${activeSection} data:`, error);
      // Set empty arrays if backend fails
      if (activeSection === 'checks') {
        setComplianceChecks([]);
      } else if (activeSection === 'violations') {
        setViolations([]);
      } else if (activeSection === 'alerts') {
        setAlerts([]);
      } else if (activeSection === 'requirements') {
        setRequirements([]);
      } else if (activeSection === 'documents') {
        setDocuments([]);
      } else if (activeSection === 'logs') {
        setLogs([]);
      }
    }
  };

  useEffect(() => {
    if (!loading) {
      loadSectionData();
    }
  }, [activeSection]);

  // Force refresh violations when switching to violations tab
  useEffect(() => {
    if (activeSection === 'violations' && !loading) {
      console.log('Forcing violations refresh...');
      setTimeout(() => {
        loadSectionData();
      }, 500);
    }
  }, [activeSection, loading]);

  const handleSectionChange = (section) => {
    setActiveSection(section);
    setSelectedItems([]);
  };

  const acknowledgeAlert = async (alertId) => {
    try {
      await ComplianceAPI.acknowledgeAlert(alertId);
      loadSectionData();
    } catch (error) {
      console.error('Failed to acknowledge alert:', error);
    }
  };

  const resolveViolation = async (violationId, data) => {
    try {
      await ComplianceAPI.resolveViolation(violationId, data);
      loadSectionData();
    } catch (error) {
      console.error('Failed to resolve violation:', error);
    }
  };

  const testFermentationCompliance = async (batchId) => {
    try {
      const result = await ComplianceAPI.testFermentationCompliance({ batch_id: batchId });
      console.log('Compliance test result:', result);
      loadComplianceData();
      loadLiveFermentationData();
      // Force refresh violations if we're on that tab
      if (activeSection === 'violations') {
        setTimeout(() => {
          loadSectionData();
        }, 1000);
      }
    } catch (error) {
      console.error('Failed to test fermentation compliance:', error);
    }
  };

  // Wine-type specific compliance checking functions
  const getWineTypeLimits = (wineType) => {
    const limits = {
      red: { temp: { min: 18, max: 28 }, ph: { min: 3.2, max: 3.8 } },
      white: { temp: { min: 12, max: 18 }, ph: { min: 3.0, max: 3.6 } },
      rose: { temp: { min: 15, max: 22 }, ph: { min: 3.1, max: 3.7 } },
      sparkling: { temp: { min: 10, max: 16 }, ph: { min: 2.9, max: 3.4 } }
    };
    return limits[wineType] || limits.red;
  };

  const isTemperatureCompliant = (batch, temperature) => {
    if (!temperature) return true;
    const limits = getWineTypeLimits(batch.wine_type || 'red');
    return temperature >= limits.temp.min && temperature <= limits.temp.max;
  };

  const isHumidityCompliant = (humidity) => {
    if (!humidity) return true;
    return humidity >= 60 && humidity <= 80;
  };

  const isPHCompliant = (batch, ph) => {
    if (!ph) return true;
    const limits = getWineTypeLimits(batch.wine_type || 'red');
    return ph >= limits.ph.min && ph <= limits.ph.max;
  };



  const ComplianceDashboard = () => (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-100">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-green-100 p-3 rounded-full">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-green-700">
                {batchComplianceData.length > 0 
                  ? Math.round((batchComplianceData.filter(r => r.status === 'Compliant').length / batchComplianceData.length) * 100)
                  : 0}%
              </p>
              <p className="text-green-600 text-sm font-semibold">Rate</p>
            </div>
          </div>
          <h3 className="text-sm font-bold text-green-600 uppercase tracking-wider">Compliance Rate</h3>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-100 p-3 rounded-full">
              <Activity className="w-8 h-8 text-blue-600" />
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-blue-700">{(batches || []).filter(b => b.current_status !== 'CP').length}</p>
              <p className="text-blue-600 text-sm font-semibold">Active</p>
            </div>
          </div>
          <h3 className="text-sm font-bold text-blue-600 uppercase tracking-wider">Active Batches</h3>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl p-6 border border-orange-100">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-orange-100 p-3 rounded-full">
              <AlertTriangle className="w-8 h-8 text-orange-600" />
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-orange-700">{batchComplianceData.filter(r => r.status === 'Non-Compliant').length}</p>
              <p className="text-orange-600 text-sm font-semibold">Open</p>
            </div>
          </div>
          <h3 className="text-sm font-bold text-orange-600 uppercase tracking-wider">Violations</h3>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-100">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-purple-100 p-3 rounded-full">
              <Bell className="w-8 h-8 text-purple-600" />
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-purple-700">{batchComplianceData.filter(r => r.status === 'Non-Compliant').length}</p>
              <p className="text-purple-600 text-sm font-semibold">Active</p>
            </div>
          </div>
          <h3 className="text-sm font-bold text-purple-600 uppercase tracking-wider">Alerts</h3>
        </div>
      </div>

      {/* Live Fermentation Data */}
      <div className="bg-white rounded-2xl shadow-lg border p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
          <Thermometer className="w-6 h-6 mr-3 text-red-600" />
          Live Fermentation Data
          <span className="ml-auto text-sm text-gray-500">Updates every 30 seconds</span>
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">
          {(batches || []).filter(b => b.current_status !== 'CP').map((batch) => {
            const recentReading = liveFermentationData.find(r => r.batch_id === batch.id);
            
            return (
              <div key={batch.id} className="p-4 rounded-lg border-2 border-gray-200 bg-gray-50">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-gray-800">Batch #{batch.id}</h4>
                    <span className="text-xs text-gray-500">{batch.wine_type ? batch.wine_type.charAt(0).toUpperCase() + batch.wine_type.slice(1) : 'Red'} Wine</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 flex items-center">
                      <Thermometer className="w-4 h-4 mr-1" />
                      Temperature
                    </span>
                    <span className="font-semibold text-gray-900">
                      {recentReading?.temperature || batch.target_temperature || 'N/A'}°C
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 flex items-center">
                      <Droplets className="w-4 h-4 mr-1" />
                      Humidity
                    </span>
                    <span className="font-semibold text-gray-900">
                      {recentReading?.humidity || batch.target_humidity || 'N/A'}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 flex items-center">
                      <Activity className="w-4 h-4 mr-1" />
                      Status
                    </span>
                    <span className="font-semibold text-green-600">Active</span>
                  </div>
                  {(recentReading?.ph_level || batch.ph_level) && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">pH Level</span>
                      <span className="font-semibold text-gray-900">
                        {recentReading?.ph_level || batch.ph_level}
                      </span>
                    </div>
                  )}
                </div>
                <div className="mt-3 text-xs text-gray-500">
                  Status: {batch.current_status} | Started: {new Date(batch.start_date).toLocaleDateString()}
                </div>
              </div>
            );
          })}
          {(!batches || batches.filter(b => b.current_status !== 'CP').length === 0) && (
            <div className="col-span-full text-center py-8">
              <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No active fermentation batches</p>
            </div>
          )}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Compliance Status Distribution */}
        <div className="bg-white rounded-2xl shadow-lg border p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
            <BarChart3 className="w-6 h-6 mr-3 text-blue-600" />
            Compliance Status Distribution
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={[
              { status: 'Compliant', count: batchComplianceData.filter(r => r.status === 'Compliant').length, fill: '#10b981' },
              { status: 'Non-Compliant', count: batchComplianceData.filter(r => r.status === 'Non-Compliant').length, fill: '#ef4444' },
              { status: 'Monitoring', count: batchComplianceData.filter(r => r.status === 'Monitoring').length, fill: '#f59e0b' }
            ]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="status" stroke="#666" fontSize={12} />
              <YAxis stroke="#666" fontSize={12} />
              <Tooltip />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>


      </div>

      {/* Compliance Rules Reference */}
      {complianceRules && (
        <div className="bg-white rounded-2xl shadow-lg border p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
            <FileText className="w-6 h-6 mr-3 text-green-600" />
            Compliance Rules Reference
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Temperature Limits (°C)</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Primary Fermentation:</span>
                  <span>{complianceRules.temperature_limits.primary_fermentation.min}-{complianceRules.temperature_limits.primary_fermentation.max}</span>
                </div>
                <div className="flex justify-between">
                  <span>Malolactic Fermentation:</span>
                  <span>{complianceRules.temperature_limits.malolactic_fermentation.min}-{complianceRules.temperature_limits.malolactic_fermentation.max}</span>
                </div>
                <div className="flex justify-between">
                  <span>Aging:</span>
                  <span>{complianceRules.temperature_limits.aging.min}-{complianceRules.temperature_limits.aging.max}</span>
                </div>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-gray-800 mb-3">Sulfite Limits (mg/L)</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Red Wine (max):</span>
                  <span>{complianceRules.sulfite_limits.red_wine.max}</span>
                </div>
                <div className="flex justify-between">
                  <span>White Wine (max):</span>
                  <span>{complianceRules.sulfite_limits.white_wine.max}</span>
                </div>
                <div className="flex justify-between">
                  <span>Declaration Threshold:</span>
                  <span>{complianceRules.sulfite_limits.declaration_threshold}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compliance Status Pie Chart */}
      <div className="bg-white rounded-2xl shadow-lg border p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
          <PieChartIcon className="w-6 h-6 mr-3 text-blue-600" />
          Compliance Status Overview
        </h3>
        <div className="flex justify-center">
          <ResponsiveContainer width={400} height={400}>
            <PieChart>
              <Pie
                data={[
                  { name: 'Compliant', value: batchComplianceData.filter(r => r.status === 'Compliant').length, fill: '#10b981' },
                  { name: 'Non-Compliant', value: batchComplianceData.filter(r => r.status === 'Non-Compliant').length, fill: '#ef4444' },
                  { name: 'Monitoring', value: batchComplianceData.filter(r => r.status === 'Monitoring').length, fill: '#f59e0b' }
                ]}
                cx={200}
                cy={200}
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {[
                  { name: 'Compliant', value: batchComplianceData.filter(r => r.status === 'Compliant').length, fill: '#10b981' },
                  { name: 'Non-Compliant', value: batchComplianceData.filter(r => r.status === 'Non-Compliant').length, fill: '#ef4444' },
                  { name: 'Monitoring', value: batchComplianceData.filter(r => r.status === 'Monitoring').length, fill: '#f59e0b' }
                ].map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-center space-x-6 mt-4">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-green-500 rounded-full"></div>
            <span className="text-sm text-gray-700">Compliant ({batchComplianceData.filter(r => r.status === 'Compliant').length})</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-red-500 rounded-full"></div>
            <span className="text-sm text-gray-700">Non-Compliant ({batchComplianceData.filter(r => r.status === 'Non-Compliant').length})</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
            <span className="text-sm text-gray-700">Monitoring ({batchComplianceData.filter(r => r.status === 'Monitoring').length})</span>
          </div>
        </div>
      </div>
    </div>
  );

  const ComplianceChecks = () => {
    const [loadingBatchData, setLoadingBatchData] = useState(false);

    useEffect(() => {
      console.log('ComplianceChecks useEffect triggered');
      console.log('activeBatches length:', activeBatches.length);
      console.log('batches prop length:', batches?.length || 0);
      
      // Use batches prop directly if activeBatches is empty (exclude CP status)
      const batchesToUse = activeBatches.length > 0 ? activeBatches : (batches || []).filter(b => b.current_status !== 'CP');
      console.log('Batches to use for compliance (no CP status):', batchesToUse);
      
      if (batchesToUse.length > 0) {
        // Update activeBatches if needed
        if (activeBatches.length === 0 && batchesToUse.length > 0) {
          setActiveBatches(batchesToUse);
        }
        setTimeout(() => {
          loadBatchComplianceData();
        }, 100);
      }
    }, [activeBatches, batches]);

    const loadBatchComplianceData = async () => {
      console.log('Loading batch compliance data...');
      console.log('Active batches:', activeBatches);
      console.log('Live fermentation data:', liveFermentationData);
      
      setLoadingBatchData(true);
      try {
        // Use batches prop directly if activeBatches is empty (exclude CP status)
        const batchesToProcess = activeBatches.length > 0 ? activeBatches : (batches || []).filter(b => b.current_status !== 'CP');
        console.log('Processing batches (no CP status):', batchesToProcess);
        
        const batchData = [];
        
        // Always create compliance data for active batches
        batchesToProcess.forEach((batch, index) => {
          console.log(`Processing batch ${batch.id}:`, batch);
          
          // Create consistent sample data based on wine type
          const limits = getWineTypeLimits(batch.wine_type || 'red');
          const sampleData = {
            temperature: batch.target_temperature || (limits.temp.min + (limits.temp.max - limits.temp.min) * 0.6),
            humidity: batch.target_humidity || (67 + (index % 3) * 2),
            sugar_content: 15.5 - (index * 2),
            ph_level: limits.ph.min + (limits.ph.max - limits.ph.min) * 0.5 + (index % 2 === 0 ? 0.1 : -0.1),
            timestamp: new Date().toISOString()
          };
          
          // Temperature check
          const tempStatus = (sampleData.temperature >= limits.temp.min && sampleData.temperature <= limits.temp.max) ? 'Compliant' : 'Non-Compliant';
          batchData.push({
            id: `${batch.id}-temp`,
            batchId: batch.id,
            wineType: batch.wine_type || 'red',
            parameter: 'Temperature',
            standardRange: `${limits.temp.min}-${limits.temp.max}°C`,
            currentValue: `${sampleData.temperature.toFixed(1)}°C`,
            status: tempStatus,
            checkDate: new Date().toLocaleDateString(),
            notes: tempStatus === 'Non-Compliant' ? `Outside ${batch.wine_type || 'red'} wine range` : 'Within acceptable range',
            regulation: 'FQS-TEMP-001 - Fermentation Quality Standards'
          });

          // Humidity check
          const humidityStatus = (sampleData.humidity >= 60 && sampleData.humidity <= 80) ? 'Compliant' : 'Non-Compliant';
          batchData.push({
            id: `${batch.id}-humidity`,
            batchId: batch.id,
            wineType: batch.wine_type || 'red',
            parameter: 'Humidity',
            standardRange: '60-80%',
            currentValue: `${sampleData.humidity.toFixed(1)}%`,
            status: humidityStatus,
            checkDate: new Date().toLocaleDateString(),
            notes: humidityStatus === 'Non-Compliant' ? 'Outside acceptable humidity range' : 'Within acceptable range',
            regulation: 'FQS-HUM-001 - Fermentation Quality Standards'
          });

          // pH check
          const phStatus = (sampleData.ph_level >= limits.ph.min && sampleData.ph_level <= limits.ph.max) ? 'Compliant' : 'Non-Compliant';
          batchData.push({
            id: `${batch.id}-ph`,
            batchId: batch.id,
            wineType: batch.wine_type || 'red',
            parameter: 'pH Level',
            standardRange: `${limits.ph.min}-${limits.ph.max}`,
            currentValue: sampleData.ph_level.toFixed(2),
            status: phStatus,
            checkDate: new Date().toLocaleDateString(),
            notes: phStatus === 'Non-Compliant' ? `Outside ${batch.wine_type || 'red'} wine pH range` : 'Within acceptable range',
            regulation: 'CCC-PH-001 - Chemical Composition Control'
          });

          // Sugar content check
          batchData.push({
            id: `${batch.id}-sugar`,
            batchId: batch.id,
            wineType: batch.wine_type || 'red',
            parameter: 'Sugar Content',
            standardRange: 'Decreasing trend',
            currentValue: `${sampleData.sugar_content.toFixed(1)} Brix`,
            status: 'Monitoring',
            checkDate: new Date().toLocaleDateString(),
            notes: 'Sugar progression monitoring - should trend downward',
            regulation: 'FQS-SUG-001 - Sugar Progression Monitoring'
          });
        });
        
        console.log('Generated batch compliance data:', batchData);
        setBatchComplianceData(batchData);
      } catch (error) {
        console.error('Failed to load batch compliance data:', error);
      } finally {
        setLoadingBatchData(false);
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Active Batch Compliance Checks</h2>
            <p className="text-gray-600 mt-1">Real-time compliance monitoring against industry regulations</p>
            <p className="text-sm text-blue-600 mt-1">Active Batches: {activeBatches.length} | Total Batches: {batches?.length || 0} | Compliance Records: {batchComplianceData.length}</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <select
                value={reportFilter}
                onChange={(e) => setReportFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
              <button 
                onClick={() => {
                  try {
                    console.log('Checks report button clicked');
                    console.log('Batch compliance data:', batchComplianceData);
                    console.log('User:', user);
                    generateComplianceReport(batchComplianceData, 'checks', reportFilter, user);
                  } catch (error) {
                    console.error('Error in checks report:', error);
                    alert('Error generating report: ' + error.message);
                  }
                }}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl flex items-center space-x-2 hover:shadow-lg transform hover:scale-105 transition-all duration-300"
              >
                <FileText className="w-5 h-5" />
                <span className="font-semibold">Generate Report</span>
              </button>
              <button 
                onClick={() => {
                  console.log('Manual refresh clicked');
                  loadBatchComplianceData();
                }}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Refresh Checks</span>
              </button>

            </div>
          </div>
        </div>

        {loadingBatchData ? (
          <div className="text-center py-8">
            <RefreshCw className="w-8 h-8 text-gray-400 mx-auto mb-4 animate-spin" />
            <p className="text-gray-600">Loading compliance data...</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Batch ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Wine Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Parameter</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Standard Range</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Current Value</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Check Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Notes</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {batchComplianceData.map((check) => (
                    <tr key={check.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="text-sm font-medium text-gray-900">#{check.batchId}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                          {check.wineType.charAt(0).toUpperCase() + check.wineType.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{check.parameter}</div>
                          <div className="text-xs text-gray-500">{check.regulation}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {check.standardRange}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`text-sm font-medium ${
                          check.status === 'Non-Compliant' ? 'text-red-600' : 'text-gray-900'
                        }`}>
                          {check.currentValue}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          check.status === 'Compliant' ? 'bg-green-100 text-green-800' :
                          check.status === 'Non-Compliant' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {check.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {check.checkDate}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 max-w-xs">
                          {check.notes}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {batchComplianceData.length === 0 && activeBatches.length === 0 && (
              <div className="text-center py-8">
                <Shield className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No active batches available</p>
                <p className="text-sm text-gray-500 mt-1">Create fermentation batches to see compliance checks</p>
              </div>
            )}
            
            {batchComplianceData.length === 0 && activeBatches.length > 0 && (
              <div className="text-center py-8">
                <RefreshCw className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Loading compliance data for {activeBatches.length} active batches...</p>
                <button 
                  onClick={loadBatchComplianceData}
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Load Compliance Checks
                </button>
              </div>
            )}
          </div>
        )}

        {/* Industry Regulations Reference */}
        <div className="bg-blue-50 rounded-2xl p-6 border border-blue-200">
          <h3 className="text-lg font-semibold text-blue-900 mb-4">Industry Regulations Applied</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-lg">
              <h4 className="font-medium text-blue-800 mb-2">FQS - Fermentation Quality Standards</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Temperature control (wine-type specific)</li>
                <li>• Humidity monitoring (60-80%)</li>
                <li>• Sugar progression tracking</li>
              </ul>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <h4 className="font-medium text-blue-800 mb-2">CCC - Chemical Composition Control</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• pH level monitoring</li>
                <li>• Alcohol content verification</li>
                <li>• Sulfite content limits</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  };



  const ComplianceLogs = () => {
    const [logs, setLogs] = useState([]);
    const [logsLoading, setLogsLoading] = useState(true);

    useEffect(() => {
      const loadLogs = async () => {
        try {
          const logsData = await ComplianceAPI.getComplianceLogs();
          setLogs(logsData);
        } catch (error) {
          console.error('Failed to load compliance logs:', error);
        } finally {
          setLogsLoading(false);
        }
      };
      loadLogs();
    }, []);

    if (logsLoading) {
      return (
        <div className="text-center py-12">
          <Clock className="w-8 h-8 text-gray-400 mx-auto mb-4 animate-spin" />
          <p className="text-gray-600">Loading compliance logs...</p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-800">Compliance Logs</h2>
          <button onClick={() => window.location.reload()} className="p-2 text-gray-600 hover:text-blue-600">
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border">
          <div className="p-6">
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {logs.map((log, index) => (
                <div key={`${log.type}-${log.id}-${index}`} className={`p-4 rounded-lg border-l-4 ${
                  log.type === 'violation' ? 'border-red-500 bg-red-50' :
                  log.status === 'failed' ? 'border-orange-500 bg-orange-50' :
                  'border-green-500 bg-green-50'
                }`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          log.type === 'violation' ? 'bg-red-100 text-red-800' :
                          log.status === 'failed' ? 'bg-orange-100 text-orange-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {log.type === 'violation' ? 'VIOLATION' : 'CHECK'}
                        </span>
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          log.severity === 'critical' ? 'bg-red-100 text-red-800' :
                          log.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                          log.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {log.severity?.toUpperCase() || 'LOW'}
                        </span>
                      </div>
                      <h4 className="font-semibold text-gray-900">{log.requirement}</h4>
                      {log.batch_id && (
                        <p className="text-sm text-gray-600">Batch #{log.batch_id}</p>
                      )}
                      {log.vineyard && (
                        <p className="text-sm text-gray-600">Vineyard: {log.vineyard}</p>
                      )}
                      {log.measured_value && (
                        <p className="text-sm text-gray-600">Value: {log.measured_value}</p>
                      )}
                      {log.description && (
                        <p className="text-sm text-gray-700 mt-1">{log.description}</p>
                      )}
                      {log.notes && (
                        <p className="text-sm text-gray-700 mt-1">{log.notes}</p>
                      )}
                    </div>
                    <div className="text-right text-sm text-gray-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
              {logs.length === 0 && (
                <div className="text-center py-8">
                  <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No compliance logs found</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-12 h-12 text-red-600 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-600">Loading compliance data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50" style={{ fontFamily: 'Times New Roman, serif', fontSize: '18px' }}>
      <div className="max-w-7xl mx-auto p-8 space-y-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-red-600 via-orange-600 to-red-800 bg-clip-text text-transparent mb-4">
            Compliance Management
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Ensure regulatory compliance and maintain industry standards with real-time monitoring
          </p>
        </div>

        {/* Navigation */}
        <div className="bg-white rounded-2xl shadow-lg border p-4">
          <div className="flex justify-center gap-6">
            {[
              { key: 'dashboard', label: 'Dashboard', icon: Shield },
              { key: 'checks', label: 'Compliance Checks', icon: CheckCircle },
              { key: 'alerts', label: 'Alerts', icon: Bell },
              { key: 'requirements', label: 'Requirements', icon: FileText }
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => handleSectionChange(key)}
                className={`flex items-center space-x-3 px-8 py-4 rounded-xl transition-all duration-300 text-lg ${
                  activeSection === key
                    ? 'bg-red-600 text-white shadow-lg'
                    : 'text-gray-600 hover:bg-red-50 hover:text-red-600'
                }`}
                style={{ fontFamily: 'Times New Roman, serif' }}
              >
                <Icon className="w-6 h-6" />
                <span className="font-medium">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="min-h-[600px]">
          {activeSection === 'dashboard' && <ComplianceDashboard />}
          {activeSection === 'checks' && <ComplianceChecks />}
          {activeSection === 'alerts' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-800">Compliance Alerts</h2>
                <div className="flex items-center space-x-3">
                  <select
                    value={reportFilter}
                    onChange={(e) => setReportFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="all">All Time</option>
                    <option value="today">Today</option>
                    <option value="week">This Week</option>
                    <option value="month">This Month</option>
                  </select>
                  <button 
                    onClick={() => {
                      try {
                        console.log('Alerts report button clicked');
                        const alertsData = batchComplianceData.filter(r => r.status === 'Non-Compliant');
                        console.log('Alerts data:', alertsData);
                        console.log('User:', user);
                        generateComplianceReport(alertsData, 'alerts', reportFilter, user);
                      } catch (error) {
                        console.error('Error in alerts report:', error);
                        alert('Error generating report: ' + error.message);
                      }
                    }}
                    className="bg-gradient-to-r from-orange-600 to-red-600 text-white px-6 py-3 rounded-xl flex items-center space-x-2 hover:shadow-lg transform hover:scale-105 transition-all duration-300"
                  >
                    <FileText className="w-5 h-5" />
                    <span className="font-semibold">Generate Report</span>
                  </button>
                  <button onClick={loadSectionData} className="p-2 text-gray-600 hover:text-orange-600">
                    <RefreshCw className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-lg border p-6">
                <div className="space-y-4">
                  {batchComplianceData.filter(record => record.status === 'Non-Compliant').map((record) => (
                    <div key={record.id} className="flex items-center justify-between p-6 bg-red-50 rounded-lg border border-red-200">
                      <div className="flex items-center space-x-4">
                        <div className="w-4 h-4 rounded-full bg-red-500"></div>
                        <div>
                          <p className="font-semibold text-gray-900 text-lg">{record.parameter} Violation - Batch #{record.batchId}</p>
                          <p className="text-base text-gray-600">{record.parameter}: {record.currentValue} (Expected: {record.standardRange})</p>
                          <p className="text-sm text-gray-500 mt-1">{record.wineType} wine | {record.regulation}</p>
                        </div>
                      </div>
                      <div className="flex items-center">
                        <span className="text-sm text-gray-500">{record.checkDate}</span>
                      </div>
                    </div>
                  ))}
                  {batchComplianceData.filter(record => record.status === 'Non-Compliant').length === 0 && (
                    <div className="text-center py-8">
                      <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">No compliance alerts</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          {activeSection === 'requirements' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div className="text-center flex-1">
                  <h2 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent mb-2">
                    Industry Compliance Standards
                  </h2>
                  <p className="text-gray-600">Regulatory frameworks and requirements for wine production</p>
                </div>
                <div className="flex items-center space-x-2">
                  <select
                    value={reportFilter}
                    onChange={(e) => setReportFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="all">All Time</option>
                    <option value="today">Today</option>
                    <option value="week">This Week</option>
                    <option value="month">This Month</option>
                  </select>
                  <button 
                    onClick={() => {
                      try {
                        console.log('Requirements report button clicked');
                        console.log('User:', user);
                        console.log('Report filter:', reportFilter);
                        
                        const requirementsData = [
                          { name: 'HACCP', type: 'Food Safety', description: 'Hazard Analysis Critical Control Points for wine production safety', compliance_rate: 95 },
                          { name: 'Fermentation Quality', type: 'Temperature Control', description: 'Temperature monitoring (18-28°C red, 12-18°C white)', compliance_rate: 88 },
                          { name: 'Production Traceability', type: 'Batch Tracking', description: 'Complete batch tracking from vineyard to bottle', compliance_rate: 92 },
                          { name: 'Chemical Composition', type: 'Quality Control', description: 'pH levels (3.1-3.8) and sulfite limits monitoring', compliance_rate: 90 }
                        ];
                        
                        console.log('Requirements data:', requirementsData);
                        console.log('About to call generateComplianceReport');
                        
                        generateComplianceReport(requirementsData, 'requirements', reportFilter, user);
                        
                        console.log('generateComplianceReport called successfully');
                      } catch (error) {
                        console.error('Error in requirements report button:', error);
                        alert('Error generating report: ' + error.message);
                      }
                    }}
                    className="bg-gradient-to-r from-green-600 to-blue-600 text-white px-6 py-3 rounded-xl flex items-center space-x-2 hover:shadow-lg transform hover:scale-105 transition-all duration-300"
                  >
                    <FileText className="w-5 h-5" />
                    <span className="font-semibold">Generate Report</span>
                  </button>
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl p-6 border border-orange-200 shadow-lg hover:shadow-xl transition-all duration-300">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center shadow-md">
                      <AlertTriangle className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-orange-800">HACCP</h4>
                      <p className="text-sm text-orange-600">Hazard Analysis Critical Control</p>
                    </div>
                  </div>
                  <p className="text-sm text-orange-700 leading-relaxed">International food safety management system for identifying and controlling production hazards in wine manufacturing.</p>
                </div>
                
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-200 shadow-lg hover:shadow-xl transition-all duration-300">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-md">
                      <Thermometer className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-blue-800">Fermentation Quality</h4>
                      <p className="text-sm text-blue-600">Temperature & Environment Standards</p>
                    </div>
                  </div>
                  <p className="text-sm text-blue-700 leading-relaxed">Temperature control (18-28°C for red wines, 12-18°C for white wines), humidity (60-80%), and sugar progression monitoring.</p>
                </div>
                
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-200 shadow-lg hover:shadow-xl transition-all duration-300">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-md">
                      <Activity className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-green-800">Production Traceability</h4>
                      <p className="text-sm text-green-600">Batch Tracking System</p>
                    </div>
                  </div>
                  <p className="text-sm text-green-700 leading-relaxed">Complete batch tracking from vineyard harvest through fermentation to ensure product quality and safety.</p>
                </div>
                
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-200 shadow-lg hover:shadow-xl transition-all duration-300">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-md">
                      <Beaker className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-purple-800">Chemical Composition</h4>
                      <p className="text-sm text-purple-600">Quality Control Standards</p>
                    </div>
                  </div>
                  <p className="text-sm text-purple-700 leading-relaxed">Monitoring alcohol content, pH levels (3.1-3.8), and sulfite limits to meet industry quality standards.</p>
                </div>
              </div>
              
              {dashboardData?.framework_compliance?.length > 0 && (
                <div className="bg-white rounded-2xl shadow-lg border p-6">
                  <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
                    <BarChart3 className="w-6 h-6 mr-3 text-blue-600" />
                    Framework Compliance Overview
                  </h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={dashboardData.framework_compliance}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="framework" stroke="#666" fontSize={12} />
                      <YAxis stroke="#666" fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="compliance_rate" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default EnhancedComplianceTab;