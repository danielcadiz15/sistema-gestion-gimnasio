import { 
  Sale, 
  Payment, 
  CashWithdrawal, 
  User,
  CashTransaction,
  CashBalance
} from '../types';
import firebaseService from './firebase.service';

export interface CashTransactionSummary {
  totalSales: number;
  totalPayments: number;
  totalWithdrawals: number;
  totalExpenses: number;
  netBalance: number;
  cashOnHand: number;
  pendingSync: number;
}

class CashRegisterService {
  private gymId: string = '';

  setGymId(gymId: string) {
    this.gymId = gymId;
    console.log('💰 CashRegisterService: gymId configurado como:', gymId);
  }

  // ===== TRANSACCIONES DE CAJA =====
  
  /**
   * Registrar ingreso por venta
   */
  async registerSaleIncome(sale: Sale): Promise<void> {
    if (!this.gymId) {
      console.error('❌ CashRegisterService: gymId no configurado');
      return;
    }

    // Determinar la caja según el método de pago
    const cashBox = sale.paymentMethod === 'mercadopago' ? 'mercadopago' : 'cash';
    
    const transaction: CashTransaction = {
      id: `cash_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'sale_income',
      amount: sale.total,
      description: `Venta #${sale.id} - ${sale.items.map(item => item.name).join(', ')}`,
      timestamp: new Date().toISOString(),
      referenceId: sale.id,
      referenceType: 'sale',
      cashierId: sale.cashierId,
      cashierName: sale.cashierName,
      paymentMethod: sale.paymentMethod,
      customerName: sale.customerName,
      cashBox,
      gymId: this.gymId
    };

    console.log('💰 CashRegisterService: Registrando venta en caja:', transaction);
    await firebaseService.createCashTransaction(transaction);
    console.log('✅ CashRegisterService: Venta registrada exitosamente');
  }

  /**
   * Registrar ingreso por cobranza de cuotas
   */
  async registerPaymentIncome(payment: Payment | Omit<Payment, 'id'>): Promise<void> {
    if (!this.gymId) {
      console.error('❌ CashRegisterService: gymId no configurado');
      return;
    }

    console.log('🏦 CashRegisterService: Iniciando registro de pago en caja...');
    console.log('📝 CashRegisterService: Datos del pago recibido:', payment);
    console.log('🏋️ CashRegisterService: gymId configurado:', this.gymId);

    // Determinar la caja según el método de pago
    const cashBox = payment.paymentMethod === 'mercadopago' ? 'mercadopago' : 'cash';
    console.log('💳 CashRegisterService: Caja determinada:', cashBox);
    
    const transaction: CashTransaction = {
      id: `cash_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'payment_income',
      amount: payment.amount,
      description: `Pago ${payment.paymentType} - ${payment.userName}`,
      timestamp: new Date().toISOString(),
      referenceId: 'id' in payment ? payment.id : `payment_${Date.now()}`,
      referenceType: 'payment',
      cashierId: payment.cashierId,
      cashierName: payment.cashierName,
      paymentMethod: payment.paymentMethod,
      customerName: payment.userName,
      cashBox,
      gymId: this.gymId
    };

    console.log('💰 CashRegisterService: Transacción de caja creada:', transaction);
    
    try {
      const transactionId = await firebaseService.createCashTransaction(transaction);
      console.log('✅ CashRegisterService: Pago registrado exitosamente en Firebase con ID:', transactionId);
    } catch (error) {
      console.error('❌ CashRegisterService: Error al registrar pago en Firebase:', error);
      throw error;
    }
  }

  /**
   * Registrar gasto o retiro
   */
  async registerExpense(withdrawal: CashWithdrawal): Promise<void> {
    if (!this.gymId) {
      console.error('❌ CashRegisterService: gymId no configurado');
      return;
    }

    const transaction: CashTransaction = {
      id: `cash_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'expense',
      amount: -withdrawal.amount, // Negativo para gastos
      description: `${withdrawal.reason} - ${withdrawal.notes || ''}`,
      timestamp: new Date().toISOString(),
      referenceId: withdrawal.id,
      referenceType: 'withdrawal',
      cashierId: withdrawal.withdrawnBy,
      cashierName: withdrawal.withdrawnBy,
      paymentMethod: 'cash',
      cashBox: 'cash', // Los gastos van a la caja de efectivo
      gymId: this.gymId
    };

    console.log('💰 CashRegisterService: Registrando gasto en caja:', transaction);
    await firebaseService.createCashTransaction(transaction);
    console.log('✅ CashRegisterService: Gasto registrado exitosamente');
  }

