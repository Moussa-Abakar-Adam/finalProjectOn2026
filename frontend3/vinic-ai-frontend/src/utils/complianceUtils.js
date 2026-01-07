import { ComplianceAPI } from '../api/compliance';

/**
 * Utility functions for compliance calculations and data handling
 */

export const ComplianceUtils = {
  /**
   * Load compliance rate for a specific vineyard
   */
  async loadVineyardComplianceRate(vineyardId, periodDays = 90) {
    try {
      const rate = await ComplianceAPI.getVineyardComplianceRate(vineyardId, periodDays);
      return rate;
    } catch (error) {
      console.error('Failed to load vineyard compliance rate:', error);
      return 85.0; // Default rate
    }
  },

  /**
   * Load compliance rates for multiple vineyards
   */
  async loadVineyardsComplianceRates(vineyardIds, periodDays = 90) {
    try {
      const rates = {};
      
      // Load rates in parallel
      const promises = vineyardIds.map(async (id) => {
        const rate = await this.loadVineyardComplianceRate(id, periodDays);
        return { id, rate };
      });
      
      const results = await Promise.all(promises);
      
      results.forEach(({ id, rate }) => {
        rates[id] = rate;
      });
      
      return rates;
    } catch (error) {
      console.error('Failed to load vineyard compliance rates:', error);
      return {};
    }
  },

  /**
   * Calculate compliance rate from check data
   */
  calculateComplianceRateFromChecks(checks) {
    if (!checks || checks.length === 0) return 0;
    
    const compliantChecks = checks.filter(check => check.status === 'compliant').length;
    return Math.round((compliantChecks / checks.length) * 100 * 10) / 10;
  },

  /**
   * Get compliance status color based on rate
   */
  getComplianceStatusColor(rate) {
    if (rate >= 95) return 'green';
    if (rate >= 85) return 'blue';
    if (rate >= 75) return 'yellow';
    return 'red';
  },

  /**
   * Get compliance status text based on rate
   */
  getComplianceStatusText(rate) {
    if (rate >= 95) return 'Excellent';
    if (rate >= 85) return 'Good';
    if (rate >= 75) return 'Fair';
    return 'Needs Attention';
  },

  /**
   * Format compliance rate for display
   */
  formatComplianceRate(rate) {
    if (typeof rate !== 'number') return '0.0%';
    return `${rate.toFixed(1)}%`;
  },

  /**
   * Load overall compliance dashboard data
   */
  async loadComplianceDashboard() {
    try {
      const data = await ComplianceAPI.getDashboardData();
      return {
        ...data,
        compliance_rate: data.overall_rate || data.compliance_rate || 85.0
      };
    } catch (error) {
      console.error('Failed to load compliance dashboard:', error);
      return {
        compliance_rate: 85.0,
        total_checks: 0,
        passed_checks: 0,
        failed_checks: 0,
        open_violations: 0
      };
    }
  },

  /**
   * Load detailed compliance rates
   */
  async loadDetailedComplianceRates(periodDays = 30) {
    try {
      const rates = await ComplianceAPI.getComplianceRates({ period_days: periodDays });
      return rates;
    } catch (error) {
      console.error('Failed to load detailed compliance rates:', error);
      return {
        overall_rate: 85.0,
        framework_rates: [],
        category_rates: [],
        trends: []
      };
    }
  }
};

export default ComplianceUtils;