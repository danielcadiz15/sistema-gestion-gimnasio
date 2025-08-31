import { z } from 'zod';

// Esquema de validación para usuarios
export const UserSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Nombre es requerido'),
  email: z.string().email('Email inválido').optional(),
  phone: z.string().optional(),
  role: z.enum(['admin', 'client', 'professor', 'secretary']),
  status: z.enum(['active', 'inactive', 'suspended']),
  code: z.string().min(1, 'Código de acceso es requerido'),
  gymId: z.string().min(1, 'ID del gimnasio es requerido'),
  
  // Planes y cupones (solo para clientes)
  plan: z.enum(['monthly', 'coupons']).optional(),
  remainingCoupons: z.number().optional(),
  remainingDays: z.number().optional(),
  couponExpiryDate: z.string().optional(),
  couponPurchaseDate: z.string().optional(),
  
  // Información adicional
  birthday: z.string().optional(),
  dni: z.string().optional(),
  enrollmentDate: z.string().optional(),
  qrCode: z.string().optional(),
  
  // Configuración de profesores y secretarias
  hourlyRate: z.number().optional(),
  commissionType: z.enum(['percentage', 'fixed_amount', 'per_hour', 'per_student']).optional(),
  commissionValue: z.number().optional(),
  workSchedule: z.array(z.object({
    day: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    description: z.string().optional()
  })).optional(),
  
  // Métodos de acceso
  accessMethods: z.object({
    fingerprint: z.string().optional(),
    facial: z.string().optional(),
    code: z.string()
  }),
  
  // Timestamps
  createdAt: z.string(),
  updatedAt: z.string()
});

// Esquema de validación para pagos
export const PaymentSchema = z.object({
  id: z.string(),
  userId: z.string(),
  userName: z.string(),
  amount: z.number().positive('El monto debe ser positivo'),
  paymentType: z.enum(['monthly', 'coupons']),
  paymentMethod: z.enum(['cash', 'card', 'transfer', 'mercadopago']),
  timestamp: z.string(),
  cashierId: z.string(),
  cashierName: z.string(),
  gymId: z.string(),
  quantity: z.number().optional(),
  months: z.number().optional(),
  notes: z.string().optional(),
  syncStatus: z.enum(['pending', 'synced', 'error']).optional()
});

// Esquema de validación para ventas
export const SaleSchema = z.object({
  id: z.string(),
  items: z.array(z.object({
    id: z.string(),
    name: z.string(),
    price: z.number(),
    quantity: z.number()
  })),
  subtotal: z.number(),
  tax: z.number(),
  discount: z.number(),
  total: z.number(),
  paymentMethod: z.enum(['cash', 'card', 'transfer', 'mercadopago']),
  cashierId: z.string(),
  cashierName: z.string(),
  customerName: z.string().optional(),
  customerEmail: z.string().email().optional(),
  customerPhone: z.string().optional(),
  gymId: z.string(),
  timestamp: z.string(),
  syncStatus: z.enum(['pending', 'synced', 'error']).optional()
});

// Esquema de validación para asistencias
export const AttendanceSchema = z.object({
  id: z.string(),
  userId: z.string(),
  userName: z.string(),
  userRole: z.enum(['client', 'professor', 'secretary', 'admin']),
  checkIn: z.string(),
  checkOut: z.string().optional(),
  duration: z.number().optional(),
  facialCaptureIn: z.string().optional(),
  facialCaptureOut: z.string().optional(),
  gymId: z.string(),
  syncStatus: z.enum(['pending', 'synced', 'error']).optional(),
  offlineCreated: z.boolean().optional(),
  createdAt: z.string()
});

// Esquema de validación para transacciones de caja
export const CashTransactionSchema = z.object({
  id: z.string(),
  type: z.enum(['sale_income', 'payment_income', 'expense', 'withdrawal']),
  amount: z.number(),
  description: z.string(),
  timestamp: z.string(),
  referenceId: z.string().optional(),
  referenceType: z.string().optional(),
  cashierId: z.string(),
  cashierName: z.string(),
  paymentMethod: z.enum(['cash', 'card', 'transfer', 'mercadopago']).optional(),
  customerName: z.string().optional(),
  cashBox: z.enum(['cash', 'mercadopago']),
  gymId: z.string()
});

// Esquema de validación para alertas de usuarios vencidos
export const ExpiredUserAlertSchema = z.object({
  id: z.string(),
  userId: z.string(),
  userName: z.string(),
  alertType: z.enum(['payment_expired', 'coupons_expired', 'days_expired']),
  message: z.string(),
  timestamp: z.string(),
  acknowledged: z.boolean(),
  gymId: z.string()
});

