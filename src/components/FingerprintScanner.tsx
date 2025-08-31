import React, { useState, useEffect } from 'react';
import authService from '../services/auth.service';

interface FingerprintScannerProps {
  onSuccess: (userId: string) => void;
  onClose: () => void;
}

const FingerprintScanner: React.FC<FingerprintScannerProps> = ({ onSuccess, onClose }) => {
  const [status, setStatus] = useState<'checking' | 'scanning' | 'success' | 'error'>('checking');
  const [message, setMessage] = useState('Verificando disponibilidad...');
  const [isSupported, setIsSupported] = useState(false);
  const [biometricType, setBiometricType] = useState<'fingerprint' | 'face' | 'none'>('none');

  useEffect(() => {
    checkBiometricSupport();
  }, []);

  const checkBiometricSupport = async () => {
    try {
      const support = await authService.checkBiometricSupport();
      
      if (support.supported) {
        setIsSupported(true);
        setBiometricType(support.type);
        setStatus('scanning');
        setMessage(
          support.type === 'face' 
            ? 'Usa Face ID para continuar' 
            : 'Coloca tu dedo en el sensor'
        );
        
        // Iniciar autenticación biométrica
        setTimeout(() => authenticateWithBiometric(), 1000);
      } else {
        setStatus('error');
        setMessage('Este dispositivo no soporta autenticación biométrica');
      }
    } catch (error) {
      console.error('Error verificando soporte biométrico:', error);
      setStatus('error');
      setMessage('Error al verificar soporte biométrico');
    }
  };

  const authenticateWithBiometric = async () => {
    try {
      // Crear un desafío aleatorio
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);

      // Opciones para la autenticación
      const publicKeyCredentialCreationOptions = {
        challenge,
        rp: {
          name: "Gimnasio Zeus",
          id: window.location.hostname
        },
        user: {
          id: new TextEncoder().encode('gym-user-' + Date.now()),
          name: "usuario@gimnasio.com",
          displayName: "Usuario del Gimnasio"
        },
        pubKeyCredParams: [
          { alg: -7, type: "public-key" as const },
          { alg: -257, type: "public-key" as const }
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform" as const,
          userVerification: "required" as const
        },
        timeout: 60000,
        attestation: "direct" as const
      };

      // Solicitar autenticación biométrica
      const credential = await navigator.credentials.create({
        publicKey: publicKeyCredentialCreationOptions
      });

      if (credential) {
        setStatus('success');
        setMessage('¡Autenticación exitosa!');
        
        // Simular búsqueda de usuario por huella
        // En producción, esto debería verificar contra una base de datos de huellas
        setTimeout(() => {
          // Por ahora, simular que encontramos un usuario
          onSuccess('user_fingerprint_001');
        }, 1500);
      }
    } catch (error: any) {
      console.error('Error en autenticación biométrica:', error);
      
      if (error.name === 'NotAllowedError') {
        setStatus('error');
        setMessage('Autenticación cancelada por el usuario');
      } else if (error.name === 'NotSupportedError') {
        setStatus('error');
        setMessage('Método de autenticación no soportado');
      } else {
        setStatus('error');
        setMessage('Error al autenticar. Intenta nuevamente.');
      }
    }
  };

  const styles = {
    overlay: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    },
    container: {
      backgroundColor: 'white',
      borderRadius: '12px',
      padding: '2rem',
      maxWidth: '90%',
      width: '400px',
      textAlign: 'center' as const
    },
    iconContainer: {
      fontSize: '4rem',
      marginBottom: '1.5rem',
      animation: status === 'scanning' ? 'pulse 1.5s infinite' : 'none'
    },
    message: {
      fontSize: '1.1rem',
      marginBottom: '1.5rem',
      color: status === 'error' ? '#dc2626' : '#374151'
    },
    button: {
      padding: '0.75rem 1.5rem',
      backgroundColor: status === 'error' ? '#dc2626' : '#6b7280',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: '1rem',
      fontWeight: 'bold',
      marginTop: '1rem'
    },
    biometricIcon: {
      width: '100px',
      height: '100px',
      margin: '0 auto',
      fill: status === 'success' ? '#10b981' : 
            status === 'error' ? '#dc2626' : '#3b82f6'
    },
    typeIcon: {
      fontSize: '5rem',
      color: status === 'success' ? '#10b981' : 
             status === 'error' ? '#dc2626' : '#3b82f6'
    }
  };

  const getBiometricIcon = () => {
    if (biometricType === 'face') {
      return '😊'; // Face ID
    } else if (biometricType === 'fingerprint') {
      return '👆'; // Touch ID / Fingerprint
    } else {
      return '🔐'; // Generic security
    }
  };

  return (
    <>
      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.7; transform: scale(0.95); }
          }
        `}
      </style>
      <div style={styles.overlay}>
        <div style={styles.container}>
          <div style={styles.iconContainer}>
            <div style={styles.typeIcon}>
              {getBiometricIcon()}
            </div>
          </div>
          
          <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
            {status === 'checking' && '🔍 Verificando...'}
            {status === 'scanning' && `${getBiometricIcon()} Autenticación Biométrica`}
            {status === 'success' && '✅ ¡Verificado!'}
            {status === 'error' && '❌ Error'}
          </h3>
          
          <p style={styles.message}>{message}</p>

          {isSupported && status === 'scanning' && (
            <p style={{ fontSize: '0.9rem', color: '#6b7280' }}>
              {biometricType === 'face' 
                ? 'Mira directamente a la cámara'
                : 'Mantén tu dedo en el sensor'}
            </p>
          )}

          <button onClick={onClose} style={styles.button}>
            {status === 'success' ? 'Cerrar' : 'Cancelar'}
          </button>

          {!isSupported && (
            <div style={{ 
              marginTop: '1rem', 
              padding: '1rem', 
              backgroundColor: '#fef3c7',
              borderRadius: '8px',
              fontSize: '0.85rem',
              color: '#92400e'
            }}>
              <strong>Nota:</strong> Para usar autenticación biométrica, necesitas:
              <ul style={{ textAlign: 'left', marginTop: '0.5rem' }}>
                <li>Un dispositivo con sensor biométrico</li>
                <li>Android 7+ con Chrome 67+ o iOS 14+ con Safari</li>
                <li>Biometría configurada en el dispositivo</li>
                <li>Conexión HTTPS (para producción)</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default FingerprintScanner;