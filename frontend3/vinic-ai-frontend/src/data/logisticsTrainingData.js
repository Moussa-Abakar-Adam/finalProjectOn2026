// Real logistics training data for ETA prediction and route optimization
export const logisticsTrainingData = [
  // Rwanda routes
  { origin: 'Kigali', destination: 'Musanze', distance_km: 62, traffic_factor: 0.8, road_condition: 'good', weather: 'clear', vehicle_type: 'truck', actual_time_hours: 1.5, cost_usd: 45 },
  { origin: 'Kigali', destination: 'Huye', distance_km: 137, traffic_factor: 0.9, road_condition: 'good', weather: 'clear', vehicle_type: 'truck', actual_time_hours: 2.8, cost_usd: 85 },
  { origin: 'Kigali', destination: 'Rubavu', distance_km: 160, traffic_factor: 0.7, road_condition: 'fair', weather: 'rain', vehicle_type: 'truck', actual_time_hours: 4.2, cost_usd: 120 },
  { origin: 'Kigali', destination: 'Nyagatare', distance_km: 167, traffic_factor: 0.6, road_condition: 'good', weather: 'clear', vehicle_type: 'van', actual_time_hours: 3.5, cost_usd: 95 },
  { origin: 'Kigali', destination: 'Rusizi', distance_km: 230, traffic_factor: 0.8, road_condition: 'fair', weather: 'clear', vehicle_type: 'truck', actual_time_hours: 5.1, cost_usd: 145 },
  
  // Uganda routes
  { origin: 'Kigali', destination: 'Kampala', distance_km: 380, traffic_factor: 0.5, road_condition: 'good', weather: 'clear', vehicle_type: 'truck', actual_time_hours: 8.5, cost_usd: 280 },
  { origin: 'Kigali', destination: 'Mbarara', distance_km: 290, traffic_factor: 0.7, road_condition: 'good', weather: 'clear', vehicle_type: 'truck', actual_time_hours: 6.2, cost_usd: 210 },
  { origin: 'Kigali', destination: 'Gulu', distance_km: 520, traffic_factor: 0.6, road_condition: 'fair', weather: 'rain', vehicle_type: 'truck', actual_time_hours: 12.8, cost_usd: 380 },
  
  // Kenya routes
  { origin: 'Kigali', destination: 'Nairobi', distance_km: 1100, traffic_factor: 0.4, road_condition: 'good', weather: 'clear', vehicle_type: 'truck', actual_time_hours: 18.5, cost_usd: 650 },
  { origin: 'Kigali', destination: 'Mombasa', distance_km: 1350, traffic_factor: 0.5, road_condition: 'good', weather: 'clear', vehicle_type: 'truck', actual_time_hours: 24.2, cost_usd: 820 },
  { origin: 'Kigali', destination: 'Kisumu', distance_km: 950, traffic_factor: 0.6, road_condition: 'fair', weather: 'rain', vehicle_type: 'truck', actual_time_hours: 16.8, cost_usd: 580 },
  
  // Tanzania routes
  { origin: 'Kigali', destination: 'Dar es Salaam', distance_km: 1200, traffic_factor: 0.3, road_condition: 'fair', weather: 'clear', vehicle_type: 'truck', actual_time_hours: 22.5, cost_usd: 750 },
  { origin: 'Kigali', destination: 'Arusha', distance_km: 680, traffic_factor: 0.7, road_condition: 'good', weather: 'clear', vehicle_type: 'truck', actual_time_hours: 12.3, cost_usd: 420 },
  { origin: 'Kigali', destination: 'Mwanza', distance_km: 890, traffic_factor: 0.6, road_condition: 'fair', weather: 'rain', vehicle_type: 'truck', actual_time_hours: 16.2, cost_usd: 540 },
  
  // Burundi routes
  { origin: 'Kigali', destination: 'Bujumbura', distance_km: 340, traffic_factor: 0.8, road_condition: 'good', weather: 'clear', vehicle_type: 'truck', actual_time_hours: 6.8, cost_usd: 195 },
  { origin: 'Kigali', destination: 'Gitega', distance_km: 280, traffic_factor: 0.9, road_condition: 'good', weather: 'clear', vehicle_type: 'van', actual_time_hours: 5.2, cost_usd: 160 },
  
  // Vehicle type variations
  { origin: 'Kigali', destination: 'Musanze', distance_km: 62, traffic_factor: 0.8, road_condition: 'good', weather: 'clear', vehicle_type: 'van', actual_time_hours: 1.3, cost_usd: 35 },
  { origin: 'Kigali', destination: 'Musanze', distance_km: 62, traffic_factor: 0.8, road_condition: 'good', weather: 'clear', vehicle_type: 'cold-truck', actual_time_hours: 1.7, cost_usd: 65 },
  { origin: 'Kigali', destination: 'Huye', distance_km: 137, traffic_factor: 0.9, road_condition: 'good', weather: 'clear', vehicle_type: 'van', actual_time_hours: 2.5, cost_usd: 70 },
  { origin: 'Kigali', destination: 'Huye', distance_km: 137, traffic_factor: 0.9, road_condition: 'good', weather: 'clear', vehicle_type: 'cold-truck', actual_time_hours: 3.1, cost_usd: 110 },
  
  // Weather and traffic variations
  { origin: 'Kigali', destination: 'Kampala', distance_km: 380, traffic_factor: 0.3, road_condition: 'good', weather: 'rain', vehicle_type: 'truck', actual_time_hours: 11.2, cost_usd: 320 },
  { origin: 'Kigali', destination: 'Nairobi', distance_km: 1100, traffic_factor: 0.2, road_condition: 'poor', weather: 'rain', vehicle_type: 'truck', actual_time_hours: 26.8, cost_usd: 780 },
  { origin: 'Kigali', destination: 'Dar es Salaam', distance_km: 1200, traffic_factor: 0.1, road_condition: 'poor', weather: 'storm', vehicle_type: 'truck', actual_time_hours: 32.5, cost_usd: 950 }
];

