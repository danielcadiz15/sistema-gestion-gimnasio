import { useEffect, useState } from 'react';

interface KioskModeConfig {
  preventClose: boolean;
  preventMinimize: boolean;
  requireAuthCode: string;
}

export const useKioskMode = (config: KioskModeConfig) => {
  const [isKioskActive, setIsKioskActive] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  useEffect(() => {
    if (!config.preventClose && !config.preventMinimize) return;

    // Prevenir cierre de la aplicación
    const preventClose = (e: BeforeUnloadEvent) => {
      if (config.preventClose) {
        e.preventDefault();
        e.returnValue = '¿Estás seguro de que quieres cerrar la aplicación?';
        return '¿Estás seguro de que quieres cerrar la aplicación?';
      }
    };

    // Prevenir minimización (solo funciona en algunos navegadores)
    const preventMinimize = () => {
      if (config.preventMinimize && document.hidden) {
        // Intentar mantener la aplicación visible
        window.focus();
      }
    };

    // Prevenir salida de la página
    const preventPageLeave = (e: BeforeUnloadEvent) => {
      if (config.preventClose) {
        e.preventDefault();
        e.returnValue = '¿Estás seguro de que quieres salir?';
        return '¿Estás seguro de que quieres salir?';
      }
    };

    // Prevenir teclas de salida
    const preventEscapeKey = (e: KeyboardEvent) => {
      if (config.preventClose && e.key === 'Escape') {
        e.preventDefault();
        setShowAuthModal(true);
      }
    };

    // Prevenir teclas de navegación
    const preventNavigationKeys = (e: KeyboardEvent) => {
      if (config.preventClose) {
        const blockedKeys = ['F5', 'F11', 'F12', 'Ctrl+R', 'Ctrl+Shift+R', 'Ctrl+W', 'Ctrl+Shift+W'];
        const keyCombo = [
          e.key,
          e.ctrlKey ? 'Ctrl+' : '',
          e.shiftKey ? 'Shift+' : '',
          e.altKey ? 'Alt+' : '',
          e.metaKey ? 'Meta+' : ''
        ].join('');
        
        if (blockedKeys.some(key => keyCombo.includes(key))) {
          e.preventDefault();
          setShowAuthModal(true);
        }
      }
    };

    // Prevenir clic derecho
    const preventContextMenu = (e: MouseEvent) => {
      if (config.preventClose) {
        e.preventDefault();
        setShowAuthModal(true);
      }
    };

    // Prevenir arrastrar elementos
    const preventDrag = (e: DragEvent) => {
      if (config.preventClose) {
        e.preventDefault();
      }
    };

    // Prevenir selección de texto
    const preventSelection = (e: Event) => {
      if (config.preventClose) {
        e.preventDefault();
      }
    };

    // Agregar event listeners
    window.addEventListener('beforeunload', preventClose);
    window.addEventListener('pagehide', preventPageLeave);
    document.addEventListener('visibilitychange', preventMinimize);
    document.addEventListener('keydown', preventEscapeKey);
    document.addEventListener('keydown', preventNavigationKeys);
    document.addEventListener('contextmenu', preventContextMenu);
    document.addEventListener('dragstart', preventDrag);
    document.addEventListener('selectstart', preventSelection);

    // Configurar kiosk mode en Android
    if (config.preventClose) {
      // Intentar activar modo pantalla completa
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {
          console.log('No se pudo activar pantalla completa');
        });
      }

      // Prevenir salida de pantalla completa
      document.addEventListener('fullscreenchange', () => {
        if (!document.fullscreenElement && config.preventClose) {
          document.documentElement.requestFullscreen().catch(() => {
            console.log('No se pudo mantener pantalla completa');
          });
        }
      });

      setIsKioskActive(true);
    }

    return () => {
      // Remover event listeners
      window.removeEventListener('beforeunload', preventClose);
      window.removeEventListener('pagehide', preventPageLeave);
      document.removeEventListener('visibilitychange', preventMinimize);
      document.removeEventListener('keydown', preventEscapeKey);
      document.removeEventListener('keydown', preventNavigationKeys);
      document.removeEventListener('contextmenu', preventContextMenu);
      document.removeEventListener('dragstart', preventDrag);
      document.removeEventListener('selectstart', preventSelection);
    };
  }, [config.preventClose, config.preventMinimize]);

  const deactivateKioskMode = (authCode: string) => {
    if (authCode === config.requireAuthCode) {
      setIsKioskActive(false);
      setShowAuthModal(false);
      
      // Salir de pantalla completa
      if (document.fullscreenElement) {
        document.exitFullscreen();
      }
      
      return true;
    }
    return false;
  };

  const closeAuthModal = () => {
    setShowAuthModal(false);
  };

  return {
    isKioskActive,
    showAuthModal,
    deactivateKioskMode,
    closeAuthModal
  };
}; 