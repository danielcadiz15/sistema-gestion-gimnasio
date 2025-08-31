export interface User {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  role: 'client' | 'professor' | 'secretary' | 'admin';
  status: 'active' | 'inactive' | 'suspended';
  code: string; // Código de acceso
  gymId: string;
  photoURL?: string; // URL de la foto del usuario
  
  // Planes y cupones (solo para clientes)
  plan?: 'monthly' | 'coupons';
  remainingCoupons?: number;
  remainingDays?: number;
  couponExpiryDate?: string;
  couponPurchaseDate?: string;
  
  // Descuentos para venta de cupones
  discountPercentage?: number; // 0-100, porcentaje de descuento
  
  // Información adicional
  birthday?: string;
  dni?: string; // Número de DNI para acceso
  enrollmentDate?: string; // Fecha de inscripción
  qrCode?: string;
  
  // Configuración de profesores y secretarias
  hourlyRate?: number;
  commissionType?: 'percentage' | 'fixed_amount' | 'per_hour' | 'per_student';
  commissionValue?: number; // Valor de la comisión según el tipo
  workSchedule?: Array<{
    day: string;
    startTime: string;
    endTime: string;
    description?: string;
  }>;
  
  // Métodos de acceso
  accessMethods: {
    fingerprint?: string;
    facial?: string;
    code: string;
  };
  
  // Timestamps
  createdAt: string;
  updatedAt: string;
}

export interface GymConfig {
  gymId: string;
  name: string;
  address: string;
  phone?: string;
  email?: string;
  adminPin: string;
  kioskPin: string;
  kioskMode: boolean;
  facialRecognition: boolean;
  facialConfidence: number;
  alertOnExpired: boolean;
  autoBackup: boolean;
  backupTime?: string;
  maxCapacity: number;
}

export interface CheckInStatus {
  type: 'success' | 'error' | 'expired';
  message: string;
  userName?: string;
  professor?: string;
  remaining?: string;
  details?: string;
  shouldBlink?: boolean;
  shouldPlaySound?: boolean;
}

export interface Attendance {
  id: string;
  userId: string;
  userName: string;
  userRole: 'client' | 'professor' | 'secretary' | 'admin';
  gymId: string;
  checkIn: string;
  checkOut?: string;
  duration?: number; // En minutos (solo para profesores y secretarias)
  facialCaptureIn?: string; // URL de la foto al ingresar
  facialCaptureOut?: string; // URL de la foto al salir (solo para profesores/secretarias)
  accessCodeUsed?: string; // Código de acceso utilizado para el check-in
  verificationData?: {
    timestamp: string; // Momento exacto del check-in
    deviceInfo?: string; // Información del dispositivo (opcional)
    location?: string; // Ubicación del check-in (opcional)
  };
  syncStatus: 'pending' | 'synced' | 'error';
  offlineCreated: boolean;
  createdAt: string;
}

// Nuevas interfaces para gestión de cuotas y profesores
export interface Payment {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  paymentType: 'monthly' | 'coupons' | 'personal';
  quantity?: number; // Para cupones
  months?: number; // Para mensualidades
  paymentMethod: 'cash' | 'card' | 'transfer' | 'mercadopago';
  timestamp: string;
  cashierId: string;
  cashierName: string;
  notes?: string;
  gymId: string;
  syncStatus?: 'pending' | 'synced' | 'error';
}



export interface ProfessorStats {
  professorId: string;
  professorName: string;
  totalStudents: number;
  totalHours: number;
  totalSessions: number;
  averageSessionDuration: number;
  monthlyEarnings: number;
  studentsList: Array<{
    studentId: string;
    studentName: string;
    sessionsCount: number;
    totalHours: number;
    lastSession: string;
  }>;
}

export interface ExpiredUserAlert {
  id: string;
  userId: string;
  userName: string;
  alertType: 'payment_expired' | 'coupons_expired' | 'days_expired';
  message: string;
  timestamp: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  gymId: string;
}

export interface Product {
  id: string;
  name: string;
  price: number; // Precio final de venta (sin IVA)
  stock: number;
  category: string;
  barcode?: string;
  cost: number;
  description?: string;
  minStock: number;
  gymId: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Sale {
  id: string;
  items: CartItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  timestamp: string;
  cashierId: string;
  cashierName: string;
  paymentMethod: 'cash' | 'card' | 'transfer' | 'mercadopago';
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  gymId: string;
  syncStatus?: 'pending' | 'synced' | 'error';
}

export interface Notification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  timestamp: string;
  read: boolean;
  gymId: string;
  userId?: string;
}

export type NotificationType = 'success' | 'error' | 'warning' | 'info';



export interface CashRegister {
  id: string;
  openingAmount: number;
  closingAmount: number;
  totalIncome: number;
  totalExpenses: number;
  openingTime: string;
  closingTime?: string;
  cashierId: string;
  cashierName: string;
  status: 'open' | 'closed';
  transactions: CashTransaction[];
  notes?: string;
  gymId: string;
  syncStatus?: 'pending' | 'synced' | 'error';
}

export interface Expense {
  id: string;
  category: string;
  amount: number;
  description: string;
  date: string;
  paymentMethod: 'cash' | 'card' | 'transfer' | 'mercadopago';
  recurring: boolean;
  frequency?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  nextDueDate?: string;
  cashierId: string;
  cashierName: string;
  gymId: string;
  syncStatus?: 'pending' | 'synced' | 'error';
}

