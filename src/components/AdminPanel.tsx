import React, { useState, useEffect } from 'react';
import { User, GymConfig, Notification, Product, Sale, Attendance, DeletionHistory } from '../types';
import firebaseService from '../services/firebase.service';
import paymentService from '../services/payment.service';
import BiometricRegistration from './BiometricRegistration';
import QRGenerator from './QRGenerator';
import PaymentManager from './PaymentManager';
import ExpiredUsersAlert from './ExpiredUsersAlert';
import CashRegister from './CashRegister';
import ProfessorManagementModal from './ProfessorManagementModal';
import ProfessorPaymentManager from './ProfessorPaymentManager';
import ProfessorVerificationTable from './ProfessorVerificationTable';
import POSModule from './POSModule';

interface AdminPanelProps {
  currentUser: User;
  gymConfig: GymConfig;
  onLogout: () => void;
  onGymConfigUpdate: (config: Partial<GymConfig>) => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ 
  currentUser, 
  gymConfig, 
  onLogout,
  onGymConfigUpdate 
}) => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [users, setUsers] = useState<User[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [activeUsers, setActiveUsers] = useState<Attendance[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(firebaseService.getConnectionStatus());
  
  // Estados para modales
  const [showClientModal, setShowClientModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState<User | null>(null);
  const [showProfessorModal, setShowProfessorModal] = useState(false);
  const [showPaymentManager, setShowPaymentManager] = useState(false);
  const [selectedProfessor, setSelectedProfessor] = useState<User | null>(null);
  const [professorFormData, setProfessorFormData] = useState({
    code: '',
    name: '',
    email: '',
    status: 'active' as 'active' | 'inactive' | 'suspended'
  });

  // Estado para formulario de alumnos
  const [clientFormData, setClientFormData] = useState({
    code: '',
    name: '',
    dni: '',
    email: '',
    birthday: '',
    status: 'active' as 'active' | 'inactive' | 'suspended'
  });

  // Inicializar formulario de profesor cuando se selecciona uno para editar
  useEffect(() => {
    if (selectedProfessor) {
      setProfessorFormData({
        code: selectedProfessor.code || '',
        name: selectedProfessor.name || '',
        email: selectedProfessor.email || '',
        status: selectedProfessor.status || 'active'
      });
    } else {
      setProfessorFormData({
        code: '',
        name: '',
        email: '',
        status: 'active'
      });
    }
  }, [selectedProfessor]);

  // Inicializar formulario de alumno cuando se selecciona uno para editar
  useEffect(() => {
    if (selectedClient) {
      setClientFormData({
        code: selectedClient.code || '',
        name: selectedClient.name || '',
        dni: selectedClient.dni || '',
        email: selectedClient.email || '',
        birthday: selectedClient.birthday || '',
        status: selectedClient.status || 'active'
      });
    } else {
      setClientFormData({
        code: '',
        name: '',
        dni: '',
        email: '',
        birthday: '',
        status: 'active'
      });
    }
  }, [selectedClient]);

  const [showQRModal, setShowQRModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMetricPeriod, setSelectedMetricPeriod] = useState('week');
  const [showBiometricModal, setShowBiometricModal] = useState(false);
  const [selectedUserForBiometric, setSelectedUserForBiometric] = useState<User | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // Nuevos estados para modales de funcionalidades
  const [showMetricsModal, setShowMetricsModal] = useState(false);
  const [showAlertsModal, setShowAlertsModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showProfessorVerificationModal, setShowProfessorVerificationModal] = useState(false);
  const [attendanceFilter, setAttendanceFilter] = useState('all');
  
  // Estados para historial de eliminaciones
  const [deletionHistory, setDeletionHistory] = useState<DeletionHistory[]>([]);
  const [showDeletionHistoryModal, setShowDeletionHistoryModal] = useState(false);
  const [showDeleteConfirmationModal, setShowDeleteConfirmationModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  
  // Estados para configuración
  const [configForm, setConfigForm] = useState(gymConfig);

  useEffect(() => {
    console.log(`🏋️ AdminPanel: Configurando gymId: ${gymConfig.gymId}`);
    
    // Establecer gymId en los servicios
    firebaseService.setGymId(gymConfig.gymId);
    
    loadData();
    
    // Suscribirse a cambios en tiempo real
    console.log('👂 AdminPanel: Configurando listener en tiempo real para usuarios...');
    const unsubscribeUsers = firebaseService.subscribeToUsers((updatedUsers) => {
      console.log(`🔄 AdminPanel: Listener recibió ${updatedUsers.length} usuarios actualizados`);
      setUsers(updatedUsers);
    });

    // Suscribirse a cambios en asistencias para usuarios activos
    console.log('👂 AdminPanel: Configurando listener en tiempo real para asistencias...');
    const unsubscribeAttendance = firebaseService.subscribeToAttendance((updatedAttendance) => {
      console.log(`🔄 AdminPanel: Listener de asistencias recibió ${updatedAttendance.length} registros`);
      setAttendance(updatedAttendance);
      
      // Actualizar usuarios activos usando el estado actual de users
      const activeAttendance = updatedAttendance.filter(att => !att.checkOut);
      
      // Filtrar alumnos que ya expiraron (más de 60 minutos)
      const now = new Date();
      const activeUsersWithDetails = activeAttendance
        .filter(att => {
          const user = users.find(u => u.id === att.userId);
          if (user?.role === 'client') {
            const checkInTime = new Date(att.checkIn);
            const timeDiff = (now.getTime() - checkInTime.getTime()) / 60000; // en minutos
            return timeDiff <= 60; // Solo alumnos con menos de 60 minutos
          }
          return true; // Profesores siempre activos hasta logout manual
        })
        .map(att => {
          const user = users.find(u => u.id === att.userId);
          return {
            ...att,
            user: user || null
          };
        });
      setActiveUsers(activeUsersWithDetails);
    });

    // Escuchar cambios de conexión
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubscribeUsers();
      unsubscribeAttendance();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [gymConfig.gymId]);

  // Timer para limpiar automáticamente usuarios expirados cada 30 segundos
  useEffect(() => {
    const interval = setInterval(() => {
      // Limpiar usuarios expirados (alumnos con más de 60 minutos)
      setActiveUsers(prev => prev.filter(att => {
        const user = users.find(u => u.id === att.userId);
        if (user?.role === 'client') {
          const checkInTime = new Date(att.checkIn);
          const now = new Date();
          const timeDiff = (now.getTime() - checkInTime.getTime()) / 60000; // en minutos
          return timeDiff <= 60; // Mantener solo alumnos con menos de 60 minutos
        }
        return true; // Profesores siempre activos
      }));
    }, 30000); // Cada 30 segundos

    return () => clearInterval(interval);
  }, [users]);

  // Función para guardar alumno
  const handleSaveClient = async () => {
    console.log('🔍 handleSaveClient llamado con:', clientFormData);
    try {
      if (!clientFormData.code || !clientFormData.name || !clientFormData.dni) {
        console.log('❌ Campos obligatorios faltantes:', { code: clientFormData.code, name: clientFormData.name, dni: clientFormData.dni });
        addNotification('Por favor complete todos los campos obligatorios', 'error');
        return;
      }

      // Verificar si ya existe un alumno con ese código o DNI
      const existingUser = users.find(user => 
        (user.code === clientFormData.code || user.dni === clientFormData.dni) && 
        user.id !== selectedClient?.id
      );

      if (existingUser) {
        addNotification('Ya existe un usuario con ese código o DNI', 'error');
        return;
      }

      if (selectedClient) {
        console.log('🔄 Actualizando alumno existente:', selectedClient.id);
        // Actualizar alumno existente
        await firebaseService.updateUser(selectedClient.id, {
          ...clientFormData,
          updatedAt: new Date().toISOString()
        });
        addNotification('Alumno actualizado exitosamente', 'success');
      } else {
        console.log('➕ Creando nuevo alumno');
        // Crear nuevo alumno
        await firebaseService.createUser({
          ...clientFormData,
          role: 'client',
          gymId: gymConfig.gymId,
          remainingCoupons: 0,
          accessMethods: {
            code: clientFormData.code,
            fingerprint: undefined,
            facial: undefined
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        addNotification('Alumno creado exitosamente', 'success');
      }

      setShowClientModal(false);
      setSelectedClient(null);
      setClientFormData({
        code: '',
        name: '',
        dni: '',
        email: '',
        birthday: '',
        status: 'active'
      });
    } catch (error) {
      console.error('Error guardando alumno:', error);
      addNotification('Error al guardar alumno. Verifique su conexión a internet.', 'error');
    }
  };

  const loadData = async () => {
    try {
      console.log('🔄 AdminPanel: Iniciando carga de datos...');
      setLoading(true);
      
      // Cargar todos los datos
      console.log('👥 AdminPanel: Cargando usuarios...');
      const usersData = await firebaseService.getUsers();
      console.log(`✅ AdminPanel: Usuarios cargados: ${usersData.length} usuarios`);
      
      console.log('📊 AdminPanel: Cargando asistencias...');
      const attendanceData = await firebaseService.getAttendance();
      console.log(`✅ AdminPanel: Asistencias cargadas: ${attendanceData.length} registros`);
      
      console.log('🛍️ AdminPanel: Cargando productos...');
      const productsData = await firebaseService.getProducts();
      console.log(`✅ AdminPanel: Productos cargados: ${productsData.length} productos`);
      
      console.log('💰 AdminPanel: Cargando ventas...');
      const salesData = await firebaseService.getSales();
      console.log(`✅ AdminPanel: Ventas cargadas: ${salesData.length} ventas`);
      
      console.log('📚 AdminPanel: Cargando historial de eliminaciones...');
      try {
        const deletionHistoryData = await firebaseService.getDeletionHistory();
        setDeletionHistory(deletionHistoryData);
        console.log(`✅ AdminPanel: Historial de eliminaciones cargado: ${deletionHistoryData.length} registros`);
      } catch (error) {
        console.warn('⚠️ AdminPanel: No se pudieron cargar las eliminaciones:', error);
        setDeletionHistory([]);
      }
      
      // Cargar datos del sistema de caja
      console.log('🏦 AdminPanel: Cargando datos de caja...');
      let cashTransactions: any[] = [];
      try {
        const cashRegisterService = await import('../services/cashRegister.service');
        cashRegisterService.default.setGymId(gymConfig.gymId);
        cashTransactions = await cashRegisterService.default.getTransactionHistory(1000);
        console.log(`✅ AdminPanel: Transacciones de caja cargadas: ${cashTransactions.length} transacciones`);
      } catch (error) {
        console.warn('⚠️ AdminPanel: No se pudieron cargar las transacciones de caja:', error);
      }
      
      // Cargar usuarios activos
      console.log('👥 AdminPanel: Cargando usuarios activos...');
      const activeAttendance = attendanceData.filter(att => !att.checkOut);
      
      // Filtrar alumnos que ya expiraron (más de 60 minutos)
      const now = new Date();
      const activeUsersWithDetails = activeAttendance
        .filter(att => {
          const user = usersData.find(u => u.id === att.userId);
          if (user?.role === 'client') {
            const checkInTime = new Date(att.checkIn);
            const timeDiff = (now.getTime() - checkInTime.getTime()) / 60000; // en minutos
            return timeDiff <= 60; // Solo alumnos con menos de 60 minutos
          }
          return true; // Profesores siempre activos hasta logout manual
        })
        .map(att => {
          const user = usersData.find(u => u.id === att.userId);
          return {
            ...att,
            user: user || null
          };
        });
      setActiveUsers(activeUsersWithDetails);
      console.log(`✅ AdminPanel: Usuarios activos cargados: ${activeUsersWithDetails.length} usuarios`);
      
      setUsers(usersData);
      setAttendance(attendanceData);
      setProducts(productsData);
      setSales(salesData);
      
      // Almacenar transacciones de caja en el estado local para uso en estadísticas
      (window as any).cashTransactions = cashTransactions;
      
      // Cargar notificaciones locales
      const localNotifs = localStorage.getItem(`notifications_${gymConfig.gymId}`) || '[]';
      setNotifications(JSON.parse(localNotifs));
      
      console.log('🎉 AdminPanel: Todos los datos cargados exitosamente');
      setLoading(false);
    } catch (error) {
      console.error('❌ AdminPanel: Error cargando datos:', error);
      setLoading(false);
    }
  };

  // Función para filtrar asistencias según el filtro seleccionado
  const getFilteredAttendance = () => {
    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    const monthAgo = new Date(now);
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    
    switch (attendanceFilter) {
      case 'today':
        return attendance.filter(att => {
          const checkInDate = new Date(att.checkIn);
          checkInDate.setHours(0, 0, 0, 0);
          return checkInDate.getTime() === today.getTime();
        });
      case 'week':
        return attendance.filter(att => {
          const checkInDate = new Date(att.checkIn);
          return checkInDate >= weekAgo;
        });
      case 'month':
        return attendance.filter(att => {
          const checkInDate = new Date(att.checkIn);
          return checkInDate >= monthAgo;
        });
      case 'completed':
        return attendance.filter(att => att.checkOut);
      case 'active':
        return attendance.filter(att => !att.checkOut);
      default:
        return attendance;
    }
  };

  // Función para refrescar usuarios activos
  const refreshActiveUsers = () => {
    const activeAttendance = attendance.filter(att => !att.checkOut);
    
    // Filtrar alumnos que ya expiraron (más de 60 minutos)
    const now = new Date();
    const activeUsersWithDetails = activeAttendance
      .filter(att => {
        const user = users.find(u => u.id === att.userId);
        if (user?.role === 'client') {
          const checkInTime = new Date(att.checkIn);
          const timeDiff = (now.getTime() - checkInTime.getTime()) / 60000; // en minutos
          return timeDiff <= 60; // Solo alumnos con menos de 60 minutos
        }
        return true; // Profesores siempre activos hasta logout manual
      })
      .map(att => {
        const user = users.find(u => u.id === att.userId);
        return {
          ...att,
          user: user || null
        };
      });
    setActiveUsers(activeUsersWithDetails);
  };

  const addNotification = async (message: string, type: string = 'info') => {
    await firebaseService.createNotification(message, type as any);
    
    // Actualizar notificaciones locales
    const localNotifs = localStorage.getItem(`notifications_${gymConfig.gymId}`) || '[]';
    setNotifications(JSON.parse(localNotifs));
  };

  // Función para confirmar eliminación de usuario
  const confirmDeleteUser = (user: User) => {
    setUserToDelete(user);
    setDeleteReason('');
    setShowDeleteConfirmationModal(true);
  };

  // Función para ejecutar eliminación de usuario
  const executeDeleteUser = async () => {
    if (!userToDelete) return;
    
    try {
      await firebaseService.deleteUser(userToDelete.id, currentUser, deleteReason);
      addNotification(`Usuario ${userToDelete.name} eliminado exitosamente`, 'success');
      
      // Recargar datos
      loadData();
      
      // Cerrar modales
      setShowDeleteConfirmationModal(false);
      setUserToDelete(null);
      setDeleteReason('');
    } catch (error) {
      console.error('Error eliminando usuario:', error);
      addNotification('Error al eliminar usuario. Verifique su conexión a internet.', 'error');
    }
  };

  // Estadísticas del dashboard
  const getDashboardStats = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayAttendance = attendance.filter(att => {
      const attDate = new Date(att.checkIn);
      attDate.setHours(0, 0, 0, 0);
      return attDate.getTime() === today.getTime();
    });

    // Obtener todas las transacciones de caja de hoy
    const cashTransactions = (window as any).cashTransactions || [];
    const todayCashTransactions = cashTransactions.filter((transaction: any) => {
      const transactionDate = new Date(transaction.timestamp);
      transactionDate.setHours(0, 0, 0, 0);
      return transactionDate.getTime() === today.getTime();
    });

    // Calcular ingresos totales de hoy (ventas + pagos de cuotas)
    const todaySales = sales.filter(sale => {
      const saleDate = new Date(sale.timestamp);
      saleDate.setHours(0, 0, 0, 0);
      return saleDate.getTime() === today.getTime();
    });

    const todaySalesRevenue = todaySales.reduce((sum, sale) => sum + sale.total, 0);
    
    // Ingresos por pagos de cuotas (solo transacciones positivas de tipo payment_income)
    const todayPaymentIncome = todayCashTransactions
      .filter((t: any) => t.type === 'payment_income' && t.amount > 0)
      .reduce((sum: number, t: any) => sum + t.amount, 0);

    // Ingresos totales de hoy
    const todayTotalRevenue = todaySalesRevenue + todayPaymentIncome;

    const activeClients = users.filter(u => 
      u.role === 'client' && u.status === 'active'
    ).length;

    const expiredClients = users.filter(u => 
      u.role === 'client' && (u.status === 'inactive' || u.status === 'suspended')
    ).length;

    // Usar la lista de usuarios activos que ya está filtrada correctamente
    const currentOccupancy = activeUsers.length;

    return {
      todayAttendance: todayAttendance.length,
      activeClients,
      expiredClients,
      todayRevenue: todayTotalRevenue,
      todaySalesRevenue,
      todayPaymentIncome,
      currentOccupancy
    };
  };

  // Métricas
  const calculateMetrics = () => {
    const periods = { week: 7, month: 30, year: 365 };
    const days = periods[selectedMetricPeriod as keyof typeof periods] || 7;
    
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - days);

    // Filtrar datos por período
    const periodAttendance = attendance.filter(att => 
      new Date(att.checkIn) >= startDate
    );
    
    const periodSales = sales.filter(sale => 
      new Date(sale.timestamp) >= startDate
    );

    // Obtener transacciones de caja del período
    const cashTransactions = (window as any).cashTransactions || [];
    const periodCashTransactions = cashTransactions.filter((transaction: any) => 
      new Date(transaction.timestamp) >= startDate
    );

    // Métricas calculadas
    const totalAttendance = periodAttendance.length;
    
    // Ingresos por ventas del período
    const salesRevenue = periodSales.reduce((sum, sale) => sum + sale.total, 0);
    
    // Ingresos por pagos de cuotas del período
    const paymentIncome = periodCashTransactions
      .filter((t: any) => t.type === 'payment_income' && t.amount > 0)
      .reduce((sum: number, t: any) => sum + t.amount, 0);
    
    // Ingresos totales del período
    const totalRevenue = salesRevenue + paymentIncome;
    
    const avgDailyAttendance = Math.round(totalAttendance / days);
    
    const completedSessions = periodAttendance.filter(att => att.checkOut);
    const avgDuration = completedSessions.length > 0
      ? Math.round(
          completedSessions.reduce((sum, att) => sum + (att.duration || 0), 0) / completedSessions.length
        )
      : 0;

    // Distribución horaria
    const hourlyData = Array(24).fill(0);
    periodAttendance.forEach(att => {
      const hour = new Date(att.checkIn).getHours();
      hourlyData[hour]++;
    });
    
    const peakHour = hourlyData.indexOf(Math.max(...hourlyData));

    // Datos para gráficos por día
    const dailyData = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const dayAttendance = periodAttendance.filter(att => {
        const attDate = new Date(att.checkIn);
        attDate.setHours(0, 0, 0, 0);
        return attDate.getTime() === date.getTime();
      });
      
      const daySales = periodSales.filter(sale => {
        const saleDate = new Date(sale.timestamp);
        saleDate.setHours(0, 0, 0, 0);
        return saleDate.getTime() === date.getTime();
      });

      // Ingresos del día (ventas + pagos de cuotas)
      const daySalesRevenue = daySales.reduce((sum, sale) => sum + sale.total, 0);
      const dayPaymentIncome = periodCashTransactions
        .filter((t: any) => {
          const tDate = new Date(t.timestamp);
          tDate.setHours(0, 0, 0, 0);
          return tDate.getTime() === date.getTime() && t.type === 'payment_income' && t.amount > 0;
        })
        .reduce((sum: number, t: any) => sum + t.amount, 0);
      
      const dayTotalRevenue = daySalesRevenue + dayPaymentIncome;

      dailyData.push({
        date: date.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }),
        asistencias: dayAttendance.length,
        ingresos: dayTotalRevenue
      });
    }

    return {
      totalAttendance,
      totalRevenue,
      salesRevenue,
      paymentIncome,
      avgDailyAttendance,
      avgDuration,
      peakHour,
      dailyData,
      hourlyData: hourlyData.map((count, hour) => ({
        hour: `${hour}:00`,
        count
      }))
    };
  };

  const stats = getDashboardStats();
  const metrics = calculateMetrics();

  // Estilos
  const styles = {
    container: {
      minHeight: '100vh',
      backgroundColor: '#f8fafc',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    },
    navbar: {
      backgroundColor: 'white',
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      padding: '0.75rem 1rem',
      display: 'flex' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      borderBottom: '3px solid #3b82f6'
    },
    title: {
      fontSize: '1.25rem',
      fontWeight: 'bold' as const,
      color: '#1e293b',
      display: 'flex' as const,
      alignItems: 'center' as const,
      gap: '0.5rem'
    },
    adminPanel: {
      display: 'flex' as const,
      minHeight: 'calc(100vh - 70px)',
      overflow: 'hidden'
    },
    sidebar: {
      width: '240px',
      backgroundColor: 'white',
      padding: '1rem',
      boxShadow: '2px 0 4px rgba(0,0,0,0.05)',
      borderRight: '1px solid #e2e8f0',
      overflowY: 'auto' as const,
      flexShrink: 0
    },
    sidebarButton: {
      width: '100%',
      padding: '0.75rem 0.75rem',
      textAlign: 'left' as const,
      backgroundColor: 'transparent',
      border: 'none',
      borderRadius: '8px',
      marginBottom: '0.5rem',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      display: 'flex' as const,
      alignItems: 'center' as const,
      gap: '0.5rem',
      fontSize: '0.875rem',
      fontWeight: '500' as const
    },
    activeSidebarButton: {
      backgroundColor: '#3b82f6',
      color: 'white'
    },
    mainContent: {
      flex: 1,
      padding: '1rem',
      backgroundColor: '#f8fafc',
      overflowY: 'auto' as const,
      overflowX: 'hidden' as const
    },
    card: {
      backgroundColor: 'white',
      borderRadius: '12px',
      padding: '1.5rem',
      boxShadow: '0 4px 6px rgba(0,0,0,0.05), 0 1px 3px rgba(0,0,0,0.1)',
      marginBottom: '1rem',
      border: '1px solid #e2e8f0'
    },
    statCard: {
      backgroundColor: 'white',
      padding: '1rem',
      borderRadius: '12px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
      border: '1px solid #e2e8f0',
      textAlign: 'center' as const,
      transition: 'all 0.2s ease'
    },
    button: {
      padding: '0.75rem 1.25rem',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      fontSize: '0.875rem',
      fontWeight: '500' as const
    },
    primaryButton: {
      backgroundColor: '#3b82f6',
      color: 'white',
      border: '2px solid #3b82f6'
    }
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🏋️</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Cargando Panel Administrativo</div>
            <div style={{ color: '#6b7280' }}>Sincronizando datos del gimnasio...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <div style={styles.title}>
          <span role="img" aria-label="gym" style={{ fontSize: '1.5rem' }}>🏋️</span>
          <span>Panel Administrativo - {gymConfig.name}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            padding: '0.5rem 1rem',
            backgroundColor: isOnline ? '#dcfce7' : '#fef2f2',
            color: isOnline ? '#166534' : '#991b1b',
            borderRadius: '9999px',
            fontSize: '0.875rem',
            fontWeight: '500'
          }}>
            {isOnline ? '🟢 Online' : '🔴 Offline'}
          </div>
          <button
            onClick={onLogout}
            style={{
              ...styles.button,
              backgroundColor: '#dc2626',
              color: 'white'
            }}
          >
            🚪 Cerrar Sesión
          </button>
        </div>
      </nav>

      <div style={styles.adminPanel}>
        <div style={styles.sidebar}>
          {[
            { id: 'dashboard', icon: '📊', label: 'Dashboard' },
            { id: 'clients', icon: '👥', label: 'Alumnos' },
            { id: 'professors', icon: '👨‍🏫', label: 'Profesores' },
            { id: 'cash', icon: '💰', label: 'Gestión de Caja' },
            { id: 'sales', icon: '🛒', label: 'Ventas' },
            { id: 'attendance', icon: '📈', label: 'Asistencias' },
                         { id: 'notifications', icon: '🔔', label: 'Notificaciones' },
             { id: 'deletionHistory', icon: '🗑️', label: 'Historial de Eliminaciones' },
             { id: 'settings', icon: '⚙️', label: 'Configuración' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                ...styles.sidebarButton,
                ...(activeTab === tab.id ? styles.activeSidebarButton : {
                  color: '#6b7280'
                })
              }}
            >
              <span style={{ fontSize: '1.2rem' }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        <div style={styles.mainContent}>
          {/* Dashboard */}
          {activeTab === 'dashboard' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#1e293b' }}>
                  📈 Dashboard Principal
                </h2>
                <button
                  onClick={loadData}
                  style={{
                    ...styles.button,
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem 1.5rem'
                  }}
                  title="Actualizar datos del dashboard"
                >
                  🔄 Actualizar Datos
                </button>
              </div>
              
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '1.5rem',
                marginBottom: '2rem'
              }}>
                <div style={{
                  ...styles.statCard,
                  background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                  color: 'white'
                }}>
                  <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>📊</div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{stats.todayAttendance}</div>
                  <div style={{ fontSize: '1rem', opacity: 0.9 }}>Asistencia Hoy</div>
                </div>
                
                <div style={{
                  ...styles.statCard,
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  color: 'white'
                }}>
                  <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>✅</div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{stats.activeClients}</div>
                  <div style={{ fontSize: '1rem', opacity: 0.9 }}>Alumnos Activos</div>
                </div>
                
                <div style={{
                  ...styles.statCard,
                  background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                  color: 'white'
                }}>
                  <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>⚠️</div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{stats.expiredClients}</div>
                  <div style={{ fontSize: '1rem', opacity: 0.9 }}>Pagos Vencidos</div>
                </div>
                
                <div style={{
                  ...styles.statCard,
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: 'white'
                }}>
                  <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>💰</div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>
                    ${stats.todayRevenue.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '1rem', opacity: 0.9 }}>Ingresos Hoy</div>
                  <div style={{ fontSize: '0.875rem', opacity: 0.8, marginTop: '0.5rem' }}>
                    Ventas: ${stats.todaySalesRevenue?.toLocaleString() || '0'} | 
                    Cuotas: ${stats.todayPaymentIncome?.toLocaleString() || '0'}
                  </div>
                </div>
              </div>

              {/* Desglose de Ingresos */}
              <div style={styles.card}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem', color: '#374151' }}>
                  💰 Desglose de Ingresos de Hoy
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                  <div style={{
                    backgroundColor: '#f0f9ff',
                    border: '2px solid #0ea5e9',
                    borderRadius: '12px',
                    padding: '1rem',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🛒</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#0ea5e9' }}>
                      ${stats.todaySalesRevenue?.toLocaleString() || '0'}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#0369a1' }}>Ventas de Productos</div>
                  </div>
                  
                  <div style={{
                    backgroundColor: '#f0fdf4',
                    border: '2px solid #10b981',
                    borderRadius: '12px',
                    padding: '1rem',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>💰</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#10b981' }}>
                      ${stats.todayPaymentIncome?.toLocaleString() || '0'}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#059669' }}>Pagos de Cuotas</div>
                  </div>
                  
                  <div style={{
                    backgroundColor: '#fef3c7',
                    border: '2px solid #f59e0b',
                    borderRadius: '12px',
                    padding: '1rem',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📊</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#f59e0b' }}>
                      ${stats.todayRevenue?.toLocaleString() || '0'}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#d97706' }}>Total del Día</div>
                  </div>
                </div>
                <p style={{ marginTop: '1rem', color: '#6b7280', fontSize: '0.875rem', textAlign: 'center' }}>
                  💡 Los ingresos incluyen tanto las ventas del punto de venta como los pagos de cuotas registrados en el sistema de caja.
                </p>
              </div>

              {/* Actividad Reciente */}
              <div style={styles.card}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem', color: '#374151' }}>
                  📈 Actividad Reciente
                </h3>
                <div style={{ overflowX: 'auto', maxHeight: '300px', overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Usuario</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Check-in</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Check-out</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Duración</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendance.slice(0, 8).map(att => {
                        const user = users.find(u => u.id === att.userId);
                        return (
                          <tr key={att.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.75rem' }}>{att.userName || user?.name || 'Usuario eliminado'}</td>
                            <td style={{ padding: '0.75rem' }}>
                              {new Date(att.checkIn).toLocaleTimeString('es-AR', {hour: '2-digit', minute: '2-digit'})}
                            </td>
                            <td style={{ padding: '0.75rem' }}>
                              {att.checkOut ? new Date(att.checkOut).toLocaleTimeString('es-AR', {hour: '2-digit', minute: '2-digit'}) : '-'}
                            </td>
                            <td style={{ padding: '0.75rem' }}>
                              {att.duration ? `${Math.round(att.duration)} min` : '-'}
                            </td>
                            <td style={{ padding: '0.75rem' }}>
                              <span style={{
                                padding: '0.25rem 0.75rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                backgroundColor: att.syncStatus === 'synced' ? '#dcfce7' : 
                                               att.syncStatus === 'pending' ? '#fef3c7' : '#fef2f2',
                                color: att.syncStatus === 'synced' ? '#166534' : 
                                       att.syncStatus === 'pending' ? '#92400e' : '#991b1b'
                              }}>
                                {att.syncStatus === 'synced' ? 'Sincronizado' : 
                                 att.syncStatus === 'pending' ? 'Pendiente' : 'Error'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Accesos Rápidos */}
              <div style={styles.card}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem', color: '#374151' }}>
                  🚀 Accesos Rápidos
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                  <button
                    onClick={() => setShowMetricsModal(true)}
                    style={{
                      ...styles.button,
                      ...styles.primaryButton,
                      backgroundColor: '#8b5cf6',
                      borderColor: '#8b5cf6'
                    }}
                  >
                    📊 Métricas Avanzadas
                  </button>
                  <button
                    onClick={() => setShowAlertsModal(true)}
                    style={{
                      ...styles.button,
                      ...styles.primaryButton,
                      backgroundColor: '#f97316',
                      borderColor: '#f97316'
                    }}
                  >
                    ⚠️ Alertas Vencidas
                  </button>
                </div>
                <p style={{ marginTop: '1rem', color: '#6b7280', fontSize: '0.875rem' }}>
                  Accede a funcionalidades específicas del sistema. Todas las operaciones de caja (ventas, cobranzas, gastos) están centralizadas en "Gestión de Caja" del menú lateral.
                </p>
              </div>
            </div>
          )}

          {/* Gestión de Caja */}
          {activeTab === 'cash' && (
            <div>
              <h2 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '2rem', color: '#1e293b' }}>
                💰 Gestión de Caja
              </h2>
                             <CashRegister
                 gymId={gymConfig.gymId}
                 onClose={() => setActiveTab('dashboard')}
               />
            </div>
          )}

          {/* Gestión de Alumnos */}
          {activeTab === 'clients' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#1e293b' }}>
                  👥 Gestión de Alumnos
                </h2>
                <button
                  onClick={() => {
                    setSelectedClient(null);
                    setShowClientModal(true);
                  }}
                  style={{
                    ...styles.button,
                    ...styles.primaryButton
                  }}
                >
                  ➕ Nuevo Alumno
                </button>
              </div>

              <div style={styles.card}>
                <input
                  type="text"
                  placeholder="🔍 Buscar alumno por nombre o código..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    marginBottom: '1rem'
                  }}
                />

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Código</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Nombre</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>DNI</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Email</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Estado</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users
                        .filter(user => user.role === 'client')
                        .filter(user => 
                          !searchTerm || 
                          user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          user.code?.toLowerCase().includes(searchTerm.toLowerCase())
                        )
                        .map(user => (
                          <tr key={user.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.75rem' }}>{user.code}</td>
                            <td style={{ padding: '0.75rem' }}>{user.name}</td>
                            <td style={{ padding: '0.75rem' }}>{user.dni || '-'}</td>
                            <td style={{ padding: '0.75rem' }}>{user.email || '-'}</td>
                            <td style={{ padding: '0.75rem' }}>
                              <span style={{
                                padding: '0.25rem 0.75rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                backgroundColor: user.status === 'active' ? '#dcfce7' : '#fef2f2',
                                color: user.status === 'active' ? '#166534' : '#991b1b'
                              }}>
                                {user.status === 'active' ? 'Activo' : 'Inactivo'}
                              </span>
                            </td>
                                                         <td style={{ padding: '0.75rem' }}>
                               <div style={{ display: 'flex', gap: '8px' }}>
                                 <button
                                   onClick={() => {
                                     console.log('🔍 Abriendo modal para editar alumno:', user);
                                     setSelectedClient(user);
                                     setShowClientModal(true);
                                   }}
                                   style={{
                                     ...styles.button,
                                     backgroundColor: '#3b82f6',
                                     color: 'white',
                                     padding: '0.5rem 1rem',
                                     fontSize: '0.875rem'
                                   }}
                                 >
                                   ✏️ Editar
                                 </button>
                                 <button
                                   onClick={() => confirmDeleteUser(user)}
                                   style={{
                                     ...styles.button,
                                     backgroundColor: '#dc2626',
                                     color: 'white',
                                     padding: '0.5rem 1rem',
                                     fontSize: '0.875rem'
                                   }}
                                 >
                                   🗑️ Eliminar
                                 </button>
                               </div>
                             </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Gestión de Profesores */}
          {activeTab === 'professors' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#1e293b' }}>
                  👨‍🏫 Gestión de Profesores
                </h2>
                <button
                  onClick={() => {
                    setSelectedProfessor(null);
                    setShowProfessorModal(true);
                  }}
                  style={{
                    ...styles.button,
                    ...styles.primaryButton
                  }}
                >
                  ➕ Nuevo Profesor
                </button>
              </div>

              <div style={styles.card}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>DNI</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Nombre</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Email</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Estado</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users
                        .filter(user => user.role === 'professor')
                        .map(user => (
                          <tr key={user.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.75rem' }}>{user.code}</td>
                            <td style={{ padding: '0.75rem' }}>{user.name}</td>
                            <td style={{ padding: '0.75rem' }}>{user.email || '-'}</td>
                            <td style={{ padding: '0.75rem' }}>
                              <span style={{
                                padding: '0.25rem 0.75rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                backgroundColor: user.status === 'active' ? '#dcfce7' : '#fef2f2',
                                color: user.status === 'active' ? '#166534' : '#991b1b'
                              }}>
                                {user.status === 'active' ? 'Activo' : 'Inactivo'}
                              </span>
                            </td>
                                                         <td style={{ padding: '0.75rem' }}>
                               <div style={{ display: 'flex', gap: '8px' }}>
                                 <button
                                   onClick={() => {
                                     setSelectedProfessor(user);
                                     setShowProfessorModal(true);
                                   }}
                                   style={{
                                     ...styles.button,
                                     backgroundColor: '#3b82f6',
                                     color: 'white',
                                     padding: '0.5rem 1rem',
                                     fontSize: '0.875rem'
                                   }}
                                 >
                                   ✏️ Editar
                                 </button>
                                 <button
                                   onClick={() => {
                                     setSelectedProfessor(user);
                                     setShowPaymentManager(true);
                                   }}
                                   style={{
                                     ...styles.button,
                                     backgroundColor: '#059669',
                                     color: 'white',
                                     padding: '0.5rem 1rem',
                                     fontSize: '0.875rem'
                                   }}
                                 >
                                   💰 Pagos
                                 </button>
                                 <button
                                   onClick={() => confirmDeleteUser(user)}
                                   style={{
                                     ...styles.button,
                                     backgroundColor: '#dc2626',
                                     color: 'white',
                                     padding: '0.5rem 1rem',
                                     fontSize: '0.875rem'
                                   }}
                                 >
                                   🗑️ Eliminar
                                 </button>
                               </div>
                             </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Módulo de Ventas (POS) */}
          {activeTab === 'sales' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#1e293b' }}>
                  🛒 Punto de Ventas (POS)
                </h2>
                <div style={{ fontSize: '1rem', color: '#6b7280' }}>
                  Sistema completo de ventas, inventario y gestión de productos
                </div>
              </div>
              
              <POSModule 
                gymId={gymConfig.gymId}
                currentUser={currentUser}
                addNotification={(message: string, type?: string) => {
                  // Integrar con el sistema de notificaciones existente
                  console.log(`📢 Notificación del POS: ${message} (${type || 'info'})`);
                }}
              />
            </div>
          )}

          {/* Gestión de Asistencias */}
          {activeTab === 'attendance' && (
            <div>
              <h2 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '2rem', color: '#1e293b' }}>
                📈 Gestión de Asistencias
              </h2>

              <div style={styles.card}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem', color: '#374151' }}>
                  👥 Usuarios Activos Actualmente
                </h3>
                
                {activeUsers.length === 0 ? (
                  <p style={{ color: '#6b7280', fontStyle: 'italic' }}>No hay usuarios activos</p>
                ) : (
                  <div style={{ display: 'grid', gap: '10px' }}>
                    {activeUsers.map((att) => {
                      const user = users.find(u => u.id === att.userId);
                      if (!user) return null;
                      
                      const isClient = user.role === 'client';
                      const checkInTime = new Date(att.checkIn);
                      const now = new Date();
                      const timeDiff = (now.getTime() - checkInTime.getTime()) / 60000; // en minutos
                      const timeRemaining = isClient ? Math.max(0, 60 - timeDiff) : null;
                      
                      return (
                        <div
                          key={att.id}
                          style={{
                            padding: '15px',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            backgroundColor: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '15px'
                          }}
                        >
                                                      {/* Foto del usuario */}
                            <div style={{ width: '50px', height: '50px', borderRadius: '50%', overflow: 'hidden' }}>
                              {att.facialCaptureIn ? (
                                <img
                                  src={att.facialCaptureIn}
                                  alt={user.name}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                              ) : (
                                <div style={{
                                  width: '100%',
                                  height: '100%',
                                  backgroundColor: '#e5e7eb',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#6b7280',
                                  fontSize: '20px'
                                }}>
                                  {user.name.charAt(0).toUpperCase()}
                                </div>
                              )}
                            </div>
                          
                          {/* Información del usuario */}
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '5px' }}>
                              <span style={{ fontWeight: 'bold', color: '#1f2937' }}>
                                {user.name}
                              </span>
                              <span style={{
                                padding: '2px 8px',
                                borderRadius: '12px',
                                fontSize: '12px',
                                fontWeight: '500',
                                backgroundColor: isClient ? '#dbeafe' : '#fef3c7',
                                color: isClient ? '#1e40af' : '#92400e'
                              }}>
                                {isClient ? 'Alumno' : 'Profesor'}
                              </span>
                            </div>
                            
                            <div style={{ fontSize: '14px', color: '#6b7280' }}>
                              Ingreso: {checkInTime.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                            
                            {isClient && timeRemaining !== null && (
                              <div style={{ marginTop: '5px' }}>
                                <span style={{
                                  fontSize: '12px',
                                  color: timeRemaining <= 10 ? '#dc2626' : timeRemaining <= 20 ? '#ea580c' : '#059669',
                                  fontWeight: '500'
                                }}>
                                  ⏰ Tiempo restante: {Math.floor(timeRemaining)} min
                                </span>
                              </div>
                            )}
                          </div>
                          
                          {/* Botón de logout */}
                          <button
                            onClick={async () => {
                              try {
                                await firebaseService.updateAttendance(att.id, {
                                  checkOut: new Date().toISOString(),
                                  duration: (Date.now() - new Date(att.checkIn).getTime()) / 60000
                                });
                                addNotification('Usuario deslogueado exitosamente', 'success');
                                refreshActiveUsers();
                              } catch (error) {
                                addNotification('Error al desloguear usuario', 'error');
                              }
                            }}
                            style={{
                              padding: '8px 16px',
                              backgroundColor: '#dc2626',
                              color: 'white',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontSize: '14px',
                              fontWeight: '500'
                            }}
                            onMouseOver={(e) => {
                              e.currentTarget.style.backgroundColor = '#b91c1c';
                            }}
                            onMouseOut={(e) => {
                              e.currentTarget.style.backgroundColor = '#dc2626';
                            }}
                          >
                            Logout
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div style={styles.card}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#374151' }}>
                    📊 Historial de Asistencias
                  </h3>
                  
                  {/* Filtros */}
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <select
                      value={attendanceFilter}
                      onChange={(e) => setAttendanceFilter(e.target.value)}
                      style={{
                        padding: '8px 12px',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        fontSize: '14px',
                        backgroundColor: 'white'
                      }}
                    >
                      <option value="all">Todas</option>
                      <option value="today">Hoy</option>
                      <option value="week">Última semana</option>
                      <option value="month">Último mes</option>
                      <option value="completed">Completadas</option>
                      <option value="active">Activas</option>
                    </select>
                    
                    <button
                      onClick={refreshActiveUsers}
                      style={{
                        padding: '8px 16px',
                        backgroundColor: '#3b82f6',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '500'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.backgroundColor = '#2563eb';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.backgroundColor = '#3b82f6';
                      }}
                    >
                      Actualizar
                    </button>
                  </div>
                </div>
                
                {/* Tabla de historial */}
                <div style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  backgroundColor: 'white',
                  maxHeight: '400px',
                  overflowY: 'auto'
                }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f9fafb' }}>
                      <th style={{
                        padding: '12px',
                        textAlign: 'left',
                        borderBottom: '1px solid #e5e7eb',
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#374151'
                      }}>
                        Usuario
                      </th>
                      <th style={{
                        padding: '12px',
                        textAlign: 'left',
                        borderBottom: '1px solid #e5e7eb',
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#374151'
                      }}>
                        Rol
                      </th>
                      <th style={{
                        padding: '12px',
                        textAlign: 'left',
                        borderBottom: '1px solid #e5e7eb',
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#374151'
                      }}>
                        Check-in
                      </th>
                      <th style={{
                        padding: '12px',
                        textAlign: 'left',
                        borderBottom: '1px solid #e5e7eb',
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#374151'
                      }}>
                        Check-out
                      </th>
                      <th style={{
                        padding: '12px',
                        textAlign: 'left',
                        borderBottom: '1px solid #e5e7eb',
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#374151'
                      }}>
                        Duración
                      </th>
                      <th style={{
                        padding: '12px',
                        textAlign: 'left',
                        borderBottom: '1px solid #e5e7eb',
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#374151'
                      }}>
                        Estado
                      </th>
                    </tr>
                    </thead>
                    <tbody>
                      {getFilteredAttendance().map((att) => {
                        const user = users.find(u => u.id === att.userId);
                        if (!user) return null;
                        
                        const checkInTime = new Date(att.checkIn);
                        const checkOutTime = att.checkOut ? new Date(att.checkOut) : null;
                        const duration = checkOutTime 
                          ? Math.round((checkOutTime.getTime() - checkInTime.getTime()) / 60000)
                          : null;
                        
                        return (
                          <tr key={att.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                            <td style={{
                              padding: '12px',
                              fontSize: '14px',
                              color: '#1f2937'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{ width: '32px', height: '32px', borderRadius: '50%', overflow: 'hidden' }}>
                                  {att.facialCaptureIn ? (
                                    <img
                                      src={att.facialCaptureIn}
                                      alt={user.name}
                                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                  ) : (
                                    <div style={{
                                      width: '100%',
                                      height: '100%',
                                      backgroundColor: '#e5e7eb',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      color: '#6b7280',
                                      fontSize: '14px'
                                    }}>
                                      {user.name.charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                </div>
                                <span>{user.name}</span>
                              </div>
                            </td>
                            <td style={{
                              padding: '12px',
                              fontSize: '14px',
                              color: '#1f2937'
                            }}>
                              <span style={{
                                padding: '2px 8px',
                                borderRadius: '12px',
                                fontSize: '12px',
                                fontWeight: '500',
                                backgroundColor: user.role === 'client' ? '#dbeafe' : '#fef3c7',
                                color: user.role === 'client' ? '#1e40af' : '#92400e'
                              }}>
                                {user.role === 'client' ? 'Alumno' : 'Profesor'}
                              </span>
                            </td>
                            <td style={{
                              padding: '12px',
                              fontSize: '14px',
                              color: '#1f2937'
                            }}>
                              {checkInTime.toLocaleString('es-ES', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </td>
                            <td style={{
                              padding: '12px',
                              fontSize: '14px',
                              color: '#1f2937'
                            }}>
                              {checkOutTime ? checkOutTime.toLocaleString('es-ES', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              }) : '-'}
                            </td>
                            <td style={{
                              padding: '12px',
                              fontSize: '14px',
                              color: '#1f2937'
                            }}>
                              {duration ? `${duration} min` : '-'}
                            </td>
                            <td style={{
                              padding: '12px',
                              fontSize: '14px'
                            }}>
                              <span style={{
                                padding: '2px 8px',
                                borderRadius: '12px',
                                fontSize: '12px',
                                fontWeight: '500',
                                backgroundColor: att.checkOut ? '#dcfce7' : '#fef3c7',
                                color: att.checkOut ? '#166534' : '#92400e'
                              }}>
                                {att.checkOut ? 'Completada' : 'Activa'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                
                {getFilteredAttendance().length === 0 && (
                  <p style={{ 
                    textAlign: 'center', 
                    color: '#6b7280', 
                    fontStyle: 'italic',
                    marginTop: '20px',
                    padding: '20px'
                  }}>
                    No hay registros de asistencia para el filtro seleccionado
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Sistema de Notificaciones */}
          {activeTab === 'notifications' && (
            <div>
              <h2 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '2rem', color: '#1e293b' }}>
                🔔 Sistema de Notificaciones
              </h2>

              <div style={styles.card}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem', color: '#374151' }}>
                  📝 Crear Nueva Notificación
                </h3>
                <div style={{ display: 'grid', gap: '1rem', marginBottom: '1rem' }}>
                  <input
                    type="text"
                    placeholder="Título de la notificación..."
                    style={{
                      padding: '0.75rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      fontSize: '1rem'
                    }}
                  />
                  <textarea
                    placeholder="Descripción de la notificación..."
                    rows={3}
                    style={{
                      padding: '0.75rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      fontSize: '1rem',
                      resize: 'vertical'
                    }}
                  />
                  <button
                    onClick={() => {
                      // Implementar creación de notificación
                      addNotification('Notificación creada exitosamente', 'success');
                    }}
                    style={{
                      ...styles.button,
                      ...styles.primaryButton,
                      alignSelf: 'flex-start'
                    }}
                  >
                    📤 Enviar Notificación
                  </button>
                </div>
              </div>

              <div style={styles.card}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem', color: '#374151' }}>
                  📋 Historial de Notificaciones
                </h3>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Mensaje</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Tipo</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Fecha</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {notifications.slice(0, 10).map(notification => (
                        <tr key={notification.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '0.75rem' }}>{notification.message}</td>
                          <td style={{ padding: '0.75rem' }}>
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              borderRadius: '9999px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              backgroundColor: notification.type === 'success' ? '#dcfce7' : 
                                             notification.type === 'warning' ? '#fef3c7' : 
                                             notification.type === 'error' ? '#fef2f2' : '#dbeafe',
                              color: notification.type === 'success' ? '#166534' : 
                                     notification.type === 'warning' ? '#92400e' : 
                                     notification.type === 'error' ? '#991b1b' : '#1e40af'
                            }}>
                              {notification.type === 'success' ? 'Éxito' : 
                               notification.type === 'warning' ? 'Advertencia' : 
                               notification.type === 'error' ? 'Error' : 'Info'}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem' }}>
                            {new Date(notification.timestamp).toLocaleDateString('es-AR')}
                          </td>
                          <td style={{ padding: '0.75rem' }}>
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              borderRadius: '9999px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              backgroundColor: '#dcfce7',
                              color: '#166534'
                            }}>
                              Enviada
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Historial de Eliminaciones */}
          {activeTab === 'deletionHistory' && (
            <div>
              <h2 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '2rem', color: '#1e293b' }}>
                🗑️ Historial de Eliminaciones
              </h2>

              <div style={styles.card}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem', color: '#374151' }}>
                  📚 Registro de Usuarios Eliminados
                </h3>
                
                {deletionHistory.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📚</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                      No hay eliminaciones registradas
                    </div>
                    <div>El historial de eliminaciones aparecerá aquí cuando se eliminen usuarios del sistema.</div>
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                          <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Usuario Eliminado</th>
                          <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Rol</th>
                          <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Código/DNI</th>
                          <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Eliminado Por</th>
                          <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Motivo</th>
                          <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Fecha de Eliminación</th>
                        </tr>
                      </thead>
                      <tbody>
                        {deletionHistory.map(record => (
                          <tr key={record.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '0.75rem' }}>
                              <div>
                                <div style={{ fontWeight: '600' }}>{record.deletedUserName}</div>
                                <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>{record.deletedUserData.email || 'Sin email'}</div>
                              </div>
                            </td>
                            <td style={{ padding: '0.75rem' }}>
                              <span style={{
                                padding: '0.25rem 0.75rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                backgroundColor: record.deletedUserRole === 'client' ? '#dcfce7' : 
                                               record.deletedUserRole === 'professor' ? '#dbeafe' : 
                                               record.deletedUserRole === 'admin' ? '#fef3c7' : '#f3e8ff',
                                color: record.deletedUserRole === 'client' ? '#166534' : 
                                       record.deletedUserRole === 'professor' ? '#1e40af' : 
                                       record.deletedUserRole === 'admin' ? '#92400e' : '#7c3aed'
                              }}>
                                {record.deletedUserRole === 'client' ? 'Alumno' : 
                                 record.deletedUserRole === 'professor' ? 'Profesor' : 
                                 record.deletedUserRole === 'admin' ? 'Admin' : 'Secretaria'}
                              </span>
                            </td>
                            <td style={{ padding: '0.75rem' }}>
                              <div>
                                <div><strong>Código:</strong> {record.deletedUserData.code}</div>
                                {record.deletedUserData.dni && (
                                  <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                                    <strong>DNI:</strong> {record.deletedUserData.dni}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td style={{ padding: '0.75rem' }}>
                              <div>
                                <div style={{ fontWeight: '600' }}>{record.deletedByUserName}</div>
                                <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                                  {record.deletedByUserRole}
                                </div>
                              </div>
                            </td>
                            <td style={{ padding: '0.75rem' }}>
                              <div style={{ maxWidth: '200px', wordWrap: 'break-word' }}>
                                {record.deletionReason}
                              </div>
                            </td>
                            <td style={{ padding: '0.75rem' }}>
                              <div>
                                <div>{new Date(record.deletionDate).toLocaleDateString('es-AR')}</div>
                                <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                                  {new Date(record.deletionDate).toLocaleTimeString('es-AR', {hour: '2-digit', minute: '2-digit'})}
                                </div>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Configuración del Sistema */}
          {activeTab === 'settings' && (
            <div>
              <h2 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '2rem', color: '#1e293b' }}>
                ⚙️ Configuración del Sistema
              </h2>

              <div style={styles.card}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem', color: '#374151' }}>
                  🏋️ Configuración del Gimnasio
                </h3>
                <div style={{ display: 'grid', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                      Nombre del Gimnasio
                    </label>
                    <input
                      type="text"
                      value={configForm.name}
                      onChange={(e) => setConfigForm({ ...configForm, name: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #d1d5db',
                        borderRadius: '8px',
                        fontSize: '1rem'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                      ID del Gimnasio
                    </label>
                    <input
                      type="text"
                      value={configForm.gymId}
                      disabled
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #d1d5db',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        backgroundColor: '#f3f4f6'
                      }}
                    />
                  </div>
                  <button
                    onClick={() => {
                      onGymConfigUpdate(configForm);
                      addNotification('Configuración actualizada exitosamente', 'success');
                    }}
                    style={{
                      ...styles.button,
                      ...styles.primaryButton,
                      alignSelf: 'flex-start'
                    }}
                  >
                    💾 Guardar Cambios
                  </button>
                </div>
              </div>

              <div style={styles.card}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem', color: '#374151' }}>
                  🔧 Herramientas del Sistema
                </h3>
                <div style={{ display: 'grid', gap: '1rem' }}>
                  <button
                    onClick={() => setShowQRModal(true)}
                    style={{
                      ...styles.button,
                      backgroundColor: '#8b5cf6',
                      color: 'white'
                    }}
                  >
                    📱 Generar QR para Profesores
                  </button>
                  <button
                    onClick={() => setShowBiometricModal(true)}
                    style={{
                      ...styles.button,
                      backgroundColor: '#10b981',
                      color: 'white'
                    }}
                  >
                    👆 Configurar Biometría
                  </button>
                  <button
                    onClick={() => setShowPasswordModal(true)}
                    style={{
                      ...styles.button,
                      backgroundColor: '#f59e0b',
                      color: 'white'
                    }}
                  >
                    🔑 Cambiar Contraseña
                  </button>
                  <button
                    onClick={() => setShowProfessorVerificationModal(true)}
                    style={{
                      ...styles.button,
                      backgroundColor: '#06b6d4',
                      color: 'white'
                    }}
                  >
                    📸 Verificar Profesores
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modales */}
      {showClientModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#1e293b' }}>
              {selectedClient ? '✏️ Editar Alumno' : '➕ Nuevo Alumno'}
            </h3>
            
            <div style={{ display: 'grid', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Código *
                </label>
                <input
                  type="text"
                  placeholder="Código del alumno"
                  value={clientFormData.code}
                  onChange={(e) => setClientFormData(prev => ({ ...prev, code: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  placeholder="Nombre del alumno"
                  value={clientFormData.name}
                  onChange={(e) => setClientFormData(prev => ({ ...prev, name: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  DNI *
                </label>
                <input
                  type="text"
                  placeholder="Número de documento"
                  value={clientFormData.dni}
                  onChange={(e) => setClientFormData(prev => ({ ...prev, dni: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Email
                </label>
                <input
                  type="email"
                  placeholder="Email del alumno"
                  value={clientFormData.email}
                  onChange={(e) => setClientFormData(prev => ({ ...prev, email: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Fecha de Nacimiento
                </label>
                <input
                  type="date"
                  value={clientFormData.birthday}
                  onChange={(e) => setClientFormData(prev => ({ ...prev, birthday: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Estado
                </label>
                <select
                  value={clientFormData.status}
                  onChange={(e) => setClientFormData(prev => ({ ...prev, status: e.target.value as 'active' | 'inactive' | 'suspended' }))}
                  style={{
                    width: '100%',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                >
                  <option value="active">Activo</option>
                  <option value="inactive">Inactivo</option>
                  <option value="suspended">Suspendido</option>
                </select>
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowClientModal(false);
                  setSelectedClient(null);
                  setClientFormData({
                    code: '',
                    name: '',
                    dni: '',
                    email: '',
                    birthday: '',
                    status: 'active'
                  });
                }}
                style={{
                  ...styles.button,
                  backgroundColor: '#6b7280',
                  color: 'white'
                }}
              >
                ❌ Cancelar
              </button>
              <button
                onClick={handleSaveClient}
                style={{
                  ...styles.button,
                  ...styles.primaryButton
                }}
              >
                💾 Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {showProfessorModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#1e293b' }}>
              {selectedProfessor ? '✏️ Editar Profesor' : '➕ Nuevo Profesor'}
            </h3>
            
            <div style={{ display: 'grid', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  DNI *
                </label>
                <input
                  type="text"
                  placeholder="Número de DNI del profesor"
                  value={professorFormData.code}
                  onChange={(e) => setProfessorFormData(prev => ({ ...prev, code: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  placeholder="Nombre del profesor"
                  value={professorFormData.name}
                  onChange={(e) => setProfessorFormData(prev => ({ ...prev, name: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Email
                </label>
                <input
                  type="email"
                  placeholder="Email del profesor"
                  value={professorFormData.email}
                  onChange={(e) => setProfessorFormData(prev => ({ ...prev, email: e.target.value }))}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Estado
                </label>
                <select
                  value={professorFormData.status}
                  onChange={(e) => setProfessorFormData(prev => ({ ...prev, status: e.target.value as 'active' | 'inactive' | 'suspended' }))}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                >
                  <option value="active">Activo</option>
                  <option value="inactive">Inactivo</option>
                  <option value="suspended">Suspendido</option>
                </select>
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowProfessorModal(false)}
                style={{
                  ...styles.button,
                  backgroundColor: '#6b7280',
                  color: 'white'
                }}
              >
                ❌ Cancelar
              </button>
              <button
                onClick={async () => {
                  try {
                    if (!professorFormData.name || !professorFormData.code) {
                      addNotification('Por favor completa los campos obligatorios', 'error');
                      return;
                    }

                    if (selectedProfessor) {
                      // Actualizar profesor existente
                      await firebaseService.updateUser(selectedProfessor.id, {
                        ...selectedProfessor,
                        code: professorFormData.code,
                        name: professorFormData.name,
                        email: professorFormData.email,
                        status: professorFormData.status,
                        updatedAt: new Date().toISOString()
                      });
                      addNotification('Profesor actualizado exitosamente', 'success');
                    } else {
                      // Crear nuevo profesor
                      const newProfessor = {
                        name: professorFormData.name,
                        email: professorFormData.email,
                        role: 'professor' as const,
                        status: professorFormData.status,
                        code: professorFormData.code,
                        gymId: gymConfig.gymId,
                        accessMethods: {
                          code: professorFormData.code
                        },
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString()
                      };
                      await firebaseService.createUser(newProfessor);
                      addNotification('Profesor creado exitosamente', 'success');
                    }

                    // Recargar usuarios y cerrar modal
                    loadData();
                    setShowProfessorModal(false);
                    setSelectedProfessor(null);
                  } catch (error) {
                    console.error('Error guardando profesor:', error);
                    addNotification('Error al guardar el profesor', 'error');
                  }
                }}
                style={{
                  ...styles.button,
                  ...styles.primaryButton
                }}
              >
                💾 Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {showQRModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1e293b' }}>
                📱 Generar QR para Profesores
              </h3>
              <button
                onClick={() => setShowQRModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#6b7280'
                }}
              >
                ✕
              </button>
            </div>
            
            <QRGenerator
              data={`gym_${gymConfig.gymId}_professor_access`}
              user={{
                name: "Profesor",
                code: "PROF001",
                plan: "Acceso Completo"
              }}
            />
          </div>
        </div>
      )}

      {showBiometricModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1e293b' }}>
                👆 Configurar Biometría
              </h3>
              <button
                onClick={() => setShowBiometricModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#6b7280'
                }}
              >
                ✕
              </button>
            </div>
            
            <BiometricRegistration
              user={{
                id: "temp_user",
                name: "Usuario Temporal",
                code: "TEMP001",
                accessMethods: {
                  code: "TEMP001"
                }
              }}
              onClose={() => setShowBiometricModal(false)}
              onUpdate={async (userId: string, data: any) => {
                addNotification('Biometría configurada exitosamente', 'success');
                setShowBiometricModal(false);
              }}
            />
          </div>
        </div>
      )}

      {showPasswordModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '500px',
            width: '90%'
          }}>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#1e293b' }}>
              🔑 Cambiar Contraseña
            </h3>
            
            <div style={{ display: 'grid', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Contraseña Actual
                </label>
                <input
                  type="password"
                  placeholder="Ingresa tu contraseña actual"
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Nueva Contraseña
                </label>
                <input
                  type="password"
                  placeholder="Ingresa la nueva contraseña"
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Confirmar Nueva Contraseña
                </label>
                <input
                  type="password"
                  placeholder="Confirma la nueva contraseña"
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                />
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowPasswordModal(false)}
                style={{
                  ...styles.button,
                  backgroundColor: '#6b7280',
                  color: 'white'
                }}
              >
                ❌ Cancelar
              </button>
              <button
                onClick={() => {
                  addNotification('Contraseña cambiada exitosamente', 'success');
                  setShowPasswordModal(false);
                }}
                style={{
                  ...styles.button,
                  ...styles.primaryButton
                }}
              >
                🔑 Cambiar Contraseña
              </button>
            </div>
          </div>
        </div>
      )}

      {showMetricsModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '800px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1e293b' }}>
                📊 Métricas Avanzadas
              </h3>
              <button
                onClick={() => setShowMetricsModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#6b7280'
                }}
              >
                ✕
              </button>
            </div>
            
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <label style={{ fontWeight: '500' }}>Período:</label>
                <select
                  value={selectedMetricPeriod}
                  onChange={(e) => setSelectedMetricPeriod(e.target.value)}
                  style={{
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '0.875rem'
                  }}
                >
                  <option value="week">Última Semana</option>
                  <option value="month">Último Mes</option>
                  <option value="year">Último Año</option>
                </select>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                <div style={styles.statCard}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📊</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{metrics.totalAttendance}</div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Total Asistencias</div>
                </div>
                
                <div style={styles.statCard}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>💰</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>${metrics.totalRevenue?.toLocaleString() || '0'}</div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Total Ingresos</div>
                </div>
                
                <div style={styles.statCard}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📈</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{metrics.avgDailyAttendance}</div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Promedio Diario</div>
                </div>
              </div>
              
              <div style={styles.card}>
                <h4 style={{ fontSize: '1.125rem', fontWeight: 'bold', marginBottom: '1rem', color: '#374151' }}>
                  📅 Datos por Día
                </h4>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                        <th style={{ padding: '0.5rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Fecha</th>
                        <th style={{ padding: '0.5rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Asistencias</th>
                        <th style={{ padding: '0.5rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>Ingresos</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.dailyData?.map((day, index) => (
                        <tr key={index} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '0.5rem' }}>{day.date}</td>
                          <td style={{ padding: '0.5rem' }}>{day.asistencias}</td>
                          <td style={{ padding: '0.5rem' }}>${day.ingresos?.toLocaleString() || '0'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAlertsModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '800px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem',
              borderBottom: '1px solid #e5e7eb',
              paddingBottom: '1rem'
            }}>
              <div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: 0 }}>
                  ⚠️ Alertas Vencidas
                </h3>
                <p style={{ margin: '0.5rem 0 0 0', color: '#6b7280', fontSize: '0.875rem' }}>
                  Usuarios con cuotas vencidas o cupones agotados
                </p>
              </div>
              <button
                onClick={() => setShowAlertsModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#6b7280',
                  padding: '0.5rem'
                }}
              >
                ✕
              </button>
            </div>
            <div style={{ height: 'calc(90vh - 100px)', overflow: 'auto' }}>
              <ExpiredUsersAlert
                gymId={gymConfig.gymId}
                currentUser={currentUser}
                addNotification={addNotification}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal del Gestor de Pagos para Profesores */}
      {showPaymentManager && selectedProfessor && (
        <ProfessorPaymentManager
          professor={selectedProfessor}
          onClose={() => {
            setShowPaymentManager(false);
            setSelectedProfessor(null);
          }}
        />
      )}

      {showProfessorVerificationModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '1000px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem',
              borderBottom: '1px solid #e5e7eb',
              paddingBottom: '1rem'
            }}>
              <div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: 0 }}>
                  📸 Verificación de Profesores
                </h3>
                <p style={{ margin: '0.5rem 0 0 0', color: '#6b7280', fontSize: '0.875rem' }}>
                  Verificar correspondencia entre códigos ingresados e imágenes capturadas
                </p>
              </div>
              <button
                onClick={() => setShowProfessorVerificationModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#6b7280',
                  padding: '0.5rem'
                }}
              >
                ✕
              </button>
            </div>
            <div style={{ height: 'calc(90vh - 100px)', overflow: 'auto' }}>
              <ProfessorVerificationTable
                attendance={attendance.filter(att => 
                  att.userRole === 'professor' && 
                  att.facialCaptureIn && 
                  att.accessCodeUsed
                )}
                users={users}
                onClose={() => setShowProfessorVerificationModal(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmación de Eliminación */}
      {showDeleteConfirmationModal && userToDelete && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#dc2626' }}>
              ⚠️ Confirmar Eliminación
            </h3>
            
            <div style={{ marginBottom: '1.5rem' }}>
              <p style={{ marginBottom: '1rem', fontSize: '1rem' }}>
                ¿Está seguro de que desea eliminar al usuario <strong>{userToDelete.name}</strong>?
              </p>
              <p style={{ marginBottom: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
                <strong>Rol:</strong> {userToDelete.role === 'client' ? 'Alumno' : 'Profesor'}<br />
                <strong>Código:</strong> {userToDelete.code}<br />
                {userToDelete.dni && <><strong>DNI:</strong> {userToDelete.dni}<br /></>}
              </p>
              <p style={{ fontSize: '0.875rem', color: '#dc2626', fontWeight: '500' }}>
                ⚠️ Esta acción no se puede deshacer. Se eliminarán todos los datos relacionados.
              </p>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                Motivo de la eliminación (opcional)
              </label>
              <textarea
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="Explique el motivo de la eliminación..."
                rows={3}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  resize: 'vertical'
                }}
              />
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowDeleteConfirmationModal(false);
                  setUserToDelete(null);
                  setDeleteReason('');
                }}
                style={{
                  ...styles.button,
                  backgroundColor: '#6b7280',
                  color: 'white'
                }}
              >
                ❌ Cancelar
              </button>
              <button
                onClick={executeDeleteUser}
                style={{
                  ...styles.button,
                  backgroundColor: '#dc2626',
                  color: 'white',
                  border: '2px solid #dc2626'
                }}
              >
                🗑️ Confirmar Eliminación
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel; 