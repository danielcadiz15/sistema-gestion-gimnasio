import React, { useState, useEffect, useRef } from 'react';
import { User, FacialCapture } from '../types';
import firebaseService from '../services/firebase.service';

interface FacialCaptureModalProps {
  user: User;
  accessCode: string;
  onClose: () => void;
  onSuccess: (capturedImage?: string, accessCode?: string) => void;
}

const FacialCaptureModal: React.FC<FacialCaptureModalProps> = ({ 
  user, 
  accessCode, 
  onClose, 
  onSuccess 
}) => {
  const [isCapturing, setIsCapturing] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [message, setMessage] = useState('Preparando cámara...');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    initializeCamera();
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (countdown > 0 && isCapturing) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0 && isCapturing) {
      capturePhoto();
    }
  }, [countdown, isCapturing]);

  const initializeCamera = async () => {
    try {
      setMessage('Iniciando cámara...');
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        }
      });

      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        
        setMessage('Cámara lista. Captura automática en 3 segundos...');
        setIsCapturing(true);
      } else {
        throw new Error('Elemento de video no disponible');
      }
         } catch (error) {
       console.error('Error accediendo a la cámara:', error);
       setMessage('⚠️ No se pudo acceder a la cámara. Continuando sin captura...');
       
       // Mostrar mensaje de redirección
       setTimeout(() => {
         setMessage('🔄 Redirigiendo a la pantalla principal...');
       }, 1000);
       
       // Si no hay cámara, continuar sin captura después de mostrar el mensaje
       setTimeout(() => {
         onSuccess(undefined, accessCode);
       }, 2000);
     }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const capturePhoto = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    try {
      setMessage('Capturando imagen...');
      
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');

      if (!context) {
        throw new Error('No se pudo obtener el contexto del canvas');
      }

      // Configurar canvas
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Capturar frame
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Convertir a base64
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      setCapturedImage(imageData);

      try {
        // Intentar subir a Firebase Storage
        setMessage('Guardando captura...');
        const imageUrl = await uploadImageToFirebase(imageData);

        // Crear registro de captura
        const facialCapture: FacialCapture = {
          id: `capture_${Date.now()}`,
          userId: user.id,
          userName: user.name,
          userRole: user.role,
          imageUrl: imageUrl,
          timestamp: new Date().toISOString(),
          accessCode: accessCode,
          gymId: user.gymId
        };

        await firebaseService.createFacialCapture(facialCapture);
                 setMessage('✅ Captura guardada exitosamente');
       } catch (uploadError) {
         console.warn('Error subiendo imagen, continuando sin guardar:', uploadError);
         setMessage('⚠️ Imagen capturada pero no guardada. Continuando...');
       }
       
       // Mostrar mensaje de redirección
       setTimeout(() => {
         setMessage('🔄 Redirigiendo a la pantalla principal...');
       }, 800);
       
       // Continuar después de mostrar la captura (con o sin guardado)
       setTimeout(() => {
         stopCamera();
         onSuccess(imageData, accessCode);
       }, 1200); // Reducido a 1.2 segundos para mejor experiencia

         } catch (error) {
       console.error('Error capturando foto:', error);
       setMessage('❌ Error al capturar. Continuando sin captura...');
       
       // Mostrar mensaje de redirección
       setTimeout(() => {
         setMessage('🔄 Redirigiendo a la pantalla principal...');
       }, 800);
       
       // Continuar sin captura después de mostrar el error
       setTimeout(() => {
         stopCamera();
         onSuccess(undefined, accessCode);
       }, 1500); // Reducido para consistencia
     }
  };

  const uploadImageToFirebase = async (imageData: string): Promise<string> => {
    try {
      // Convertir base64 a blob
      const response = await fetch(imageData);
      const blob = await response.blob();
      
      // Crear nombre único para la imagen
      const fileName = `facial_captures/${user.gymId}/${user.id}_${Date.now()}.jpg`;
      
      // Subir a Firebase Storage
      const storageRef = firebaseService.getStorageRef();
      const imageRef = storageRef.child(fileName);
      await imageRef.put(blob);
      
      // Obtener URL de descarga
      const downloadURL = await imageRef.getDownloadURL();
      return downloadURL;
    } catch (error) {
      console.error('Error subiendo imagen:', error);
      throw error;
    }
  };

  const handleCancel = () => {
    stopCamera();
    onClose();
  };

  return (
    <div className="facial-capture-modal">
      <div className="modal-overlay">
        <div className="modal-content">
          <div className="modal-header">
            <h3>📸 Verificación de Identidad</h3>
            <p>Captura automática para {user.name} ({user.role})</p>
          </div>

          <div className="modal-body">
            {!capturedImage ? (
              <div className="camera-container">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="camera-video"
                />
                
                {isCapturing && countdown > 0 && (
                  <div className="countdown-overlay">
                    <div className="countdown-number">{countdown}</div>
                    <p>Preparando captura...</p>
                  </div>
                )}
                
                <canvas
                  ref={canvasRef}
                  style={{ display: 'none' }}
                />
              </div>
            ) : (
              <div className="captured-image-container">
                <img 
                  src={capturedImage} 
                  alt="Captura facial" 
                  className="captured-image"
                />
                <p>✅ Imagen capturada y guardada</p>
              </div>
            )}

            <div className="message-container">
              <p className="message">{message}</p>
              {message.includes('Redirigiendo') && (
                <div className="redirect-indicator">
                  <div className="spinner"></div>
                  <p>Cerrando modal...</p>
                </div>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button 
              onClick={handleCancel}
              className="btn btn-secondary"
              disabled={isCapturing}
            >
              Cancelar
            </button>
                         <button 
               onClick={() => {
                 stopCamera();
                 onSuccess(undefined, accessCode);
               }}
               className="btn btn-primary"
               style={{ marginLeft: '10px' }}
             >
               Continuar Sin Captura
             </button>
          </div>
        </div>
      </div>

      <style>{`
        .facial-capture-modal {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 2000;
        }

        .modal-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .modal-content {
          background: white;
          border-radius: 12px;
          max-width: 600px;
          width: 100%;
          max-height: 90vh;
          overflow: hidden;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
        }

        .modal-header {
          padding: 20px;
          border-bottom: 1px solid #e5e7eb;
          text-align: center;
        }

        .modal-header h3 {
          margin: 0 0 8px 0;
          color: #1f2937;
          font-size: 1.5rem;
        }

        .modal-header p {
          margin: 0;
          color: #6b7280;
          font-size: 0.9rem;
        }

        .modal-body {
          padding: 20px;
        }

        .camera-container {
          position: relative;
          width: 100%;
          max-width: 500px;
          margin: 0 auto;
          border-radius: 8px;
          overflow: hidden;
          background: #000;
        }

        .camera-video {
          width: 100%;
          height: auto;
          display: block;
        }

        .countdown-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.7);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .countdown-number {
          font-size: 4rem;
          font-weight: bold;
          color: #3b82f6;
          margin-bottom: 10px;
        }

        .captured-image-container {
          text-align: center;
        }

        .captured-image {
          max-width: 100%;
          height: auto;
          border-radius: 8px;
          margin-bottom: 15px;
        }

        .message-container {
          margin-top: 20px;
          text-align: center;
        }

        .message {
          color: #6b7280;
          font-size: 0.9rem;
          margin: 0;
        }

        .modal-footer {
          padding: 20px;
          border-top: 1px solid #e5e7eb;
          text-align: center;
        }

        .btn {
          padding: 10px 20px;
          border: none;
          border-radius: 6px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-secondary {
          background: #6b7280;
          color: white;
        }

        .btn-secondary:hover:not(:disabled) {
          background: #4b5563;
        }

        .btn-secondary:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .btn-primary {
          background: #3b82f6;
          color: white;
        }

        .btn-primary:hover {
          background: #2563eb;
        }

        .redirect-indicator {
          margin-top: 15px;
          text-align: center;
        }

        .spinner {
          width: 20px;
          height: 20px;
          border: 2px solid #f3f3f3;
          border-top: 2px solid #3b82f6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 10px auto;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default FacialCaptureModal; 