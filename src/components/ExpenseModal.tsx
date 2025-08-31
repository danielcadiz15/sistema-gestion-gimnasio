import React, { useState } from 'react';
import { User } from '../types';
import cashRegisterService from '../services/cashRegister.service';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentUser: User;
  gymId: string;
}

const ExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  currentUser,
  gymId
}) => {
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDescription, setExpenseDescription] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('general');
  const [expenseMethod, setExpenseMethod] = useState<'cash' | 'card' | 'transfer'>('cash');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const expenseCategories = [
    { value: 'general', label: 'General', icon: '📋' },
    { value: 'utilities', label: 'Servicios', icon: '⚡' },
    { value: 'maintenance', label: 'Mantenimiento', icon: '🔧' },
    { value: 'supplies', label: 'Insumos', icon: '📦' },
    { value: 'marketing', label: 'Marketing', icon: '📢' },
    { value: 'rent', label: 'Alquiler', icon: '🏢' },
    { value: 'insurance', label: 'Seguros', icon: '🛡️' },
    { value: 'other', label: 'Otros', icon: '❓' }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!expenseAmount || !expenseDescription) {
      alert('Por favor completa todos los campos');
      return;
    }

    try {
      setIsSubmitting(true);
      
      const amount = parseFloat(expenseAmount);
      if (isNaN(amount) || amount <= 0) {
        alert('El monto debe ser un número positivo');
        return;
      }

      // Registrar el gasto en la caja
      await cashRegisterService.registerGymExpense({
        amount,
        description: expenseDescription,
        category: expenseCategory,
        paymentMethod: expenseMethod,
        cashierId: currentUser.id,
        cashierName: currentUser.name,
        gymId,
        timestamp: new Date().toISOString()
      });

      // Limpiar formulario
      setExpenseAmount('');
      setExpenseDescription('');
      setExpenseCategory('general');
      setExpenseMethod('cash');

      // Cerrar modal y notificar éxito
      onSuccess();
    } catch (error) {
      console.error('Error registrando gasto:', error);
      alert('Error al registrar el gasto. Por favor intenta nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">
            💸 Registrar Gasto
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Monto */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              💰 Monto del Gasto
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={expenseAmount}
              onChange={(e) => setExpenseAmount(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="0.00"
              required
            />
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              📝 Descripción
            </label>
            <textarea
              value={expenseDescription}
              onChange={(e) => setExpenseDescription(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="Descripción del gasto..."
              rows={3}
              required
            />
          </div>

          {/* Categoría */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              🏷️ Categoría
            </label>
            <select
              value={expenseCategory}
              onChange={(e) => setExpenseCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            >
              {expenseCategories.map(category => (
                <option key={category.value} value={category.value}>
                  {category.icon} {category.label}
                </option>
              ))}
            </select>
          </div>

          {/* Método de Pago */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              💳 Método de Pago
            </label>
            <select
              value={expenseMethod}
              onChange={(e) => setExpenseMethod(e.target.value as 'cash' | 'card' | 'transfer')}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            >
              <option value="cash">💵 Efectivo</option>
              <option value="card">💳 Tarjeta</option>
              <option value="transfer">🏦 Transferencia</option>
            </select>
          </div>

          {/* Botones */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? 'Registrando...' : 'Registrar Gasto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ExpenseModal; 