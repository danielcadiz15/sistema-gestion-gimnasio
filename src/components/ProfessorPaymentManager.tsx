import React, { useState, useEffect } from 'react';
import { User, Attendance, ProfessorPayment } from '../types';
import firebaseService from '../services/firebase.service';

interface ProfessorPaymentManagerProps {
  professor: User;
  onClose: () => void;
}

const ProfessorPaymentManager: React.FC<ProfessorPaymentManagerProps> = ({ professor, onClose }) => {
  const [attendanceHistory, setAttendanceHistory] = useState<Attendance[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('current_month');
  const [hourlyRate, setHourlyRate] = useState<number>(professor.hourlyRate || 0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [paymentHistory, setPaymentHistory] = useState<ProfessorPayment[]>([]);
  const [paymentSource, setPaymentSource] = useState<'gym_cash' | 'external'>('gym_cash');
  const [showImageModal, setShowImageModal] = useState<boolean>(false);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [selectedImageTitle, setSelectedImageTitle] = useState<string>('');
  const [cashBalance, setCashBalance] = useState<number>(0);
  const [isCheckingBalance, setIsCheckingBalance] = useState<boolean>(false);

  useEffect(() => {
    console.log(`🔄 useEffect ejecutado - Profesor: ${professor.id}, Período: ${selectedPeriod}`);
    loadAttendanceHistory();
    loadPaymentHistory();
    loadCashBalance(); // Cargar saldo de caja
  }, [professor.id, selectedPeriod]);

  const loadAttendanceHistory = async () => {
    try {
      setIsLoading(true);
      console.log(`🔍 Iniciando carga de asistencia para profesor: ${professor.name} (${professor.id})`);
      
      // PRIMERO: Obtener TODAS las asistencias del profesor sin filtros de fecha
      console.log(`📊 Obteniendo todas las asistencias del profesor...`);
      
      // Usar la función existente que sabemos que funciona
      const today = new Date().toISOString().split('T')[0];
      const allAttendance = await firebaseService.getAttendanceByUserAndDate(professor.id, today);
      
      console.log(`📊 Asistencias totales obtenidas: ${allAttendance.length}`);
      
      // Mostrar detalles de cada asistencia para debug
      allAttendance.forEach((att, index) => {
        console.log(`🔍 Asistencia ${index + 1}:`, {
          id: att.id,
          checkIn: att.checkIn,
          checkOut: att.checkOut,
          duration: att.duration,
          userRole: att.userRole,
          hasCheckOut: !!att.checkOut,
          hasDuration: !!att.duration,
          isProfessor: att.userRole === 'professor'
        });
      });
      
      // SEGUNDO: Filtrar por período seleccionado
      let startDate: Date;
      let endDate: Date;
      const now = new Date();

      switch (selectedPeriod) {
        case 'current_week':
          // Semana actual (lunes a domingo)
          const dayOfWeek = now.getDay();
          const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
          startDate = new Date(now.getTime() - daysFromMonday * 24 * 60 * 60 * 1000);
          startDate.setHours(0, 0, 0, 0);
          endDate = new Date(startDate.getTime() + 6 * 24 * 60 * 60 * 1000);
          endDate.setHours(23, 59, 59, 999);
          break;
        case 'current_month':
          // Mes actual
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          endDate.setHours(23, 59, 59, 999);
          break;
        case 'last_month':
          // Mes anterior
          startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          endDate = new Date(now.getFullYear(), now.getMonth(), 0);
          endDate.setHours(23, 59, 59, 999);
          break;
        case 'last_3_months':
          // Últimos 3 meses
          startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
          endDate = new Date(now.getFullYear(), now.getMonth(), 0);
          endDate.setHours(23, 59, 59, 999);
          break;
        default:
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          endDate.setHours(23, 59, 59, 999);
      }

      console.log(`📅 Período seleccionado: ${selectedPeriod}`);
      console.log(`📅 Fecha inicio: ${startDate.toISOString()}`);
      console.log(`📅 Fecha fin: ${endDate.toISOString()}`);
      
      // TERCERO: Filtrar por fecha en el cliente
      const filteredByDate = allAttendance.filter(att => {
        const checkInDate = new Date(att.checkIn);
        const isInRange = checkInDate >= startDate && checkInDate <= endDate;
        console.log(`📅 Asistencia ${att.id}: ${checkInDate.toISOString()} - En rango: ${isInRange}`);
        return isInRange;
      });
      
      console.log(`📅 Asistencias filtradas por fecha: ${filteredByDate.length}`);

      // CUARTO: Filtrar solo asistencias completas (con check-in y check-out)
      const completeAttendance = filteredByDate.filter(att => {
        const hasCheckOut = att.checkOut && att.checkOut !== '';
        const hasDuration = att.duration && att.duration > 0;
        const isProfessor = att.userRole === 'professor';
        
        console.log(`🔍 Asistencia ${att.id}: checkOut=${hasCheckOut}, duration=${hasDuration}, role=${att.userRole}`);
        
        return hasCheckOut && hasDuration && isProfessor;
      });

      console.log(`✅ Asistencias completas filtradas: ${completeAttendance.length}`);
      setAttendanceHistory(completeAttendance);
      
      // QUINTO: Si no hay asistencias, mostrar todas las del profesor para debug
      if (completeAttendance.length === 0) {
        console.log(`⚠️ No se encontraron asistencias completas. Mostrando todas las asistencias del profesor:`);
        const allProfessorAttendance = allAttendance.filter(att => att.userRole === 'professor');
        console.log(`📊 Total asistencias del profesor: ${allProfessorAttendance.length}`);
        allProfessorAttendance.forEach((att, index) => {
          console.log(`🔍 Asistencia profesor ${index + 1}:`, {
            id: att.id,
            checkIn: att.checkIn,
            checkOut: att.checkOut,
            duration: att.duration,
            userRole: att.userRole
          });
        });
      }
      
    } catch (error) {
      console.error('Error cargando historial de asistencia:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPaymentHistory = async () => {
    try {
      const payments = await firebaseService.getProfessorPayments(professor.id);
      setPaymentHistory(payments);
    } catch (error) {
      console.error('Error cargando historial de pagos:', error);
    }
  };

  const loadCashBalance = async () => {
    try {
      setIsCheckingBalance(true);
      // Obtener el balance actual de la caja del gimnasio
      const balance = await firebaseService.getCashBalance();
      setCashBalance(balance.cashBoxBalance || 0);
      console.log(`💰 Saldo disponible en caja: $${balance.cashBoxBalance || 0}`);
    } catch (error) {
      console.error('Error obteniendo saldo de caja:', error);
      setCashBalance(0);
    } finally {
      setIsCheckingBalance(false);
    }
  };

  const calculateTotalHours = (): number => {
    return attendanceHistory.reduce((total, att) => total + (att.duration || 0), 0) / 60; // Convertir minutos a horas
  };

  const calculateTotalPayment = (): number => {
    const totalHours = calculateTotalHours();
    return totalHours * hourlyRate;
  };

  const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleCreatePayment = async () => {
    try {
      const totalHours = calculateTotalHours();
      const totalAmount = calculateTotalPayment();

      if (totalHours === 0) {
        alert('No hay horas trabajadas para generar el pago');
        return;
      }

      if (paymentSource === 'gym_cash') {
        // VERIFICAR SALDO DISPONIBLE
        if (cashBalance < totalAmount) {
          alert(`❌ Saldo insuficiente en caja del gimnasio.\n\nSaldo disponible: $${cashBalance.toFixed(2)}\nMonto del pago: $${totalAmount.toFixed(2)}\n\nFaltan: $${(totalAmount - cashBalance).toFixed(2)}`);
          return;
        }

        // CONFIRMAR PAGO
        const confirmPayment = window.confirm(
          `💰 Confirmar Pago desde Caja del Gimnasio\n\n` +
          `Profesor: ${professor.name}\n` +
          `Horas trabajadas: ${totalHours.toFixed(2)}\n` +
          `Monto a pagar: $${totalAmount.toFixed(2)}\n` +
          `Saldo disponible: $${cashBalance.toFixed(2)}\n` +
          `Saldo después del pago: $${(cashBalance - totalAmount).toFixed(2)}\n\n` +
          `¿Confirmar el pago?`
        );

        if (!confirmPayment) {
          return;
        }

        // CREAR TRANSACCIÓN EN CAJA (con timestamp y gymId)
        const transactionData = {
          type: 'professor_payment' as const,
          amount: -totalAmount, // NEGATIVO porque es un gasto/egreso
          description: `Pago a profesor ${professor.name} por ${totalHours.toFixed(2)} horas`,
          timestamp: new Date().toISOString(),
          referenceId: professor.id,
          referenceType: 'professor_payment' as const,
          cashierId: 'admin',
          cashierName: 'Administrador',
          paymentMethod: 'cash' as const,
          customerName: professor.name,
          notes: `Pago por ${totalHours.toFixed(2)} horas trabajadas - Período: ${selectedPeriod}`,
          gymId: 'main', // ID del gimnasio principal
          cashBox: 'main' as const,
          syncStatus: 'synced' as const
        };

        console.log('🏦 Creando transacción en caja:', transactionData);

        // Crear la transacción en la caja
        await firebaseService.addDocument('cashTransactions', transactionData);
        
        // ACTUALIZAR SALDO DE CAJA
        await firebaseService.updateCashBalance({
          cashBoxBalance: cashBalance - totalAmount,
          lastUpdated: new Date().toISOString()
        });
        
        // Crear el registro de pago del profesor
        const payment: Omit<ProfessorPayment, 'id'> = {
          professorId: professor.id,
          professorName: professor.name,
          period: selectedPeriod,
          startDate: attendanceHistory[0]?.checkIn || new Date().toISOString(),
          endDate: attendanceHistory[attendanceHistory.length - 1]?.checkOut || new Date().toISOString(),
          totalHours: totalHours,
          hourlyRate: hourlyRate,
          totalAmount: totalAmount,
          attendanceIds: attendanceHistory.map(att => att.id),
          status: 'paid', // Si es de caja, se marca como pagado inmediatamente
          createdAt: new Date().toISOString(),
          paidAt: new Date().toISOString(),
          notes: `Pago realizado desde caja del gimnasio - ${totalHours.toFixed(2)} horas trabajadas`,
          gymId: 'main'
        };

        await firebaseService.createProfessorPayment(payment);
        
        // RECARGAR DATOS
        await Promise.all([
          loadPaymentHistory(),
          loadCashBalance()
        ]);
        
        alert(`✅ Pago de $${totalAmount.toFixed(2)} realizado exitosamente desde la caja del gimnasio.\n\nSaldo anterior: $${cashBalance.toFixed(2)}\nSaldo actual: $${(cashBalance - totalAmount).toFixed(2)}`);
      } else {
        // Pago externo - solo crear registro de pago pendiente
        const payment: Omit<ProfessorPayment, 'id'> = {
          professorId: professor.id,
          professorName: professor.name,
          period: selectedPeriod,
          startDate: attendanceHistory[0]?.checkIn || new Date().toISOString(),
          endDate: attendanceHistory[attendanceHistory.length - 1]?.checkOut || new Date().toISOString(),
          totalHours: totalHours,
          hourlyRate: hourlyRate,
          totalAmount: totalAmount,
          attendanceIds: attendanceHistory.map(att => att.id),
          status: 'pending',
          createdAt: new Date().toISOString(),
          notes: `Pago externo pendiente - ${totalHours.toFixed(2)} horas trabajadas`,
          gymId: 'main'
        };

        await firebaseService.createProfessorPayment(payment);
        
        alert('💳 Pago externo registrado como pendiente. El profesor deberá confirmar el pago cuando lo reciba.');
      }
      
    } catch (error) {
      console.error('Error creando pago:', error);
      alert('❌ Error al crear el pago. Verifique la consola para más detalles.');
    }
  };

  const handleMarkAsPaid = async (paymentId: string) => {
    try {
      await firebaseService.updateProfessorPayment(paymentId, { status: 'paid' });
      await loadPaymentHistory();
      alert('Pago marcado como realizado');
    } catch (error) {
      console.error('Error actualizando pago:', error);
      alert('Error al actualizar el pago');
    }
  };

  const handleImageClick = (imageUrl: string, title: string) => {
    setSelectedImage(imageUrl);
    setSelectedImageTitle(title);
    setShowImageModal(true);
  };

  const closeImageModal = () => {
    setShowImageModal(false);
    setSelectedImage('');
    setSelectedImageTitle('');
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
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '24px',
        maxWidth: '90vw',
        maxHeight: '90vh',
        overflow: 'auto',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
          borderBottom: '2px solid #f3f4f6',
          paddingBottom: '16px'
        }}>
          <div>
            <h2 style={{
              margin: 0,
              color: '#1f2937',
              fontSize: '24px',
              fontWeight: 'bold'
            }}>
              💰 Gestión de Pagos - {professor.name}
            </h2>
            <p style={{
              margin: '4px 0 0 0',
              color: '#6b7280',
              fontSize: '14px'
            }}>
              Control de horas trabajadas y cálculo de salarios
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: '#6b7280',
              padding: '8px'
            }}
          >
            ✕
          </button>
        </div>

        {/* Controles de Filtro */}
        <div style={{
          display: 'flex',
          gap: '16px',
          marginBottom: '24px',
          alignItems: 'center'
        }}>
          <div>
            <label style={{
              display: 'block',
              marginBottom: '4px',
              fontSize: '14px',
              fontWeight: '500',
              color: '#374151'
            }}>
              Período:
            </label>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              style={{
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              <option value="current_week">Semana Actual</option>
              <option value="current_month">Mes Actual</option>
              <option value="last_month">Mes Anterior</option>
              <option value="last_3_months">Últimos 3 Meses</option>
            </select>
          </div>

          <div>
            <label style={{
              display: 'block',
              marginBottom: '4px',
              fontSize: '14px',
              fontWeight: '500',
              color: '#374151'
            }}>
              Tarifa por Hora ($):
            </label>
            <input
              type="number"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(Number(e.target.value))}
              style={{
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '14px',
                width: '100px'
              }}
              min="0"
              step="0.01"
            />
          </div>
          
          <div>
            <label style={{
              display: 'block',
              marginBottom: '4px',
              fontSize: '14px',
              fontWeight: '500',
              color: '#374151'
            }}>
              Fuente de Pago:
            </label>
            <select
              value={paymentSource}
              onChange={(e) => setPaymentSource(e.target.value as 'gym_cash' | 'external')}
              style={{
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              <option value="gym_cash">🏦 Caja del Gimnasio</option>
              <option value="external">💳 Pago Externo</option>
            </select>
          </div>
          
                     <div>
             <label style={{
               display: 'block',
               marginBottom: '4px',
               fontSize: '14px',
               fontWeight: '500',
               color: '#374151'
             }}>
               Saldo Caja:
             </label>
             <div style={{
               display: 'flex',
               alignItems: 'center',
               gap: '8px'
             }}>
               <div style={{
                 padding: '8px 12px',
                 backgroundColor: '#f3f4f6',
                 borderRadius: '6px',
                 fontSize: '14px',
                 fontWeight: '600',
                 color: cashBalance >= 0 ? '#059669' : '#dc2626',
                 minWidth: '100px',
                 textAlign: 'center'
               }}>
                 {isCheckingBalance ? '🔄' : `$${cashBalance.toFixed(2)}`}
               </div>
               <button
                 onClick={loadCashBalance}
                 disabled={isCheckingBalance}
                 style={{
                   padding: '4px 8px',
                   backgroundColor: '#6b7280',
                   color: 'white',
                   border: 'none',
                   borderRadius: '4px',
                   fontSize: '12px',
                   cursor: isCheckingBalance ? 'not-allowed' : 'pointer'
                 }}
                 title="Recargar saldo"
               >
                 🔄
               </button>
             </div>
           </div>
           
           <div>
             <button
               onClick={() => {
                 console.log('🔄 Botón de debug presionado');
                 loadAttendanceHistory();
               }}
               style={{
                 padding: '8px 16px',
                 backgroundColor: '#3b82f6',
                 color: 'white',
                 border: 'none',
                 borderRadius: '6px',
                 fontSize: '14px',
                 cursor: 'pointer'
               }}
             >
               🔄 Debug
             </button>
           </div>
        </div>

        {/* Resumen de Horas */}
        <div style={{
          backgroundColor: '#f8fafc',
          borderRadius: '8px',
          padding: '20px',
          marginBottom: '24px',
          border: '1px solid #e2e8f0'
        }}>
          <h3 style={{
            margin: '0 0 16px 0',
            color: '#1f2937',
            fontSize: '18px',
            fontWeight: '600'
          }}>
            📊 Resumen del Período
          </h3>
          
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '16px'
          }}>
            <div style={{
              textAlign: 'center',
              padding: '16px',
              backgroundColor: 'white',
              borderRadius: '6px',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{
                fontSize: '24px',
                fontWeight: 'bold',
                color: '#059669'
              }}>
                {attendanceHistory.length}
              </div>
              <div style={{
                fontSize: '14px',
                color: '#6b7280'
              }}>
                Días Trabajados
              </div>
            </div>

            <div style={{
              textAlign: 'center',
              padding: '16px',
              backgroundColor: 'white',
              borderRadius: '6px',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{
                fontSize: '24px',
                fontWeight: 'bold',
                color: '#2563eb'
              }}>
                {calculateTotalHours().toFixed(2)}
              </div>
              <div style={{
                fontSize: '14px',
                color: '#6b7280'
              }}>
                Horas Totales
              </div>
            </div>

            <div style={{
              textAlign: 'center',
              padding: '16px',
              backgroundColor: 'white',
              borderRadius: '6px',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{
                fontSize: '24px',
                fontWeight: 'bold',
                color: '#dc2626'
              }}>
                ${calculateTotalPayment().toFixed(2)}
              </div>
              <div style={{
                fontSize: '14px',
                color: '#6b7280'
              }}>
                Total a Pagar
              </div>
            </div>
          </div>

                     <button
             onClick={handleCreatePayment}
             disabled={calculateTotalHours() === 0 || (paymentSource === 'gym_cash' && cashBalance < calculateTotalPayment())}
             style={{
               marginTop: '16px',
               padding: '12px 24px',
               backgroundColor: (() => {
                 if (calculateTotalHours() === 0) return '#9ca3af';
                 if (paymentSource === 'gym_cash' && cashBalance < calculateTotalPayment()) return '#dc2626';
                 return '#059669';
               })(),
               color: 'white',
               border: 'none',
               borderRadius: '6px',
               fontSize: '14px',
               fontWeight: '500',
               cursor: (() => {
                 if (calculateTotalHours() === 0) return 'not-allowed';
                 if (paymentSource === 'gym_cash' && cashBalance < calculateTotalPayment()) return 'not-allowed';
                 return 'pointer';
               })()
             }}
           >
             {(() => {
               if (calculateTotalHours() === 0) return '💳 Crear Pago';
               if (paymentSource === 'gym_cash' && cashBalance < calculateTotalPayment()) return '❌ Saldo Insuficiente';
               return '💳 Crear Pago';
             })()}
           </button>
           
           {paymentSource === 'gym_cash' && cashBalance < calculateTotalPayment() && calculateTotalHours() > 0 && (
             <div style={{
               marginTop: '8px',
               padding: '8px 12px',
               backgroundColor: '#fef2f2',
               border: '1px solid #fecaca',
               borderRadius: '6px',
               fontSize: '12px',
               color: '#dc2626'
             }}>
               ⚠️ Saldo insuficiente en caja. Faltan ${(calculateTotalPayment() - cashBalance).toFixed(2)} para realizar el pago.
             </div>
           )}
        </div>

        {/* Historial de Asistencia */}
        <div style={{
          marginBottom: '24px'
        }}>
          <h3 style={{
            margin: '0 0 16px 0',
            color: '#1f2937',
            fontSize: '18px',
            fontWeight: '600'
          }}>
            📅 Historial de Asistencia
          </h3>

          {isLoading ? (
            <div style={{
              textAlign: 'center',
              padding: '40px',
              color: '#6b7280'
            }}>
              Cargando historial...
            </div>
          ) : attendanceHistory.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px',
              color: '#6b7280',
              backgroundColor: '#f9fafb',
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              No hay registros de asistencia para este período
            </div>
          ) : (
            <div style={{
              maxHeight: '400px',
              overflow: 'auto',
              border: '1px solid #e5e7eb',
              borderRadius: '8px'
            }}>
              {attendanceHistory.map((attendance, index) => (
                <div
                  key={attendance.id}
                  style={{
                    padding: '16px',
                    borderBottom: index < attendanceHistory.length - 1 ? '1px solid #f3f4f6' : 'none',
                    backgroundColor: index % 2 === 0 ? '#f9fafb' : 'white'
                  }}
                >
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr auto auto auto',
                    gap: '16px',
                    alignItems: 'center'
                  }}>
                    {/* Fecha */}
                    <div>
                      <div style={{
                        fontWeight: '500',
                        color: '#1f2937'
                      }}>
                        {formatDate(attendance.checkIn)}
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: '#6b7280'
                      }}>
                        {formatDuration(attendance.duration || 0)}
                      </div>
                    </div>

                    {/* Hora de Entrada */}
                    <div style={{
                      textAlign: 'center'
                    }}>
                      <div style={{
                        fontSize: '12px',
                        color: '#6b7280'
                      }}>
                        Entrada
                      </div>
                      <div style={{
                        fontWeight: '500',
                        color: '#059669'
                      }}>
                        {new Date(attendance.checkIn).toLocaleTimeString('es-ES', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>

                    {/* Hora de Salida */}
                    <div style={{
                      textAlign: 'center'
                    }}>
                      <div style={{
                        fontSize: '12px',
                        color: '#6b7280'
                      }}>
                        Salida
                      </div>
                      <div style={{
                        fontWeight: '500',
                        color: '#dc2626'
                      }}>
                        {new Date(attendance.checkOut!).toLocaleTimeString('es-ES', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>

                    {/* Imágenes */}
                    <div style={{
                      display: 'flex',
                      gap: '8px'
                    }}>
                                             {attendance.facialCaptureIn && (
                         <div style={{
                           width: '40px',
                           height: '40px',
                           borderRadius: '6px',
                           overflow: 'hidden',
                           border: '2px solid #10b981',
                           cursor: 'pointer'
                         }}
                         title="Foto de entrada - Click para agrandar"
                         onClick={() => handleImageClick(attendance.facialCaptureIn!, `Entrada - ${professor.name} - ${formatDate(attendance.checkIn)}`)}
                       >
                         <img
                           src={attendance.facialCaptureIn}
                           alt="Entrada"
                           style={{
                             width: '100%',
                             height: '100%',
                             objectFit: 'cover'
                           }}
                         />
                       </div>
                       )}
                       
                       {attendance.facialCaptureOut && (
                         <div style={{
                           width: '40px',
                           height: '40px',
                           borderRadius: '6px',
                           overflow: 'hidden',
                           border: '2px solid #ef4444',
                           cursor: 'pointer'
                         }}
                         title="Foto de salida - Click para agrandar"
                         onClick={() => handleImageClick(attendance.facialCaptureOut!, `Salida - ${professor.name} - ${formatDate(attendance.checkOut!)}`)}
                       >
                         <img
                           src={attendance.facialCaptureOut}
                           alt="Salida"
                           style={{
                             width: '100%',
                             height: '100%',
                             objectFit: 'cover'
                           }}
                         />
                       </div>
                       )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Historial de Pagos */}
        <div>
          <h3 style={{
            margin: '0 0 16px 0',
            color: '#1f2937',
            fontSize: '18px',
            fontWeight: '600'
          }}>
            💳 Historial de Pagos
          </h3>

          {paymentHistory.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px',
              color: '#6b7280',
              backgroundColor: '#f9fafb',
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              No hay pagos registrados
            </div>
          ) : (
            <div style={{
              maxHeight: '300px',
              overflow: 'auto',
              border: '1px solid #e5e7eb',
              borderRadius: '8px'
            }}>
              {paymentHistory.map((payment, index) => (
                <div
                  key={payment.id}
                  style={{
                    padding: '16px',
                    borderBottom: index < paymentHistory.length - 1 ? '1px solid #f3f4f6' : 'none',
                    backgroundColor: index % 2 === 0 ? '#f9fafb' : 'white'
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <div style={{
                        fontWeight: '500',
                        color: '#1f2937'
                      }}>
                        Pago del {formatDate(payment.startDate)}
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: '#6b7280'
                      }}>
                        {payment.totalHours.toFixed(2)} horas × ${payment.hourlyRate}/h = ${payment.totalAmount.toFixed(2)}
                      </div>
                    </div>

                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px'
                    }}>
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: '500',
                        backgroundColor: payment.status === 'paid' ? '#dcfce7' : '#fef3c7',
                        color: payment.status === 'paid' ? '#166534' : '#92400e'
                      }}>
                        {payment.status === 'paid' ? '✅ Pagado' : '⏳ Pendiente'}
                      </span>

                      {payment.status === 'pending' && (
                        <button
                          onClick={() => handleMarkAsPaid(payment.id!)}
                          style={{
                            padding: '6px 12px',
                            backgroundColor: '#059669',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            fontSize: '12px',
                            cursor: 'pointer'
                          }}
                        >
                          Marcar como Pagado
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
                     )}
         </div>
       </div>

       {/* Modal de Imagen */}
       {showImageModal && (
         <div style={{
           position: 'fixed',
           top: 0,
           left: 0,
           right: 0,
           bottom: 0,
           backgroundColor: 'rgba(0, 0, 0, 0.9)',
           display: 'flex',
           alignItems: 'center',
           justifyContent: 'center',
           zIndex: 2000
         }}
         onClick={closeImageModal}
         >
           <div style={{
             position: 'relative',
             maxWidth: '90vw',
             maxHeight: '90vh'
           }}
           onClick={(e) => e.stopPropagation()}
           >
             {/* Botón de cerrar */}
             <button
               onClick={closeImageModal}
               style={{
                 position: 'absolute',
                 top: '-40px',
                 right: '0',
                 background: 'none',
                 border: 'none',
                 fontSize: '32px',
                 cursor: 'pointer',
                 color: 'white',
                 zIndex: 2001
               }}
             >
               ✕
             </button>
             
             {/* Título */}
             <div style={{
               position: 'absolute',
               top: '-40px',
               left: '0',
               color: 'white',
               fontSize: '16px',
               fontWeight: '500',
               maxWidth: '80vw'
             }}>
               {selectedImageTitle}
             </div>
             
             {/* Imagen */}
             <img
               src={selectedImage}
               alt="Imagen ampliada"
               style={{
                 maxWidth: '100%',
                 maxHeight: '100%',
                 objectFit: 'contain',
                 borderRadius: '8px'
               }}
             />
           </div>
         </div>
       )}
     </div>
   );
 };

export default ProfessorPaymentManager;
