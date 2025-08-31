import React, { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import './App.css';
import { GymProvider, useGymContext } from './contexts/GymContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ErrorBoundary from './components/ErrorBoundary';
import ErrorFallback from './components/ErrorFallback';
import NotificationSystem from './components/NotificationSystem';
import ConnectionIndicator from './components/ConnectionIndicator';
import ConnectionAlert from './components/ConnectionAlert';
import ThemeToggle from './components/ThemeToggle';

// Lazy loading de componentes
const CheckIn = lazy(() => import('./components/CheckIn'));
const AdminPanel = lazy(() => import('./components/AdminPanel'));

// Componente de carga
const LoadingSpinner = () => (
  <div className="loading-container">
    <div className="spinner">
      <div className="spinner-ring"></div>
      <div className="spinner-ring"></div>
      <div className="spinner-ring"></div>
    </div>
    <p>Cargando sistema...</p>
  </div>
);

// Componente principal que usa el contexto
const AppContent: React.FC = () => {
  const { currentUser, gymConfig, isLoading, setCurrentUser, updateGymConfig } = useGymContext();

  const handleAdminLogin = (user: any) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  const handleGymConfigUpdate = async (config: any) => {
    try {
      await updateGymConfig(config);
    } catch (error) {
      console.error('Error actualizando configuración:', error);
      throw error;
    }
  };

  const handleError = (error: Error, errorInfo: any) => {
    console.error('Error capturado en App:', error, errorInfo);
  };

  if (isLoading) {
    return (
      <ErrorBoundary onError={handleError}>
        <LoadingSpinner />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary 
      onError={handleError}
      fallback={<ErrorFallback />}
    >
      <div className="App">
        {/* Alerta de conexión */}
        <ConnectionAlert />
        
        {/* Header con controles */}
        <header className="app-header">
          <div className="header-left">
            <h1 className="app-title">🏋️ {gymConfig.name}</h1>
          </div>
          
          <div className="header-right">
            <ConnectionIndicator />
            <ThemeToggle size="small" showLabel={false} />
          </div>
        </header>
        
        {/* Contenido principal */}
        <main className="app-main">
          <Suspense fallback={<LoadingSpinner />}>
            {currentUser ? (
              <AdminPanel 
                currentUser={currentUser}
                gymConfig={gymConfig}
                onLogout={handleLogout}
                onGymConfigUpdate={handleGymConfigUpdate}
              />
            ) : (
              <CheckIn 
                gymConfig={gymConfig}
                onAdminLogin={handleAdminLogin}
              />
            )}
          </Suspense>
        </main>
        
        {/* Sistema de notificaciones */}
        <NotificationSystem position="top-right" maxNotifications={5} />
      </div>
    </ErrorBoundary>
  );
};

// Configuración de React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      staleTime: 5 * 60 * 1000, // 5 minutos
      gcTime: 10 * 60 * 1000, // 10 minutos (antes cacheTime)
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 1,
      retryDelay: 1000,
    },
  },
});

// Componente raíz que envuelve todo con los providers
const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <GymProvider>
          <AppContent />
        </GymProvider>
      </ThemeProvider>
      {process.env.NODE_ENV === 'development' && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
};

export default App;