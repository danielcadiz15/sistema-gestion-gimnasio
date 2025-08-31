import { Payment, ProfessorPayment, ProfessorStats, ExpiredUserAlert, User, Attendance } from '../types';
import firebaseService from './firebase.service';
import cashRegisterService from './cashRegister.service';

class PaymentService {
  // Registrar un nuevo pago
  async createPayment(payment: Omit<Payment, 'id'>): Promise<string> {
    try {
      const paymentId = `payment_${Date.now()}`;
      
      // Limpiar campos undefined antes de guardar en Firebase
      const cleanPayment: any = {
        id: paymentId,
        userId: payment.userId,
        userName: payment.userName,
        amount: payment.amount,
        paymentType: payment.paymentType,
        paymentMethod: payment.paymentMethod,
        timestamp: payment.timestamp,
        cashierId: payment.cashierId,
        cashierName: payment.cashierName,
        gymId: payment.gymId,
        syncStatus: payment.syncStatus || 'pending'
      };

      // Solo agregar campos opcionales si tienen valor
      if (payment.quantity !== undefined) {
        cleanPayment.quantity = payment.quantity;
      }
      if (payment.months !== undefined) {
        cleanPayment.months = payment.months;
      }
      if (payment.notes !== undefined) {
        cleanPayment.notes = payment.notes;
      }

      await firebaseService.addDocument('payments', cleanPayment);

      // Registrar el pago en la caja
      await cashRegisterService.registerPaymentIncome(cleanPayment);

      // Actualizar el usuario con la información del pago
      const user = await firebaseService.getUser(cleanPayment.userId);
      if (user) {
        const updates: Partial<User> = {
          status: 'active'
        };

        if (cleanPayment.paymentType === 'monthly' && cleanPayment.months) {
          updates.remainingDays = (user.remainingDays || 0) + (cleanPayment.months * 30);
        } else if (cleanPayment.paymentType === 'coupons' && cleanPayment.quantity) {
          updates.remainingCoupons = (user.remainingCoupons || 0) + cleanPayment.quantity;
        }

        await firebaseService.updateUser(cleanPayment.userId, updates);
      }

      // Crear notificación de pago exitoso
      await firebaseService.createNotification(
        `Pago registrado: ${cleanPayment.userName} - $${cleanPayment.amount}`,
        'success'
      );

      return paymentId;
    } catch (error) {
      console.error('Error creando pago:', error);
      throw error;
    }
  }

  // Obtener pagos de un usuario
  async getUserPayments(userId: string): Promise<Payment[]> {
    try {
      const payments = await firebaseService.getDocuments('payments', [{
        field: 'userId',
        operator: '==',
        value: userId
      }]);
      return payments as Payment[];
    } catch (error) {
      console.error('Error obteniendo pagos del usuario:', error);
      return [];
    }
  }

  // Verificar si un usuario tiene cuota vencida
  async checkUserPaymentStatus(user: User): Promise<{
    isExpired: boolean;
    daysRemaining: number;
    couponsRemaining: number;
    alertMessage?: string;
  }> {
    const now = new Date();
    let isExpired = false;
    let alertMessage = '';

    if (user.plan === 'monthly') {
      const daysRemaining = user.remainingDays || 0;
      if (daysRemaining <= 0) {
        isExpired = true;
        alertMessage = 'Mensualidad vencida';
      } else if (daysRemaining <= 7) {
        alertMessage = `Mensualidad vence en ${daysRemaining} días`;
      }
    } else if (user.plan === 'coupons') {
      const couponsRemaining = user.remainingCoupons || 0;
      if (couponsRemaining <= 0) {
        isExpired = true;
        alertMessage = 'Cupones agotados';
      } else if (couponsRemaining <= 3) {
        alertMessage = `Solo quedan ${couponsRemaining} cupones`;
      }
    }

    return {
      isExpired,
      daysRemaining: user.remainingDays || 0,
      couponsRemaining: user.remainingCoupons || 0,
      alertMessage: alertMessage || undefined
    };
  }

  // Crear alerta de usuario vencido
  async createExpiredUserAlert(user: User, alertType: 'payment_expired' | 'coupons_expired' | 'days_expired'): Promise<void> {
    try {
      const alertId = `alert_${Date.now()}`;
      const alert: ExpiredUserAlert = {
        id: alertId,
        userId: user.id,
        userName: user.name,
        alertType,
        message: alertType === 'payment_expired' ? 'Mensualidad vencida' :
                alertType === 'coupons_expired' ? 'Cupones agotados' : 'Días agotados',
        timestamp: new Date().toISOString(),
        acknowledged: false,
        gymId: user.gymId
      };

      await firebaseService.addDocument('expiredUserAlerts', alert);

      // Crear notificación para administradores
      await firebaseService.createNotification(
        `ALERTA: ${user.name} tiene cuota vencida`,
        'warning'
      );
    } catch (error) {
      console.error('Error creando alerta de usuario vencido:', error);
    }
  }

