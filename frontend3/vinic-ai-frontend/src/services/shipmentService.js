// Professional shipment tracking and management service
export class ShipmentService {
  constructor() {
    this.shipments = new Map();
    this.trackingUpdates = new Map();
    this.monitoringIntervals = new Map();
  }

  createShipment(shipmentData) {
    const shipmentId = this.generateShipmentId();
    const shipment = {
      id: shipmentId,
      ...shipmentData,
      status: 'CREATED',
      createdAt: new Date().toISOString(),
      currentLocation: shipmentData.warehouseLocation,
      progress: 0,
      milestones: [
        { name: 'Created', timestamp: new Date().toISOString(), completed: true },
        { name: 'Dispatched', timestamp: null, completed: false },
        { name: 'In Transit', timestamp: null, completed: false },
        { name: 'Out for Delivery', timestamp: null, completed: false },
        { name: 'Delivered', timestamp: null, completed: false }
      ]
    };

    this.shipments.set(shipmentId, shipment);
    this.trackingUpdates.set(shipmentId, []);

    if (shipmentData.realTimeTracking) {
      this.startRealTimeMonitoring(shipmentId);
    }

    return shipment;
  }

  getShipment(shipmentId) {
    return this.shipments.get(shipmentId);
  }

  getAllShipments() {
    return Array.from(this.shipments.values()).sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );
  }

  updateShipmentStatus(shipmentId, status, location = null) {
    const shipment = this.shipments.get(shipmentId);
    if (!shipment) return null;

    shipment.status = status;
    if (location) shipment.currentLocation = location;
    
    const statusMilestoneMap = {
      'DISPATCHED': 'Dispatched',
      'IN_TRANSIT': 'In Transit',
      'OUT_FOR_DELIVERY': 'Out for Delivery',
      'DELIVERED': 'Delivered'
    };

    const milestoneName = statusMilestoneMap[status];
    if (milestoneName) {
      const milestone = shipment.milestones.find(m => m.name === milestoneName);
      if (milestone) {
        milestone.completed = true;
        milestone.timestamp = new Date().toISOString();
      }
    }

    const completedMilestones = shipment.milestones.filter(m => m.completed).length;
    shipment.progress = (completedMilestones / shipment.milestones.length) * 100;

    this.addTrackingUpdate(shipmentId, {
      status,
      location: location || shipment.currentLocation,
      message: `Shipment ${status.toLowerCase().replace('_', ' ')}`,
      timestamp: new Date().toISOString()
    });

    this.triggerMonitoringEvent(shipmentId, status);
    this.shipments.set(shipmentId, shipment);
    return shipment;
  }

  addTrackingUpdate(shipmentId, update) {
    const updates = this.trackingUpdates.get(shipmentId) || [];
    updates.push({ id: Date.now(), ...update });
    this.trackingUpdates.set(shipmentId, updates);
  }

  getTrackingUpdates(shipmentId) {
    return this.trackingUpdates.get(shipmentId) || [];
  }

  startRealTimeMonitoring(shipmentId) {
    const interval = setInterval(() => {
      const currentShipment = this.shipments.get(shipmentId);
      if (!currentShipment || currentShipment.status === 'DELIVERED') {
        this.stopRealTimeMonitoring(shipmentId);
        return;
      }
      this.simulateLocationUpdate(shipmentId);
    }, 30000);

    this.monitoringIntervals.set(shipmentId, interval);
  }

  stopRealTimeMonitoring(shipmentId) {
    const interval = this.monitoringIntervals.get(shipmentId);
    if (interval) {
      clearInterval(interval);
      this.monitoringIntervals.delete(shipmentId);
    }
  }

  simulateLocationUpdate(shipmentId) {
    const shipment = this.shipments.get(shipmentId);
    if (!shipment) return;

    const createdTime = new Date(shipment.createdAt);
    const now = new Date();
    const elapsedHours = (now - createdTime) / (1000 * 60 * 60);
    const estimatedTotalHours = shipment.estimatedArrival ? 
      (new Date(shipment.estimatedArrival) - new Date(shipment.plannedDeparture)) / (1000 * 60 * 60) : 24;

    const progressPercentage = Math.min(95, (elapsedHours / estimatedTotalHours) * 100);

    let newStatus = shipment.status;
    if (progressPercentage > 80 && shipment.status !== 'OUT_FOR_DELIVERY') {
      newStatus = 'OUT_FOR_DELIVERY';
    } else if (progressPercentage > 20 && shipment.status === 'CREATED') {
      newStatus = 'DISPATCHED';
    } else if (progressPercentage > 30 && shipment.status === 'DISPATCHED') {
      newStatus = 'IN_TRANSIT';
    }

    if (newStatus !== shipment.status) {
      this.updateShipmentStatus(shipmentId, newStatus);
    }
  }

  triggerMonitoringEvent(shipmentId, status) {
    const shipment = this.shipments.get(shipmentId);
    if (!shipment?.monitoringTriggers) return;

    const triggers = shipment.monitoringTriggers;
    
    if (triggers.dispatch && status === 'DISPATCHED') {
      this.sendNotification(shipmentId, 'Shipment has left the warehouse');
    }
    if (triggers.delivery && status === 'DELIVERED') {
      this.sendNotification(shipmentId, 'Shipment has been delivered');
    }
  }

  sendNotification(shipmentId, message) {
    this.addTrackingUpdate(shipmentId, {
      status: 'NOTIFICATION',
      location: 'System',
      message: `🔔 ${message}`,
      timestamp: new Date().toISOString()
    });
  }

  generateShipmentId() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `SHP${timestamp}${random}`;
  }
}

export const shipmentService = new ShipmentService();