import React, { useState, useEffect, useCallback } from 'react';
import { useGymContext } from '../contexts/GymContext';

interface Notification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
  timestamp: Date;
}

interface NotificationSystemProps {
  maxNotifications?: number;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
}

const NotificationSystem: React.FC<NotificationSystemProps> = ({
  maxNotifications = 5,
  position = 'top-right'
}) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const { isOnline } = useGymContext();

  // Función para agregar notificación
  const addNotification = useCallback((notification: Omit<Notification, 'id' | 'timestamp'>) => {
    const newNotification: Notification = {
      ...notification,
      id: Date.now().toString(),
      timestamp: new Date()
    };

    setNotifications(prev => {
      const updated = [newNotification, ...prev];
      return updated.slice(0, maxNotifications);
    });

    // Auto-remover notificación después del tiempo especificado
    if (notification.duration !== 0) {
      setTimeout(() => {
        removeNotification(newNotification.id);
      }, notification.duration || 5000);
    }
  }, [maxNotifications]);

  // Función para remover notificación
  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  }, []);

  // Función para limpiar todas las notificaciones
  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  // Exponer funciones globalmente
  useEffect(() => {
    (window as any).addNotification = addNotification;
    (window as any).removeNotification = removeNotification;
    (window as any).clearAllNotifications = clearAllNotifications;

    return () => {
      delete (window as any).addNotification;
      delete (window as any).removeNotification;
      delete (window as any).clearAllNotifications;
    };
  }, [addNotification, removeNotification, clearAllNotifications]);

  // Notificación de estado de conexión
  useEffect(() => {
    if (!isOnline) {
      addNotification({
        message: 'Sin conexión a internet. Algunas funciones pueden no estar disponibles.',
        type: 'warning',
        duration: 0 // No auto-remover
      });
    } else {
      // Remover notificación de desconexión si existe
      setNotifications(prev => 
        prev.filter(n => !n.message.includes('Sin conexión'))
      );
    }
  }, [isOnline, addNotification]);

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return '✅';
      case 'error':
        return '❌';
      case 'warning':
        return '⚠️';
      case 'info':
        return 'ℹ️';
      default:
        return '📢';
    }
  };

  const getNotificationClass = (type: Notification['type']) => {
    return `notification-item ${type}`;
  };

  return (
    <div className={`notification-system ${position}`}>
      {notifications.length > 0 && (
        <div className="notification-header">
          <span className="notification-count">
            {notifications.length} notificación{notifications.length !== 1 ? 'es' : ''}
          </span>
          <button
            className="btn-clear-all"
            onClick={clearAllNotifications}
            title="Limpiar todas"
          >
            ✕
          </button>
        </div>
      )}
      
      <div className="notification-list">
        {notifications.map((notification) => (
          <div
            key={notification.id}
            className={getNotificationClass(notification.type)}
            onClick={() => removeNotification(notification.id)}
          >
            <div className="notification-icon">
              {getNotificationIcon(notification.type)}
            </div>
            
            <div className="notification-content">
              <div className="notification-message">
                {notification.message}
              </div>
              
              <div className="notification-time">
                {notification.timestamp.toLocaleTimeString()}
              </div>
            </div>
            
            <button
              className="notification-close"
              onClick={(e) => {
                e.stopPropagation();
                removeNotification(notification.id);
              }}
              title="Cerrar"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NotificationSystem; 