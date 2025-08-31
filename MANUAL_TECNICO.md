# 🔧 MANUAL TÉCNICO - SISTEMA DE GIMNASIO

## 🎯 **INFORMACIÓN TÉCNICA DEL SISTEMA**

### **Stack Tecnológico:**
- **Frontend**: React 19 + TypeScript
- **Backend**: Firebase (Firestore, Authentication, Storage)
- **Estado**: React Context API + React Query
- **Validación**: Zod
- **UI/UX**: CSS personalizado + Responsive Design
- **Biometría**: face-api.js, @zxing/browser
- **QR Codes**: qrcode, qr-scanner

### **Arquitectura del Sistema:**
```
src/
├── components/          # Componentes React
├── contexts/           # Contextos de estado
├── services/           # Servicios de Firebase
├── types/              # Tipos TypeScript
├── utils/              # Utilidades y helpers
└── firebase/           # Configuración de Firebase
```

---

## 🚀 **INSTALACIÓN Y CONFIGURACIÓN**

### **1. Requisitos del Sistema:**
- **Node.js**: Versión 18 o superior
- **npm**: Versión 9 o superior
- **Firebase CLI**: Versión 14 o superior
- **Navegador**: Chrome, Firefox, Safari, Edge (versiones modernas)

### **2. Configuración del Entorno:**
```bash
# Clonar repositorio
git clone [URL_DEL_REPOSITORIO]
cd gimnasio-app

# Instalar dependencias
npm install

# Configurar variables de entorno
cp env.example .env
```

### **3. Variables de Entorno Requeridas:**
```env
# Firebase Configuration
REACT_APP_FIREBASE_API_KEY=tu_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=tu_proyecto.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=tu_proyecto_id
REACT_APP_FIREBASE_STORAGE_BUCKET=tu_proyecto.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=123456789
REACT_APP_FIREBASE_APP_ID=1:123456789:web:abcdef123456
REACT_APP_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX

# Gym Configuration
REACT_APP_GYM_ID=gym_001
REACT_APP_GYM_NAME=Gimnasio Zeus
REACT_APP_GYM_ADDRESS=Av. Principal 123, Ciudad

# Security
REACT_APP_ENCRYPTION_KEY=tu_clave_de_encriptacion
REACT_APP_JWT_SECRET=tu_jwt_secret
```

---

## 🏗️ **ESTRUCTURA DE DATOS**

### **1. Colecciones de Firestore:**

#### **Users Collection:**
```typescript
interface User {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  role: 'client' | 'professor' | 'secretary' | 'admin';
  status: 'active' | 'inactive' | 'suspended';
  code: string; // Código de acceso
  gymId: string;
  
  // Planes y cupones
  plan: 'monthly' | 'coupons';
  remainingCoupons?: number;
  remainingDays?: number;
  couponExpiryDate?: string;
  couponPurchaseDate?: string;
  
  // Información adicional
  birthday?: string;
  dni?: string;
  qrCode?: string;
  
  // Configuración de profesores
  hourlyRate?: number;
  commissionPercentage?: number;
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
```

#### **Attendance Collection:**
```typescript
interface Attendance {
  id: string;
  userId: string;
  userName: string;
  gymId: string;
  checkIn: string;
  checkOut?: string;
  duration?: number; // En minutos
  syncStatus: 'pending' | 'synced' | 'error';
  offlineCreated: boolean;
  createdAt: string;
}
```

#### **Products Collection:**
```typescript
interface Product {
  id: string;
  name: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  category: string;
  barcode?: string;
  description?: string;
  gymId: string;
  createdAt: string;
  updatedAt: string;
}
```

#### **Sales Collection:**
```typescript
interface Sale {
  id: string;
  items: CartItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  timestamp: string;
  cashierId: string;
  cashierName: string;
  paymentMethod: 'cash' | 'card' | 'transfer';
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  gymId: string;
  syncStatus: 'pending' | 'synced' | 'error';
}
```

#### **Payments Collection:**
```typescript
interface Payment {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  paymentType: 'monthly' | 'coupons' | 'renewal';
  paymentMethod: 'cash' | 'card' | 'transfer';
  quantity?: number; // Para cupones
  months?: number; // Para mensualidades
  timestamp: string;
  cashierId: string;
  cashierName: string;
  notes?: string;
  gymId: string;
  syncStatus: 'pending' | 'synced' | 'error';
}
```

