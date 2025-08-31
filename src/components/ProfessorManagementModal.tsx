import React, { useState, useEffect } from 'react';
import { User, ProfessorCommission } from '../types';
import firebaseService from '../services/firebase.service';

interface ProfessorManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  professor?: User | null;
  onSave?: () => void;
}

const ProfessorManagementModal: React.FC<ProfessorManagementModalProps> = ({ 
  isOpen, 
  onClose, 
  professor, 
  onSave 
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    code: '',
    hourlyRate: 0,
    commissionType: 'percentage' as 'percentage' | 'fixed_amount' | 'per_hour' | 'per_student',
    commissionValue: 0,
    workSchedule: '',
    notes: ''
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [showCommissionModal, setShowCommissionModal] = useState(false);
  const [commissions, setCommissions] = useState<ProfessorCommission[]>([]);

  useEffect(() => {
    if (professor) {
      setFormData({
        name: professor.name || '',
        email: professor.email || '',
        phone: professor.phone || '',
        code: professor.code || '',
        hourlyRate: professor.hourlyRate || 0,
        commissionType: professor.commissionType || 'percentage',
        commissionValue: professor.commissionValue || 0,
        workSchedule: professor.workSchedule ? 
          professor.workSchedule[0]?.description || 
          `${professor.workSchedule[0]?.startTime} - ${professor.workSchedule[0]?.endTime}` : '',
        notes: ''
      });
      loadCommissions(professor.id);
    } else {
      // Generar código único para nuevo profesor
      const uniqueCode = `PROF_${Date.now().toString().slice(-6)}`;
      setFormData({
        name: '',
        email: '',
        phone: '',
        code: uniqueCode,
        hourlyRate: 0,
        commissionType: 'percentage',
        commissionValue: 0,
        workSchedule: '',
        notes: ''
      });
    }
  }, [professor]);

  const loadCommissions = async (professorId: string) => {
    try {
      // Aquí se cargarían las comisiones del profesor
      // Por ahora usamos un array vacío
      setCommissions([]);
    } catch (error) {
      console.error('Error cargando comisiones:', error);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    if (!formData.name || !formData.code) {
      alert('Por favor completa los campos obligatorios');
      return;
    }

    setIsProcessing(true);

    try {
      // Convertir el horario de trabajo a formato estructurado
      const workScheduleText = formData.workSchedule || '';
      const workSchedule = workScheduleText ? [
        {
          day: 'general',
          startTime: '09:00',
          endTime: '18:00',
          description: workScheduleText
        }
      ] : undefined;

      const professorData = {
        name: formData.name,
        email: formData.email || undefined,
        phone: formData.phone || undefined,
        role: 'professor' as const,
        status: 'active' as const,
        code: formData.code,
        gymId: 'gym_id', // Obtener del contexto
        hourlyRate: formData.hourlyRate || undefined,
        commissionType: formData.commissionType,
        commissionValue: formData.commissionValue || undefined,
        workSchedule,
        accessMethods: {
          code: formData.code
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      if (professor) {
        await firebaseService.updateUser(professor.id, professorData);
      } else {
        await firebaseService.createUser(professorData);
      }

      onSave?.();
      onClose();
      
    } catch (error) {
      console.error('Error guardando profesor:', error);
      alert('Error al guardar el profesor. Por favor intenta nuevamente.');
    } finally {
      setIsProcessing(false);
    }
  };

  const addCommission = () => {
    setShowCommissionModal(true);
  };

  const getCommissionTypeLabel = (type: string) => {
    switch (type) {
      case 'percentage': return 'Porcentaje';
      case 'fixed_amount': return 'Monto Fijo';
      case 'per_hour': return 'Por Hora';
      case 'per_student': return 'Por Alumno';
      default: return type;
    }
  };

  if (!isOpen) return null;

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h2 style={styles.title}>
            {professor ? 'Editar Profesor' : 'Nuevo Profesor'}
          </h2>
          <button onClick={onClose} style={styles.closeButton}>×</button>
        </div>

        <div style={styles.content}>
          {/* Información Básica */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Información Personal</h3>
            <div style={styles.formGrid}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Nombre Completo *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  style={styles.input}
                  placeholder="Nombre y apellido"
                />
              </div>
              
              <div style={styles.inputGroup}>
                <label style={styles.label}>Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  style={styles.input}
                  placeholder="correo@ejemplo.com"
                />
              </div>
              
              <div style={styles.inputGroup}>
                <label style={styles.label}>Teléfono</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  style={styles.input}
                  placeholder="+54 9 11 1234-5678"
                />
              </div>
              
              <div style={styles.inputGroup}>
                <label style={styles.label}>DNI *</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => handleInputChange('code', e.target.value)}
                  style={styles.input}
                  placeholder="Número de DNI"
                />
              </div>
            </div>
          </div>

          {/* Configuración Laboral */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Configuración Laboral</h3>
            <div style={styles.formGrid}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Tarifa por Hora ($)</label>
                <input
                  type="number"
                  value={formData.hourlyRate}
                  onChange={(e) => handleInputChange('hourlyRate', parseFloat(e.target.value) || 0)}
                  style={styles.input}
                  placeholder="0"
                  min="0"
                  step="100"
                />
              </div>
              
              <div style={styles.inputGroup}>
                <label style={styles.label}>Tipo de Comisión</label>
                <select
                  value={formData.commissionType}
                  onChange={(e) => handleInputChange('commissionType', e.target.value)}
                  style={styles.select}
                >
                  <option value="percentage">Porcentaje (%)</option>
                  <option value="fixed_amount">Monto Fijo ($)</option>
                  <option value="per_hour">Por Hora ($)</option>
                  <option value="per_student">Por Alumno ($)</option>
                </select>
              </div>
              
              <div style={styles.inputGroup}>
                <label style={styles.label}>Valor de Comisión</label>
                <input
                  type="number"
                  value={formData.commissionValue}
                  onChange={(e) => handleInputChange('commissionValue', parseFloat(e.target.value) || 0)}
                  style={styles.input}
                  placeholder="0"
                  min="0"
                  step="0.01"
                />
                <span style={styles.helperText}>
                  {formData.commissionType === 'percentage' && '% sobre ventas'}
                  {formData.commissionType === 'fixed_amount' && '$ por venta'}
                  {formData.commissionType === 'per_hour' && '$ por hora trabajada'}
                  {formData.commissionType === 'per_student' && '$ por alumno inscrito'}
                </span>
              </div>
            </div>
          </div>

          {/* Horario de Trabajo */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Horario de Trabajo</h3>
            <textarea
              value={formData.workSchedule}
              onChange={(e) => handleInputChange('workSchedule', e.target.value)}
              style={styles.textarea}
              placeholder="Ej: Lunes a Viernes 9:00-18:00, Sábados 9:00-14:00"
              rows={3}
            />
          </div>

          {/* Comisiones Activas */}
          <div style={styles.section}>
            <div style={styles.sectionHeader}>
              <h3 style={styles.sectionTitle}>Comisiones Activas</h3>
              <button onClick={addCommission} style={styles.addButton}>
                + Agregar Comisión
              </button>
            </div>
            
            {commissions.length > 0 ? (
              <div style={styles.commissionsList}>
                {commissions.map(commission => (
                  <div key={commission.id} style={styles.commissionItem}>
                    <div style={styles.commissionInfo}>
                      <strong>{getCommissionTypeLabel(commission.commissionType)}</strong>
                      <span>{commission.commissionValue}</span>
                    </div>
                    <div style={styles.commissionDates}>
                      <span>Desde: {new Date(commission.startDate).toLocaleDateString()}</span>
                      {commission.endDate && (
                        <span>Hasta: {new Date(commission.endDate).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={styles.noCommissions}>
                No hay comisiones configuradas. Usa la comisión general configurada arriba.
              </p>
            )}
          </div>

          {/* Notas */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>Notas Adicionales</h3>
            <textarea
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              style={styles.textarea}
              placeholder="Información adicional sobre el profesor..."
              rows={3}
            />
          </div>
        </div>

        {/* Botones de Acción */}
        <div style={styles.actions}>
          <button onClick={onClose} style={styles.cancelButton}>
            Cancelar
          </button>
          <button 
            onClick={handleSave} 
            disabled={isProcessing}
            style={styles.saveButton}
          >
            {isProcessing ? 'Guardando...' : 'Guardar Profesor'}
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
    maxWidth: '800px',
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
    marginBottom: '2rem'
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem'
  },
  sectionTitle: {
    fontSize: '1.1rem',
    fontWeight: '600',
    marginBottom: '0.75rem',
    color: '#374151'
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '1rem'
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0.5rem'
  },
  label: {
    fontSize: '0.875rem',
    fontWeight: '500',
    color: '#374151'
  },
  input: {
    padding: '0.75rem',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '1rem',
    transition: 'border-color 0.2s'
  },
  select: {
    padding: '0.75rem',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '1rem',
    backgroundColor: 'white'
  },
  textarea: {
    width: '100%',
    padding: '0.75rem',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '1rem',
    resize: 'vertical' as const,
    fontFamily: 'inherit'
  },
  helperText: {
    fontSize: '0.75rem',
    color: '#6b7280',
    fontStyle: 'italic'
  },
  addButton: {
    padding: '0.5rem 1rem',
    backgroundColor: '#3b82f6',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '0.875rem',
    cursor: 'pointer',
    transition: 'background-color 0.2s'
  },
  commissionsList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0.75rem'
  },
  commissionItem: {
    padding: '1rem',
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
    borderRadius: '8px'
  },
  commissionInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem'
  },
  commissionDates: {
    display: 'flex',
    gap: '1rem',
    fontSize: '0.875rem',
    color: '#6b7280'
  },
  noCommissions: {
    textAlign: 'center' as const,
    color: '#6b7280',
    fontStyle: 'italic',
    padding: '1rem'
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
  saveButton: {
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

export default ProfessorManagementModal; 