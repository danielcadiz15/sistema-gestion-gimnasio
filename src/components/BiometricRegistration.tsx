import React, { useState } from 'react';
import QRGenerator from './QRGenerator';

interface BiometricRegistrationProps {
  user: {
    id: string;
    name: string;
    code: string;
    qrCode?: string;
    accessMethods: {
      fingerprint?: string;
      facial?: string;
      code: string;
    };
    plan?: string;
  };
  onClose: () => void;
  onUpdate: (userId: string, data: any) => Promise<void>;
}

const BiometricRegistration: React.FC<BiometricRegistrationProps> = ({ user, onClose, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'qr' | 'face' | 'fingerprint'>('qr');
  const [isRegistering, setIsRegistering] = useState(false);
  const [message, setMessage] = useState('');

  const registerFace = async () => {
    setIsRegistering(true);
    setMessage('Preparando cámara para registro facial...');
    
    let stream: MediaStream | null = null;
    
    try {
      // Verificar disponibilidad de cámara
      stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        } 
      });
      
      // Crear elementos de video y canvas
      const modalDiv = document.createElement('div');
      modalDiv.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 2000;
      `;
      
      modalDiv.innerHTML = `
        <div style="background: white; padding: 2rem; border-radius: 12px; max-width: 500px; width: 90%;">
          <h3 style="text-align: center; margin-bottom: 1rem;">📸 Captura de Rostro</h3>
          <video id="face-video" style="width: 100%; max-width: 400px; margin: 0 auto; display: block; border-radius: 8px;" autoplay playsinline></video>
          <div style="text-align: center; margin-top: 1rem;">
            <p style="color: #6b7280; margin-bottom: 1rem;">Mira directamente a la cámara</p>
            <button id="capture-btn" style="
              background: #3b82f6;
              color: white;
              border: none;
              padding: 0.75rem 2rem;
              border-radius: 6px;
              font-weight: 600;
              cursor: pointer;
              margin-right: 0.5rem;
            ">📸 Capturar</button>
            <button id="cancel-btn" style="
              background: #6b7280;
              color: white;
              border: none;
              padding: 0.75rem 2rem;
              border-radius: 6px;
              font-weight: 600;
              cursor: pointer;
            ">Cancelar</button>
          </div>
        </div>
      `;
      
      document.body.appendChild(modalDiv);
      
      const video = document.getElementById('face-video') as HTMLVideoElement;
      const captureBtn = document.getElementById('capture-btn');
      const cancelBtn = document.getElementById('cancel-btn');
      
      if (video) {
        video.srcObject = stream;
        
        const handleCapture = async () => {
          // Crear canvas para capturar imagen
          const canvas = document.createElement('canvas');
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          
          if (ctx) {
            ctx.drawImage(video, 0, 0);
            
            // Mostrar procesando
            if (captureBtn) {
              captureBtn.textContent = '⏳ Procesando...';
              captureBtn.setAttribute('disabled', 'true');
            }
            
            // Simular procesamiento
            setTimeout(async () => {
              // Limpiar
              if (stream) {
                stream.getTracks().forEach(track => track.stop());
              }
              document.body.removeChild(modalDiv);
              
              // Guardar datos del registro facial
              await onUpdate(user.id, {
                accessMethods: {
                  ...user.accessMethods,
                  facial: canvas.toDataURL('image/jpeg', 0.8)
                }
              });
              
              setMessage('✅ Rostro registrado exitosamente');
              setIsRegistering(false);
            }, 2000);
          }
        };
        
        const handleCancel = () => {
          if (stream) {
            stream.getTracks().forEach(track => track.stop());
          }
          document.body.removeChild(modalDiv);
          setMessage('Registro cancelado');
          setIsRegistering(false);
        };
        
        captureBtn?.addEventListener('click', handleCapture);
        cancelBtn?.addEventListener('click', handleCancel);
      }
      
    } catch (error: any) {
      console.error('Error en registro facial:', error);
      setMessage('❌ Error: ' + (error.message || 'No se pudo acceder a la cámara'));
      setIsRegistering(false);
      
      // Limpiar stream si existe
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    }
  };

  const registerFingerprint = async () => {
    setIsRegistering(true);
    setMessage('Verificando soporte biométrico...');
    
    try {
      if (!window.PublicKeyCredential) {
        throw new Error('WebAuthn no soportado');
      }
      
      const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      
      if (!available) {
        throw new Error('Dispositivo sin autenticación biométrica');
      }
      
      // Crear credencial biométrica
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);
      
      const credential = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: {
            name: "Sistema Gimnasio",
            id: window.location.hostname
          },
          user: {
            id: new TextEncoder().encode(user.id),
            name: user.code,
            displayName: user.name
          },
          pubKeyCredParams: [
            { alg: -7, type: "public-key" },
            { alg: -257, type: "public-key" }
          ],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required"
          },
          timeout: 60000,
          attestation: "direct"
        }
      });
      
      if (credential) {
        // Guardar credencial
        await onUpdate(user.id, {
          accessMethods: {
            ...user.accessMethods,
            fingerprint: btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array((credential as any).rawId))))
          }
        });
        
        setMessage('✅ Biometría registrada exitosamente');
      }
      
    } catch (error: any) {
      if (error.name === 'NotAllowedError') {
        setMessage('❌ Registro cancelado por el usuario');
      } else {
        setMessage(`❌ Error: ${error.message || 'No se pudo registrar la biometría'}`);
      }
    } finally {
      setIsRegistering(false);
    }
  };

  const styles = {
    overlay: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    },
    modal: {
      backgroundColor: 'white',
      borderRadius: '12px',
      width: '90%',
      maxWidth: '600px',
      maxHeight: '90vh',
      overflow: 'auto'
    },
    header: {
      padding: '1.5rem',
      borderBottom: '1px solid #e5e7eb',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    },
    title: {
      fontSize: '1.5rem',
      fontWeight: 'bold',
      color: '#1e293b'
    },
    closeButton: {
      width: '32px',
      height: '32px',
      borderRadius: '50%',
      border: 'none',
      backgroundColor: '#f3f4f6',
      cursor: 'pointer',
      fontSize: '1.2rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    tabs: {
      display: 'flex',
      borderBottom: '1px solid #e5e7eb'
    },
    tab: {
      flex: 1,
      padding: '1rem',
      border: 'none',
      backgroundColor: 'transparent',
      cursor: 'pointer',
      fontSize: '0.875rem',
      fontWeight: '500',
      color: '#6b7280',
      borderBottom: '2px solid transparent',
      transition: 'all 0.2s'
    },
    activeTab: {
      color: '#3b82f6',
      borderBottomColor: '#3b82f6'
    },
    content: {
      padding: '2rem'
    },
    section: {
      textAlign: 'center' as const,
      minHeight: '300px',
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      justifyContent: 'center'
    },
    icon: {
      fontSize: '4rem',
      marginBottom: '1rem'
    },
    status: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.5rem',
      padding: '0.5rem 1rem',
      borderRadius: '9999px',
      fontSize: '0.875rem',
      fontWeight: '500',
      marginBottom: '1rem'
    },
    registered: {
      backgroundColor: '#dcfce7',
      color: '#166534'
    },
    notRegistered: {
      backgroundColor: '#fef3c7',
      color: '#92400e'
    },
    button: {
      padding: '0.75rem 2rem',
      border: 'none',
      borderRadius: '6px',
      fontSize: '1rem',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'all 0.2s'
    },
    primaryButton: {
      backgroundColor: '#3b82f6',
      color: 'white'
    },
    disabledButton: {
      backgroundColor: '#e5e7eb',
      color: '#9ca3af',
      cursor: 'not-allowed'
    },
    message: {
      marginTop: '1rem',
      padding: '1rem',
      borderRadius: '6px',
      fontSize: '0.875rem'
    },
    successMessage: {
      backgroundColor: '#dcfce7',
      color: '#166534'
    },
    errorMessage: {
      backgroundColor: '#fef2f2',
      color: '#991b1b'
    },
    infoMessage: {
      backgroundColor: '#dbeafe',
      color: '#1e40af'
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h2 style={styles.title}>
            🔐 Métodos de Acceso - {user.name}
          </h2>
          <button onClick={onClose} style={styles.closeButton}>
            ✕
          </button>
        </div>

        <div style={styles.tabs}>
          <button
            onClick={() => setActiveTab('qr')}
            style={{
              ...styles.tab,
              ...(activeTab === 'qr' ? styles.activeTab : {})
            }}
          >
            📱 Código QR
          </button>
          <button
            onClick={() => setActiveTab('face')}
            style={{
              ...styles.tab,
              ...(activeTab === 'face' ? styles.activeTab : {})
            }}
          >
            👤 Reconocimiento Facial
          </button>
          <button
            onClick={() => setActiveTab('fingerprint')}
            style={{
              ...styles.tab,
              ...(activeTab === 'fingerprint' ? styles.activeTab : {})
            }}
          >
            👆 Huella/Biometría
          </button>
        </div>

        <div style={styles.content}>
          {activeTab === 'qr' && (
            <div style={styles.section}>
              <div style={styles.icon}>📱</div>
              <div style={{
                ...styles.status,
                ...styles.registered
              }}>
                ✅ QR Activo
              </div>
              
              {/* Usar QRGenerator real en lugar del placeholder */}
              <QRGenerator 
                data={user.qrCode || `GYM-${user.code}-${user.name.split(' ')[0].toUpperCase()}`}
                size={200}
                user={{
                  name: user.name,
                  code: user.code,
                  plan: user.plan || 'standard'
                }}
              />
              
              <div style={{ 
                marginTop: '1rem',
                padding: '0.5rem 1rem',
                backgroundColor: '#f3f4f6',
                borderRadius: '6px',
                fontSize: '0.875rem',
                color: '#6b7280',
                textAlign: 'center'
              }}>
                <strong>Código de acceso:</strong> {user.code}
                <br />
                <span style={{ fontSize: '0.75rem' }}>
                  {user.qrCode || `GYM-${user.code}-${user.name.split(' ')[0].toUpperCase()}`}
                </span>
              </div>
            </div>
          )}

          {activeTab === 'face' && (
            <div style={styles.section}>
              <div style={styles.icon}>👤</div>
              <div style={{
                ...styles.status,
                ...(user.accessMethods?.facial ? styles.registered : styles.notRegistered)
              }}>
                {user.accessMethods?.facial ? '✅ Rostro Registrado' : '⚠️ Sin Registro Facial'}
              </div>
              
              {!user.accessMethods?.facial && !isRegistering && (
                <>
                  <p style={{ marginBottom: '1.5rem', color: '#6b7280' }}>
                    Registra tu rostro para acceso rápido
                  </p>
                  <button
                    onClick={registerFace}
                    style={{
                      ...styles.button,
                      ...styles.primaryButton
                    }}
                  >
                    📸 Registrar Rostro
                  </button>
                </>
              )}
              
              {isRegistering && activeTab === 'face' && (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem', animation: 'pulse 1s infinite' }}>
                    📸
                  </div>
                  <p>Capturando rostro...</p>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '0.5rem' }}>
                    Mira directamente a la cámara
                  </p>
                </div>
              )}
              
              {user.accessMethods?.facial && (
                <button
                  onClick={registerFace}
                  style={{
                    ...styles.button,
                    ...styles.primaryButton
                  }}
                >
                  🔄 Actualizar Registro Facial
                </button>
              )}
              
              {message && activeTab === 'face' && (
                <div style={{
                  ...styles.message,
                  ...(message.includes('✅') ? styles.successMessage : 
                     message.includes('❌') ? styles.errorMessage : styles.infoMessage)
                }}>
                  {message}
                </div>
              )}
            </div>
          )}

          {activeTab === 'fingerprint' && (
            <div style={styles.section}>
              <div style={styles.icon}>👆</div>
              <div style={{
                ...styles.status,
                ...(user.accessMethods?.fingerprint ? styles.registered : styles.notRegistered)
              }}>
                {user.accessMethods?.fingerprint ? '✅ Biometría Registrada' : '⚠️ Sin Registro Biométrico'}
              </div>
              
              {!user.accessMethods?.fingerprint && !isRegistering && (
                <>
                  <p style={{ marginBottom: '1.5rem', color: '#6b7280' }}>
                    Registra tu huella o Face ID para acceso seguro
                  </p>
                  <button
                    onClick={registerFingerprint}
                    style={{
                      ...styles.button,
                      ...styles.primaryButton
                    }}
                  >
                    🔐 Registrar Biometría
                  </button>
                </>
              )}
              
              {isRegistering && activeTab === 'fingerprint' && (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem', animation: 'pulse 1s infinite' }}>
                    👆
                  </div>
                  <p>Esperando autenticación biométrica...</p>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '0.5rem' }}>
                    Usa tu huella, Face ID o PIN del dispositivo
                  </p>
                </div>
              )}
              
              {user.accessMethods?.fingerprint && (
                <button
                  onClick={registerFingerprint}
                  style={{
                    ...styles.button,
                    ...styles.primaryButton
                  }}
                >
                  🔄 Actualizar Registro Biométrico
                </button>
              )}
              
              {message && activeTab === 'fingerprint' && (
                <div style={{
                  ...styles.message,
                  ...(message.includes('✅') ? styles.successMessage : 
                     message.includes('❌') ? styles.errorMessage : styles.infoMessage)
                }}>
                  {message}
                </div>
              )}
              
              <div style={{
                marginTop: '2rem',
                padding: '1rem',
                backgroundColor: '#f3f4f6',
                borderRadius: '6px',
                fontSize: '0.75rem',
                color: '#6b7280'
              }}>
                <strong>Requisitos:</strong>
                <ul style={{ marginTop: '0.5rem', marginLeft: '1.5rem' }}>
                  <li>Dispositivo con sensor biométrico</li>
                  <li>Android 7+ / iOS 14+</li>
                  <li>Navegador compatible (Chrome/Safari)</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
      
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

export default BiometricRegistration;