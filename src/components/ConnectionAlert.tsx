import React from 'react';
import { useConnection } from '../hooks/useConnection';

const ConnectionAlert: React.FC = () => {
  const { isOnline } = useConnection();

  if (isOnline) {
    return null;
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      backgroundColor: '#dc2626',
      color: 'white',
      padding: '0.75rem',
      textAlign: 'center',
      zIndex: 10000,
      fontSize: '0.875rem',
      fontWeight: '500'
    }}>
      ⚠️ Sin conexión a internet. Verifique su conexión y vuelva a intentar.
    </div>
  );
};

export default ConnectionAlert;
