import React, { useState } from 'react';

interface KioskAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuth: (code: string) => boolean;
}

const KioskAuthModal: React.FC<KioskAuthModalProps> = ({ isOpen, onClose, onAuth }) => {
  const [authCode, setAuthCode] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (authCode.trim() === '') {
      setError('Por favor ingresa el código de autorización');
      return;
    }

    const success = onAuth(authCode);
    if (success) {
      setAuthCode('');
      setError('');
    } else {
      setError('Código de autorización incorrecto');
      setAuthCode('');
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      backdropFilter: 'blur(10px)'
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '20px',
        padding: '3rem',
        maxWidth: '500px',
        width: '90%',
        textAlign: 'center',
        boxShadow: '0 25px 50px rgba(0, 0, 0, 0.3)',
        border: '3px solid #3b82f6'
      }}>
        <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🔒</div>
        <h2 style={{
          fontSize: '1.75rem',
          fontWeight: 'bold',
          marginBottom: '1rem',
          color: '#1e293b'
        }}>
          Modo Kiosk Activo
        </h2>
        <p style={{
          fontSize: '1.1rem',
          color: '#64748b',
          marginBottom: '2rem',
          lineHeight: '1.6'
        }}>
          La aplicación está en modo kiosk para prevenir cierre accidental.
          <br />
          Ingresa el código de autorización para desactivar este modo.
        </p>

        <form onSubmit={handleSubmit} style={{ marginBottom: '1.5rem' }}>
          <input
            type="password"
            value={authCode}
            onChange={(e) => setAuthCode(e.target.value)}
            placeholder="Código de autorización"
            style={{
              width: '100%',
              padding: '1rem 1.5rem',
              fontSize: '1.1rem',
              border: '2px solid #e2e8f0',
              borderRadius: '12px',
              marginBottom: '1rem',
              textAlign: 'center',
              letterSpacing: '0.2em',
              fontFamily: 'monospace'
            }}
            maxLength={6}
            autoFocus
          />
          
          {error && (
            <div style={{
              color: '#dc2626',
              fontSize: '0.875rem',
              marginBottom: '1rem',
              padding: '0.5rem',
              backgroundColor: '#fef2f2',
              borderRadius: '8px',
              border: '1px solid #fecaca'
            }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.75rem 1.5rem',
                fontSize: '1rem',
                backgroundColor: '#6b7280',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              style={{
                padding: '0.75rem 1.5rem',
                fontSize: '1rem',
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              Desactivar Kiosk
            </button>
          </div>
        </form>

        <div style={{
          fontSize: '0.875rem',
          color: '#9ca3af',
          padding: '1rem',
          backgroundColor: '#f8fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0'
        }}>
          <strong>💡 Consejo:</strong> El código de autorización se configura en la configuración del gimnasio.
        </div>
      </div>
    </div>
  );
};

export default KioskAuthModal; 