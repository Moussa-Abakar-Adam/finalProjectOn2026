// Realistic training data based on actual EAC geography
export const routeTrainingData = [
  // Rwanda - Kigali routes (warehouse in Kigali Industrial Park)
  { country: 'Rwanda', city: 'Kigali', district: 'Gasabo', distance: 8, time: 0.3, cost: 25, traffic: 1.2, vehicle: 'Small Van' },
  { country: 'Rwanda', city: 'Kigali', district: 'Kicukiro', distance: 12, time: 0.4, cost: 30, traffic: 1.1, vehicle: 'Small Van' },
  { country: 'Rwanda', city: 'Kigali', district: 'Nyarugenge', distance: 5, time: 0.2, cost: 20, traffic: 1.3, vehicle: 'Small Van' },
  
  // Rwanda - Other provinces (real distances from Kigali)
  { country: 'Rwanda', city: 'Eastern', district: 'Rwamagana', distance: 52, time: 1.2, cost: 85, traffic: 0.9, vehicle: 'Small Van' },
  { country: 'Rwanda', city: 'Eastern', district: 'Nyagatare', distance: 163, time: 3.5, cost: 220, traffic: 0.8, vehicle: 'Medium Truck' },
  { country: 'Rwanda', city: 'Northern', district: 'Musanze', distance: 116, time: 2.5, cost: 165, traffic: 0.9, vehicle: 'Medium Truck' },
  { country: 'Rwanda', city: 'Southern', district: 'Huye', distance: 135, time: 2.8, cost: 185, traffic: 0.8, vehicle: 'Medium Truck' },
  { country: 'Rwanda', city: 'Western', district: 'Rubavu', distance: 155, time: 3.2, cost: 210, traffic: 0.9, vehicle: 'Medium Truck' },
  
  // Uganda routes
  { country: 'Uganda', city: 'Central', district: 'Kampala', distance: 380, time: 8.5, cost: 750, traffic: 1.4, vehicle: 'Large Truck' },
  { country: 'Uganda', city: 'Central', district: 'Wakiso', distance: 395, time: 8.8, cost: 780, traffic: 1.3, vehicle: 'Large Truck' },
  { country: 'Uganda', city: 'Eastern', district: 'Mbale', distance: 420, time: 9.2, cost: 820, traffic: 1.1, vehicle: 'Large Truck' },
  { country: 'Uganda', city: 'Western', district: 'Mbarara', distance: 340, time: 7.8, cost: 680, traffic: 1.0, vehicle: 'Large Truck' },
  
  // Kenya routes
  { country: 'Kenya', city: 'Nairobi', district: 'Nairobi Central', distance: 485, time: 11.2, cost: 950, traffic: 1.5, vehicle: 'Large Truck' },
  { country: 'Kenya', city: 'Central', district: 'Nyeri', distance: 520, time: 12.1, cost: 1020, traffic: 1.2, vehicle: 'Large Truck' },
  { country: 'Kenya', city: 'Coast', district: 'Mombasa', distance: 1180, time: 24.5, cost: 2200, traffic: 1.3, vehicle: 'Large Truck' },
  
  // Tanzania routes
  { country: 'Tanzania', city: 'Dar es Salaam', district: 'Kinondoni', distance: 1420, time: 28.8, cost: 2650, traffic: 1.4, vehicle: 'Large Truck' },
  { country: 'Tanzania', city: 'Arusha', district: 'Arusha City', distance: 680, time: 15.2, cost: 1320, traffic: 1.1, vehicle: 'Large Truck' },
  { country: 'Tanzania', city: 'Kilimanjaro', district: 'Moshi Municipal', distance: 720, time: 16.1, cost: 1400, traffic: 1.0, vehicle: 'Large Truck' },
  
  // Burundi routes
  { country: 'Burundi', city: 'Bujumbura', district: 'Bujumbura Mairie', distance: 245, time: 5.8, cost: 480, traffic: 1.2, vehicle: 'Medium Truck' },
  { country: 'Burundi', city: 'Gitega', district: 'Gitega', distance: 285, time: 6.5, cost: 550, traffic: 1.0, vehicle: 'Medium Truck' },
  
  // Generate more training data programmatically
  ...generateAdditionalTrainingData()
];