#### **CashTransactions Collection:**
```typescript
interface CashTransaction {
  id: string;
  type: 'sale_income' | 'payment_income' | 'expense';
  amount: number; // Positivo para ingresos, negativo para gastos
  description: string;
  timestamp: string;
  referenceId: string;
  referenceType: 'sale' | 'payment' | 'withdrawal';
  cashierId: string;
  cashierName: string;
  paymentMethod: 'cash' | 'card' | 'transfer';
  customerName?: string;
  notes?: string;
  gymId: string;
  syncStatus: 'pending' | 'synced' | 'error';
}
```

---

## 🔧 **SERVICIOS PRINCIPALES**

### **1. FirebaseService (`src/services/firebase.service.ts`)**

#### **Funcionalidades Principales:**
- **Gestión de Usuarios**: CRUD completo de usuarios
- **Gestión de Asistencias**: Registro y consulta de check-ins
- **Gestión de Productos**: Inventario y stock
- **Gestión de Ventas**: Registro de transacciones
- **Sincronización Offline**: Cola de operaciones pendientes
- **Persistencia Local**: Almacenamiento en localStorage

#### **Métodos Clave:**
```typescript
// Usuarios
createUser(user: Omit<User, 'id'>): Promise<string>
updateUser(userId: string, updates: Partial<User>): Promise<void>
getUsers(): Promise<User[]>
subscribeToUsers(callback: (users: User[]) => void): () => void

// Asistencias
createAttendance(attendance: Omit<Attendance, 'id'>): Promise<string>
getAttendance(startDate?: Date, endDate?: Date): Promise<Attendance[]>

// Productos
createProduct(product: Omit<Product, 'id'>): Promise<string>
updateProduct(productId: string, updates: Partial<Product>): Promise<void>
getProducts(): Promise<Product[]>

// Ventas
createSale(sale: Omit<Sale, 'id'>): Promise<string>
getSales(startDate?: Date, endDate?: Date): Promise<Sale[]>
```

#### **Sistema Offline:**
```typescript
// Cola de operaciones offline
private offlineQueue: any[] = [];

// Agregar a cola offline
addToOfflineQueue(operation: {
  type: 'create' | 'update' | 'delete';
  collection: string;
  id: string;
  data: any;
}): void

// Procesar cola cuando vuelve la conexión
processOfflineQueue(): Promise<void>
```

### **2. CashRegisterService (`src/services/cashRegister.service.ts`)**

#### **Funcionalidades:**
- **Registro de Ingresos**: Ventas y pagos de membresías
- **Registro de Gastos**: Gastos operativos y retiros
- **Balance de Caja**: Cálculo automático de saldo
- **Reportes Financieros**: Resúmenes y análisis
- **Búsqueda de Alumnos**: Para ventas y pagos

#### **Métodos Principales:**
```typescript
// Registro de transacciones
registerSaleIncome(sale: Sale): Promise<void>
registerPaymentIncome(payment: Payment | Omit<Payment, 'id'>): Promise<void>
registerExpense(withdrawal: CashWithdrawal): Promise<void>

// Consultas financieras
getCashBalance(): Promise<CashBalance>
getTransactionSummary(startDate?: Date, endDate?: Date): Promise<any>
getTransactionHistory(limit?: number): Promise<CashTransaction[]>

// Búsqueda de alumnos
searchStudents(query: string): Promise<User[]>
getStudentInfo(studentId: string): Promise<User | null>
```

### **3. PaymentService (`src/services/payment.service.ts`)**

#### **Funcionalidades:**
- **Creación de Pagos**: Procesamiento de cuotas y membresías
- **Validación de Datos**: Verificación antes de guardar
- **Integración con Caja**: Registro automático en sistema de caja
- **Manejo de Errores**: Gestión robusta de fallos

---

## 🎨 **COMPONENTES PRINCIPALES**

### **1. AdminPanel (`src/components/AdminPanel.tsx`)**

