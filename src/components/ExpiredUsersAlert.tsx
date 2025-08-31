import React, { useState, useEffect } from 'react';
import { ExpiredUserAlert, User } from '../types';
import paymentService from '../services/payment.service';
import firebaseService from '../services/firebase.service';

interface ExpiredUsersAlertProps {
  gymId: string;
  currentUser: User;
  addNotification: (message: string, type?: string) => Promise<void>;
}

const ExpiredUsersAlert: React.FC<ExpiredUsersAlertProps> = ({ gymId, currentUser, addNotification }) => {
  const [alerts, setAlerts] = useState<ExpiredUserAlert[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const [alertsList, usersList] = await Promise.all([
        paymentService.getExpiredUserAlerts(),
        firebaseService.getUsers()
      ]);
      
      setAlerts(alertsList);
      setUsers(usersList);
    } catch (error) {
      console.error('Error cargando alertas:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    try {
      await paymentService.acknowledgeAlert(alertId, 'admin');
      await loadAlerts(); // Recargar alertas
    } catch (error) {
      console.error('Error marcando alerta como reconocida:', error);
    }
  };

  const getAlertIcon = (alertType: string) => {
    switch (alertType) {
      case 'payment_expired':
        return '💳';
      case 'coupons_expired':
        return '🎫';
      case 'days_expired':
        return '📅';
      default:
        return '⚠️';
    }
  };

  const getAlertColor = (alertType: string) => {
    switch (alertType) {
      case 'payment_expired':
        return '#dc2626';
      case 'coupons_expired':
        return '#f59e0b';
      case 'days_expired':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const getUserInfo = (userId: string) => {
    return users.find(u => u.id === userId);
  };

  const styles = {
    overlay: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000
    },
    modal: {
      backgroundColor: 'white',
      borderRadius: '20px',
      padding: '2rem',
      maxWidth: '800px',
      width: '90%',
      maxHeight: '90vh',
      overflow: 'auto',
      boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
    },
    title: {
      fontSize: '1.5rem',
      fontWeight: 'bold',
      marginBottom: '1.5rem',
      color: '#1e293b',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem'
    },
    closeButton: {
      padding: '0.75rem 1.5rem',
      backgroundColor: '#6b7280',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      fontSize: '1rem',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'all 0.3s ease'
    },
    alertCard: {
      padding: '1.5rem',
      border: '1px solid #e2e8f0',
      borderRadius: '12px',
      marginBottom: '1rem',
      backgroundColor: 'white',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      transition: 'all 0.3s ease'
    },
    alertHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '1rem'
    },
    alertIcon: {
      fontSize: '2rem',
      marginRight: '1rem'
    },
    alertTitle: {
      fontSize: '1.25rem',
      fontWeight: '600',
      color: '#1e293b'
    },
    alertTimestamp: {
      fontSize: '0.875rem',
      color: '#6b7280'
    },
    alertMessage: {
      fontSize: '1rem',
      color: '#374151',
      marginBottom: '1rem'
    },
    userInfo: {
      padding: '1rem',
      backgroundColor: '#f8fafc',
      borderRadius: '8px',
      marginBottom: '1rem'
    },
    userInfoTitle: {
      fontSize: '1rem',
      fontWeight: '600',
      marginBottom: '0.5rem',
      color: '#374151'
    },
    userInfoText: {
      fontSize: '0.875rem',
      color: '#6b7280',
      marginBottom: '0.25rem'
    },
    actionButton: {
      padding: '0.5rem 1rem',
      backgroundColor: '#10b981',
      color: 'white',
      border: 'none',
      borderRadius: '6px',
      fontSize: '0.875rem',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'all 0.3s ease'
    },
    emptyState: {
      textAlign: 'center' as const,
      padding: '3rem',
      color: '#6b7280'
    },
    loadingSpinner: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '3rem'
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
      gap: '1rem',
      marginBottom: '2rem'
    },
    statCard: {
      padding: '1rem',
      backgroundColor: '#f8fafc',
      borderRadius: '8px',
      textAlign: 'center' as const,
      border: '1px solid #e2e8f0'
    }
  };

  const getStats = () => {
    // Contar usuarios únicos vencidos (no solo alertas)
    const uniqueExpiredUsers = new Set(alerts.map(a => a.userId));
    const totalExpiredUsers = uniqueExpiredUsers.size;
    
    // Contar por tipo de vencimiento
    const usersWithExpiredCoupons = new Set(
      alerts.filter(a => a.alertType === 'coupons_expired').map(a => a.userId)
    );
    const usersWithExpiredDays = new Set(
      alerts.filter(a => a.alertType === 'days_expired').map(a => a.userId)
    );
    
    // Contar alertas totales
    const totalAlerts = alerts.length;
    const paymentExpired = alerts.filter(a => a.alertType === 'payment_expired').length;
    const couponsExpired = usersWithExpiredCoupons.size;
    const daysExpired = usersWithExpiredDays.size;

    return { 
      totalAlerts, 
      totalExpiredUsers,
      paymentExpired, 
      couponsExpired, 
      daysExpired 
    };
  };

  const stats = getStats();

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={styles.title}>
          🚨 Alertas de Usuarios Vencidos
        </h2>
      </div>

        {/* Estadísticas */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#dc2626' }}>
              {stats.totalExpiredUsers}
            </div>
            <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
              Alumnos Vencidos
            </div>
          </div>
          <div style={styles.statCard}>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#f59e0b' }}>
              {stats.couponsExpired}
            </div>
            <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
              Sin Cupones
            </div>
          </div>
          <div style={styles.statCard}>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#ef4444' }}>
              {stats.daysExpired}
            </div>
            <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
              Mensualidad Vencida
            </div>
          </div>
          <div style={styles.statCard}>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#8b5cf6' }}>
              {stats.totalAlerts}
            </div>
            <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
              Total Alertas
            </div>
          </div>
        </div>

        {loading ? (
          <div style={styles.loadingSpinner}>
            <div>Cargando alertas...</div>
          </div>
        ) : alerts.length === 0 ? (
          <div style={styles.emptyState}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
            <h3 style={{ marginBottom: '0.5rem', color: '#10b981' }}>
              ¡No hay alertas pendientes!
            </h3>
            <p style={{ color: '#6b7280' }}>
              Todos los usuarios tienen sus cuotas al día.
            </p>
          </div>
        ) : (
          <div>
            {alerts.map(alert => {
              const user = getUserInfo(alert.userId);
              return (
                <div key={alert.id} style={styles.alertCard}>
                  <div style={styles.alertHeader}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <span style={styles.alertIcon}>
                        {getAlertIcon(alert.alertType)}
                      </span>
                      <div>
                        <div style={styles.alertTitle}>
                          {alert.userName}
                        </div>
                        <div style={styles.alertTimestamp}>
                          {new Date(alert.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <button
                      style={styles.actionButton}
                      onClick={() => handleAcknowledgeAlert(alert.id)}
                    >
                      Marcar como Revisado
                    </button>
                  </div>

                  <div style={styles.alertMessage}>
                    {alert.message}
                  </div>

                  {user && (
                    <div style={styles.userInfo}>
                      <div style={styles.userInfoTitle}>Información del Usuario:</div>
                      <div style={styles.userInfoText}>
                        <strong>Email:</strong> {user.email}
                      </div>
                      <div style={styles.userInfoText}>
                        <strong>Teléfono:</strong> {user.phone || 'No registrado'}
                      </div>
                      <div style={styles.userInfoText}>
                        <strong>Plan:</strong> {user.plan === 'monthly' ? 'Mensualidad' : 'Cupones'}
                      </div>
                      {user.plan === 'monthly' && (
                        <div style={styles.userInfoText}>
                          <strong>Días Restantes:</strong> {user.remainingDays || 0}
                        </div>
                      )}
                      {user.plan === 'coupons' && (
                        <div style={styles.userInfoText}>
                          <strong>Cupones Restantes:</strong> {user.remainingCoupons || 0}
                        </div>
                      )}
                      {/* Profesor asignado no disponible en esta versión */}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
    </div>
  );
};

export default ExpiredUsersAlert; 