// Esquema de validación para comisiones de profesores
export const ProfessorCommissionSchema = z.object({
  id: z.string(),
  professorId: z.string(),
  professorName: z.string(),
  commissionType: z.enum(['percentage', 'fixed_amount', 'per_hour', 'per_student']),
  commissionValue: z.number(),
  period: z.string(),
  totalAmount: z.number(),
  paymentStatus: z.enum(['pending', 'paid']),
  gymId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string()
});

// Esquema de validación para seguimiento de tiempo del personal
export const StaffTimeTrackingSchema = z.object({
  id: z.string(),
  staffId: z.string(),
  staffName: z.string(),
  staffRole: z.enum(['professor', 'secretary', 'admin']),
  checkIn: z.string(),
  checkOut: z.string(),
  duration: z.number(),
  facialCaptureIn: z.string().optional(),
  facialCaptureOut: z.string().optional(),
  gymId: z.string(),
  syncStatus: z.enum(['pending', 'synced', 'error']).optional(),
  offlineCreated: z.boolean().optional(),
  createdAt: z.string()
});

// Esquema de validación para configuración del gimnasio
export const GymConfigSchema = z.object({
  gymId: z.string(),
  name: z.string(),
  address: z.string(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  adminPin: z.string(),
  kioskPin: z.string(),
  kioskMode: z.boolean(),
  facialRecognition: z.boolean(),
  facialConfidence: z.number(),
  alertOnExpired: z.boolean(),
  autoBackup: z.boolean(),
  backupTime: z.string().optional(),
  maxCapacity: z.number()
});

// Esquemas de validación para check-in
export const CheckInStatusSchema = z.object({
  type: z.enum(['success', 'error', 'expired']),
  message: z.string().min(1, 'Mensaje es requerido'),
  userName: z.string().optional(),
  professor: z.string().optional(),
  remaining: z.string().optional(),
  details: z.string().optional()
});

// Esquemas de validación para productos
export const ProductSchema = z.object({
  id: z.string().min(1, 'ID es requerido'),
  name: z.string().min(1, 'Nombre del producto es requerido'),
  price: z.number().min(0, 'Precio no puede ser negativo'),
  stock: z.number().min(0, 'Stock no puede ser negativo'),
  category: z.string().min(1, 'Categoría es requerida'),
  barcode: z.string().optional(),
  cost: z.number().min(0, 'Costo no puede ser negativo'),
  description: z.string().optional(),
  minStock: z.number().min(0, 'Stock mínimo no puede ser negativo'),
  gymId: z.string().min(1, 'Gym ID es requerido')
});

// Esquemas de validación para items del carrito
export const CartItemSchema = ProductSchema.extend({
  quantity: z.number().min(1, 'Cantidad debe ser al menos 1')
});

// Esquemas de validación para notificaciones
export const NotificationSchema = z.object({
  id: z.string().min(1, 'ID es requerido'),
  message: z.string().min(1, 'Mensaje es requerido'),
  type: z.enum(['success', 'error', 'warning', 'info']),
  timestamp: z.string().min(1, 'Timestamp es requerido'),
  read: z.boolean(),
  gymId: z.string().min(1, 'Gym ID es requerido'),
  userId: z.string().optional()
});

// Función helper para validar datos (lanza error si falla)
export const validateData = <T>(schema: z.ZodSchema<T>, data: unknown): T => {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors = error.issues.map(err => `${err.path.join('.')}: ${err.message}`).join(', ');
      throw new Error(`Error de validación: ${errors}`);
    }
    throw error;
  }
};

// Función helper para validar datos de forma segura (no lanza error)
export const validateDataSafe = <T>(schema: z.ZodSchema<T>, data: unknown): { success: true; data: T } | { success: false; errors: string[] } => {
  try {
    const result = schema.parse(data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors = error.issues.map(err => `${err.path.join('.')}: ${err.message}`);
      return { success: false, errors };
    }
    return { success: false, errors: ['Error de validación desconocido'] };
  }
};

// Exportar tipos inferidos de los esquemas
export type ValidatedUser = z.infer<typeof UserSchema>;
export type ValidatedPayment = z.infer<typeof PaymentSchema>;
export type ValidatedSale = z.infer<typeof SaleSchema>;
export type ValidatedAttendance = z.infer<typeof AttendanceSchema>;
export type ValidatedGymConfig = z.infer<typeof GymConfigSchema>;
export type ValidatedCheckInStatus = z.infer<typeof CheckInStatusSchema>;
export type ValidatedProduct = z.infer<typeof ProductSchema>;
export type ValidatedCartItem = z.infer<typeof CartItemSchema>;
export type ValidatedNotification = z.infer<typeof NotificationSchema>; 