#### **Funcionalidades:**
- **Dashboard Principal**: Métricas y resumen del gimnasio
- **Gestión de Usuarios**: CRUD de alumnos y profesores
- **Gestión de Profesores**: Configuración laboral y horarios
- **Sistema de Caja**: Acceso a gestión financiera
- **Configuración**: Ajustes del sistema

#### **Estados Principales:**
```typescript
const [activeTab, setActiveTab] = useState<string>('dashboard');
const [users, setUsers] = useState<User[]>([]);
const [showProfessorModal, setShowProfessorModal] = useState(false);
const [selectedProfessor, setSelectedProfessor] = useState<User | null>(null);
```

### **2. CheckIn (`src/components/CheckIn.tsx`)**

#### **Funcionalidades:**
- **Check-in de Alumnos**: Verificación de cupones y membresías
- **Check-in de Personal**: Verificación de identidad con captura facial
- **Sistema de Alertas**: Notificaciones automáticas
- **Validación de Acceso**: Verificación de permisos

#### **Flujo de Check-in:**
```typescript
const handleCheckIn = async (code: string) => {
  // 1. Buscar usuario por código
  const user = await findUserByCode(code);
  
  // 2. Verificar acceso válido
  const hasValidAccess = validateUserAccess(user);
  
  // 3. Procesar check-in según rol
  if (user.role === 'professor' || user.role === 'secretary') {
    await handleStaffCheckIn(user);
  } else {
    await handleClientCheckIn(user);
  }
};
```

### **3. POSModule (`src/components/POSModule.tsx`)**

#### **Funcionalidades:**
- **Gestión de Productos**: Inventario y stock
- **Proceso de Venta**: Carrito y checkout
- **Búsqueda de Alumnos**: Para ventas vinculadas
- **Control de Inventario**: Alertas de stock bajo

#### **Estados del Carrito:**
```typescript
const [cart, setCart] = useState<CartItem[]>([]);
const [customerInfo, setCustomerInfo] = useState({
  name: '',
  email: '',
  phone: ''
});
const [selectedStudent, setSelectedStudent] = useState<User | null>(null);
```

### **4. IntegratedCashRegister (`src/components/IntegratedCashRegister.tsx`)**

#### **Funcionalidades:**
- **Balance de Caja**: Resumen financiero en tiempo real
- **Historial de Transacciones**: Movimientos recientes
- **Acceso Rápido**: Botones para operaciones comunes
- **Búsqueda de Alumnos**: Para procesar pagos

---

## 🔐 **SISTEMA DE AUTENTICACIÓN**

### **1. Roles y Permisos:**

#### **Administrador:**
- ✅ Acceso completo al sistema
- ✅ Gestión de usuarios y profesores
- ✅ Configuración del sistema
- ✅ Acceso a reportes financieros
- ✅ Gestión de caja completa

#### **Profesor:**
- ✅ Check-in personal
- ✅ Acceso a QR de asistencia
- ✅ Visualización de horarios
- ❌ Sin acceso administrativo

#### **Secretaria:**
- ✅ Check-in personal
- ✅ Gestión básica de usuarios
- ✅ Procesamiento de pagos
- ❌ Sin acceso a configuración

#### **Alumno:**
- ✅ Check-in personal
- ❌ Sin acceso administrativo

### **2. Flujo de Autenticación:**
```typescript
// 1. Login con email/password
const login = async (email: string, password: string) => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;
  
  // 2. Obtener datos del usuario desde Firestore
  const userData = await getUserData(user.uid);
  
  // 3. Establecer contexto del usuario
  setCurrentUser(userData);
  
  // 4. Redirigir según rol
  redirectBasedOnRole(userData.role);
};
```

---

## 📱 **FUNCIONALIDADES OFFLINE**

### **1. Arquitectura Offline:**

#### **Detección de Conexión:**
```typescript
const [isOnline, setIsOnline] = useState(navigator.onLine);

useEffect(() => {
  const handleOnline = () => setIsOnline(true);
  const handleOffline = () => setIsOnline(false);
  
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  
  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}, []);
```

