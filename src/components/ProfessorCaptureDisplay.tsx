import React, { useState, useEffect } from 'react';
import { FacialCapture } from '../types';
import firebaseService from '../services/firebase.service';

interface ProfessorCaptureDisplayProps {
  userId: string;
}

const ProfessorCaptureDisplay: React.FC<ProfessorCaptureDisplayProps> = ({ userId }) => {
  const [capture, setCapture] = useState<FacialCapture | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showModal, setShowModal] = useState<boolean>(false);

  useEffect(() => {
    const loadCapture = async () => {
      try {
        setIsLoading(true);
        
        // Obtener la captura facial más reciente del profesor
        const captures = await firebaseService.getFacialCaptures();
        const userCaptures = captures.filter(cap => cap.userId === userId);
        
        if (userCaptures.length > 0) {
          // Ordenar por fecha y tomar la más reciente
          const latestCapture = userCaptures.sort((a, b) => 
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          )[0];
          setCapture(latestCapture);
        }
      } catch (error) {
        console.error('Error cargando captura facial:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadCapture();
  }, [userId]);

  if (isLoading) {
    return (
      <span style={{
        padding: '0.25rem 0.5rem',
        borderRadius: '6px',
        fontSize: '0.75rem',
        backgroundColor: '#f3f4f6',
        color: '#6b7280'
      }}>
        Cargando...
      </span>
    );
  }

  if (!capture) {
    return (
      <span style={{
        padding: '0.25rem 0.5rem',
        borderRadius: '6px',
        fontSize: '0.75rem',
        backgroundColor: '#fef2f2',
        color: '#dc2626'
      }}>
        Sin captura
      </span>
    );
  }

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        style={{
          padding: '0.25rem 0.5rem',
          borderRadius: '6px',
          fontSize: '0.75rem',
          backgroundColor: '#dbeafe',
          color: '#1d4ed8',
          border: 'none',
          cursor: 'pointer',
          fontWeight: '600'
        }}
      >
        📷 Ver
      </button>

      {/* Modal para mostrar la imagen */}
      {showModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 10000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '1rem',
            maxWidth: '90vw',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem'
            }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem' }}>
                📷 Captura de {capture.userName}
              </h3>
              <button
                onClick={() => setShowModal(false)}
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
            
            <div style={{ textAlign: 'center' }}>
              <img
                src={capture.imageUrl}
                alt={`Captura de ${capture.userName}`}
                style={{
                  maxWidth: '100%',
                  maxHeight: '70vh',
                  borderRadius: '8px',
                  border: '2px solid #e5e7eb'
                }}
              />
              <p style={{ marginTop: '1rem', color: '#6b7280' }}>
                Capturado el: {new Date(capture.timestamp).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProfessorCaptureDisplay;


