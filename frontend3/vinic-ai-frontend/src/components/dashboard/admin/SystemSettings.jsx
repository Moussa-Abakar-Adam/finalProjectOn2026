import React, { useState, useEffect } from 'react';
import { Save, RefreshCw, Database, Mail, Shield, Globe, Thermometer, Droplets, Clock, AlertTriangle } from 'lucide-react';
import { fetchSystemSettings, updateSystemSettings } from '../../../api/admin';

const SystemSettings = () => {
  const [settings, setSettings] = useState({
    general: {
      systemName: 'VinicAI',
      timezone: 'UTC',
      language: 'en',
      maintenanceMode: false
    },
    production: {
      defaultFermentationTemp: '22',
      defaultFermentationHumidity: '65',
      qualityThreshold: '85',
      autoAlertEnabled: true,
      harvestSeasonStart: '08',
      harvestSeasonEnd: '10'
    },
    monitoring: {
      temperatureAlertThreshold: '2.0',
      humidityAlertThreshold: '10.0',
      dataCollectionInterval: '15',
      anomalyDetectionSensitivity: 'medium'
    },
    ai: {
      predictionAccuracy: 'high',
      autoOptimization: true,
      mlModelUpdateFrequency: 'weekly',
      recommendationEngine: true
    },
    backup: {
      autoBackup: true,
      backupFrequency: 'daily',
      retentionDays: '30'
    }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const data = await fetchSystemSettings();
      setSettings(data);
    } catch (error) {
      console.error('Error loading settings:', error);
      // Keep default settings when backend is not available
    } finally {
      setLoading(false);
    }
  };

  const [activeSection, setActiveSection] = useState('general');

  const handleSettingChange = (section, key, value) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value
      }
    }));
  };

  const saveSettings = async () => {
    try {
      setLoading(true);
      await updateSystemSettings(settings);
      alert('Settings saved successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const sections = [
    { id: 'general', label: 'General', icon: Globe },
    { id: 'production', label: 'Wine Production', icon: Thermometer },
    { id: 'monitoring', label: 'Monitoring & Alerts', icon: AlertTriangle },
    { id: 'ai', label: 'AI Configuration', icon: RefreshCw },
    { id: 'backup', label: 'Backup & Storage', icon: Database }
  ];

  return (
    <div className="p-6 font-bold text-lg" style={{ fontFamily: 'Times New Roman, serif' }}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-4xl font-bold text-gray-900">System Settings</h2>
        <button
          onClick={saveSettings}
          className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          <Save className="w-4 h-4" />
          <span>Save Changes</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Settings Navigation */}
        <div className="lg:col-span-1">
          <nav className="space-y-2">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                    activeSection === section.id
                      ? 'bg-blue-100 text-blue-700 border-l-4 border-blue-500'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{section.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Settings Content */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            {activeSection === 'general' && (
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-gray-900">General Settings</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">System Name</label>
                    <input
                      type="text"
                      value={settings.general.systemName}
                      onChange={(e) => handleSettingChange('general', 'systemName', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Timezone</label>
                    <select
                      value={settings.general.timezone}
                      onChange={(e) => handleSettingChange('general', 'timezone', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    >
                      <option value="UTC">UTC</option>
                      <option value="EAT">East Africa Time (EAT)</option>
                      <option value="EST">Eastern Time</option>
                      <option value="PST">Pacific Time</option>
                      <option value="CET">Central European Time</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Language</label>
                    <select
                      value={settings.general.language}
                      onChange={(e) => handleSettingChange('general', 'language', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    >
                      <option value="en">English</option>
                      <option value="sw">Swahili</option>
                      <option value="es">Spanish</option>
                      <option value="fr">French</option>
                    </select>
                  </div>
                  
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="maintenanceMode"
                      checked={settings.general.maintenanceMode}
                      onChange={(e) => handleSettingChange('general', 'maintenanceMode', e.target.changed)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="maintenanceMode" className="ml-2 block text-lg font-bold text-gray-900">
                      Maintenance Mode
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'production' && (
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-gray-900">Wine Production Settings</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Default Fermentation Temperature (°C)</label>
                    <input
                      type="number"
                      value={settings.production.defaultFermentationTemp}
                      onChange={(e) => handleSettingChange('production', 'defaultFermentationTemp', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Default Fermentation Humidity (%)</label>
                    <input
                      type="number"
                      value={settings.production.defaultFermentationHumidity}
                      onChange={(e) => handleSettingChange('production', 'defaultFermentationHumidity', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Quality Threshold (%)</label>
                    <input
                      type="number"
                      value={settings.production.qualityThreshold}
                      onChange={(e) => handleSettingChange('production', 'qualityThreshold', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Harvest Season Start (Month)</label>
                    <select
                      value={settings.production.harvestSeasonStart}
                      onChange={(e) => handleSettingChange('production', 'harvestSeasonStart', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    >
                      {Array.from({length: 12}, (_, i) => (
                        <option key={i+1} value={String(i+1).padStart(2, '0')}>
                          {new Date(2024, i, 1).toLocaleString('default', { month: 'long' })}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Harvest Season End (Month)</label>
                    <select
                      value={settings.production.harvestSeasonEnd}
                      onChange={(e) => handleSettingChange('production', 'harvestSeasonEnd', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    >
                      {Array.from({length: 12}, (_, i) => (
                        <option key={i+1} value={String(i+1).padStart(2, '0')}>
                          {new Date(2024, i, 1).toLocaleString('default', { month: 'long' })}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="autoAlertEnabled"
                      checked={settings.production.autoAlertEnabled}
                      onChange={(e) => handleSettingChange('production', 'autoAlertEnabled', e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="autoAlertEnabled" className="ml-2 block text-lg font-bold text-gray-900">
                      Enable Automatic Production Alerts
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'monitoring' && (
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-gray-900">Monitoring & Alert Settings</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Temperature Alert Threshold (°C)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={settings.monitoring.temperatureAlertThreshold}
                      onChange={(e) => handleSettingChange('monitoring', 'temperatureAlertThreshold', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Humidity Alert Threshold (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={settings.monitoring.humidityAlertThreshold}
                      onChange={(e) => handleSettingChange('monitoring', 'humidityAlertThreshold', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Data Collection Interval (minutes)</label>
                    <select
                      value={settings.monitoring.dataCollectionInterval}
                      onChange={(e) => handleSettingChange('monitoring', 'dataCollectionInterval', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    >
                      <option value="5">5 minutes</option>
                      <option value="15">15 minutes</option>
                      <option value="30">30 minutes</option>
                      <option value="60">1 hour</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Anomaly Detection Sensitivity</label>
                    <select
                      value={settings.monitoring.anomalyDetectionSensitivity}
                      onChange={(e) => handleSettingChange('monitoring', 'anomalyDetectionSensitivity', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'ai' && (
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-gray-900">AI Configuration</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Prediction Accuracy Level</label>
                    <select
                      value={settings.ai.predictionAccuracy}
                      onChange={(e) => handleSettingChange('ai', 'predictionAccuracy', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    >
                      <option value="standard">Standard</option>
                      <option value="high">High</option>
                      <option value="maximum">Maximum</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">ML Model Update Frequency</label>
                    <select
                      value={settings.ai.mlModelUpdateFrequency}
                      onChange={(e) => handleSettingChange('ai', 'mlModelUpdateFrequency', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                  
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="autoOptimization"
                      checked={settings.ai.autoOptimization}
                      onChange={(e) => handleSettingChange('ai', 'autoOptimization', e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="autoOptimization" className="ml-2 block text-lg font-bold text-gray-900">
                      Enable Auto-Optimization
                    </label>
                  </div>
                  
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="recommendationEngine"
                      checked={settings.ai.recommendationEngine}
                      onChange={(e) => handleSettingChange('ai', 'recommendationEngine', e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="recommendationEngine" className="ml-2 block text-lg font-bold text-gray-900">
                      Enable AI Recommendation Engine
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'backup' && (
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-gray-900">Backup & Storage Settings</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Backup Frequency</label>
                    <select
                      value={settings.backup.backupFrequency}
                      onChange={(e) => handleSettingChange('backup', 'backupFrequency', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    >
                      <option value="hourly">Hourly</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-lg font-bold text-gray-700 mb-2">Retention Days</label>
                    <input
                      type="number"
                      value={settings.backup.retentionDays}
                      onChange={(e) => handleSettingChange('backup', 'retentionDays', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg font-bold"
                    />
                  </div>
                  
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="autoBackup"
                      checked={settings.backup.autoBackup}
                      onChange={(e) => handleSettingChange('backup', 'autoBackup', e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="autoBackup" className="ml-2 block text-lg font-bold text-gray-900">
                      Enable Automatic Backup
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemSettings;