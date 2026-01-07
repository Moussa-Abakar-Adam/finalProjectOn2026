// East Africa Community locations for address dropdown
export const EAC_LOCATIONS = {
  // Rwanda
  'Rwanda': [
    { value: 'Kigali, Rwanda', label: 'Kigali', country: 'Rwanda', coordinates: [-1.9441, 30.0619] },
    { value: 'Musanze, Rwanda', label: 'Musanze', country: 'Rwanda', coordinates: [-1.4983, 29.6356] },
    { value: 'Huye, Rwanda', label: 'Huye', country: 'Rwanda', coordinates: [-2.5967, 29.7394] },
    { value: 'Rubavu, Rwanda', label: 'Rubavu', country: 'Rwanda', coordinates: [-1.6792, 29.2661] },
    { value: 'Nyagatare, Rwanda', label: 'Nyagatare', country: 'Rwanda', coordinates: [-1.2928, 30.3256] }
  ],
  
  // Uganda
  'Uganda': [
    { value: 'Kampala, Uganda', label: 'Kampala', country: 'Uganda', coordinates: [0.3476, 32.5825] },
    { value: 'Entebbe, Uganda', label: 'Entebbe', country: 'Uganda', coordinates: [0.0514, 32.4634] },
    { value: 'Jinja, Uganda', label: 'Jinja', country: 'Uganda', coordinates: [0.4312, 33.2041] },
    { value: 'Mbarara, Uganda', label: 'Mbarara', country: 'Uganda', coordinates: [-0.6103, 30.6481] },
    { value: 'Gulu, Uganda', label: 'Gulu', country: 'Uganda', coordinates: [2.7856, 32.2989] }
  ],
  
  // Kenya
  'Kenya': [
    { value: 'Nairobi, Kenya', label: 'Nairobi', country: 'Kenya', coordinates: [-1.2921, 36.8219] },
    { value: 'Mombasa, Kenya', label: 'Mombasa', country: 'Kenya', coordinates: [-4.0435, 39.6682] },
    { value: 'Kisumu, Kenya', label: 'Kisumu', country: 'Kenya', coordinates: [-0.0917, 34.7680] },
    { value: 'Nakuru, Kenya', label: 'Nakuru', country: 'Kenya', coordinates: [-0.3031, 36.0800] },
    { value: 'Eldoret, Kenya', label: 'Eldoret', country: 'Kenya', coordinates: [0.5143, 35.2698] }
  ],
  
  // Tanzania
  'Tanzania': [
    { value: 'Dar es Salaam, Tanzania', label: 'Dar es Salaam', country: 'Tanzania', coordinates: [-6.7924, 39.2083] },
    { value: 'Dodoma, Tanzania', label: 'Dodoma', country: 'Tanzania', coordinates: [-6.1630, 35.7516] },
    { value: 'Arusha, Tanzania', label: 'Arusha', country: 'Tanzania', coordinates: [-3.3869, 36.6830] },
    { value: 'Mwanza, Tanzania', label: 'Mwanza', country: 'Tanzania', coordinates: [-2.5164, 32.9175] },
    { value: 'Zanzibar, Tanzania', label: 'Zanzibar', country: 'Tanzania', coordinates: [-6.1659, 39.2026] }
  ],
  
  // Burundi
  'Burundi': [
    { value: 'Bujumbura, Burundi', label: 'Bujumbura', country: 'Burundi', coordinates: [-3.3614, 29.3599] },
    { value: 'Gitega, Burundi', label: 'Gitega', country: 'Burundi', coordinates: [-3.4264, 29.9306] },
    { value: 'Ngozi, Burundi', label: 'Ngozi', country: 'Burundi', coordinates: [-2.9075, 29.8306] }
  ],
  
  // South Sudan
  'South Sudan': [
    { value: 'Juba, South Sudan', label: 'Juba', country: 'South Sudan', coordinates: [4.8594, 31.5713] },
    { value: 'Wau, South Sudan', label: 'Wau', country: 'South Sudan', coordinates: [7.7028, 28.0219] }
  ],
  
  // DRC (Eastern regions)
  'DRC': [
    { value: 'Goma, DRC', label: 'Goma', country: 'DRC', coordinates: [-1.6792, 29.2228] },
    { value: 'Bukavu, DRC', label: 'Bukavu', country: 'DRC', coordinates: [-2.5081, 28.8608] },
    { value: 'Uvira, DRC', label: 'Uvira', country: 'DRC', coordinates: [-3.3975, 29.1378] }
  ]
};

// Get all locations as flat array
export const getAllLocations = () => {
  return Object.values(EAC_LOCATIONS).flat();
};

// Get locations by country
export const getLocationsByCountry = (country) => {
  return EAC_LOCATIONS[country] || [];
};

// Get countries list
export const getCountries = () => {
  return Object.keys(EAC_LOCATIONS);
};

// Search locations by name
export const searchLocations = (query) => {
  const allLocations = getAllLocations();
  return allLocations.filter(location => 
    location.label.toLowerCase().includes(query.toLowerCase()) ||
    location.country.toLowerCase().includes(query.toLowerCase())
  );
};