export interface ProductPurchase {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  supplier?: string;
  purchaseDate: string;
  cashierId: string;
  cashierName: string;
  notes?: string;
  gymId: string;
  syncStatus?: 'pending' | 'synced' | 'error';
}

// Nuevas interfaces para las funcionalidades solicitadas
export interface FacialCapture {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  imageUrl: string;
  timestamp: string;
  accessCode: string;
  gymId: string;
  syncStatus?: 'pending' | 'synced' | 'error';
}

export interface BirthdayAlert {
  id: string;
  userId: string;
  userName: string;
  birthday: string;
  alertType: 'day_before' | 'birthday_day';
  message: string;
  timestamp: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  gymId: string;
}

export interface CouponExpiryAlert {
  id: string;
  userId: string;
  userName: string;
  remainingCoupons: number;
  expiryDate: string;
  daysUntilExpiry: number;
  alertType: 'approaching' | 'expired' | 'low_coupons';
  message: string;
  timestamp: string;
  acknowledged: boolean;
  gymId: string;
}

export interface ProfessorAttendance {
  id: string;
  professorId: string;
  professorName: string;
  checkIn: string;
  checkOut?: string;
  duration?: number;
  hourlyRate: number;
  commissionType: 'percentage' | 'fixed_amount' | 'per_hour' | 'per_student';
  commissionValue: number;
  totalEarnings?: number;
  gymId: string;
  syncStatus?: 'pending' | 'synced' | 'error';
}

export interface CashWithdrawal {
  id: string;
  amount: number;
  reason: string;
  withdrawnBy: string;
  withdrawnByRole: string;
  timestamp: string;
  notes?: string;
  gymId: string;
  syncStatus?: 'pending' | 'synced' | 'error';
}

export interface StockAlert {
  id: string;
  productId: string;
  productName: string;
  currentStock: number;
  minStock: number;
  alertType: 'low_stock' | 'out_of_stock';
  message: string;
  timestamp: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  gymId: string;
}

// ===== SISTEMA DE CAJA INTEGRADO =====

export interface CashTransaction {
  id: string;
  type: 'sale_income' | 'payment_income' | 'expense' | 'cupon_sale' | 'professor_payment';
  amount: number; // Positivo para ingresos, negativo para gastos
  description: string;
  timestamp: string;
  referenceId: string;
  referenceType: 'sale' | 'payment' | 'withdrawal' | 'gym_expense' | 'cupon_sale' | 'professor_payment';
  cashierId: string;
  cashierName: string;
  paymentMethod: 'cash' | 'card' | 'transfer' | 'mercadopago';
  customerName?: string;
  notes?: string;
  gymId: string;
  cashBox: 'cash' | 'mercadopago' | 'main'; // Nueva caja separada
  syncStatus?: 'pending' | 'synced' | 'error';
  
  // Campos específicos para venta de cupones
  cuponQuantity?: number; // Cantidad de cupones vendidos
  cuponPrice?: number; // Precio por cupón
  discountApplied?: number; // Descuento aplicado en pesos
  originalAmount?: number; // Monto original antes del descuento
}

export interface CashBalance {
  totalSales: number;
  totalPayments: number;
  totalExpenses: number;
  netBalance: number;
  cashBoxBalance: number; // Balance de caja de efectivo
  mercadopagoBalance: number; // Balance de MercadoPago
  lastUpdated: string;
  gymId: string;
}

export interface ProfessorCommission {
  id: string;
  professorId: string;
  professorName: string;
  commissionType: 'percentage' | 'fixed_amount' | 'per_hour' | 'per_student';
  commissionValue: number;
  description: string;
  startDate: string;
  endDate?: string;
  isActive: boolean;
  gymId: string;
  createdAt: string;
  updatedAt: string;
}

export interface StaffTimeTracking {
  id: string;
  staffId: string;
  staffName: string;
  staffRole: 'professor' | 'secretary';
  date: string;
  checkIn: string;
  checkOut?: string;
  totalHours?: number;
  hourlyRate?: number;
  totalEarnings?: number;
  commissionEarnings?: number;
  notes?: string;
  gymId: string;
  syncStatus: 'pending' | 'synced' | 'error';
  createdAt: string;
}

// ===== SISTEMA DE PAGOS PARA PROFESORES =====

export interface ProfessorPayment {
  id?: string;
  professorId: string;
  professorName: string;
  period: string; // 'current_week', 'current_month', 'last_month', 'last_3_months'
  startDate: string;
  endDate: string;
  totalHours: number;
  hourlyRate: number;
  totalAmount: number;
  attendanceIds: string[]; // IDs de las asistencias incluidas en el pago
  status: 'pending' | 'paid' | 'cancelled';
  createdAt: string;
  paidAt?: string;
  notes?: string;
  gymId?: string;
}

// ===== HISTORIAL DE ELIMINACIONES =====

export interface DeletionHistory {
  id: string;
  deletedUserId: string;
  deletedUserName: string;
  deletedUserRole: 'client' | 'professor' | 'secretary' | 'admin';
  deletedUserData: {
    code: string;
    dni?: string;
    email?: string;
    birthday?: string;
    status: string;
    remainingCoupons?: number;
    hourlyRate?: number;
    createdAt: string;
    updatedAt: string;
  };
  deletedByUserId: string;
  deletedByUserName: string;
  deletedByUserRole: string;
  deletionReason?: string;
  deletionDate: string;
  gymId: string;
}