#### **Cola de Operaciones:**
```typescript
// Agregar operación a cola offline
addToOfflineQueue(operation: OfflineOperation): void {
  this.offlineQueue.push(operation);
  localStorage.setItem(`offlineQueue_${this.gymId}`, JSON.stringify(this.offlineQueue));
}

// Procesar cola cuando vuelve la conexión
async processOfflineQueue(): Promise<void> {
  if (this.offlineQueue.length === 0) return;
  
  for (const operation of this.offlineQueue) {
    try {
      await this.processOfflineOperation(operation);
      this.offlineQueue = this.offlineQueue.filter(op => op !== operation);
    } catch (error) {
      console.error('Error procesando operación offline:', error);
    }
  }
  
  localStorage.setItem(`offlineQueue_${this.gymId}`, JSON.stringify(this.offlineQueue));
}
```

### **2. Persistencia Local:**
- **localStorage**: Almacenamiento de datos críticos
- **IndexedDB**: Para datos más complejos (opcional)
- **Service Workers**: Para funcionalidad offline avanzada (futuro)

---

## 🚨 **SISTEMA DE ALERTAS Y NOTIFICACIONES**

### **1. Tipos de Alertas:**

#### **Alertas de Cupones:**
```typescript
interface CouponExpiryAlert {
  id: string;
  userId: string;
  userName: string;
  remainingCoupons: number;
  expiryDate: string;
  daysUntilExpiry: number;
  type: 'warning' | 'critical';
  gymId: string;
  createdAt: string;
}
```

#### **Alertas de Cumpleaños:**
```typescript
interface BirthdayAlert {
  id: string;
  userId: string;
  userName: string;
  birthday: string;
  alertDate: string;
  type: 'day_before' | 'birthday';
  gymId: string;
  createdAt: string;
}
```

#### **Alertas de Stock:**
```typescript
interface StockAlert {
  id: string;
  productId: string;
  productName: string;
  currentStock: number;
  minStock: number;
  type: 'low_stock' | 'out_of_stock';
  gymId: string;
  createdAt: string;
}
```

### **2. Sistema de Notificaciones:**
```typescript
interface Notification {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
  read: boolean;
  userId?: string;
  gymId: string;
}
```

---

## 🔧 **CONFIGURACIÓN Y DEPLOY**

### **1. Configuración de Firebase:**

#### **firebase.json:**
```json
{
  "hosting": {
    "public": "build",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

#### **firestore.rules:**
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

### **2. Comandos de Deploy:**
```bash
# Build del proyecto
npm run build

# Deploy solo del hosting
firebase deploy --only hosting

# Deploy completo
firebase deploy

# Verificar estado
firebase projects:list
firebase use [PROJECT_ID]
```

### **3. Variables de Entorno en Producción:**
- **Firebase Hosting**: Configurar en Firebase Console
- **Environment Variables**: Definir en build time
- **Secrets**: Usar Firebase Functions para datos sensibles (opcional)

---

## 📊 **MONITOREO Y LOGS**

### **1. Logging del Sistema:**
```typescript
// Logging estructurado
const logSystemEvent = (event: string, data: any, level: 'info' | 'warn' | 'error') => {
  const logEntry = {
    timestamp: new Date().toISOString(),
    event,
    data,
    level,
    gymId: this.gymId,
    userId: this.currentUser?.id
  };
  
  console.log(`[${level.toUpperCase()}] ${event}:`, logEntry);
  
  // Enviar a servicio de logging si está disponible
  if (this.isOnline) {
    this.sendLogToService(logEntry);
  }
};
```

### **2. Métricas de Rendimiento:**
- **Tiempo de Respuesta**: Firebase performance monitoring
- **Uso de Recursos**: Memoria y CPU del navegador
- **Errores**: Captura automática de errores
- **Usuarios Activos**: Métricas de engagement

---

## 🛠️ **MANTENIMIENTO Y ACTUALIZACIONES**

### **1. Actualizaciones del Sistema:**
```bash
# Actualizar dependencias
npm update

# Verificar vulnerabilidades
npm audit

# Fix automático de vulnerabilidades
npm audit fix

