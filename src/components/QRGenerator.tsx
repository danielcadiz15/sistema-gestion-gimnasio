// QRGenerator.tsx - Versión sin librerías externas
import React, { useState, useEffect } from 'react';

interface QRGeneratorProps {
  data: string;
  size?: number;
  user?: {
    name: string;
    code: string;
    plan?: string;
  };
}

const QRGenerator: React.FC<QRGeneratorProps> = ({ data, size = 256, user }) => {
  const [qrImageUrl, setQrImageUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    generateQR();
  }, [data, size]);

  const generateQR = () => {
    setLoading(true);
    setError('');
    
    // Usar API pública de QR Server (gratuita, sin límites)
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(data)}&margin=10`;
    
    // Verificar que la imagen se cargue correctamente
    const img = new Image();
    img.onload = () => {
      setQrImageUrl(qrApiUrl);
      setLoading(false);
    };
    img.onerror = () => {
      setError('Error al generar el código QR');
      setLoading(false);
    };
    img.src = qrApiUrl;
  };

  const downloadQR = () => {
    if (!qrImageUrl) return;
    
    // Crear un canvas para descargar la imagen con información adicional
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Configurar tamaño del canvas (más grande para incluir texto)
    const padding = 40;
    const textHeight = 120;
    canvas.width = size + (padding * 2);
    canvas.height = size + (padding * 2) + textHeight;
    
    // Fondo blanco
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Cargar y dibujar el QR
    const img = new Image();
    img.crossOrigin = 'anonymous'; // Para evitar problemas CORS
    img.onload = () => {
      // Dibujar QR
      ctx.drawImage(img, padding, padding, size, size);
      
      // Agregar texto
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 24px Arial';
      ctx.textAlign = 'center';
      
      // Título
      ctx.fillText('GIMNASIO ZEUS', canvas.width / 2, size + padding + 40);
      
      // Nombre del usuario
      if (user?.name) {
        ctx.font = '20px Arial';
        ctx.fillText(user.name, canvas.width / 2, size + padding + 70);
      }
      
      // Código
      if (user?.code) {
        ctx.font = 'bold 32px monospace';
        ctx.fillStyle = '#3b82f6';
        ctx.fillText(user.code, canvas.width / 2, size + padding + 110);
      }
      
      // Descargar
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.download = `QR_${user?.code || 'codigo'}_${Date.now()}.png`;
          link.href = url;
          link.click();
          URL.revokeObjectURL(url);
        }
      });
    };
    img.src = qrImageUrl;
  };

  const printQR = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR - ${user?.name || 'Usuario'}</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
              font-family: Arial, sans-serif;
              background: white;
            }
            .qr-container {
              text-align: center;
              padding: 40px;
              border: 3px solid #1f2937;
              border-radius: 20px;
              background: white;
            }
            .gym-logo {
              font-size: 48px;
              margin-bottom: 20px;
            }
            .gym-name {
              font-size: 36px;
              font-weight: bold;
              color: #1f2937;
              margin-bottom: 30px;
              letter-spacing: 2px;
            }
            .user-info {
              margin: 30px 0;
              padding: 20px;
              background: #f3f4f6;
              border-radius: 10px;
            }
            .user-name {
              font-size: 28px;
              font-weight: bold;
              color: #1f2937;
              margin-bottom: 10px;
            }
            .user-plan {
              font-size: 20px;
              color: #6b7280;
              margin-bottom: 20px;
            }
            .qr-code {
              margin: 30px 0;
              padding: 20px;
              background: white;
              border: 2px solid #e5e7eb;
              border-radius: 10px;
              display: inline-block;
            }
            .access-code {
              font-size: 64px;
              font-weight: bold;
              font-family: monospace;
              color: #3b82f6;
              letter-spacing: 15px;
              margin: 30px 0;
              padding: 20px;
              border: 3px solid #3b82f6;
              border-radius: 10px;
              display: inline-block;
            }
            .instructions {
              font-size: 18px;
              color: #6b7280;
              margin-top: 30px;
              line-height: 1.5;
            }
            .footer {
              margin-top: 40px;
              padding-top: 20px;
              border-top: 2px solid #e5e7eb;
              font-size: 14px;
              color: #9ca3af;
            }
            @media print {
              body { 
                margin: 0;
                padding: 20px;
              }
              .qr-container {
                border: 2px solid #000;
                page-break-inside: avoid;
              }
            }
          </style>
        </head>
        <body>
          <div class="qr-container">
            <div class="gym-logo">🏋️</div>
            <div class="gym-name">GIMNASIO ZEUS</div>
            
            <div class="user-info">
              <div class="user-name">${user?.name || 'Usuario'}</div>
              <div class="user-plan">
                Plan: ${user?.plan === 'monthly' ? 'MENSUAL' : user?.plan === 'coupons' ? 'CUPONES' : 'ESTÁNDAR'}
              </div>
            </div>
            
            <div class="qr-code">
              <img src="${qrImageUrl}" width="${size}" height="${size}" alt="Código QR" />
            </div>
            
            <div class="access-code">${user?.code || 'N/A'}</div>
            
            <div class="instructions">
              <strong>INSTRUCCIONES DE USO:</strong><br>
              1. Presenta este código QR en recepción<br>
              2. O ingresa el código numérico en el teclado<br>
              3. Mantén este código en un lugar seguro
            </div>
            
            <div class="footer">
              Generado el ${new Date().toLocaleDateString('es-AR')} a las ${new Date().toLocaleTimeString('es-AR')}<br>
              Este código es personal e intransferible
            </div>
          </div>
          <script>
            window.onload = () => {
              window.print();
              window.onafterprint = () => window.close();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const shareQR = async () => {
    if (!navigator.share) {
      alert('Tu navegador no soporta la función de compartir');
      return;
    }

    try {
      // Descargar la imagen primero
      const response = await fetch(qrImageUrl);
      const blob = await response.blob();
      const file = new File([blob], `QR_${user?.code || 'gimnasio'}.png`, { type: 'image/png' });

      await navigator.share({
        title: `Código de acceso: ${user?.code || 'N/A'}`,
        text: `Mi código de acceso al Gimnasio Zeus es: ${user?.code || 'N/A'}`,
        files: [file]
      });
    } catch (error) {
      console.error('Error al compartir:', error);
      // Fallback: compartir solo texto
      try {
        await navigator.share({
          title: 'Mi código del gimnasio',
          text: `Mi código de acceso al Gimnasio Zeus es: ${user?.code || 'N/A'}\n${data}`
        });
      } catch (err) {
        alert('No se pudo compartir el código');
      }
    }
  };

  const copyCode = () => {
    if (user?.code) {
      navigator.clipboard.writeText(user.code).then(() => {
        alert(`Código ${user.code} copiado al portapapeles`);
      }).catch(() => {
        alert('No se pudo copiar el código');
      });
    }
  };

  const styles = {
    container: {
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      gap: '1rem',
      padding: '1rem'
    },
    qrWrapper: {
      backgroundColor: 'white',
      padding: '2rem',
      borderRadius: '12px',
      boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
      border: '1px solid #e5e7eb',
      textAlign: 'center' as const
    },
    qrImage: {
      display: 'block',
      borderRadius: '8px',
      border: '2px solid #f3f4f6'
    },
    info: {
      textAlign: 'center' as const,
      marginTop: '1.5rem'
    },
    code: {
      fontSize: '2rem',
      fontWeight: 'bold',
      fontFamily: 'monospace',
      color: '#1f2937',
      marginTop: '1rem',
      letterSpacing: '0.3em',
      backgroundColor: '#f3f4f6',
      padding: '0.75rem 1.5rem',
      borderRadius: '8px',
      display: 'inline-block',
      border: '2px solid #3b82f6',
      cursor: 'pointer',
      transition: 'all 0.2s'
    },
    userName: {
      fontSize: '1.2rem',
      color: '#374151',
      marginTop: '0.5rem',
      fontWeight: '600'
    },
    userPlan: {
      fontSize: '0.9rem',
      color: '#6b7280',
      marginTop: '0.25rem'
    },
    actions: {
      display: 'flex',
      gap: '0.5rem',
      flexWrap: 'wrap' as const,
      justifyContent: 'center' as const,
      marginTop: '1rem'
    },
    button: {
      padding: '0.75rem 1.25rem',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: '0.9rem',
      fontWeight: '600',
      transition: 'all 0.2s',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    },
    primaryButton: {
      backgroundColor: '#3b82f6',
      color: 'white'
    },
    secondaryButton: {
      backgroundColor: '#6b7280',
      color: 'white'
    },
    successButton: {
      backgroundColor: '#10b981',
      color: 'white'
    },
    loadingContainer: {
      padding: '3rem',
      textAlign: 'center' as const
    },
    errorContainer: {
      padding: '2rem',
      textAlign: 'center' as const,
      color: '#dc2626'
    },
    spinner: {
      display: 'inline-block',
      width: '40px',
      height: '40px',
      border: '4px solid #f3f4f6',
      borderTop: '4px solid #3b82f6',
      borderRadius: '50%',
      animation: 'spin 1s linear infinite'
    }
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingContainer}>
          <div style={styles.spinner}></div>
          <p style={{ marginTop: '1rem', color: '#6b7280' }}>Generando código QR...</p>
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.errorContainer}>
          <p>{error}</p>
          <button 
            onClick={generateQR}
            style={{ ...styles.button, ...styles.primaryButton, marginTop: '1rem' }}
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.qrWrapper}>
        <img 
          src={qrImageUrl} 
          alt="Código QR"
          width={size}
          height={size}
          style={styles.qrImage}
        />
        
        {user && (
          <div style={styles.info}>
            <div 
              style={styles.code}
              onClick={copyCode}
              title="Click para copiar"
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#e5e7eb';
                e.currentTarget.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#f3f4f6';
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              {user.code}
            </div>
            <div style={styles.userName}>
              {user.name}
            </div>
            <div style={styles.userPlan}>
              {user.plan === 'monthly' ? '📅 Plan Mensual' : 
               user.plan === 'coupons' ? '🎫 Plan por Cupones' : '📋 Plan Estándar'}
            </div>
          </div>
        )}
      </div>

      <div style={styles.actions}>
        <button
          onClick={downloadQR}
          style={{ ...styles.button, ...styles.primaryButton }}
          onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
          onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
        >
          <span>⬇</span> Descargar
        </button>
        
        <button
          onClick={printQR}
          style={{ ...styles.button, ...styles.secondaryButton }}
          onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
          onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
        >
          <span>🖨</span> Imprimir
        </button>
        
        {(typeof navigator !== 'undefined' && 'share' in navigator) && (
          <button
            onClick={shareQR}
            style={{ ...styles.button, ...styles.successButton }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
          >
            <span>📤</span> Compartir
          </button>
        )}
        
        {user?.code && (
          <button
            onClick={copyCode}
            style={{ 
              ...styles.button, 
              backgroundColor: '#8b5cf6',
              color: 'white'
            }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
          >
            <span>📋</span> Copiar código
          </button>
        )}
      </div>

      <div style={{
        marginTop: '1rem',
        padding: '1rem',
        backgroundColor: '#f3f4f6',
        borderRadius: '8px',
        fontSize: '0.8rem',
        color: '#6b7280',
        textAlign: 'center' as const,
        maxWidth: '400px'
      }}>
        💡 <strong>Tip:</strong> Guarda este QR en tu teléfono para acceso rápido. 
        También puedes usar el código numérico <strong>{user?.code}</strong> en el teclado del gimnasio.
      </div>
    </div>
  );
};

export default QRGenerator;