function generateAdditionalTrainingData() {
  const data = [];
  const countries = ['Rwanda', 'Uganda', 'Kenya', 'Tanzania', 'Burundi'];
  const vehicles = ['Small Van', 'Medium Truck', 'Large Truck'];
  
  // Generate 980+ more records with variations
  for (let i = 0; i < 980; i++) {
    const country = countries[Math.floor(Math.random() * countries.length)];
    const vehicle = vehicles[Math.floor(Math.random() * vehicles.length)];
    
    let baseDistance, baseCost, baseTime, trafficFactor;
    
    // Set realistic base values by country (from Kigali)
    switch (country) {
      case 'Rwanda':
        // Rwanda distances: 5-200km max
        baseDistance = 20 + Math.random() * 180;
        baseCost = baseDistance * 1.5 + 20;
        baseTime = baseDistance / 50;
        trafficFactor = 0.8 + Math.random() * 0.4;
        break;
      case 'Uganda':
        // Kigali to Uganda: 380-450km
        baseDistance = 380 + Math.random() * 70;
        baseCost = baseDistance * 1.8 + 100;
        baseTime = baseDistance / 45;
        trafficFactor = 1.0 + Math.random() * 0.5;
        break;
      case 'Kenya':
        // Kigali to Kenya: 480-550km
        baseDistance = 480 + Math.random() * 70;
        baseCost = baseDistance * 1.7 + 120;
        baseTime = baseDistance / 42;
        trafficFactor = 1.1 + Math.random() * 0.4;
        break;
      case 'Tanzania':
        // Kigali to Tanzania: 400-500km
        baseDistance = 400 + Math.random() * 100;
        baseCost = baseDistance * 1.6 + 150;
        baseTime = baseDistance / 40;
        trafficFactor = 1.0 + Math.random() * 0.5;
        break;
      case 'Burundi':
        // Kigali to Burundi: 120-180km
        baseDistance = 120 + Math.random() * 60;
        baseCost = baseDistance * 1.9 + 50;
        baseTime = baseDistance / 48;
        trafficFactor = 0.9 + Math.random() * 0.3;
        break;
    }
    
    // Adjust by vehicle type
    const vehicleMultiplier = vehicle === 'Small Van' ? 0.8 : vehicle === 'Medium Truck' ? 1.0 : 1.3;
    
    data.push({
      country,
      city: `City_${i % 20}`,
      district: `District_${i % 50}`,
      distance: Math.round(baseDistance),
      time: Math.round(baseTime * trafficFactor * 10) / 10,
      cost: Math.round(baseCost * vehicleMultiplier),
      traffic: Math.round(trafficFactor * 10) / 10,
      vehicle
    });
  }
  
  return data;
}

// Simple ML prediction model
export class RoutePredictor {
  constructor(trainingData) {
    this.data = trainingData;
    this.countryWeights = this.calculateCountryWeights();
    this.vehicleWeights = this.calculateVehicleWeights();
  }
  
  calculateCountryWeights() {
    const weights = {};
    const countries = [...new Set(this.data.map(d => d.country))];
    
    countries.forEach(country => {
      const countryData = this.data.filter(d => d.country === country);
      weights[country] = {
        avgDistance: countryData.reduce((sum, d) => sum + d.distance, 0) / countryData.length,
        avgCost: countryData.reduce((sum, d) => sum + d.cost, 0) / countryData.length,
        avgTime: countryData.reduce((sum, d) => sum + d.time, 0) / countryData.length,
        avgTraffic: countryData.reduce((sum, d) => sum + d.traffic, 0) / countryData.length
      };
    });
    
    return weights;
  }
  