# Build de producción
npm run build
```

### **2. Backup y Recuperación:**
- **Firestore**: Export automático diario
- **Storage**: Backup de archivos críticos
- **Configuración**: Versionado en Git
- **Datos Locales**: Sincronización automática

### **3. Monitoreo de Salud:**
```typescript
// Health check del sistema
const healthCheck = async (): Promise<HealthStatus> => {
  try {
    // Verificar conexión a Firebase
    const firebaseStatus = await checkFirebaseConnection();
    
    // Verificar servicios críticos
    const servicesStatus = await checkServicesHealth();
    
    // Verificar almacenamiento local
    const localStorageStatus = checkLocalStorage();
    
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      firebase: firebaseStatus,
      services: servicesStatus,
      local: localStorageStatus
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message
    };
  }
};
```

---

## 🆘 **SOLUCIÓN DE PROBLEMAS TÉCNICOS**

### **1. Problemas Comunes:**

#### **Error de Compilación:**
```bash
# Limpiar cache
npm run build -- --reset-cache

# Reinstalar dependencias
rm -rf node_modules package-lock.json
npm install

# Verificar TypeScript
npx tsc --noEmit
```

#### **Error de Firebase:**
```typescript
// Verificar configuración
const checkFirebaseConfig = () => {
  const requiredVars = [
    'REACT_APP_FIREBASE_API_KEY',
    'REACT_APP_FIREBASE_PROJECT_ID'
  ];
  
  const missing = requiredVars.filter(varName => !process.env[varName]);
  
  if (missing.length > 0) {
    throw new Error(`Variables de entorno faltantes: ${missing.join(', ')}`);
  }
};
```

#### **Problemas de Rendimiento:**
```typescript
// Lazy loading de componentes
const AdminPanel = lazy(() => import('./components/AdminPanel'));
const POSModule = lazy(() => import('./components/POSModule'));

// Memoización de componentes pesados
const ExpensiveComponent = memo(({ data }) => {
  // Componente optimizado
});
```

### **2. Debugging:**
```typescript
// Modo debug
const DEBUG_MODE = process.env.REACT_APP_DEBUG_MODE === 'true';

const debugLog = (message: string, data?: any) => {
  if (DEBUG_MODE) {
    console.log(`[DEBUG] ${message}`, data);
  }
};

// React DevTools
// Instalar extensión del navegador para debugging avanzado
```

---

## 📚 **RECURSOS ADICIONALES**

### **1. Documentación:**
- **React**: https://react.dev/
- **Firebase**: https://firebase.google.com/docs
- **TypeScript**: https://www.typescriptlang.org/docs/
- **Zod**: https://zod.dev/

### **2. Herramientas de Desarrollo:**
- **VS Code**: Editor recomendado
- **React DevTools**: Extensión del navegador
- **Firebase Emulator**: Para desarrollo local
- **Lighthouse**: Análisis de rendimiento

### **3. Comunidad y Soporte:**
- **Stack Overflow**: Para preguntas técnicas
- **GitHub Issues**: Reportar bugs
- **Discord/Slack**: Comunidad de desarrolladores

---

## 🎯 **ROADMAP FUTURO**

### **1. Funcionalidades Planificadas:**
- **App Móvil**: React Native o PWA avanzada
- **Analytics Avanzado**: Métricas detalladas de usuarios
- **Integración de Pagos**: Stripe, PayPal
- **Notificaciones Push**: Alertas en tiempo real
- **API REST**: Para integraciones externas

### **2. Mejoras Técnicas:**
- **Service Workers**: Funcionalidad offline avanzada
- **PWA**: Instalación como app nativa
- **Testing**: Jest, React Testing Library
- **CI/CD**: GitHub Actions, automatización de deploy

---

## 📝 **CONCLUSIÓN**

Este manual técnico proporciona una visión completa de la arquitectura y funcionamiento interno del Sistema de Gestión de Gimnasio. Con esta información, los desarrolladores y administradores pueden:

- ✅ **Entender la estructura** del sistema
- ✅ **Mantener y actualizar** el código
- ✅ **Solucionar problemas** técnicos
- ✅ **Implementar nuevas funcionalidades**
- ✅ **Optimizar el rendimiento**

Para cualquier consulta técnica adicional, consultar la documentación de las tecnologías utilizadas o contactar al equipo de desarrollo.

---

*Manual Técnico v1.0 - Sistema de Gestión de Gimnasio*
*Última actualización: [Fecha actual]*
*Versión del sistema: 1.0.0* 