import React, { useState, useEffect } from 'react';
import { User, Payment, ProfessorStats } from '../types';
import paymentService from '../services/payment.service';
import firebaseService from '../services/firebase.service';
import cashRegisterService from '../services/cashRegister.service';

interface PaymentManagerProps {
  gymId: string;
  currentUser: User;
  addNotification: (message: string, type?: string) => Promise<void>;
}

const PaymentManager: React.FC<PaymentManagerProps> = ({ gymId, currentUser, addNotification }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [professors, setProfessors] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedProfessor, setSelectedProfessor] = useState<User | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentType, setPaymentType] = useState<'monthly' | 'coupons'>('monthly');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'transfer'>('cash');
  const [quantity, setQuantity] = useState<string>('');
  const [months, setMonths] = useState<string>('1');
  const [professorStats, setProfessorStats] = useState<ProfessorStats | null>(null);

  useEffect(() => {
    // Configurar el gymId en el servicio de caja
    cashRegisterService.setGymId(gymId);
    loadUsers();
  }, [gymId]);

  const loadUsers = async () => {
    try {
      const usersList = await firebaseService.getUsers();
      setUsers(usersList.filter(u => u.role === 'client'));
      setProfessors(usersList.filter(u => u.role === 'professor'));
    } catch (error) {
      console.error('Error cargando usuarios:', error);
    }
  };

  const handlePayment = async () => {
    if (!selectedUser || !paymentAmount) return;

    try {
      console.log('💰 PaymentManager: Iniciando proceso de pago...');
      console.log('👤 Usuario seleccionado:', selectedUser.name);
      console.log('💵 Monto:', paymentAmount);
      console.log('📋 Tipo de pago:', paymentType);
      console.log('💳 Método de pago:', paymentMethod);
      
      const payment: Omit<Payment, 'id'> = {
        userId: selectedUser.id,
        userName: selectedUser.name,
        amount: parseFloat(paymentAmount),
        paymentType,
        paymentMethod,
        timestamp: new Date().toISOString(),
        cashierId: currentUser?.id || 'admin',
        cashierName: currentUser?.name || 'Administrador',
        gymId: selectedUser.gymId,
        quantity: paymentType === 'coupons' ? parseInt(quantity) : undefined,
        months: paymentType === 'monthly' ? parseInt(months) : undefined
      };

      console.log('📝 PaymentManager: Datos del pago a crear:', payment);

      // Crear el pago en la base de datos
      const paymentId = await paymentService.createPayment(payment);
      console.log('✅ PaymentManager: Pago creado con ID:', paymentId);
      
      // Registrar el pago en la caja
      try {
        console.log('🏦 PaymentManager: Registrando pago en la caja...');
        await cashRegisterService.registerPaymentIncome(payment);
        console.log('✅ PaymentManager: Pago registrado exitosamente en la caja');
      } catch (error) {
        console.error('❌ PaymentManager: Error registrando pago en la caja:', error);
        // No fallar la operación principal si falla el registro en caja
      }
      
      // Recargar usuarios
      await loadUsers();
      
      // Limpiar formulario
      setSelectedUser(null);
      setPaymentAmount('');
      setQuantity('');
      setMonths('1');
      
      console.log('🎉 PaymentManager: Proceso de pago completado exitosamente');
    } catch (error) {
      console.error('❌ PaymentManager: Error en el proceso de pago:', error);
    }
  };

  const handleAssignProfessor = async () => {
    if (!selectedUser || !selectedProfessor) return;

    try {
      // La funcionalidad de asignar profesores no está implementada en esta versión
      console.log('Funcionalidad de asignar profesores no implementada');
      
      await loadUsers();
      setSelectedUser(null);
      setSelectedProfessor(null);
    } catch (error) {
      console.error('Error asignando profesor:', error);
    }
  };

  const loadProfessorStats = async (professorId: string) => {
    try {
      const stats = await paymentService.getProfessorStats(professorId);
      setProfessorStats(stats);
    } catch (error) {
      console.error('Error cargando estadísticas del profesor:', error);
    }
  };

  const styles = {
    overlay: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000
    },
    modal: {
      backgroundColor: 'white',
      borderRadius: '20px',
      padding: '2rem',
      maxWidth: '800px',
      width: '90%',
      maxHeight: '90vh',
      overflow: 'auto',
      boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
    },
    title: {
      fontSize: '1.5rem',
      fontWeight: 'bold',
      marginBottom: '1.5rem',
      color: '#1e293b'
    },
    section: {
      marginBottom: '2rem',
      padding: '1.5rem',
      border: '1px solid #e2e8f0',
      borderRadius: '10px',
      backgroundColor: '#f8fafc'
    },
    sectionTitle: {
      fontSize: '1.25rem',
      fontWeight: '600',
      marginBottom: '1rem',
      color: '#374151'
    },
    form: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '1rem',
      marginBottom: '1rem'
    },
    input: {
      padding: '0.75rem',
      border: '1px solid #d1d5db',
      borderRadius: '8px',
      fontSize: '1rem'
    },
    select: {
      padding: '0.75rem',
      border: '1px solid #d1d5db',
      borderRadius: '8px',
      fontSize: '1rem',
      backgroundColor: 'white'
    },
    button: {
      padding: '0.75rem 1.5rem',
      backgroundColor: '#10b981',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      fontSize: '1rem',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'all 0.3s ease'
    },
    closeButton: {
      padding: '0.75rem 1.5rem',
      backgroundColor: '#6b7280',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      fontSize: '1rem',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'all 0.3s ease'
    },
    userCard: {
      padding: '1rem',
      border: '1px solid #e2e8f0',
      borderRadius: '8px',
      backgroundColor: 'white',
      marginBottom: '0.5rem',
      cursor: 'pointer',
      transition: 'all 0.3s ease'
    },
    selectedUserCard: {
      padding: '1rem',
      border: '2px solid #10b981',
      borderRadius: '8px',
      backgroundColor: '#f0fdf4',
      marginBottom: '0.5rem',
      cursor: 'pointer',
      transition: 'all 0.3s ease'
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
      gap: '1rem',
      marginTop: '1rem'
    },
    statCard: {
      padding: '1rem',
      backgroundColor: 'white',
      borderRadius: '8px',
      border: '1px solid #e2e8f0',
      textAlign: 'center' as const
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={styles.title}>Gestión de Pagos y Profesores</h2>
      </div>

        {/* Sección de Pagos */}
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>💳 Registrar Pago</h3>
          
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
              Seleccionar Usuario:
            </label>
            <div style={{ maxHeight: '200px', overflow: 'auto' }}>
              {users.map(user => (
                <div
                  key={user.id}
                  style={selectedUser?.id === user.id ? styles.selectedUserCard : styles.userCard}
                  onClick={() => setSelectedUser(user)}
                >
                  <div style={{ fontWeight: '600' }}>{user.name}</div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                    {user.plan === 'monthly' 
                      ? `Días restantes: ${user.remainingDays || 0}`
                      : `Cupones restantes: ${user.remainingCoupons || 0}`
                    }
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selectedUser && (
            <div style={styles.form}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                  Tipo de Pago:
                </label>
                <select
                  style={styles.select}
                  value={paymentType}
                  onChange={(e) => setPaymentType(e.target.value as 'monthly' | 'coupons')}
                >
                  <option value="monthly">Mensualidad</option>
                  <option value="coupons">Cupones</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                  Cantidad:
                </label>
                <input
                  type="number"
                  style={styles.input}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="Monto"
                />
              </div>

              {paymentType === 'monthly' && (
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                    Meses:
                  </label>
                  <input
                    type="number"
                    style={styles.input}
                    value={months}
                    onChange={(e) => setMonths(e.target.value)}
                    min="1"
                    max="12"
                  />
                </div>
              )}

              {paymentType === 'coupons' && (
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                    Cantidad de Cupones:
                  </label>
                  <input
                    type="number"
                    style={styles.input}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="Cantidad"
                  />
                </div>
              )}

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                  Método de Pago:
                </label>
                <select
                  style={styles.select}
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'card' | 'transfer')}
                >
                  <option value="cash">Efectivo</option>
                  <option value="card">Tarjeta</option>
                  <option value="transfer">Transferencia</option>
                </select>
              </div>
            </div>
          )}

          {selectedUser && (
            <button style={styles.button} onClick={handlePayment}>
              Registrar Pago
            </button>
          )}
        </div>

        {/* Sección de Asignación de Profesores */}
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>👨‍🏫 Asignar Profesor</h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                Alumno:
              </label>
              <select
                style={styles.select}
                value={selectedUser?.id || ''}
                onChange={(e) => setSelectedUser(users.find(u => u.id === e.target.value) || null)}
              >
                <option value="">Seleccionar alumno</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                                            {user.name} - Sin asignar (no disponible en esta versión)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                Profesor:
              </label>
              <select
                style={styles.select}
                value={selectedProfessor?.id || ''}
                onChange={(e) => setSelectedProfessor(professors.find(p => p.id === e.target.value) || null)}
              >
                <option value="">Seleccionar profesor</option>
                {professors.map(professor => (
                  <option key={professor.id} value={professor.id}>
                    {professor.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedUser && selectedProfessor && (
            <button style={styles.button} onClick={handleAssignProfessor}>
              Asignar Profesor
            </button>
          )}
        </div>

        {/* Sección de Estadísticas de Profesores */}
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>📊 Estadísticas de Profesores</h3>
          
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
              Seleccionar Profesor:
            </label>
            <select
              style={styles.select}
              onChange={(e) => {
                const professor = professors.find(p => p.id === e.target.value);
                if (professor) {
                  loadProfessorStats(professor.id);
                }
              }}
            >
              <option value="">Seleccionar profesor</option>
              {professors.map(professor => (
                <option key={professor.id} value={professor.id}>
                  {professor.name}
                </option>
              ))}
            </select>
          </div>

          {professorStats && (
            <div>
              <h4 style={{ marginBottom: '1rem', fontWeight: '600' }}>
                Estadísticas de {professorStats.professorName}
              </h4>
              
              <div style={styles.statsGrid}>
                <div style={styles.statCard}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#10b981' }}>
                    {professorStats.totalStudents}
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                    Estudiantes
                  </div>
                </div>
                
                <div style={styles.statCard}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#3b82f6' }}>
                    {professorStats.totalSessions}
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                    Sesiones
                  </div>
                </div>
                
                <div style={styles.statCard}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#f59e0b' }}>
                    {professorStats.totalHours.toFixed(1)}
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                    Horas
                  </div>
                </div>
                
                <div style={styles.statCard}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#8b5cf6' }}>
                    ${professorStats.monthlyEarnings}
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                    Ganancias
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '1rem' }}>
                <h5 style={{ marginBottom: '0.5rem', fontWeight: '600' }}>Estudiantes Asignados:</h5>
                <div style={{ maxHeight: '200px', overflow: 'auto' }}>
                  {professorStats.studentsList.map(student => (
                    <div key={student.studentId} style={styles.userCard}>
                      <div style={{ fontWeight: '600' }}>{student.studentName}</div>
                      <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                        Sesiones: {student.sessionsCount} | Horas: {student.totalHours.toFixed(1)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
    </div>
  );
};

export default PaymentManager; 