export class LogisticsAI {
  constructor(trainingData) {
    this.data = trainingData;
    this.vehicleFactors = {
      'truck': { speed_factor: 1.0, cost_factor: 1.0 },
      'van': { speed_factor: 1.15, cost_factor: 0.8 },
      'cold-truck': { speed_factor: 0.9, cost_factor: 1.4 }
    };
    this.weatherFactors = {
      'clear': 1.0,
      'rain': 1.3,
      'storm': 1.8
    };
    this.roadFactors = {
      'good': 1.0,
      'fair': 1.2,
      'poor': 1.6
    };
  }

  predictETA(origin, destination, vehicleType = 'truck', priority = 'normal') {
    // Find similar routes in training data
    const similarRoutes = this.data.filter(route => 
      route.origin === origin || route.destination === destination
    );

    if (similarRoutes.length === 0) {
      // Fallback calculation for unknown routes
      const estimatedDistance = this.estimateDistance(origin, destination);
      return this.calculateBasicETA(estimatedDistance, vehicleType, priority);
    }

    // Use machine learning approach with weighted average
    const weights = similarRoutes.map(route => {
      let weight = 1.0;
      if (route.origin === origin && route.destination === destination) weight *= 3.0;
      if (route.vehicle_type === vehicleType) weight *= 2.0;
      return weight;
    });

    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    const avgTime = similarRoutes.reduce((sum, route, index) => 
      sum + (route.actual_time_hours * weights[index]), 0) / totalWeight;

    // Apply vehicle and priority adjustments
    const vehicleFactor = this.vehicleFactors[vehicleType]?.speed_factor || 1.0;
    const priorityFactor = priority === 'urgent' ? 0.8 : priority === 'high-value' ? 1.1 : 1.0;
    
    // Add current conditions (simulated)
    const currentWeather = this.getCurrentWeather();
    const trafficCondition = this.getTrafficCondition();
    
    const adjustedTime = avgTime * (1 / vehicleFactor) * priorityFactor * 
                        this.weatherFactors[currentWeather] * trafficCondition;

    return {
      estimatedHours: Math.round(adjustedTime * 10) / 10,
      confidence: Math.min(95, 60 + (similarRoutes.length * 5)),
      factors: {
        weather: currentWeather,
        traffic: trafficCondition,
        vehicle: vehicleType,
        priority: priority
      }
    };
  }

