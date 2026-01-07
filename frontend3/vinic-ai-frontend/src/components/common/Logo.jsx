import React from 'react';
import logo from '../../assets/logo.png';

const Logo = ({ className = "h-8 w-auto", alt = "Vinic AI" }) => {
  return (
    <img 
      src={logo} 
      alt={alt}
      className={className}
    />
  );
};

export default Logo;