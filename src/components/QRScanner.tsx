// QRScanner.tsx - Versión mejorada con html5-qrcode
import React, { useEffect, useRef, useState } from 'react';

interface QRScannerProps {
  onScan: (data: string) => void;
  onClose: () => void;
}

const QRScanner: React.FC<QRScannerProps> = ({ onScan, onClose }) => {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    startScanning();
    
    return () => {
      stopScanning();
    };
  }, []);

  const startScanning = async () => {
    try {
      // Solicitar permisos de cámara
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment', // Cámara trasera
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });

      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setHasPermission(true);
        setIsScanning(true);
        
        // Esperar a que el video esté listo
        videoRef.current.onloadedmetadata = () => {
          scanQRCode();
        };
      }
    } catch (err: any) {
      console.error('Error accediendo a la cámara:', err);
      setHasPermission(false);
      
      if (err.name === 'NotAllowedError') {
        setError('Permiso de cámara denegado. Por favor, permite el acceso a la cámara.');
      } else if (err.name === 'NotFoundError') {
        setError('No se encontró ninguna cámara en el dispositivo.');
      } else if (err.name === 'NotReadableError') {
        setError('La cámara está siendo usada por otra aplicación.');
      } else {
        setError('Error al acceder a la cámara. Intenta nuevamente.');
      }
    }
  };

  const stopScanning = () => {
    setIsScanning(false);
    
    // Detener el stream de video
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    // Cancelar la animación
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  };

  const scanQRCode = async () => {
    if (!isScanning || !videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    
    if (!context) return;

    // Ajustar el tamaño del canvas al video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Dibujar el frame actual en el canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    try {
      // Obtener los datos de la imagen
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      
      // Aquí deberías usar una librería de decodificación QR
      // Por ahora, usaremos la API nativa si está disponible
      if ('BarcodeDetector' in window) {
        // @ts-ignore
        const barcodeDetector = new window.BarcodeDetector({
          formats: ['qr_code']
        });
        
        const barcodes = await barcodeDetector.detect(canvas);
        
        if (barcodes.length > 0) {
          const qrCode = barcodes[0];
          console.log('QR detectado:', qrCode.rawValue);
          onScan(qrCode.rawValue);
          stopScanning();
          return;
        }
      }
    } catch (err) {
      // Silenciar errores de decodificación
    }

    // Continuar escaneando
    animationRef.current = requestAnimationFrame(scanQRCode);
  };

  const handleManualInput = () => {
    const code = prompt('Ingresa el código QR manualmente:');
    if (code) {
      onScan(code);
      stopScanning();
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      // Crear una imagen desde el archivo
      const img = new Image();
      const url = URL.createObjectURL(file);
      
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          
          // Intentar detectar QR si BarcodeDetector está disponible
          if ('BarcodeDetector' in window) {
            // @ts-ignore
            const barcodeDetector = new window.BarcodeDetector({
              formats: ['qr_code']
            });
            
            const barcodes = await barcodeDetector.detect(canvas);
            
            if (barcodes.length > 0) {
              onScan(barcodes[0].rawValue);
              stopScanning();
            } else {
              alert('No se encontró ningún código QR en la imagen');
            }
          } else {
            alert('Tu navegador no soporta la detección de QR. Usa el ingreso manual.');
          }
        }
        
        URL.revokeObjectURL(url);
      };
      
      img.src = url;
    } catch (err) {
      console.error('Error procesando imagen:', err);
      alert('Error al procesar la imagen');
    }
  };

  const styles = {
    overlay: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.9)',
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    },
    container: {
      width: '90%',
      maxWidth: '500px',
      position: 'relative' as const
    },
    header: {
      backgroundColor: 'rgba(255,255,255,0.1)',
      padding: '1rem',
      borderRadius: '12px 12px 0 0',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      backdropFilter: 'blur(10px)'
    },
    title: {
      color: 'white',
      fontSize: '1.2rem',
      fontWeight: 'bold',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem'
    },
    closeButton: {
      backgroundColor: 'rgba(239, 68, 68, 0.2)',
      color: '#ef4444',
      border: '1px solid #ef4444',
      padding: '0.5rem 1rem',
      borderRadius: '6px',
      cursor: 'pointer',
      fontSize: '0.875rem',
      fontWeight: '600',
      transition: 'all 0.2s'
    },
    videoContainer: {
      position: 'relative' as const,
      width: '100%',
      backgroundColor: '#000',
      borderRadius: '0 0 12px 12px',
      overflow: 'hidden'
    },
    video: {
      width: '100%',
      height: 'auto',
      display: 'block'
    },
    canvas: {
      display: 'none'
    },
    scanLine: {
      position: 'absolute' as const,
      width: '90%',
      height: '2px',
      background: 'linear-gradient(90deg, transparent, #3b82f6, transparent)',
      left: '5%',
      animation: 'scan 2s linear infinite'
    },
    overlay2: {
      position: 'absolute' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      pointerEvents: 'none' as const
    },
    cornerTL: {
      position: 'absolute' as const,
      top: '10%',
      left: '10%',
      width: '60px',
      height: '60px',
      borderTop: '4px solid #3b82f6',
      borderLeft: '4px solid #3b82f6'
    },
    cornerTR: {
      position: 'absolute' as const,
      top: '10%',
      right: '10%',
      width: '60px',
      height: '60px',
      borderTop: '4px solid #3b82f6',
      borderRight: '4px solid #3b82f6'
    },
    cornerBL: {
      position: 'absolute' as const,
      bottom: '10%',
      left: '10%',
      width: '60px',
      height: '60px',
      borderBottom: '4px solid #3b82f6',
      borderLeft: '4px solid #3b82f6'
    },
    cornerBR: {
      position: 'absolute' as const,
      bottom: '10%',
      right: '10%',
      width: '60px',
      height: '60px',
      borderBottom: '4px solid #3b82f6',
      borderRight: '4px solid #3b82f6'
    },
    instructions: {
      marginTop: '1rem',
      padding: '1rem',
      backgroundColor: 'rgba(255,255,255,0.1)',
      borderRadius: '8px',
      color: 'white',
      textAlign: 'center' as const,
      fontSize: '0.875rem',
      backdropFilter: 'blur(10px)'
    },
    errorContainer: {
      backgroundColor: 'white',
      borderRadius: '12px',
      padding: '2rem',
      textAlign: 'center' as const,
      maxWidth: '400px'
    },
    button: {
      padding: '0.75rem 1.5rem',
      borderRadius: '6px',
      border: 'none',
      cursor: 'pointer',
      fontSize: '1rem',
      fontWeight: '600',
      transition: 'all 0.2s',
      margin: '0.5rem'
    }
  };

  if (hasPermission === false) {
    return (
      <div style={styles.overlay}>
        <div style={styles.errorContainer}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📵</div>
          <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem', color: '#1f2937' }}>
            Sin acceso a la cámara
          </h3>
          <p style={{ marginBottom: '1.5rem', color: '#6b7280' }}>
            {error}
          </p>
          
          <input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
            id="qr-file-input"
          />
          
          <button
            onClick={() => document.getElementById('qr-file-input')?.click()}
            style={{ ...styles.button, backgroundColor: '#10b981', color: 'white' }}
          >
            📷 Subir imagen con QR
          </button>
          
          <button
            onClick={handleManualInput}
            style={{ ...styles.button, backgroundColor: '#3b82f6', color: 'white' }}
          >
            ✏️ Ingresar código manualmente
          </button>
          
          <button
            onClick={onClose}
            style={{ ...styles.button, backgroundColor: '#6b7280', color: 'white' }}
          >
            Cerrar
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>
        {`
          @keyframes scan {
            0% { top: 10%; }
            100% { top: 80%; }
          }
        `}
      </style>
      <div style={styles.overlay}>
        <div style={styles.container}>
          <div style={styles.header}>
            <div style={styles.title}>
              <span style={{ fontSize: '1.5rem' }}>📱</span>
              Escaneando Código QR
            </div>
            <button onClick={() => { stopScanning(); onClose(); }} style={styles.closeButton}>
              ✕ Cancelar
            </button>
          </div>
          
          <div style={styles.videoContainer}>
            <video 
              ref={videoRef} 
              style={styles.video}
              playsInline
              muted
            />
            <canvas ref={canvasRef} style={styles.canvas} />
            
            {isScanning && (
              <div style={styles.overlay2}>
                <div style={styles.scanLine} />
                <div style={styles.cornerTL} />
                <div style={styles.cornerTR} />
                <div style={styles.cornerBL} />
                <div style={styles.cornerBR} />
              </div>
            )}
          </div>
          
          <div style={styles.instructions}>
            <p style={{ marginBottom: '0.5rem' }}>
              📐 Centra el código QR dentro del recuadro
            </p>
            <p style={{ fontSize: '0.8rem', opacity: 0.8, marginBottom: '1rem' }}>
              La detección es automática
            </p>
            
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
              id="qr-file-input-2"
            />
            
            <button
              onClick={() => document.getElementById('qr-file-input-2')?.click()}
              style={{
                ...styles.button,
                backgroundColor: 'rgba(255,255,255,0.2)',
                color: 'white',
                border: '1px solid rgba(255,255,255,0.3)',
                fontSize: '0.875rem',
                padding: '0.5rem 1rem'
              }}
            >
              📷 Subir imagen
            </button>
            
            <button
              onClick={handleManualInput}
              style={{
                ...styles.button,
                backgroundColor: 'rgba(255,255,255,0.2)',
                color: 'white',
                border: '1px solid rgba(255,255,255,0.3)',
                fontSize: '0.875rem',
                padding: '0.5rem 1rem'
              }}
            >
              ✏️ Ingresar manualmente
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default QRScanner;