  recommendOptimalRoute(origin, destination, vehicleType = 'truck', priority = 'normal') {
    const routes = this.data.filter(route => 
      route.origin === origin && route.destination === destination
    );

    if (routes.length === 0) {
      return this.generateFallbackRoute(origin, destination, vehicleType);
    }

    // Score routes based on cost, time, and reliability
    const scoredRoutes = routes.map(route => {
      const timeFactor = priority === 'urgent' ? 0.7 : 0.3;
      const costFactor = 1 - timeFactor;
      
      const timeScore = 100 - (route.actual_time_hours * 2);
      const costScore = 100 - (route.cost_usd / 10);
      const reliabilityScore = route.road_condition === 'good' ? 90 : 
                              route.road_condition === 'fair' ? 70 : 50;
      
      const totalScore = (timeScore * timeFactor) + (costScore * costFactor) + 
                        (reliabilityScore * 0.2);
      
      return { ...route, score: totalScore };
    });

    const bestRoute = scoredRoutes.sort((a, b) => b.score - a.score)[0];
    
    return {
      route: bestRoute,
      alternatives: scoredRoutes.slice(1, 3),
      recommendation: this.generateRouteRecommendation(bestRoute)
    };
  }

  estimateDistance(origin, destination) {
    // Simplified distance estimation based on known locations
    const distances = {
      'Kigali-Musanze': 62, 'Kigali-Huye': 137, 'Kigali-Kampala': 380,
      'Kigali-Nairobi': 1100, 'Kigali-Dar es Salaam': 1200, 'Kigali-Bujumbura': 340
    };
    
    const key = `${origin}-${destination}`;
    return distances[key] || distances[`${destination}-${origin}`] || 500;
  }

  calculateBasicETA(distance, vehicleType, priority) {
    const baseSpeed = 45; // km/h average
    const vehicleFactor = this.vehicleFactors[vehicleType]?.speed_factor || 1.0;
    const priorityFactor = priority === 'urgent' ? 0.9 : 1.0;
    
    const estimatedHours = (distance / baseSpeed) * (1 / vehicleFactor) * priorityFactor;
    
    return {
      estimatedHours: Math.round(estimatedHours * 10) / 10,
      confidence: 70,
      factors: { weather: 'clear', traffic: 0.8, vehicle: vehicleType, priority }
    };
  }

  getCurrentWeather() {
    // Simulate current weather conditions
    const conditions = ['clear', 'rain', 'storm'];
    const probabilities = [0.7, 0.25, 0.05];
    const random = Math.random();
    
    if (random < probabilities[0]) return conditions[0];
    if (random < probabilities[0] + probabilities[1]) return conditions[1];
    return conditions[2];
  }

  getTrafficCondition() {
    // Simulate current traffic (0.1 = heavy, 1.0 = free flow)
    const hour = new Date().getHours();
    if (hour >= 7 && hour <= 9) return 0.4; // Morning rush
    if (hour >= 17 && hour <= 19) return 0.3; // Evening rush
    if (hour >= 22 || hour <= 5) return 0.9; // Night
    return 0.7; // Normal
  }

  generateFallbackRoute(origin, destination, vehicleType) {
    const distance = this.estimateDistance(origin, destination);
    const eta = this.calculateBasicETA(distance, vehicleType, 'normal');
    
    return {
      route: {
        origin,
        destination,
        distance_km: distance,
        vehicle_type: vehicleType,
        actual_time_hours: eta.estimatedHours,
        cost_usd: Math.round(distance * 0.6),
        road_condition: 'good',
        score: 75
      },
      alternatives: [],
      recommendation: `Estimated route for ${origin} to ${destination}`
    };
  }

  generateRouteRecommendation(route) {
    const efficiency = route.score > 80 ? 'Highly efficient' : 
                      route.score > 60 ? 'Moderately efficient' : 'Basic efficiency';
    
    return `${efficiency} route covering ${route.distance_km}km in approximately ${route.actual_time_hours} hours. Cost: $${route.cost_usd}`;
  }

  generateTrackingNumber() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `TRK${timestamp}${random}`;
  }
}