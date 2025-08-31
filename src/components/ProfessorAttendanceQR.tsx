import React, { useState, useEffect } from 'react';
import { User, ProfessorAttendance } from '../types';
import firebaseService from '../services/firebase.service';
import QRCode from 'qrcode';

interface ProfessorAttendanceQRProps {
  professor: User;
  onClose: () => void;
}

const ProfessorAttendanceQR: React.FC<ProfessorAttendanceQRProps> = ({ 
  professor, 
  onClose 
}) => {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [attendanceStatus, setAttendanceStatus] = useState<'checkin' | 'checkout' | null>(null);
  const [currentAttendance, setCurrentAttendance] = useState<ProfessorAttendance | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    generateQRCode();
    checkCurrentAttendance();
  }, [professor]);

  const generateQRCode = async () => {
    try {
      const qrData = JSON.stringify({
        type: 'professor_attendance',
        professorId: professor.id,
        professorName: professor.name,
        timestamp: new Date().toISOString(),
        gymId: professor.gymId
      });

      const qrUrl = await QRCode.toDataURL(qrData, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });

      setQrCodeUrl(qrUrl);
    } catch (error) {
      console.error('Error generando QR:', error);
    }
  };

  const checkCurrentAttendance = async () => {
    try {
      const attendance = await firebaseService.getProfessorAttendance();
      const todayAttendance = attendance.find(att => 
        att.professorId === professor.id && 
        !att.checkOut &&
        new Date(att.checkIn).toDateString() === new Date().toDateString()
      );

      if (todayAttendance) {
        setCurrentAttendance(todayAttendance);
        setAttendanceStatus('checkout');
      } else {
        setAttendanceStatus('checkin');
      }
    } catch (error) {
      console.error('Error verificando asistencia:', error);
    }
  };

  const handleCheckIn = async () => {
    try {
      setIsLoading(true);
      
      const attendance: ProfessorAttendance = {
        id: `prof_att_${Date.now()}`,
        professorId: professor.id,
        professorName: professor.name,
        checkIn: new Date().toISOString(),
        hourlyRate: professor.hourlyRate || 0,
        commissionType: professor.commissionType || 'percentage',
        commissionValue: professor.commissionValue || 0,
        gymId: professor.gymId
      };

      await firebaseService.createProfessorAttendance(attendance);
      
      setCurrentAttendance(attendance);
      setAttendanceStatus('checkout');
      
      await firebaseService.createNotification(
        `${professor.name} marcó entrada`,
        'info'
      );

    } catch (error) {
      console.error('Error en check-in:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (!currentAttendance) return;

    try {
      setIsLoading(true);
      
      const checkOutTime = new Date();
      const checkInTime = new Date(currentAttendance.checkIn);
      const duration = Math.round((checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60)); // minutos
      
      const totalEarnings = (duration / 60) * (currentAttendance.hourlyRate || 0);

      await firebaseService.updateProfessorAttendance(currentAttendance.id, {
        checkOut: checkOutTime.toISOString(),
        duration: duration,
        totalEarnings: totalEarnings
      });

      setCurrentAttendance(null);
      setAttendanceStatus('checkin');
      
      await firebaseService.createNotification(
        `${professor.name} marcó salida - ${duration} minutos trabajados`,
        'info'
      );

    } catch (error) {
      console.error('Error en check-out:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const printQR = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Código QR - ${professor.name}</title>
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
            .professor-info {
              margin: 30px 0;
              padding: 20px;
              background: #f3f4f6;
              border-radius: 10px;
            }
            .professor-name {
              font-size: 28px;
              font-weight: bold;
              color: #1f2937;
              margin-bottom: 10px;
            }
            .professor-role {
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
            
            <div class="professor-info">
              <div class="professor-name">${professor.name}</div>
              <div class="professor-role">PROFESOR</div>
            </div>
            
            <div class="qr-code">
              <img src="${qrCodeUrl}" width="300" height="300" alt="Código QR" />
            </div>
            
            <div class="instructions">
              <strong>INSTRUCCIONES DE USO:</strong><br>
              1. Abre la cámara de tu teléfono<br>
              2. Escanea este código QR<br>
              3. Marca tu entrada/salida automáticamente<br>
              4. Guarda este código en un lugar seguro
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
    }
  };

  return (
    <div className="professor-attendance-modal">
      <div className="modal-overlay">
        <div className="modal-content">
          <div className="modal-header">
            <h3>📱 Control de Asistencia</h3>
            <p>Profesor: {professor.name}</p>
          </div>

          <div className="modal-body">
            <div className="qr-section">
              <h4>Código QR para Asistencia</h4>
              <p>Escanea este código con tu teléfono para marcar entrada/salida</p>
              
              {qrCodeUrl && (
                <div className="qr-container">
                  <img src={qrCodeUrl} alt="Código QR" className="qr-image" />
                </div>
              )}

              <div className="qr-actions">
                <button onClick={printQR} className="btn btn-primary">
                  🖨️ Imprimir QR
                </button>
                <button onClick={generateQRCode} className="btn btn-secondary">
                  🔄 Regenerar
                </button>
              </div>
            </div>

            <div className="attendance-section">
              <h4>Estado Actual</h4>
              
              {attendanceStatus === 'checkin' ? (
                <div className="status-card checkin">
                  <div className="status-icon">⏰</div>
                  <div className="status-info">
                    <h5>Sin Marcar Entrada</h5>
                    <p>Hoy no has marcado entrada aún</p>
                  </div>
                  <button 
                    onClick={handleCheckIn}
                    disabled={isLoading}
                    className="btn btn-success"
                  >
                    {isLoading ? '⏳' : '✅'} Marcar Entrada
                  </button>
                </div>
              ) : (
                <div className="status-card checkout">
                  <div className="status-icon">✅</div>
                  <div className="status-info">
                    <h5>Entrada Marcada</h5>
                    <p>Entrada: {currentAttendance?.checkIn ? new Date(currentAttendance.checkIn).toLocaleTimeString() : 'N/A'}</p>
                  </div>
                  <button 
                    onClick={handleCheckOut}
                    disabled={isLoading}
                    className="btn btn-warning"
                  >
                    {isLoading ? '⏳' : '🚪'} Marcar Salida
                  </button>
                </div>
              )}
            </div>

            <div className="info-section">
              <h4>Información del Profesor</h4>
              <div className="info-grid">
                <div className="info-item">
                  <span className="label">Tarifa por hora:</span>
                  <span className="value">${professor.hourlyRate || 0}</span>
                </div>
                <div className="info-item">
                  <span className="label">Comisión:</span>
                  <span className="value">
                    {professor.commissionType === 'percentage' && `${professor.commissionValue || 0}%`}
                    {professor.commissionType === 'fixed_amount' && `$${professor.commissionValue || 0}`}
                    {professor.commissionType === 'per_hour' && `$${professor.commissionValue || 0}/h`}
                    {professor.commissionType === 'per_student' && `$${professor.commissionValue || 0}/estudiante`}
                    {!professor.commissionType && 'No configurada'}
                  </span>
                </div>
                <div className="info-item">
                  <span className="label">Estado:</span>
                  <span className="value">{professor.status === 'active' ? '✅ Activo' : '❌ Inactivo'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button onClick={onClose} className="btn btn-secondary">
              Cerrar
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .professor-attendance-modal {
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
          max-width: 800px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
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

        .qr-section {
          margin-bottom: 30px;
          text-align: center;
        }

        .qr-section h4 {
          margin-bottom: 10px;
          color: #1f2937;
        }

        .qr-container {
          margin: 20px 0;
          padding: 20px;
          background: #f9fafb;
          border-radius: 8px;
          display: inline-block;
        }

        .qr-image {
          max-width: 200px;
          height: auto;
        }

        .qr-actions {
          display: flex;
          gap: 10px;
          justify-content: center;
          margin-top: 15px;
        }

        .attendance-section {
          margin-bottom: 30px;
        }

        .attendance-section h4 {
          margin-bottom: 15px;
          color: #1f2937;
        }

        .status-card {
          display: flex;
          align-items: center;
          padding: 20px;
          border-radius: 8px;
          gap: 15px;
        }

        .status-card.checkin {
          background: #fef3c7;
          border: 1px solid #f59e0b;
        }

        .status-card.checkout {
          background: #d1fae5;
          border: 1px solid #10b981;
        }

        .status-icon {
          font-size: 2rem;
        }

        .status-info {
          flex: 1;
        }

        .status-info h5 {
          margin: 0 0 5px 0;
          color: #1f2937;
        }

        .status-info p {
          margin: 0;
          color: #6b7280;
          font-size: 0.9rem;
        }

        .info-section h4 {
          margin-bottom: 15px;
          color: #1f2937;
        }

        .info-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 15px;
        }

        .info-item {
          display: flex;
          justify-content: space-between;
          padding: 10px;
          background: #f9fafb;
          border-radius: 6px;
        }

        .label {
          font-weight: 600;
          color: #374151;
        }

        .value {
          color: #1f2937;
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
          margin: 0 5px;
        }

        .btn-primary {
          background: #3b82f6;
          color: white;
        }

        .btn-secondary {
          background: #6b7280;
          color: white;
        }

        .btn-success {
          background: #10b981;
          color: white;
        }

        .btn-warning {
          background: #f59e0b;
          color: white;
        }

        .btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default ProfessorAttendanceQR; 