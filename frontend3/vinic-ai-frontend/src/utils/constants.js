export const API_BASE_URL = 'http://localhost:8000/api';

export const ROLE_DISPLAY = {
  'admin': 'Admin',
  'production': 'Production Manager',
  'inventory': 'Inventory Manager',
  'analytics': 'Analytics Manager',
  'viewer': 'Viewer',
  'customer': 'Customer'
};

export const WINE_TYPES = {
  'RD': 'Red',
  'WT': 'White',
  'RS': 'Rosé',
  'SP': 'Sparkling'
};

export const GRAPE_VARIETIES = [
  { name: 'Cabernet Sauvignon', type: 'Red' },
  { name: 'Merlot', type: 'Red' },
  { name: 'Pinot Noir', type: 'Red' },
  { name: 'Chardonnay', type: 'White' },
  { name: 'Sauvignon Blanc', type: 'White' },
  { name: 'Riesling', type: 'White' },
  { name: 'Syrah/Shiraz', type: 'Red' }
];

export const SOIL_TYPES = [
  'Clay',
  'Sandy',
  'Loamy',
  'Chalky',
  'Peaty',
  'Silty',
  'Rocky',
  'Volcanic',
  'Limestone'
];