  /**
   * Registrar gasto del gimnasio
   */
  async registerGymExpense(expense: {
    amount: number;
    description: string;
    category: string;
    paymentMethod: 'cash' | 'card' | 'transfer';
    cashierId: string;
    cashierName: string;
    gymId: string;
    timestamp: string;
  }): Promise<void> {
    if (!this.gymId) {
      console.error('❌ CashRegisterService: gymId no configurado');
      return;
    }

    // Determinar la caja según el método de pago
    let cashBox: 'cash' | 'mercadopago' = 'cash';
    if (expense.paymentMethod === 'transfer') {
      cashBox = 'mercadopago';
    }

    const transaction: CashTransaction = {
      id: `expense_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'expense',
      amount: -expense.amount, // Negativo para gastos
      description: `[${expense.category.toUpperCase()}] ${expense.description}`,
      timestamp: expense.timestamp,
      referenceId: `expense_${Date.now()}`,
      referenceType: 'gym_expense',
      cashierId: expense.cashierId,
      cashierName: expense.cashierName,
      paymentMethod: expense.paymentMethod,
      cashBox,
      gymId: this.gymId
    };

    console.log('💰 CashRegisterService: Registrando gasto del gimnasio en caja:', transaction);
    await firebaseService.createCashTransaction(transaction);
    console.log('✅ CashRegisterService: Gasto del gimnasio registrado exitosamente');
  }

  // ===== CONSULTAS DE CAJA =====

  /**
   * Obtener balance general de caja
   */
  async getCashBalance(): Promise<CashBalance> {
    if (!this.gymId) {
      console.error('❌ CashRegisterService: gymId no configurado');
      throw new Error('Gym ID not configured');
    }

    try {
      const transactions = await firebaseService.getCashTransactions();
      
      const totalSales = transactions
        .filter(t => t.type === 'sale_income')
        .reduce((sum, t) => sum + t.amount, 0);

      const totalPayments = transactions
        .filter(t => t.type === 'payment_income')
        .reduce((sum, t) => sum + t.amount, 0);

      const totalExpenses = Math.abs(transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0));

      const netBalance = totalSales + totalPayments - totalExpenses;

      // Calcular balance por caja
      const cashBoxBalance = transactions
        .filter(t => t.cashBox === 'cash')
        .reduce((sum, t) => sum + t.amount, 0);

      const mercadopagoBalance = transactions
        .filter(t => t.cashBox === 'mercadopago')
        .reduce((sum, t) => sum + t.amount, 0);

      return {
        totalSales,
        totalPayments,
        totalExpenses,
        netBalance,
        cashBoxBalance,
        mercadopagoBalance,
        lastUpdated: new Date().toISOString(),
        gymId: this.gymId
      };
    } catch (error) {
      console.error('Error obteniendo balance de caja:', error);
      throw error;
    }
  }

  /**
   * Obtener resumen de transacciones
   */
  async getTransactionSummary(startDate?: Date, endDate?: Date): Promise<CashTransactionSummary> {
    if (!this.gymId) {
      console.error('❌ CashRegisterService: gymId no configurado');
      throw new Error('Gym ID not configured');
    }

    try {
      const transactions = await firebaseService.getCashTransactions(startDate, endDate);
      
      const totalSales = transactions
        .filter(t => t.type === 'sale_income')
        .reduce((sum, t) => sum + t.amount, 0);

      const totalPayments = transactions
        .filter(t => t.type === 'payment_income')
        .reduce((sum, t) => sum + t.amount, 0);

      const totalWithdrawals = Math.abs(transactions
        .filter(t => t.type === 'expense' && t.referenceType === 'withdrawal')
        .reduce((sum, t) => sum + t.amount, 0));

      const totalExpenses = Math.abs(transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0));

      const netBalance = totalSales + totalPayments - totalExpenses;
      const cashOnHand = netBalance - totalWithdrawals;

      // Contar transacciones pendientes de sincronización
      const pendingSync = transactions.filter(t => t.syncStatus === 'pending').length;

      return {
        totalSales,
        totalPayments,
        totalWithdrawals,
        totalExpenses,
        netBalance,
        cashOnHand,
        pendingSync
      };
    } catch (error) {
      console.error('Error obteniendo resumen de transacciones:', error);
      throw error;
    }
  }

  /**
   * Obtener historial de transacciones
   */
  async getTransactionHistory(limit: number = 50): Promise<CashTransaction[]> {
    if (!this.gymId) {
      console.error('❌ CashRegisterService: gymId no configurado');
      throw new Error('Gym ID not configured');
    }

    try {
      const transactions = await firebaseService.getCashTransactions();
      return transactions
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, limit);
    } catch (error) {
      console.error('Error obteniendo historial de transacciones:', error);
      throw error;
    }
  }

  // ===== FUNCIONALIDADES ADICIONALES =====

  /**
   * Buscar estudiantes por nombre o código
   */
  async searchStudents(query: string): Promise<User[]> {
    if (!this.gymId) {
      console.error('❌ CashRegisterService: gymId no configurado');
      throw new Error('Gym ID not configured');
    }

    try {
      const users = await firebaseService.getUsers();
      return users.filter(user => 
        user.role === 'client' && 
        (user.name.toLowerCase().includes(query.toLowerCase()) ||
         user.code.includes(query))
      );
    } catch (error) {
      console.error('Error buscando estudiantes:', error);
      throw error;
    }
  }

  /**
   * Obtener información de un estudiante
   */
  async getStudentInfo(studentId: string): Promise<User | null> {
    if (!this.gymId) {
      console.error('❌ CashRegisterService: gymId no configurado');
      throw new Error('Gym ID not configured');
    }

    try {
      const users = await firebaseService.getUsers();
      return users.find(user => user.id === studentId && user.role === 'client') || null;
    } catch (error) {
      console.error('Error obteniendo información del estudiante:', error);
      throw error;
    }
  }

  /**
   * Generar reporte de caja por fecha
   */
  async generateCashReport(date: Date): Promise<{
    date: string;
    summary: CashTransactionSummary;
    transactions: CashTransaction[];
  }> {
    if (!this.gymId) {
      console.error('❌ CashRegisterService: gymId no configurado');
      throw new Error('Gym ID not configured');
    }

    try {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      const summary = await this.getTransactionSummary(startOfDay, endOfDay);
      const transactions = await firebaseService.getCashTransactions(startOfDay, endOfDay);

      return {
        date: date.toISOString().split('T')[0],
        summary,
        transactions: transactions.sort((a, b) => 
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        )
      };
    } catch (error) {
      console.error('Error generando reporte de caja:', error);
      throw error;
    }
  }

  /**
   * Generar reporte de ventas por período
   */
  async generateSalesReport(startDate: Date, endDate: Date): Promise<{
    period: { start: string; end: string };
    totalSales: number;
    totalItems: number;
    salesByCategory: Record<string, { quantity: number; revenue: number }>;
    topProducts: Array<{ name: string; quantity: number; revenue: number }>;
  }> {
    if (!this.gymId) {
      console.error('❌ CashRegisterService: gymId no configurado');
      throw new Error('Gym ID not configured');
    }

    try {
      const sales = await firebaseService.getSales(startDate, endDate);
      
      const totalSales = sales.reduce((sum, sale) => sum + sale.total, 0);
      const totalItems = sales.reduce((sum, sale) => 
        sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
      );

      // Agrupar por categoría
      const salesByCategory: Record<string, { quantity: number; revenue: number }> = {};
      sales.forEach(sale => {
        sale.items.forEach(item => {
          if (!salesByCategory[item.category]) {
            salesByCategory[item.category] = { quantity: 0, revenue: 0 };
          }
          salesByCategory[item.category].quantity += item.quantity;
          salesByCategory[item.category].revenue += item.quantity * item.price;
        });
      });

      // Productos más vendidos
      const productSales: Record<string, { quantity: number; revenue: number }> = {};
      sales.forEach(sale => {
        sale.items.forEach(item => {
          if (!productSales[item.name]) {
            productSales[item.name] = { quantity: 0, revenue: 0 };
          }
          productSales[item.name].quantity += item.quantity;
          productSales[item.name].revenue += item.quantity * item.price;
        });
      });

      const topProducts = Object.entries(productSales)
        .map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 10);

      return {
        period: {
          start: startDate.toISOString().split('T')[0],
          end: endDate.toISOString().split('T')[0]
        },
        totalSales,
        totalItems,
        salesByCategory,
        topProducts
      };
    } catch (error) {
      console.error('Error generando reporte de ventas:', error);
      throw error;
    }
  }
}

// Crear instancia global del servicio
const cashRegisterService = new CashRegisterService();

// Exportar tanto la instancia como la clase
export default cashRegisterService;
export { cashRegisterService }; 