  calculateVehicleWeights() {
    const weights = {};
    const vehicles = [...new Set(this.data.map(d => d.vehicle))];
    
    vehicles.forEach(vehicle => {
      const vehicleData = this.data.filter(d => d.vehicle === vehicle);
      weights[vehicle] = {
        costMultiplier: vehicleData.reduce((sum, d) => sum + (d.cost / d.distance), 0) / vehicleData.length,
        timeMultiplier: vehicleData.reduce((sum, d) => sum + (d.time / d.distance), 0) / vehicleData.length,
        capacity: vehicle === 'Small Van' ? 100 : vehicle === 'Medium Truck' ? 500 : 1000
      };
    });
    
    return weights;
  }
  
  predict(country, city, district) {
    console.log('Predicting for:', { country, city, district });
    
    // Get realistic base distance
    let baseDistance = this.getRealisticDistance(country, city, district);
    console.log('Base distance calculated:', baseDistance);
    
    // Find similar routes for better accuracy
    const similarRoutes = this.data.filter(d => 
      d.country === country && d.city === city
    );
    
    if (similarRoutes.length > 0) {
      const avgDistance = similarRoutes.reduce((sum, r) => sum + r.distance, 0) / similarRoutes.length;
      console.log('Similar routes found:', similarRoutes.length, 'avg distance:', avgDistance);
      baseDistance = avgDistance;
    }
    
    const baseWeights = this.countryWeights[country] || this.countryWeights['Rwanda'];
    console.log('Base weights:', baseWeights);
    const variation = 0.9 + Math.random() * 0.2; // Less variation for more accuracy
    
    const predictions = ['Small Van', 'Medium Truck', 'Large Truck'].map(vehicle => {
      const vehicleWeight = this.vehicleWeights[vehicle];
      const time = Math.round((baseDistance / 50) * baseWeights.avgTraffic * 10) / 10;
      const cost = Math.round(baseDistance * vehicleWeight.costMultiplier);
      
      return {
        id: vehicle.toLowerCase().replace(' ', '_'),
        vehicle_type: vehicle,
        estimated_time: Math.max(0.2, time),
        estimated_cost: Math.max(15, cost),
        distance_km: baseDistance,
        capacity: vehicleWeight.capacity,
        traffic_factor: baseWeights.avgTraffic,
        recommended: vehicle === 'Medium Truck'
      };
    });
    
    return {
      routes: predictions,
      recommended_route: predictions.find(r => r.recommended),
      cheapest_route: predictions.reduce((min, r) => r.estimated_cost < min.estimated_cost ? r : min),
      fastest_route: predictions.reduce((min, r) => r.estimated_time < min.estimated_time ? r : min),
      analysis: {
        distance_km: baseDistance,
        traffic_conditions: baseWeights.avgTraffic > 1.2 ? 'Heavy' : baseWeights.avgTraffic > 1.0 ? 'Medium' : 'Light',
        time_of_day: new Date().getHours() < 18 ? 'Day' : 'Evening',
        source: 'Kigali Warehouse',
        confidence: similarRoutes.length > 10 ? 'High' : similarRoutes.length > 5 ? 'Medium' : 'Low'
      }
    };
  }
  
  getRealisticDistance(country, city, district) {
    console.log('Getting realistic distance for:', { country, city, district });
    
    // Realistic distances from Kigali warehouse
    if (country === 'Rwanda') {
      if (city === 'Kigali') {
        // Within Kigali: 3-15km
        const kigaliDistances = {
          'Gasabo': 8, 'Kicukiro': 12, 'Nyarugenge': 5
        };
        const distance = kigaliDistances[district] || 10;
        console.log('Kigali distance found:', distance);
        return distance;
      } else {
        // Other Rwanda provinces: 50-200km
        const provinceDistances = {
          'Eastern': 100, 'Northern': 116, 'Southern': 135, 'Western': 155
        };
        const distance = provinceDistances[city] || 100;
        console.log('Rwanda province distance:', distance);
        return distance;
      }
    }
    
    // Other countries (realistic distances from Kigali)
    const countryDistances = {
      'Uganda': 420, 'Kenya': 520, 'Tanzania': 450, 'Burundi': 150
    };
    
    const distance = countryDistances[country] || 100;
    console.log('Country distance:', distance);
    return distance;
  }
}