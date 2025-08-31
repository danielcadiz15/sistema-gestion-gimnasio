import React, { useState } from 'react';
import { Attendance, User } from '../types';

interface ProfessorVerificationTableProps {
  attendance: Attendance[];
  users: User[];
  onClose: () => void;
}

const ProfessorVerificationTable: React.FC<ProfessorVerificationTableProps> = ({
  attendance,
  users,
  onClose
}) => {
  const [selectedAttendance, setSelectedAttendance] = useState<Attendance | null>(null);
  const [showImageModal, setShowImageModal] = useState(false);

  // Función para verificar la correspondencia entre código e imagen
  const verifyCodeImageCorrespondence = (att: Attendance): boolean => {
    if (!att.accessCodeUsed || !att.facialCaptureIn) {
      return false;
    }
    
    // Verificar que el código usado coincida con el código del usuario
    const user = users.find(u => u.id === att.userId);
    if (!user || user.code !== att.accessCodeUsed) {
      return false;
    }
    
    // Verificar que la imagen fue capturada en el momento del check-in
    const checkInTime = new Date(att.checkIn);
    const verificationTime = new Date(att.verificationData?.timestamp || att.createdAt);
    const timeDifference = Math.abs(checkInTime.getTime() - verificationTime.getTime());
    
    // La diferencia debe ser menor a 5 minutos
    return timeDifference < 5 * 60 * 1000;
  };

  // Función para obtener el nombre del usuario
  const getUserName = (userId: string): string => {
    const user = users.find(u => u.id === userId);
    return user ? user.name : 'Usuario no encontrado';
  };

  // Función para obtener el código del usuario
  const getUserCode = (userId: string): string => {
    const user = users.find(u => u.id === userId);
    return user ? user.code : 'N/A';
  };

  // Función para formatear la fecha
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <h4 style={{ fontSize: '1.125rem', fontWeight: 'bold', marginBottom: '0.5rem', color: '#374151' }}>
          Registros de Verificación ({attendance.length})
        </h4>
        <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
          Esta tabla muestra la correspondencia entre los códigos ingresados y las imágenes capturadas de los profesores.
        </p>
      </div>

      {attendance.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
          <p>No hay registros de verificación de profesores disponibles.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>
                  Profesor
                </th>
                <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>
                  Código Usado
                </th>
                <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>
                  Código Real
                </th>
                <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>
                  Fecha/Hora
                </th>
                <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>
                  Imagen
                </th>
                <th style={{ padding: '0.75rem', textAlign: 'left', backgroundColor: '#f8fafc', fontWeight: '600' }}>
                  Estado
                </th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((att) => {
                const isVerified = verifyCodeImageCorrespondence(att);
                const userCode = getUserCode(att.userId);
                const codeMatches = att.accessCodeUsed === userCode;
                
                return (
                  <tr key={att.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.75rem', fontWeight: '500' }}>
                      {getUserName(att.userId)}
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{ 
                        fontFamily: 'monospace', 
                        backgroundColor: codeMatches ? '#dcfce7' : '#fef3c7',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.875rem'
                      }}>
                        {att.accessCodeUsed}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{ 
                        fontFamily: 'monospace', 
                        backgroundColor: '#f3f4f6',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.875rem'
                      }}>
                        {userCode}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem', fontSize: '0.875rem' }}>
                      {formatDate(att.checkIn)}
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <button
                        onClick={() => {
                          setSelectedAttendance(att);
                          setShowImageModal(true);
                        }}
                        style={{
                          background: '#3b82f6',
                          color: 'white',
                          border: 'none',
                          padding: '0.5rem 1rem',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '0.875rem'
                        }}
                      >
                        👁️ Ver Imagen
                      </button>
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{
                        backgroundColor: isVerified ? '#dcfce7' : '#fef3c7',
                        color: isVerified ? '#166534' : '#92400e',
                        padding: '0.25rem 0.75rem',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: '600'
                      }}>
                        {isVerified ? '✅ Verificado' : '⚠️ Pendiente'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal para mostrar la imagen */}
      {showImageModal && selectedAttendance && (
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
          zIndex: 2000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem',
              borderBottom: '1px solid #e5e7eb',
              paddingBottom: '1rem'
            }}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: 0 }}>
                📸 Imagen de Verificación
              </h3>
              <button
                onClick={() => setShowImageModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#6b7280',
                  padding: '0.5rem'
                }}
              >
                ✕
              </button>
            </div>
            
            <div style={{ textAlign: 'center' }}>
              <h4 style={{ marginBottom: '1rem', color: '#374151' }}>
                {getUserName(selectedAttendance.userId)}
              </h4>
              
              <div style={{ marginBottom: '1rem' }}>
                <p style={{ margin: '0.5rem 0', fontSize: '0.875rem', color: '#6b7280' }}>
                  <strong>Código ingresado:</strong> {selectedAttendance.accessCodeUsed}
                </p>
                <p style={{ margin: '0.5rem 0', fontSize: '0.875rem', color: '#6b7280' }}>
                  <strong>Código real:</strong> {getUserCode(selectedAttendance.userId)}
                </p>
                <p style={{ margin: '0.5rem 0', fontSize: '0.875rem', color: '#6b7280' }}>
                  <strong>Fecha:</strong> {formatDate(selectedAttendance.checkIn)}
                </p>
              </div>
              
              {selectedAttendance.facialCaptureIn && (
                <img
                  src={selectedAttendance.facialCaptureIn}
                  alt="Captura facial del profesor"
                  style={{
                    maxWidth: '100%',
                    height: 'auto',
                    borderRadius: '8px',
                    border: '2px solid #e5e7eb'
                  }}
                />
              )}
              
              <div style={{ marginTop: '1rem' }}>
                <span style={{
                  backgroundColor: verifyCodeImageCorrespondence(selectedAttendance) ? '#dcfce7' : '#fef3c7',
                  color: verifyCodeImageCorrespondence(selectedAttendance) ? '#166534' : '#92400e',
                  padding: '0.5rem 1rem',
                  borderRadius: '9999px',
                  fontSize: '0.875rem',
                  fontWeight: '600'
                }}>
                  {verifyCodeImageCorrespondence(selectedAttendance) 
                    ? '✅ Verificación Exitosa' 
                    : '⚠️ Verificación Pendiente'
                  }
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfessorVerificationTable; 