import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, GymConfig } from '../types';
import { validateDataSafe, GymConfigSchema } from '../utils/validation';

interface GymContextType {
  // Estado del gimnasio
  gymConfig: GymConfig;
  currentUser: User | null;
  isLoading: boolean;
  isOnline: boolean;
  
  // Datos del sistema
  users: User[];
  attendance: any[];
  products: any[];
  sales: any[];
  
  // Funciones de estado
  setCurrentUser: (user: User | null) => void;
  updateGymConfig: (config: Partial<GymConfig>) => Promise<void>;
  refreshData: () => Promise<void>;
  
  // Funciones de conexión
  getConnectionStatus: () => boolean;
}

const GymContext = createContext<GymContextType | undefined>(undefined);

interface GymProviderProps {
  children: ReactNode;
}

export const GymProvider: React.FC<GymProviderProps> = ({ children }) => {
  // Estado del gimnasio
  const initialGymConfig: GymConfig = {
    gymId: process.env.REACT_APP_GYM_ID || 'gym_001',
    name: process.env.REACT_APP_GYM_NAME || 'Gimnasio Zeus',
    address: process.env.REACT_APP_GYM_ADDRESS || 'Av. Principal 123, Ciudad',
    adminPin: '1234',
    kioskPin: '5678',
    kioskMode: false,
    facialRecognition: true,
    facialConfidence: 0.8,
    alertOnExpired: true,
    autoBackup: true,
    maxCapacity: 100
  };
  
  console.log('🏋️ GymContext: Configuración inicial del gimnasio:', initialGymConfig);
  console.log('🔑 GymContext: REACT_APP_GYM_ID =', process.env.REACT_APP_GYM_ID);
  
  const [gymConfig, setGymConfigState] = useState<GymConfig>(initialGymConfig);
  
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  
  // Datos del sistema
  const [users, setUsers] = useState<User[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);

  // Inicialización
  useEffect(() => {
    const initializeApp = async () => {
      try {
        setIsLoading(true);
        
        // Verificar variables de entorno
        console.log('🔍 GymContext: Verificando variables de entorno...');
        console.log('🔑 REACT_APP_FIREBASE_API_KEY:', process.env.REACT_APP_FIREBASE_API_KEY ? '✅ Configurada' : '❌ Faltante');
        console.log('🌐 REACT_APP_FIREBASE_AUTH_DOMAIN:', process.env.REACT_APP_FIREBASE_AUTH_DOMAIN ? '✅ Configurada' : '❌ Faltante');
        console.log('🏗️ REACT_APP_FIREBASE_PROJECT_ID:', process.env.REACT_APP_FIREBASE_PROJECT_ID ? '✅ Configurada' : '❌ Faltante');
        
        const requiredEnvVars = [
          'REACT_APP_FIREBASE_API_KEY',
          'REACT_APP_FIREBASE_AUTH_DOMAIN',
          'REACT_APP_FIREBASE_PROJECT_ID'
        ];
        
        const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
        if (missingVars.length > 0) {
          console.error('❌ Variables de entorno faltantes:', missingVars);
          throw new Error(`Variables de entorno faltantes: ${missingVars.join(', ')}`);
        }
        
        console.log('✅ Todas las variables de entorno están configuradas');
        
        // Importar firebaseService después de verificar las variables de entorno
        const { default: firebaseService } = await import('../services/firebase.service');
        
        // Guardar referencia global al servicio
        setFirebaseServiceRef(firebaseService);
        
        // Configurar Firebase
        const gymId = process.env.REACT_APP_GYM_ID || 'gym_001';
        console.log(`🏋️ GymContext: Configurando Firebase con gymId: ${gymId}`);
        firebaseService.setGymId(gymId);
        
        // Cargar configuración del gimnasio
        try {
          const savedConfig = await firebaseService.getGymConfig();
          if (savedConfig) {
            const validationResult = validateDataSafe(GymConfigSchema, savedConfig);
            if (validationResult.success) {
              setGymConfigState(validationResult.data);
            } else {
              console.warn('Configuración inválida, usando configuración por defecto:', validationResult.errors);
              await firebaseService.updateGymConfig(gymConfig);
            }
          } else {
            // Crear configuración inicial si no existe
            await firebaseService.updateGymConfig(gymConfig);
          }
        } catch (error) {
          console.error('Error cargando configuración del gimnasio:', error);
        }
        
        // Verificar estado de conexión
        const connectionStatus = firebaseService.getConnectionStatus();
        setIsOnline(connectionStatus);
        
        // Configurar listener de conexión
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);
        
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        
        // Cargar datos iniciales
        await refreshData();
        
        return () => {
          window.removeEventListener('online', handleOnline);
          window.removeEventListener('offline', handleOffline);
        };
      } catch (error) {
        console.error('Error inicializando la aplicación:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  // Referencia global al firebaseService
  const [firebaseServiceRef, setFirebaseServiceRef] = useState<any>(null);

  // Función para actualizar configuración del gimnasio
  const updateGymConfig = async (config: Partial<GymConfig>) => {
    try {
      if (!firebaseServiceRef) {
        throw new Error('FirebaseService no está inicializado');
      }
      
      console.log('GymContext: Actualizando configuración con:', config);
      const updatedConfig = { ...gymConfig, ...config };
      console.log('GymContext: Configuración actualizada:', updatedConfig);
      await firebaseServiceRef.updateGymConfig(updatedConfig);
      setGymConfigState(updatedConfig);
      console.log('GymContext: Estado actualizado exitosamente');
    } catch (error) {
      console.error('Error actualizando configuración:', error);
      throw error;
    }
  };

  // Función para refrescar datos
  const refreshData = async () => {
    try {
      if (!firebaseServiceRef) {
        console.warn('FirebaseService no está inicializado, saltando refreshData');
        return;
      }
      
      const [usersData, attendanceData, productsData, salesData] = await Promise.all([
        firebaseServiceRef.getUsers(),
        firebaseServiceRef.getAttendance(),
        firebaseServiceRef.getProducts(),
        firebaseServiceRef.getSales()
      ]);
      
      setUsers(usersData);
      setAttendance(attendanceData);
      setProducts(productsData);
      setSales(salesData);
    } catch (error) {
      console.error('Error refrescando datos:', error);
    }
  };

  // Función para obtener estado de conexión
  const getConnectionStatus = (): boolean => {
    return isOnline;
  };

  const contextValue: GymContextType = {
    gymConfig,
    currentUser,
    isLoading,
    isOnline,
    users,
    attendance,
    products,
    sales,
    setCurrentUser,
    updateGymConfig,
    refreshData,
    getConnectionStatus
  };

  return (
    <GymContext.Provider value={contextValue}>
      {children}
    </GymContext.Provider>
  );
};

export const useGymContext = (): GymContextType => {
  const context = useContext(GymContext);
  if (context === undefined) {
    throw new Error('useGymContext debe ser usado dentro de un GymProvider');
  }
  return context;
};

export default GymContext; 