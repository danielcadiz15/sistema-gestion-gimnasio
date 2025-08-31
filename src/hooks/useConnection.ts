import { useState, useEffect } from 'react';

export const useConnection = () => {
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

  const checkConnection = () => {
    if (!isOnline) {
      throw new Error('Sin conexión a internet. Verifique su conexión y vuelva a intentar.');
    }
    return true;
  };

  return {
    isOnline,
    checkConnection
  };
};
