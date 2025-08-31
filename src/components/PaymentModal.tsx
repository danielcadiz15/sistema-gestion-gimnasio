import React, { useState, useEffect } from 'react';
import { User, Payment } from '../types';
import firebaseService from '../services/firebase.service';
import cashRegisterService from '../services/cashRegister.service';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: User | null;
  onPaymentSuccess?: () => void;
}

const PaymentModal: React.FC<PaymentModalProps> = ({ 
  isOpen, 
  onClose, 
  user, 
  onPaymentSuccess 
}) => {
  const [paymentType, setPaymentType] = useState<'monthly' | 'coupons'>('monthly');
  const [quantity, setQuantity] = useState<number>(1);
  const [months, setMonths] = useState<number>(1);
  const [amount, setAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'transfer' | 'mercadopago'>('cash');
  const [notes, setNotes] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<User | null>(user || null);

  // Precios base (configurables)
  const basePrices = {
    monthly: 50000, // $50.000 por mes
    coupons: 15000   // $15.000 por cupón
  };

  useEffect(() => {
    if (selectedStudent) {
      calculateAmount();
    }
  }, [selectedStudent, paymentType, quantity, months]);

  useEffect(() => {
    if (user) {
      setSelectedStudent(user);
    }
  }, [user]);

  const calculateAmount = () => {
    let calculatedAmount = 0;
    
    switch (paymentType) {
      case 'monthly':
        calculatedAmount = basePrices.monthly * months;
        break;
      case 'coupons':
        calculatedAmount = basePrices.coupons * quantity;
        break;
    }
    
    setAmount(calculatedAmount);
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 3) {
      setSearchResults([]);
      return;
    }

    try {
      const results = await cashRegisterService.searchStudents(query);
      setSearchResults(results);
    } catch (error) {
      console.error('Error buscando estudiantes:', error);
    }
  };

  const handleStudentSelect = (student: User) => {
    setSelectedStudent(student);
    setSearchResults([]);
    setSearchQuery(student.name);
  };

  const handlePayment = async () => {
    if (!selectedStudent || amount <= 0) {
      alert('Por favor selecciona un estudiante y verifica el monto');
      return;
    }

    setIsProcessing(true);

    try {
      // Crear el pago
      const payment: Omit<Payment, 'id'> = {
        userId: selectedStudent.id,
        userName: selectedStudent.name,
        amount,
        paymentType,
        paymentMethod,
        quantity: paymentType === 'coupons' ? quantity : undefined,
        months: paymentType === 'monthly' ? months : undefined,
        timestamp: new Date().toISOString(),
        cashierId: 'current_user_id', // Obtener del contexto
        cashierName: 'Usuario Actual', // Obtener del contexto
        notes: notes || undefined,
        gymId: 'gym_id', // Obtener del contexto
        syncStatus: 'pending'
      };

      // Procesar pago
      await cashRegisterService.registerPaymentIncome(payment);

      // Actualizar usuario
      const updateData: Partial<User> = {};
      
      if (paymentType === 'coupons') {
        updateData.remainingCoupons = (selectedStudent.remainingCoupons || 0) + quantity;
        updateData.couponPurchaseDate = new Date().toISOString();
        updateData.couponExpiryDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(); // 30 días
      } else if (paymentType === 'monthly') {
        updateData.remainingDays = (selectedStudent.remainingDays || 0) + (months * 30);
        updateData.plan = 'monthly';
      }

      if (Object.keys(updateData).length > 0) {
        await firebaseService.updateUser(selectedStudent.id, updateData);
      }

      // Notificar éxito
      alert('Pago procesado exitosamente');
      onPaymentSuccess?.();
      onClose();
      
    } catch (error) {
      console.error('Error procesando pago:', error);
      alert('Error al procesar el pago. Por favor intenta nuevamente.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h2 style={styles.title}>Procesar Pago</h2>
          <button onClick={onClose} style={styles.closeButton}>×</button>
        </div>

        <div style={styles.content}>
          {/* Búsqueda de Estudiante */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Estudiante</h3>
            <input
              type="text"
              placeholder="Buscar por nombre o DNI..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              style={styles.searchInput}
            />
            
            {searchResults.length > 0 && (
              <div style={styles.searchResults}>
                {searchResults.map(student => (
                  <div
                    key={student.id}
                    onClick={() => handleStudentSelect(student)}
                    style={styles.searchResultItem}
                  >
                    <div style={styles.studentInfo}>
                      <strong>{student.name}</strong>
                      {student.dni && <span style={styles.dni}>DNI: {student.dni}</span>}
                    </div>
                    <div style={styles.studentStatus}>
                      {student.plan === 'coupons' && (
                        <span>Cupones: {student.remainingCoupons || 0}</span>
                      )}
                      {student.plan === 'monthly' && (
                        <span>Días: {student.remainingDays || 0}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedStudent && (
              <div style={styles.selectedStudent}>
                <strong>Seleccionado: {selectedStudent.name}</strong>
                {selectedStudent.dni && <span>DNI: {selectedStudent.dni}</span>}
              </div>
            )}
          </div>

          {/* Tipo de Pago */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Tipo de Pago</h3>
            <div style={styles.paymentTypeGrid}>
              <button
                onClick={() => setPaymentType('monthly')}
                style={{
                  ...styles.paymentTypeButton,
                  ...(paymentType === 'monthly' && styles.paymentTypeButtonActive)
                }}
              >
                Mensual
              </button>
              <button
                onClick={() => setPaymentType('coupons')}
                style={{
                  ...styles.paymentTypeButton,
                  ...(paymentType === 'coupons' && styles.paymentTypeButtonActive)
                }}
              >
                Cupones
              </button>
            </div>
          </div>

          {/* Cantidad y Duración */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Detalles</h3>
            <div style={styles.detailsGrid}>
              {paymentType === 'monthly' && (
                <div style={styles.inputGroup}>
                  <label>Meses:</label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={months}
                    onChange={(e) => setMonths(parseInt(e.target.value) || 1)}
                    style={styles.numberInput}
                  />
                </div>
              )}
              
              {paymentType === 'coupons' && (
                <div style={styles.inputGroup}>
                  <label>Cantidad de Cupones:</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                    style={styles.numberInput}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Método de Pago */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Método de Pago</h3>
            <div style={styles.paymentMethodGrid}>
              <button
                onClick={() => setPaymentMethod('cash')}
                style={{
                  ...styles.paymentMethodButton,
                  ...(paymentMethod === 'cash' && styles.paymentMethodButtonActive)
                }}
              >
                💵 Efectivo
              </button>
              <button
                onClick={() => setPaymentMethod('card')}
                style={{
                  ...styles.paymentMethodButton,
                  ...(paymentMethod === 'card' && styles.paymentMethodButtonActive)
                }}
              >
                💳 Tarjeta
              </button>
              <button
                onClick={() => setPaymentMethod('transfer')}
                style={{
                  ...styles.paymentMethodButton,
                  ...(paymentMethod === 'transfer' && styles.paymentMethodButtonActive)
                }}
              >
                🏦 Transferencia
              </button>
              <button
                onClick={() => setPaymentMethod('mercadopago')}
                style={{
                  ...styles.paymentMethodButton,
                  ...(paymentMethod === 'mercadopago' && styles.paymentMethodButtonActive)
                }}
              >
                📱 MercadoPago
              </button>
            </div>
          </div>

          {/* Notas */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Notas (Opcional)</h3>
            <textarea
              placeholder="Información adicional..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={styles.notesInput}
              rows={3}
            />
          </div>

          {/* Resumen y Monto */}
          <div style={styles.summary}>
            <div style={styles.amountDisplay}>
              <span style={styles.amountLabel}>Total a Pagar:</span>
              <span style={styles.amountValue}>${amount.toLocaleString()}</span>
            </div>
            
            <div style={styles.breakdown}>
              {paymentType === 'monthly' && (
                <span>{months} mes(es) × ${basePrices.monthly.toLocaleString()}</span>
              )}
              {paymentType === 'coupons' && (
                <span>{quantity} cupón(es) × ${basePrices.coupons.toLocaleString()}</span>
              )}
            </div>
          </div>
        </div>

        {/* Botones de Acción */}
        <div style={styles.actions}>
          <button onClick={onClose} style={styles.cancelButton}>
            Cancelar
          </button>
          <button 
            onClick={handlePayment} 
            disabled={!selectedStudent || isProcessing}
            style={styles.confirmButton}
          >
            {isProcessing ? 'Procesando...' : 'Confirmar Pago'}
          </button>
        </div>
      </div>
    </div>
  );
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
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: '12px',
    maxWidth: '600px',
    width: '90%',
    maxHeight: '90vh',
    overflow: 'auto',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1.5rem',
    borderBottom: '1px solid #e5e7eb'
  },
  title: {
    margin: 0,
    fontSize: '1.5rem',
    fontWeight: 'bold',
    color: '#1f2937'
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '1.5rem',
    cursor: 'pointer',
    color: '#6b7280',
    padding: '0.5rem'
  },
  content: {
    padding: '1.5rem'
  },
  section: {
    marginBottom: '1.5rem'
  },
  sectionTitle: {
    fontSize: '1.1rem',
    fontWeight: '600',
    marginBottom: '0.75rem',
    color: '#374151'
  },
  searchInput: {
    width: '100%',
    padding: '0.75rem',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '1rem'
  },
  searchResults: {
    marginTop: '0.5rem',
    maxHeight: '200px',
    overflow: 'auto',
    border: '1px solid #e5e7eb',
    borderRadius: '8px'
  },
  searchResultItem: {
    padding: '0.75rem',
    borderBottom: '1px solid #f3f4f6',
    cursor: 'pointer',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  studentInfo: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0.25rem'
  },
  dni: {
    fontSize: '0.875rem',
    color: '#6b7280'
  },
  studentStatus: {
    fontSize: '0.875rem',
    color: '#059669'
  },
  selectedStudent: {
    marginTop: '0.75rem',
    padding: '0.75rem',
    backgroundColor: '#f0f9ff',
    border: '1px solid #0ea5e9',
    borderRadius: '8px',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0.25rem'
  },
  paymentTypeGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '0.75rem'
  },
  paymentTypeButton: {
    padding: '0.75rem',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    backgroundColor: 'white',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  paymentTypeButtonActive: {
    backgroundColor: '#3b82f6',
    color: 'white',
    borderColor: '#3b82f6'
  },
  detailsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '1rem'
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0.5rem'
  },
  numberInput: {
    padding: '0.75rem',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '1rem'
  },
  paymentMethodGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '0.75rem'
  },
  paymentMethodButton: {
    padding: '1rem',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    backgroundColor: 'white',
    cursor: 'pointer',
    transition: 'all 0.2s',
    fontSize: '1rem'
  },
  paymentMethodButtonActive: {
    backgroundColor: '#10b981',
    color: 'white',
    borderColor: '#10b981'
  },
  notesInput: {
    width: '100%',
    padding: '0.75rem',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '1rem',
    resize: 'vertical' as const
  },
  summary: {
    backgroundColor: '#f9fafb',
    padding: '1rem',
    borderRadius: '8px',
    border: '1px solid #e5e7eb'
  },
  amountDisplay: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem'
  },
  amountLabel: {
    fontSize: '1.1rem',
    fontWeight: '600',
    color: '#374151'
  },
  amountValue: {
    fontSize: '1.5rem',
    fontWeight: 'bold',
    color: '#059669'
  },
  breakdown: {
    fontSize: '0.875rem',
    color: '#6b7280',
    textAlign: 'center' as const
  },
  actions: {
    display: 'flex',
    gap: '1rem',
    padding: '1.5rem',
    borderTop: '1px solid #e5e7eb',
    justifyContent: 'flex-end'
  },
  cancelButton: {
    padding: '0.75rem 1.5rem',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    backgroundColor: 'white',
    color: '#374151',
    cursor: 'pointer',
    fontSize: '1rem'
  },
  confirmButton: {
    padding: '0.75rem 1.5rem',
    border: 'none',
    borderRadius: '8px',
    backgroundColor: '#10b981',
    color: 'white',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: '600'
  }
};

export default PaymentModal; 