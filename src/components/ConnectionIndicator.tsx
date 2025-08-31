import React, { useState, useEffect } from 'react';

interface ConnectionIndicatorProps {
  className?: string;
}

const ConnectionIndicator: React.FC<ConnectionIndicatorProps> = ({ className = '' }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) {
    return (
      <div className={`connection-indicator online ${className}`}>
        <div className="connection-dot online"></div>
        <span>🟢 Conectado</span>
      </div>
    );
  }

  return (
    <div className={`connection-indicator offline ${className}`}>
      <div className="connection-dot offline"></div>
      <span>🔴 Sin conexión</span>
    </div>
  );
};

export default ConnectionIndicator; 