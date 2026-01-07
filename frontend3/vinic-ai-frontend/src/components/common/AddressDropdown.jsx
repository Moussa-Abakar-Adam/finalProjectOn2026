import React, { useState, useEffect } from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import { EAC_LOCATIONS, getAllLocations } from '../../utils/eastAfricaLocations';

const AddressDropdown = ({ 
  value, 
  onChange, 
  placeholder = "Select delivery address...",
  className = "",
  required = false,
  showCountryFlags = true 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredLocations, setFilteredLocations] = useState(getAllLocations());

  useEffect(() => {
    let locations = getAllLocations();
    
    if (searchQuery) {
      locations = locations.filter(location => 
        location.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        location.country.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    setFilteredLocations(locations);
  }, [searchQuery]);

  const handleSelect = (location) => {
    onChange(location.value);
    setIsOpen(false);
    setSearchQuery('');
  };

  const getCountryFlag = (country) => {
    const flags = {
      'Rwanda': '🇷🇼',
      'Uganda': '🇺🇬', 
      'Kenya': '🇰🇪',
      'Tanzania': '🇹🇿',
      'Burundi': '🇧🇮',
      'South Sudan': '🇸🇸',
      'DRC': '🇨🇩'
    };
    return flags[country] || '🌍';
  };

  const selectedLocation = getAllLocations().find(loc => loc.value === value);

  return (
    <div className="relative">
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-3 py-2 border border-gray-300 rounded-md bg-white cursor-pointer flex items-center justify-between hover:border-gray-400 ${
          required && !value ? 'border-red-300' : ''
        }`}
      >
        <span className={value ? 'text-gray-900' : 'text-gray-500'}>
          {selectedLocation ? (
            `${getCountryFlag(selectedLocation.country)} ${selectedLocation.label}, ${selectedLocation.country}`
          ) : (
            placeholder
          )}
        </span>
        <ChevronDown className={`w-4 h-4 text-gray-400 ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-hidden">
          <div className="p-2 border-b">
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-2 py-1 border border-gray-200 rounded text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
          
          <div className="max-h-48 overflow-y-auto">
            {filteredLocations.map((location, index) => (
              <button
                key={index}
                onClick={() => handleSelect(location)}
                className={`w-full px-3 py-2 text-left hover:bg-gray-100 text-sm ${
                  value === location.value ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                }`}
              >
                <span>{getCountryFlag(location.country)} {location.label}, {location.country}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AddressDropdown;