  // Obtener estadísticas de un profesor
  async getProfessorStats(professorId: string, period?: string): Promise<ProfessorStats | null> {
    try {
      const now = new Date();
      const startOfMonth = period ? new Date(period + '-01') : new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(startOfMonth.getFullYear(), startOfMonth.getMonth() + 1, 0);

      // Obtener asistencias del profesor (solo staff time tracking)
      const staffTimeTracking = await firebaseService.getDocuments('staffTimeTracking', [{
        field: 'staffId',
        operator: '==',
        value: professorId
      }]) as any[];

      // Filtrar por período
      const periodTimeTracking = staffTimeTracking.filter(tt => {
        const checkInDate = new Date(tt.checkIn);
        return checkInDate >= startOfMonth && checkInDate <= endOfMonth;
      });

      // Calcular estadísticas
      const totalSessions = periodTimeTracking.length;
      const totalHours = periodTimeTracking.reduce((sum, tt) => {
        if (tt.duration) {
          return sum + tt.duration;
        }
        return sum;
      }, 0);

      // En esta versión no hay estudiantes asignados, solo contamos sesiones
      const studentsList: Array<{
        studentId: string;
        studentName: string;
        sessionsCount: number;
        totalHours: number;
        lastSession: string;
      }> = []; // Lista vacía ya que no hay asignación de estudiantes

      const professor = await firebaseService.getUser(professorId);
      if (!professor) return null;

      return {
        professorId,
        professorName: professor.name,
        totalStudents: 0, // No hay estudiantes asignados en esta versión
        totalHours,
        totalSessions,
        averageSessionDuration: totalSessions > 0 ? totalHours / totalSessions : 0,
        monthlyEarnings: 0, // Se calculará según las tarifas configuradas
        studentsList
      };
    } catch (error) {
      console.error('Error obteniendo estadísticas del profesor:', error);
      return null;
    }
  }

  // Calcular pago de profesor
  async calculateProfessorPayment(professorId: string, period: string): Promise<ProfessorPayment | null> {
    try {
      const stats = await this.getProfessorStats(professorId, period);
      if (!stats) return null;

      // Tarifa por hora configurada
      const hourlyRate = 20; // $20 por hora (se puede obtener del usuario)
      const totalAmount = stats.totalHours * hourlyRate;

      const payment: ProfessorPayment = {
        professorId,
        professorName: stats.professorName,
        period,
        startDate: new Date().toISOString(), // Se puede mejorar para obtener fechas reales
        endDate: new Date().toISOString(),
        totalHours: stats.totalHours,
        hourlyRate,
        totalAmount,
        attendanceIds: [], // Se puede mejorar para incluir IDs reales
        status: 'pending',
        createdAt: new Date().toISOString(),
        notes: `Pago por ${stats.totalHours} horas trabajadas`
      };

      return payment;
    } catch (error) {
      console.error('Error calculando pago del profesor:', error);
      return null;
    }
  }

  // Registrar pago de profesor
  async registerProfessorPayment(payment: ProfessorPayment): Promise<void> {
    try {
      await firebaseService.createProfessorPayment(payment);
      
      await firebaseService.createNotification(
        `Pago registrado para profesor ${payment.professorName}: $${payment.totalAmount}`,
        'success'
      );
    } catch (error) {
      console.error('Error registrando pago del profesor:', error);
      throw error;
    }
  }

  // Obtener alertas de usuarios vencidos
  async getExpiredUserAlerts(): Promise<ExpiredUserAlert[]> {
    try {
      const alerts = await firebaseService.getDocuments('expiredUserAlerts', [{
        field: 'acknowledged',
        operator: '==',
        value: false
      }]);
      return alerts as ExpiredUserAlert[];
    } catch (error) {
      console.error('Error obteniendo alertas de usuarios vencidos:', error);
      return [];
    }
  }

  // Marcar alerta como reconocida
  async acknowledgeAlert(alertId: string, acknowledgedBy: string): Promise<void> {
    try {
      await firebaseService.updateDocument('expiredUserAlerts', alertId, {
        acknowledged: true,
        acknowledgedBy,
        acknowledgedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error marcando alerta como reconocida:', error);
    }
  }
}

export default new PaymentService(); 