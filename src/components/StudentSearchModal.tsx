import React, { useState, useEffect } from 'react';
import { User, Payment } from '../types';
import cashRegisterService from '../services/cashRegister.service';
import firebaseService from '../services/firebase.service';

interface StudentSearchModalProps {
  currentUser: User;
  gymId: string;
  onClose: () => void;
  onSuccess: () => void;
}

const StudentSearchModal: React.FC<StudentSearchModalProps> = ({
  currentUser,
  gymId,
  onClose,
  onSuccess
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [students, setStudents] = useState<User[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<User | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentType, setPaymentType] = useState<'monthly' | 'coupons'>('monthly');
  const [quantity, setQuantity] = useState('');
  const [months, setMonths] = useState('1');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'transfer'>('cash');
  const [notes, setNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (searchQuery.trim()) {
      searchStudents();
    } else {
      setStudents([]);
    }
  }, [searchQuery]);

  const searchStudents = async () => {
    try {
      const results = await cashRegisterService.searchStudents(searchQuery);
      setStudents(results);
    } catch (error) {
      console.error('Error buscando alumnos:', error);
      setError('Error al buscar alumnos');
    }
  };

  const handleStudentSelect = (student: User) => {
    setSelectedStudent(student);
    setError('');
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedStudent || !paymentAmount) {
      setError('Por favor completa todos los campos obligatorios');
      return;
    }

    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      setError('El monto debe ser un número válido mayor a 0');
      return;
    }

    try {
      setIsProcessing(true);
      setError('');

      // Crear el pago
      const payment: Omit<Payment, 'id'> = {
        userId: selectedStudent.id,
        userName: selectedStudent.name,
        amount: amount,
        paymentType: paymentType,
        quantity: paymentType === 'coupons' ? parseInt(quantity) || 0 : undefined,
        months: paymentType === 'monthly' ? parseInt(months) || 1 : undefined,
        paymentMethod: paymentMethod,
        timestamp: new Date().toISOString(),
        cashierId: currentUser.id,
        cashierName: currentUser.name,
        notes: notes || undefined,
        gymId: gymId
      };

      // Crear el pago en Firebase
      await firebaseService.createPayment(payment);

      // Registrar en la caja
      await cashRegisterService.registerPaymentIncome(payment);

      // Actualizar el usuario
      const updateData: Partial<User> = {};
      
      if (paymentType === 'monthly') {
        const currentDays = selectedStudent.remainingDays || 0;
        const newDays = currentDays + (parseInt(months) * 30);
        updateData.remainingDays = newDays;
        updateData.plan = 'monthly';
        updateData.status = 'active';
      } else if (paymentType === 'coupons') {
        const currentCoupons = selectedStudent.remainingCoupons || 0;
        const newCoupons = currentCoupons + parseInt(quantity);
        updateData.remainingCoupons = newCoupons;
        updateData.plan = 'coupons';
        updateData.status = 'active';
        updateData.couponPurchaseDate = new Date().toISOString();
        updateData.couponExpiryDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      }

      await firebaseService.updateUser(selectedStudent.id, updateData);

      // Crear notificación
      await firebaseService.createNotification(
        `Pago procesado: ${selectedStudent.name} - ${paymentType === 'monthly' ? `${months} mes(es)` : `${quantity} cupones`}`,
        'success'
      );

      onSuccess();
    } catch (error) {
      console.error('Error procesando pago:', error);
      setError('Error al procesar el pago. Intenta nuevamente.');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS'
    }).format(amount);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-green-600 text-white p-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">💰 Cobranza de Cuotas</h2>
              <p className="text-blue-100">Buscar alumno y procesar pago</p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-blue-200 text-2xl"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {/* Búsqueda de Alumnos */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-3">🔍 Buscar Alumno</h3>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nombre, código, DNI o email..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Lista de Alumnos */}
          {students.length > 0 && (
            <div className="mb-6">
              <h4 className="font-medium mb-2">Alumnos encontrados:</h4>
              <div className="grid gap-2 max-h-40 overflow-y-auto">
                {students.map(student => (
                  <div
                    key={student.id}
                    onClick={() => handleStudentSelect(student)}
                    className={`p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${
                      selectedStudent?.id === student.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="font-medium">{student.name}</div>
                        <div className="text-sm text-gray-600">
                          Código: {student.code} • 
                          {student.plan === 'monthly' ? ` Días restantes: ${student.remainingDays || 0}` : 
                           ` Cupones: ${student.remainingCoupons || 0}`}
                        </div>
                      </div>
                      <div className={`text-sm px-2 py-1 rounded ${
                        student.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {student.status === 'active' ? 'Activo' : 'Vencido'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Formulario de Pago */}
          {selectedStudent && (
            <div className="border border-gray-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4">
                💳 Procesar Pago - {selectedStudent.name}
              </h3>

              <form onSubmit={handlePaymentSubmit} className="space-y-4">
                {/* Tipo de Pago */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo de Pago
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        value="monthly"
                        checked={paymentType === 'monthly'}
                        onChange={(e) => setPaymentType(e.target.value as 'monthly')}
                        className="mr-2"
                      />
                      📅 Mensualidad
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        value="coupons"
                        checked={paymentType === 'coupons'}
                        onChange={(e) => setPaymentType(e.target.value as 'coupons')}
                        className="mr-2"
                      />
                      🎫 Cupones
                    </label>
                  </div>
                </div>

                {/* Cantidad */}
                {paymentType === 'monthly' ? (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cantidad de Meses
                    </label>
                    <input
                      type="number"
                      value={months}
                      onChange={(e) => setMonths(e.target.value)}
                      min="1"
                      max="12"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cantidad de Cupones
                    </label>
                    <input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      min="1"
                      max="50"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}

                {/* Monto */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Monto a Pagar
                  </label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="0.00"
                    step="0.01"
                    min="0"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Método de Pago */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Método de Pago
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'card' | 'transfer')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="cash">💵 Efectivo</option>
                    <option value="card">💳 Tarjeta</option>
                    <option value="transfer">🏦 Transferencia</option>
                  </select>
                </div>

                {/* Notas */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notas (opcional)
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Información adicional sobre el pago..."
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Error */}
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                    {error}
                  </div>
                )}

                {/* Botones */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isProcessing ? '⏳ Procesando...' : '✅ Procesar Pago'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Instrucciones */}
          {!selectedStudent && students.length === 0 && searchQuery && (
            <div className="text-center text-gray-500 py-8">
              No se encontraron alumnos con esa búsqueda
            </div>
          )}

          {!searchQuery && !selectedStudent && (
            <div className="text-center text-gray-500 py-8">
              Ingresa el nombre, código o DNI del alumno para comenzar
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentSearchModal; 