import React, { useState } from 'react';
import { CashWithdrawal, User } from '../types';
import firebaseService from '../services/firebase.service';

interface CashWithdrawalModalProps {
  currentUser: User;
  onClose: () => void;
  onSuccess: () => void;
}

const CashWithdrawalModal: React.FC<CashWithdrawalModalProps> = ({ 
  currentUser, 
  onClose, 
  onSuccess 
}) => {
  const [amount, setAmount] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!amount || !reason) {
      setError('Por favor completa todos los campos obligatorios');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('El monto debe ser un número válido mayor a 0');
      return;
    }

    try {
      setIsLoading(true);
      setError('');

      const withdrawal: CashWithdrawal = {
        id: `withdrawal_${Date.now()}`,
        amount: numAmount,
        reason: reason,
        withdrawnBy: currentUser.name,
        withdrawnByRole: currentUser.role,
        timestamp: new Date().toISOString(),
        notes: notes || undefined,
        gymId: currentUser.gymId
      };

      await firebaseService.createCashWithdrawal(withdrawal);

      // Crear notificación
      await firebaseService.createNotification(
        `Retiro de $${numAmount} registrado por ${currentUser.name}`,
        'info'
      );

      onSuccess();
      onClose();

    } catch (error) {
      console.error('Error registrando retiro:', error);
      setError('Error al registrar el retiro. Intenta nuevamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const predefinedReasons = [
    'Gastos de limpieza',
    'Mantenimiento de equipos',
    'Suministros de oficina',
    'Gastos de marketing',
    'Pago de servicios',
    'Compra de productos',
    'Gastos de personal',
    'Otros gastos'
  ];

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="mb-6">
          <h3 className="text-xl font-bold text-gray-800 mb-2">💰 Retiro de Caja</h3>
          <p className="text-gray-600">Registrar retiro de dinero o gasto</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="amount" className="block text-sm font-semibold text-gray-700 mb-2">
              Monto ($) *
            </label>
            <input
              type="number"
              id="amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              step="0.01"
              min="0"
              required
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors"
            />
          </div>

          <div>
            <label htmlFor="reason" className="block text-sm font-semibold text-gray-700 mb-2">
              Motivo del Retiro *
            </label>
            <select
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors"
            >
              <option value="">Selecciona un motivo</option>
              {predefinedReasons.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="notes" className="block text-sm font-semibold text-gray-700 mb-2">
              Notas adicionales (opcional)
            </label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Información adicional sobre el retiro..."
              rows={3}
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors resize-vertical"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white font-semibold rounded-lg transition-colors duration-200 disabled:opacity-50"
              disabled={isLoading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors duration-200 disabled:opacity-50"
              disabled={isLoading}
            >
              {isLoading ? '⏳ Registrando...' : '✅ Registrar Retiro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CashWithdrawalModal; 