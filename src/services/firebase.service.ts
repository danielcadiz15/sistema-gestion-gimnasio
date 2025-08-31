import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  Timestamp
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { 
  User, 
  Attendance, 
  Product, 
  Sale, 
  Notification, 
  GymConfig,
  NotificationType,
  FacialCapture,
  BirthdayAlert,
  CouponExpiryAlert,
  ProfessorAttendance,
  CashWithdrawal,
  StockAlert,
  CashTransaction,
  Payment,
  StaffTimeTracking,
  ProfessorPayment,
  DeletionHistory
} from '../types';

// Servicio simplificado de Firebase
class FirebaseService {
  private gymId: string = '';
  private isOnline: boolean = navigator.onLine;

  // Función universal para limpiar campos undefined

  private cleanUndefinedFields(data: any): any {
    if (data === null || data === undefined) return data;
    if (typeof data !== 'object') return data;

    if (Array.isArray(data)) {
      return data.map(item => this.cleanUndefinedFields(item));
    }

    const cleaned: any = {};
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined) {
        cleaned[key] = this.cleanUndefinedFields(value);
      }
    });
    return cleaned;
  }

  constructor() {
    // Verificar estado de conexión
    this.isOnline = navigator.onLine;
    console.log(`🌐 Estado de conexión inicial: ${this.isOnline ? 'Online' : 'Offline'}`);
  }

  setGymId(gymId: string) {
    this.gymId = gymId;
    console.log(`🏋️ FirebaseService: gymId configurado como: ${gymId}`);
  }

  // Verificar conexión a internet
  private checkConnection(): boolean {
    if (!this.isOnline) {
      console.warn('⚠️ Sin conexión a internet. Verifique su conexión y vuelva a intentar.');
      return false;
    }
    return true;
  }

  // Función simple para reemplazar addToOfflineQueue
  private addToOfflineQueue(operation: any) {
    // Sistema offline deshabilitado - solo verificar conexión
    if (!this.checkConnection()) {
      throw new Error('Sin conexión a internet. Verifique su conexión y vuelva a intentar.');
    }
  }

  // USUARIOS
  async createUser(user: Omit<User, 'id'>): Promise<string> {
    if (!this.gymId) {
      console.error('❌ FirebaseService: No se puede crear usuario sin gymId configurado');
      throw new Error('Gym ID not configured');
    }

    const id = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const userData = this.cleanUndefinedFields({
      ...user,
      id,
      gymId: this.gymId,
      createdAt: this.isOnline ? serverTimestamp() : new Date().toISOString(),
      updatedAt: this.isOnline ? serverTimestamp() : new Date().toISOString()
    });

    console.log(`👤 FirebaseService: Creando usuario ${user.name} con ID: ${id}`);
    console.log(`🌐 FirebaseService: Estado online: ${this.isOnline}, gymId: ${this.gymId}`);

    if (this.isOnline) {
      try {
        await setDoc(doc(db, 'users', id), userData);
        console.log(`✅ FirebaseService: Usuario ${user.name} creado exitosamente en Firebase`);
      } catch (error) {
        console.error(`❌ FirebaseService: Error creando usuario ${user.name}:`, error);
        throw error;
      }
    } else {
      console.log(`📱 FirebaseService: Usuario ${user.name} agregado a cola offline`);
      this.addToOfflineQueue({
        type: 'create',
        collection: 'users',
        id,
        data: userData
      });
    }

    return id;
  }

  async updateUser(userId: string, updates: Partial<User>): Promise<void> {
    if (!this.gymId) {
      console.error('❌ FirebaseService: No se puede actualizar usuario sin gymId configurado');
      throw new Error('Gym ID not configured');
    }

    if (!this.checkConnection()) {
      throw new Error('Sin conexión a internet. Verifique su conexión y vuelva a intentar.');
    }

    console.log(`🔄 FirebaseService: Actualizando usuario ${userId} con datos:`, updates);
    
    const updateData = this.cleanUndefinedFields({
      ...updates,
      gymId: this.gymId,
      updatedAt: new Date().toISOString()
    });

    console.log(`📝 FirebaseService: Datos finales para actualización:`, updateData);

    try {
      await updateDoc(doc(db, 'users', userId), updateData);
      console.log(`✅ FirebaseService: Usuario ${userId} actualizado exitosamente`);
    } catch (error) {
      console.error(`❌ FirebaseService: Error actualizando usuario ${userId}:`, error);
      throw error;
    }
  }

  async getUsers(): Promise<User[]> {
    if (!this.gymId) {
      console.warn('No se ha establecido gymId');
      return [];
    }

    if (!this.checkConnection()) {
      throw new Error('Sin conexión a internet. Verifique su conexión y vuelva a intentar.');
    }

    try {
      const q = query(
        collection(db, 'users'),
        where('gymId', '==', this.gymId),
        orderBy('createdAt', 'desc')
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
    } catch (error: any) {
      console.error('Error obteniendo usuarios:', error);
      throw new Error('Error al cargar usuarios. Verifique su conexión a internet.');
    }
  }

  // Listener en tiempo real para usuarios
  subscribeToUsers(callback: (users: User[]) => void): () => void {
    if (!this.gymId) {
      console.error('❌ FirebaseService: No se puede suscribir sin gymId configurado');
      return () => {};
    }

    console.log(`👂 FirebaseService: Configurando listener para gymId: ${this.gymId}`);
    
    const q = query(
      collection(db, 'users'),
      where('gymId', '==', this.gymId),
      orderBy('createdAt', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
      console.log(`🔄 FirebaseService: Listener recibió ${users.length} usuarios para gymId: ${this.gymId}`);
      callback(users);
    }, (error) => {
      console.error('❌ FirebaseService: Error en listener de usuarios:', error);
    });
  }

  // Listener en tiempo real para asistencias
  subscribeToAttendance(callback: (attendance: Attendance[]) => void): () => void {
    if (!this.gymId) {
      console.error('❌ FirebaseService: No se puede suscribir sin gymId configurado');
      return () => {};
    }

    console.log(`👂 FirebaseService: Configurando listener de asistencias para gymId: ${this.gymId}`);
    
    const q = query(
      collection(db, 'attendance'),
      where('gymId', '==', this.gymId),
      orderBy('checkIn', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const attendance = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendance));
      console.log(`🔄 FirebaseService: Listener de asistencias recibió ${attendance.length} registros para gymId: ${this.gymId}`);
      callback(attendance);
    }, (error) => {
      console.error('❌ FirebaseService: Error en listener de asistencias:', error);
    });
  }

  // ASISTENCIAS
  async createAttendance(attendance: Omit<Attendance, 'id'>): Promise<string> {
    const id = `att_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const attendanceData: any = {
      ...attendance,
      id,
      gymId: this.gymId,
      createdAt: this.isOnline ? serverTimestamp() : new Date().toISOString(),
      syncStatus: this.isOnline ? 'synced' : 'pending',
      offlineCreated: !this.isOnline
    };

    // Eliminar campos undefined
    Object.keys(attendanceData).forEach(key => {
      if (attendanceData[key] === undefined) {
        delete attendanceData[key];
      }
    });

    if (this.isOnline) {
      await setDoc(doc(db, 'attendance', id), attendanceData);
    } else {
      this.addToOfflineQueue({
        type: 'create',
        collection: 'attendance',
        id,
        data: attendanceData
      });
      
      // Guardar tambi��n en localStorage para acceso inmediato
      const localAttendance = localStorage.getItem(`attendance_${this.gymId}`) || '[]';
      const attendanceList = JSON.parse(localAttendance);
      attendanceList.push(attendanceData);
      localStorage.setItem(`attendance_${this.gymId}`, JSON.stringify(attendanceList));
    }

    return id;
  }

  async updateAttendance(attendanceId: string, updates: Partial<Attendance>): Promise<void> {
    const updateData = {
      ...updates,
      syncStatus: this.isOnline ? 'synced' : 'pending'
    };

    if (this.isOnline) {
      await updateDoc(doc(db, 'attendance', attendanceId), updateData);
    } else {
      this.addToOfflineQueue({
        type: 'update',
        collection: 'attendance',
        id: attendanceId,
        data: updateData
      });
    }
  }

  async getAttendance(startDate?: Date, endDate?: Date): Promise<Attendance[]> {
    let q = query(
      collection(db, 'attendance'),
      where('gymId', '==', this.gymId),
      orderBy('checkIn', 'desc'),
      limit(100)
    );

    if (!this.isOnline) {
      // Retornar datos locales si est�� offline
      const localAttendance = localStorage.getItem(`attendance_${this.gymId}`) || '[]';
      return JSON.parse(localAttendance);
    }
    
    const snapshot = await getDocs(q);
    const attendance = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendance));
    
    // Guardar en localStorage para acceso offline
    localStorage.setItem(`attendance_${this.gymId}`, JSON.stringify(attendance));
    
    return attendance;
  }

  async createStaffTimeTracking(timeTracking: Omit<StaffTimeTracking, 'id'>): Promise<string> {
    const id = `staff_time_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const timeTrackingData = this.cleanUndefinedFields({
      ...timeTracking,
      id,
      gymId: this.gymId,
      syncStatus: this.isOnline ? 'synced' : 'pending',
      offlineCreated: !this.isOnline
    });

    if (this.isOnline) {
      await setDoc(doc(db, 'staffTimeTracking', id), timeTrackingData);
    } else {
      this.addToOfflineQueue({
        type: 'create',
        collection: 'staffTimeTracking',
        id,
        data: timeTrackingData
      });
    }

    return id;
  }

  async getAttendanceByUserAndDate(userId: string, date: string): Promise<Attendance[]> {
    if (!this.isOnline) {
      const localAttendance = localStorage.getItem(`attendance_${this.gymId}`) || '[]';
      const allAttendance = JSON.parse(localAttendance);
      return allAttendance.filter((a: Attendance) => 
        a.userId === userId && a.checkIn.startsWith(date)
      );
    }

    const startOfDay = new Date(date);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const q = query(
      collection(db, 'attendance'),
      where('gymId', '==', this.gymId),
      where('userId', '==', userId),
      where('checkIn', '>=', startOfDay.toISOString()),
      where('checkIn', '<=', endOfDay.toISOString()),
      orderBy('checkIn', 'desc')
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendance));
  }

  // PRODUCTOS
  async createProduct(product: Omit<Product, 'id'>): Promise<string> {
    const id = `prod_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const productData = {
      ...product,
      id,
      gymId: this.gymId,
      createdAt: this.isOnline ? serverTimestamp() : new Date().toISOString(),
      updatedAt: this.isOnline ? serverTimestamp() : new Date().toISOString()
    };

    if (this.isOnline) {
      await setDoc(doc(db, 'products', id), productData);
    } else {
      this.addToOfflineQueue({
        type: 'create',
        collection: 'products',
        id,
        data: productData
      });
    }

    return id;
  }

  async updateProduct(productId: string, updates: Partial<Product>): Promise<void> {
    const updateData = {
      ...updates,
      updatedAt: this.isOnline ? serverTimestamp() : new Date().toISOString()
    };

    if (this.isOnline) {
      await updateDoc(doc(db, 'products', productId), updateData);
    } else {
      this.addToOfflineQueue({
        type: 'update',
        collection: 'products',
        id: productId,
        data: updateData
      });
    }
  }

  async deleteProduct(productId: string): Promise<void> {
    if (this.isOnline) {
      await deleteDoc(doc(db, 'products', productId));
    } else {
      this.addToOfflineQueue({
        type: 'delete',
        collection: 'products',
        id: productId,
        data: null
      });
    }

    // Actualizar localStorage
    const localProducts = localStorage.getItem(`products_${this.gymId}`) || '[]';
    const products = JSON.parse(localProducts);
    const filteredProducts = products.filter((p: Product) => p.id !== productId);
    localStorage.setItem(`products_${this.gymId}`, JSON.stringify(filteredProducts));
  }

  async getProducts(): Promise<Product[]> {
    if (!this.isOnline) {
      const localProducts = localStorage.getItem(`products_${this.gymId}`) || '[]';
      return JSON.parse(localProducts);
    }

    const q = query(
      collection(db, 'products'),
      where('gymId', '==', this.gymId),
      orderBy('name')
    );
    
    const snapshot = await getDocs(q);
    const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
    
    // Guardar en localStorage para acceso offline
    localStorage.setItem(`products_${this.gymId}`, JSON.stringify(products));
    
    return products;
  }

  // VENTAS
  async createSale(sale: Omit<Sale, 'id'>): Promise<string> {
    const id = `sale_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const saleData = this.cleanUndefinedFields({
      ...sale,
      id,
      gymId: this.gymId,
      syncStatus: this.isOnline ? 'synced' : 'pending',
      offlineCreated: !this.isOnline
    });

    if (this.isOnline) {
      await setDoc(doc(db, 'sales', id), saleData);
    } else {
      this.addToOfflineQueue({
        type: 'create',
        collection: 'sales',
        id,
        data: saleData
      });
      
      // Actualizar inventario localmente
      const localProducts = localStorage.getItem(`products_${this.gymId}`) || '[]';
      const products = JSON.parse(localProducts);
      
      sale.items.forEach(item => {
        const productIndex = products.findIndex((p: Product) => p.id === item.id);
        if (productIndex !== -1) {
          products[productIndex].stock -= item.quantity;
        }
      });
      
      localStorage.setItem(`products_${this.gymId}`, JSON.stringify(products));
    }

    return id;
  }

  async getSales(startDate?: Date, endDate?: Date): Promise<Sale[]> {
    if (!this.isOnline) {
      const localSales = localStorage.getItem(`sales_${this.gymId}`) || '[]';
      return JSON.parse(localSales);
    }

    let q = query(
      collection(db, 'sales'),
      where('gymId', '==', this.gymId),
      orderBy('timestamp', 'desc'),
      limit(100)
    );
    
    const snapshot = await getDocs(q);
    const sales = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Sale));
    
    localStorage.setItem(`sales_${this.gymId}`, JSON.stringify(sales));
    
    return sales;
  }

  // NOTIFICACIONES
  async createNotification(message: string, type: NotificationType = 'info', userId?: string): Promise<void> {
	  const id = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
	  const notification: Notification = {
		id,
		message,
		type,
		timestamp: new Date().toISOString(),
		read: false,
		gymId: this.gymId,
		...(userId && { userId }) // Usar spread condicional
	  };

	  if (this.isOnline) {
		await setDoc(doc(db, 'notifications', id), notification);
	  } else {
		// Las notificaciones se guardan solo localmente si est�� offline
		const localNotifs = localStorage.getItem(`notifications_${this.gymId}`) || '[]';
		const notifsList = JSON.parse(localNotifs);
		notifsList.unshift(notification);
		localStorage.setItem(`notifications_${this.gymId}`, JSON.stringify(notifsList.slice(0, 50)));
	  }
	}

  // CONFIGURACI��N DEL GIMNASIO
  async getGymConfig(): Promise<GymConfig | null> {
    try {
      if (!this.gymId) {
        console.warn('No se ha establecido gymId');
        return null;
      }

      if (!this.isOnline) {
        const localConfig = localStorage.getItem(`gymConfig_${this.gymId}`);
        return localConfig ? JSON.parse(localConfig) : null;
      }

      const docRef = doc(db, 'gymConfigs', this.gymId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const configData = docSnap.data();
		const config: GymConfig = {
		  gymId: configData.gymId || docSnap.id,
		  name: configData.name || '',
		  address: configData.address || '',
		  phone: configData.phone,
		  email: configData.email,
		  adminPin: configData.adminPin || '',
		  kioskPin: configData.kioskPin || '',
		  kioskMode: configData.kioskMode || false,
		  facialRecognition: configData.facialRecognition || false,
		  facialConfidence: configData.facialConfidence || 0.8,
		  alertOnExpired: configData.alertOnExpired || false,
		  autoBackup: configData.autoBackup || false,
		  backupTime: configData.backupTime,
		  maxCapacity: configData.maxCapacity || 50
		};
        localStorage.setItem(`gymConfig_${this.gymId}`, JSON.stringify(config));
        return config;
      }
      
      return null;
    } catch (error) {
      console.error('Error obteniendo configuraci��n:', error);
      
      // Si falla, intentar cargar desde localStorage
      const localConfig = localStorage.getItem(`gymConfig_${this.gymId}`);
      return localConfig ? JSON.parse(localConfig) : null;
    }
  }

  async updateGymConfig(config: Partial<GymConfig>): Promise<void> {
    console.log('FirebaseService: Actualizando configuración:', config);
    
    const updateData = this.cleanUndefinedFields({
      ...config,
      gymId: this.gymId,
      updatedAt: this.isOnline ? serverTimestamp() : new Date().toISOString()
    });
    console.log('FirebaseService: Datos a actualizar:', updateData);

    if (this.isOnline) {
      console.log('FirebaseService: Guardando en Firebase (online)');
      await setDoc(doc(db, 'gymConfigs', this.gymId), updateData, { merge: true });
      console.log('FirebaseService: Guardado en Firebase exitosamente');
    } else {
      console.log('FirebaseService: Agregando a cola offline');
      this.addToOfflineQueue({
        type: 'update',
        collection: 'gymConfigs',
        id: this.gymId,
        data: updateData
      });
    }

    // Actualizar localStorage
    const currentConfig = await this.getGymConfig();
    const newConfig = { ...currentConfig, ...updateData };
    localStorage.setItem(`gymConfig_${this.gymId}`, JSON.stringify(newConfig));
    console.log('FirebaseService: localStorage actualizado:', newConfig);
  }

  // Estado de conexi��n
  getConnectionStatus(): boolean {
    return this.isOnline;
  }

  // Limpiar datos locales (��til para logout)
  clearLocalData(): void {
    const keys = ['users', 'attendance', 'products', 'sales', 'notifications', 'gymConfig', 'offline_queue'];
    keys.forEach(key => {
      localStorage.removeItem(`${key}_${this.gymId}`);
    });
  }

  // MÉTODOS GENÉRICOS PARA PAYMENT SERVICE
  async addDocument(collectionName: string, data: any): Promise<string> {
    const id = `${collectionName}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const documentData = {
      ...data,
      id,
      gymId: this.gymId,
      createdAt: this.isOnline ? serverTimestamp() : new Date().toISOString(),
      updatedAt: this.isOnline ? serverTimestamp() : new Date().toISOString()
    };

    if (this.isOnline) {
      await setDoc(doc(db, collectionName, id), documentData);
    } else {
      this.addToOfflineQueue({
        type: 'create',
        collection: collectionName,
        id,
        data: documentData
      });
    }

    return id;
  }

  async getUser(userId: string): Promise<User | null> {
    try {
      if (!this.isOnline) {
        const localUsers = localStorage.getItem(`users_${this.gymId}`) || '[]';
        const users = JSON.parse(localUsers);
        return users.find((user: User) => user.id === userId) || null;
      }

      const docRef = doc(db, 'users', userId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as User;
      }
      
      return null;
    } catch (error) {
      console.error('Error obteniendo usuario:', error);
      return null;
    }
  }

  async getDocuments(collectionName: string, filters?: { field: string; operator: string; value: any }[]): Promise<any[]> {
    try {
      if (!this.isOnline) {
        const localData = localStorage.getItem(`${collectionName}_${this.gymId}`) || '[]';
        return JSON.parse(localData);
      }
      let q = query(
        collection(db, collectionName),
        where('gymId', '==', this.gymId),
        orderBy('createdAt', 'desc')
      );
      if (filters) {
        filters.forEach(filter => {
          q = query(q, where(filter.field, filter.operator as any, filter.value));
        });
      }
      const snapshot = await getDocs(q);
      const documents = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      localStorage.setItem(`${collectionName}_${this.gymId}`, JSON.stringify(documents));
      return documents;
    } catch (error) {
      console.error(`Error obteniendo documentos de ${collectionName}:`, error);
      const localData = localStorage.getItem(`${collectionName}_${this.gymId}`);
      return localData ? JSON.parse(localData) : [];
    }
  }

  async getDocument(collectionName: string, documentId: string): Promise<any | null> {
    try {
      if (!this.isOnline) {
        const localData = localStorage.getItem(`${collectionName}_${this.gymId}`) || '[]';
        const documents = JSON.parse(localData);
        return documents.find((doc: any) => doc.id === documentId) || null;
      }
      const docRef = doc(db, collectionName, documentId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      }
      return null;
    } catch (error) {
      console.error(`Error obteniendo documento ${documentId} de ${collectionName}:`, error);
      return null;
    }
  }

  async updateDocument(collectionName: string, documentId: string, updates: any): Promise<void> {
    const updateData = {
      ...updates,
      updatedAt: this.isOnline ? serverTimestamp() : new Date().toISOString()
    };

    if (this.isOnline) {
      await updateDoc(doc(db, collectionName, documentId), updateData);
    } else {
      this.addToOfflineQueue({
        type: 'update',
        collection: collectionName,
        id: documentId,
        data: updateData
      });
    }

    // Actualizar localStorage si es posible
    try {
      const localData = localStorage.getItem(`${collectionName}_${this.gymId}`) || '[]';
      const documents = JSON.parse(localData);
      const index = documents.findIndex((doc: any) => doc.id === documentId);
      if (index !== -1) {
        documents[index] = { ...documents[index], ...updateData };
        localStorage.setItem(`${collectionName}_${this.gymId}`, JSON.stringify(documents));
      }
    } catch (error) {
      console.error('Error actualizando datos locales:', error);
    }
  }

  // Nuevos métodos para las funcionalidades solicitadas
  
  // Capturas faciales
  async createFacialCapture(capture: FacialCapture): Promise<void> {
    try {
      if (this.isOnline) {
        await setDoc(doc(db, 'facial_captures', capture.id), {
          ...capture,
          syncStatus: 'synced',
          lastSync: serverTimestamp()
        });
      } else {
        this.addToOfflineQueue({
          type: 'create',
          collection: 'facial_captures',
          id: capture.id,
          data: capture
        });
      }
    } catch (error) {
      console.error('Error creando captura facial:', error);
      throw error;
    }
  }

  async getFacialCaptures(): Promise<FacialCapture[]> {
    try {
      const q = query(
        collection(db, 'facial_captures'),
        where('gymId', '==', this.gymId),
        orderBy('timestamp', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.data() as FacialCapture);
    } catch (error) {
      console.error('Error obteniendo capturas faciales:', error);
      return [];
    }
  }

  // Alertas de cumpleaños
  async createBirthdayAlert(alert: BirthdayAlert): Promise<void> {
    try {
      if (this.isOnline) {
        await setDoc(doc(db, 'birthday_alerts', alert.id), {
          ...alert,
          syncStatus: 'synced',
          lastSync: serverTimestamp()
        });
      } else {
        this.addToOfflineQueue({
          type: 'create',
          collection: 'birthday_alerts',
          id: alert.id,
          data: alert
        });
      }
    } catch (error) {
      console.error('Error creando alerta de cumpleaños:', error);
      throw error;
    }
  }

  async getBirthdayAlerts(): Promise<BirthdayAlert[]> {
    try {
      const q = query(
        collection(db, 'birthday_alerts'),
        where('gymId', '==', this.gymId),
        where('acknowledged', '==', false),
        orderBy('timestamp', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.data() as BirthdayAlert);
    } catch (error) {
      console.error('Error obteniendo alertas de cumpleaños:', error);
      return [];
    }
  }

  // Alertas de vencimiento de cupones
  async createCouponExpiryAlert(alert: CouponExpiryAlert): Promise<void> {
    try {
      if (this.isOnline) {
        await setDoc(doc(db, 'coupon_expiry_alerts', alert.id), {
          ...alert,
          syncStatus: 'synced',
          lastSync: serverTimestamp()
        });
      } else {
        this.addToOfflineQueue({
          type: 'create',
          collection: 'coupon_expiry_alerts',
          id: alert.id,
          data: alert
        });
      }
    } catch (error) {
      console.error('Error creando alerta de vencimiento de cupones:', error);
      throw error;
    }
  }

  async getCouponExpiryAlerts(): Promise<CouponExpiryAlert[]> {
    try {
      const q = query(
        collection(db, 'coupon_expiry_alerts'),
        where('gymId', '==', this.gymId),
        where('acknowledged', '==', false),
        orderBy('timestamp', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.data() as CouponExpiryAlert);
    } catch (error) {
      console.error('Error obteniendo alertas de vencimiento de cupones:', error);
      return [];
    }
  }

  // Asistencia de profesores
  async createProfessorAttendance(attendance: ProfessorAttendance): Promise<void> {
    try {
      if (this.isOnline) {
        await setDoc(doc(db, 'professor_attendance', attendance.id), {
          ...attendance,
          syncStatus: 'synced',
          lastSync: serverTimestamp()
        });
      } else {
        this.addToOfflineQueue({
          type: 'create',
          collection: 'professor_attendance',
          id: attendance.id,
          data: attendance
        });
      }
    } catch (error) {
      console.error('Error creando asistencia de profesor:', error);
      throw error;
    }
  }

  async getProfessorAttendance(): Promise<ProfessorAttendance[]> {
    try {
      const q = query(
        collection(db, 'professor_attendance'),
        where('gymId', '==', this.gymId),
        orderBy('checkIn', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.data() as ProfessorAttendance);
    } catch (error) {
      console.error('Error obteniendo asistencia de profesores:', error);
      return [];
    }
  }

  // Retiros de caja
  async createCashWithdrawal(withdrawal: CashWithdrawal): Promise<void> {
    try {
      if (this.isOnline) {
        await setDoc(doc(db, 'cash_withdrawals', withdrawal.id), {
          ...withdrawal,
          syncStatus: 'synced',
          lastSync: serverTimestamp()
        });
      } else {
        this.addToOfflineQueue({
          type: 'create',
          collection: 'cash_withdrawals',
          id: withdrawal.id,
          data: withdrawal
        });
      }
    } catch (error) {
      console.error('Error creando retiro de caja:', error);
      throw error;
    }
  }

  async getCashWithdrawals(): Promise<CashWithdrawal[]> {
    try {
      const q = query(
        collection(db, 'cash_withdrawals'),
        where('gymId', '==', this.gymId),
        orderBy('timestamp', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.data() as CashWithdrawal);
    } catch (error) {
      console.error('Error obteniendo retiros de caja:', error);
      return [];
    }
  }

  // Alertas de stock
  async createStockAlert(alert: StockAlert): Promise<void> {
    try {
      if (this.isOnline) {
        await setDoc(doc(db, 'stock_alerts', alert.id), {
          ...alert,
          syncStatus: 'synced',
          lastSync: serverTimestamp()
        });
      } else {
        this.addToOfflineQueue({
          type: 'create',
          collection: 'stock_alerts',
          id: alert.id,
          data: alert
        });
      }
    } catch (error) {
      console.error('Error creando alerta de stock:', error);
      throw error;
    }
  }

  async getStockAlerts(): Promise<StockAlert[]> {
    try {
      const q = query(
        collection(db, 'stock_alerts'),
        where('gymId', '==', this.gymId),
        where('acknowledged', '==', false),
        orderBy('timestamp', 'desc')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.data() as StockAlert);
    } catch (error) {
      console.error('Error obteniendo alertas de stock:', error);
      return [];
    }
  }

  // Método para obtener referencia de Storage
  getStorageRef() {
    const { getStorage, ref } = require('firebase/storage');
    const storage = getStorage();
    return ref(storage);
  }

  // ===== TRANSACCIONES DE CAJA INTEGRADAS =====

  async createCashTransaction(transaction: Omit<CashTransaction, 'id'>): Promise<string> {
    if (!this.gymId) {
      console.error('❌ FirebaseService: No se puede crear transacción de caja sin gymId configurado');
      throw new Error('Gym ID not configured');
    }

    const id = `cash_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const transactionData = {
      ...transaction,
      id,
      gymId: this.gymId,
      syncStatus: this.isOnline ? 'synced' : 'pending',
      offlineCreated: !this.isOnline
    };

    console.log('🏦 FirebaseService: Creando transacción de caja con ID:', id);
    console.log('📝 FirebaseService: Datos de la transacción:', transactionData);
    console.log('🌐 FirebaseService: Estado online:', this.isOnline);

    if (this.isOnline) {
      try {
        await setDoc(doc(db, 'cash_transactions', id), transactionData);
        console.log('✅ FirebaseService: Transacción de caja guardada exitosamente en Firebase');
      } catch (error) {
        console.error('❌ FirebaseService: Error guardando transacción de caja:', error);
        throw error;
      }
    } else {
      console.log('📱 FirebaseService: Transacción de caja agregada a cola offline');
      this.addToOfflineQueue({
        type: 'create',
        collection: 'cash_transactions',
        id,
        data: transactionData
      });
    }

    return id;
  }

  async getCashTransactions(startDate?: Date, endDate?: Date): Promise<CashTransaction[]> {
    try {
      let q = query(
        collection(db, 'cash_transactions'),
        where('gymId', '==', this.gymId),
        orderBy('timestamp', 'desc')
      );

      if (startDate && endDate) {
        q = query(
          collection(db, 'cash_transactions'),
          where('gymId', '==', this.gymId),
          where('timestamp', '>=', startDate.toISOString()),
          where('timestamp', '<=', endDate.toISOString()),
          orderBy('timestamp', 'desc')
        );
      }

      const snapshot = await getDocs(q);
      const transactions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CashTransaction));
      
      // Guardar en localStorage para acceso offline
      localStorage.setItem(`cash_transactions_${this.gymId}`, JSON.stringify(transactions));
      
      return transactions;
    } catch (error) {
      console.error('Error obteniendo transacciones de caja:', error);
      
      // Intentar obtener del localStorage si hay error
      try {
        const localData = localStorage.getItem(`cash_transactions_${this.gymId}`);
        if (localData) {
          return JSON.parse(localData);
        }
      } catch (localError) {
        console.error('Error leyendo transacciones del localStorage:', localError);
      }
      
      return [];
    }
  }

  // ===== GESTIÓN DE PAGOS DE CUOTAS =====

  async createPayment(payment: Omit<Payment, 'id'>): Promise<string> {
    const id = `payment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const paymentData = {
      ...payment,
      id,
      gymId: this.gymId,
      syncStatus: this.isOnline ? 'synced' : 'pending',
      offlineCreated: !this.isOnline
    };

    if (this.isOnline) {
      await setDoc(doc(db, 'payments', id), paymentData);
    } else {
      this.addToOfflineQueue({
        type: 'create',
        collection: 'payments',
        id,
        data: paymentData
      });
    }

    return id;
  }

  async getPayments(startDate?: Date, endDate?: Date): Promise<Payment[]> {
    try {
      let q = query(
        collection(db, 'payments'),
        where('gymId', '==', this.gymId),
        orderBy('timestamp', 'desc')
      );

      if (startDate && endDate) {
        q = query(
          collection(db, 'payments'),
          where('gymId', '==', this.gymId),
          where('timestamp', '>=', startDate.toISOString()),
          where('timestamp', '<=', endDate.toISOString()),
          orderBy('timestamp', 'desc')
        );
      }

      const snapshot = await getDocs(q);
      const payments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Payment));
      
      // Guardar en localStorage para acceso offline
      localStorage.setItem(`payments_${this.gymId}`, JSON.stringify(payments));
      
      return payments;
    } catch (error) {
      console.error('Error obteniendo pagos:', error);
      
      // Intentar obtener del localStorage si hay error
      try {
        const localData = localStorage.getItem(`payments_${this.gymId}`);
        if (localData) {
          return JSON.parse(localData);
        }
      } catch (localError) {
        console.error('Error leyendo pagos del localStorage:', localError);
      }
      
      return [];
    }
  }

  // Método para verificar vencimiento de cupones
  async checkCouponExpiry(): Promise<void> {
    try {
      const users = await this.getUsers();
      const now = new Date();
      
      for (const user of users) {
        if (user.plan === 'coupons' && user.couponExpiryDate) {
          const expiryDate = new Date(user.couponExpiryDate);
          const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          
          // Si los cupones han vencido, anularlos
          if (daysUntilExpiry < 0 && user.remainingCoupons && user.remainingCoupons > 0) {
            await this.updateUser(user.id, {
              remainingCoupons: 0,
              status: 'inactive'
            });
            
            // Crear alerta de vencimiento
            await this.createCouponExpiryAlert({
              id: `expiry_${user.id}_${Date.now()}`,
              userId: user.id,
              userName: user.name,
              remainingCoupons: 0,
              expiryDate: user.couponExpiryDate,
              daysUntilExpiry: daysUntilExpiry,
              alertType: 'expired',
              message: `Los cupones de ${user.name} han vencido y han sido anulados automáticamente`,
              timestamp: new Date().toISOString(),
              acknowledged: false,
              gymId: user.gymId
            });
          }
          // Si faltan 5 días o menos para el vencimiento
          else if (daysUntilExpiry <= 5 && daysUntilExpiry > 0) {
            await this.createCouponExpiryAlert({
              id: `approaching_${user.id}_${Date.now()}`,
              userId: user.id,
              userName: user.name,
              remainingCoupons: user.remainingCoupons || 0,
              expiryDate: user.couponExpiryDate,
              daysUntilExpiry: daysUntilExpiry,
              alertType: 'approaching',
              message: `Los cupones de ${user.name} vencen en ${daysUntilExpiry} días`,
              timestamp: new Date().toISOString(),
              acknowledged: false,
              gymId: user.gymId
            });
          }
        }
      }
    } catch (error) {
      console.error('Error verificando vencimiento de cupones:', error);
    }
  }

  // Método para verificar cumpleaños
  async checkBirthdays(): Promise<void> {
    try {
      const users = await this.getUsers();
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      for (const user of users) {
        if (user.birthday) {
          const birthday = new Date(user.birthday);
          const today = new Date(now.getFullYear(), birthday.getMonth(), birthday.getDate());
          const tomorrowDate = new Date(tomorrow.getFullYear(), birthday.getMonth(), birthday.getDate());
          
          // Verificar si es mañana
          if (tomorrowDate.getTime() === tomorrow.getTime()) {
            await this.createBirthdayAlert({
              id: `birthday_${user.id}_${Date.now()}`,
              userId: user.id,
              userName: user.name,
              birthday: user.birthday,
              alertType: 'day_before',
              message: `Mañana es el cumpleaños de ${user.name}`,
              timestamp: new Date().toISOString(),
              acknowledged: false,
              gymId: user.gymId
            });
          }
          // Verificar si es hoy
          else if (today.getTime() === now.getTime()) {
            await this.createBirthdayAlert({
              id: `birthday_today_${user.id}_${Date.now()}`,
              userId: user.id,
              userName: user.name,
              birthday: user.birthday,
              alertType: 'birthday_day',
              message: `¡Hoy es el cumpleaños de ${user.name}!`,
              timestamp: new Date().toISOString(),
              acknowledged: false,
              gymId: user.gymId
            });
          }
        }
      }
    } catch (error) {
      console.error('Error verificando cumpleaños:', error);
    }
  }

  // Método para verificar stock bajo
  async checkLowStock(): Promise<void> {
    try {
      const products = await this.getProducts();
      
      for (const product of products) {
        if (product.stock <= product.minStock) {
          await this.createStockAlert({
            id: `stock_${product.id}_${Date.now()}`,
            productId: product.id,
            productName: product.name,
            currentStock: product.stock,
            minStock: product.minStock,
            alertType: product.stock === 0 ? 'out_of_stock' : 'low_stock',
            message: `${product.name} tiene stock bajo (${product.stock} unidades)`,
            timestamp: new Date().toISOString(),
            acknowledged: false,
            gymId: product.gymId
          });
        }
      }
    } catch (error) {
      console.error('Error verificando stock bajo:', error);
    }
  }

  // Método para actualizar usuario con DNI
  async updateUserWithDNI(userId: string, dni: string): Promise<void> {
    try {
      await this.updateUser(userId, { dni });
    } catch (error) {
      console.error('Error actualizando DNI:', error);
      throw error;
    }
  }

  // Método para generar código basado en DNI
  generateCodeFromDNI(dni: string): string {
    // Tomar los últimos 4 dígitos del DNI
    const lastFour = dni.slice(-4);
    return lastFour.padStart(4, '0');
  }

  // Método para actualizar asistencia de profesor
  async updateProfessorAttendance(attendanceId: string, updates: Partial<ProfessorAttendance>): Promise<void> {
    try {
      if (this.isOnline) {
        await updateDoc(doc(db, 'professor_attendance', attendanceId), {
          ...updates,
          syncStatus: 'synced',
          lastSync: serverTimestamp()
        });
      } else {
        this.addToOfflineQueue({
          type: 'update',
          collection: 'professor_attendance',
          id: attendanceId,
          data: updates
        });
      }
    } catch (error) {
      console.error('Error actualizando asistencia de profesor:', error);
      throw error;
    }
  }

  // Método para actualizar alerta de stock
  async updateStockAlert(alertId: string, updates: Partial<StockAlert>): Promise<void> {
    try {
      if (this.isOnline) {
        await updateDoc(doc(db, 'stock_alerts', alertId), {
          ...updates,
          syncStatus: 'synced',
          lastSync: serverTimestamp()
        });
      } else {
        this.addToOfflineQueue({
          type: 'update',
          collection: 'stock_alerts',
          id: alertId,
          data: updates
        });
      }
    } catch (error) {
      console.error('Error actualizando alerta de stock:', error);
      throw error;
    }
  }



  // ===== SISTEMA DE PAGOS PARA PROFESORES =====

  // Obtener asistencias por rango de fechas
  async getAttendanceByUserAndDateRange(
    userId: string, 
    startDate: string, 
    endDate: string
  ): Promise<Attendance[]> {
    try {
      console.log(`🔍 Buscando asistencias para usuario ${userId} desde ${startDate} hasta ${endDate}`);
      
      // Convertir fechas a objetos Date para comparación
      const startDateTime = new Date(startDate);
      const endDateTime = new Date(endDate);
      
      // Obtener todas las asistencias del usuario
      const attendanceQuery = query(
        collection(db, 'attendance'),
        where('userId', '==', userId),
        orderBy('checkIn', 'desc')
      );
      
      const querySnapshot = await getDocs(attendanceQuery);
      const allAttendance = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Attendance[];
      
      console.log(`📊 Total de asistencias encontradas: ${allAttendance.length}`);
      
      // Filtrar por rango de fechas en el cliente
      const filteredAttendance = allAttendance.filter(att => {
        const checkInDate = new Date(att.checkIn);
        return checkInDate >= startDateTime && checkInDate <= endDateTime;
      });
      
      console.log(`📅 Asistencias filtradas por rango: ${filteredAttendance.length}`);
      
      return filteredAttendance;
    } catch (error) {
      console.error('Error obteniendo asistencias por rango:', error);
      return [];
    }
  }

  // Crear pago de profesor
  async createProfessorPayment(payment: Omit<ProfessorPayment, 'id'>): Promise<string> {
    try {
      const paymentData = {
        ...payment,
        gymId: this.gymId,
        syncStatus: this.isOnline ? 'synced' : 'pending',
        createdAt: new Date().toISOString()
      };

      if (this.isOnline) {
        const docRef = doc(collection(db, 'professor_payments'));
        await setDoc(docRef, paymentData);
        return docRef.id;
      } else {
        const paymentId = `offline_${Date.now()}`;
        this.addToOfflineQueue({
          type: 'create',
          collection: 'professor_payments',
          id: paymentId,
          data: paymentData
        });
        return paymentId;
      }
    } catch (error) {
      console.error('Error creando pago de profesor:', error);
      throw error;
    }
  }

  // Obtener pagos de un profesor
  async getProfessorPayments(professorId: string): Promise<ProfessorPayment[]> {
    try {
      const paymentsQuery = query(
        collection(db, 'professor_payments'),
        where('professorId', '==', professorId),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(paymentsQuery);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ProfessorPayment[];
    } catch (error) {
      console.error('Error obteniendo pagos de profesor:', error);
      return [];
    }
  }

  // Actualizar pago de profesor
  async updateProfessorPayment(paymentId: string, updates: Partial<ProfessorPayment>): Promise<void> {
    try {
      if (this.isOnline) {
        await updateDoc(doc(db, 'professor_payments', paymentId), {
          ...updates,
          syncStatus: 'synced'
        });
      } else {
        this.addToOfflineQueue({
          type: 'update',
          collection: 'professor_payments',
          id: paymentId,
          data: updates
        });
      }
    } catch (error) {
      console.error('Error actualizando pago de profesor:', error);
      throw error;
    }
  }

  // Obtener balance de caja
  async getCashBalance(): Promise<{ cashBoxBalance: number; lastUpdated: string }> {
    try {
      console.log('💰 Obteniendo balance de caja...');
      
      // Buscar el documento de balance de caja
      const balanceQuery = query(
        collection(db, 'cashBalance'),
        where('gymId', '==', this.gymId || 'main'),
        limit(1)
      );
      
      const querySnapshot = await getDocs(balanceQuery);
      
      if (!querySnapshot.empty) {
        const balanceDoc = querySnapshot.docs[0];
        const balanceData = balanceDoc.data();
        console.log('💰 Balance de caja obtenido:', balanceData);
        
        return {
          cashBoxBalance: balanceData.cashBoxBalance || 0,
          lastUpdated: balanceData.lastUpdated || new Date().toISOString()
        };
      } else {
        console.log('💰 No se encontró balance de caja, creando uno por defecto...');
        
        // Crear balance por defecto si no existe
        const defaultBalance = {
          gymId: this.gymId || 'main',
          cashBoxBalance: 0,
          lastUpdated: new Date().toISOString(),
          syncStatus: 'synced'
        };
        
        const docRef = doc(collection(db, 'cashBalance'));
        await setDoc(docRef, defaultBalance);
        
        return {
          cashBoxBalance: 0,
          lastUpdated: defaultBalance.lastUpdated
        };
      }
    } catch (error) {
      console.error('Error obteniendo balance de caja:', error);
      // Retornar balance por defecto en caso de error
      return {
        cashBoxBalance: 0,
        lastUpdated: new Date().toISOString()
      };
    }
  }

  // Actualizar balance de caja
  async updateCashBalance(updates: { cashBoxBalance: number; lastUpdated: string }): Promise<void> {
    try {
      console.log('💰 Actualizando balance de caja:', updates);
      
      // Buscar el documento de balance existente
      const balanceQuery = query(
        collection(db, 'cashBalance'),
        where('gymId', '==', this.gymId || 'main'),
        limit(1)
      );
      
      const querySnapshot = await getDocs(balanceQuery);
      
      if (!querySnapshot.empty) {
        // Actualizar documento existente
        const balanceDoc = querySnapshot.docs[0];
        await updateDoc(balanceDoc.ref, {
          ...updates,
          syncStatus: 'synced'
        });
        console.log('✅ Balance de caja actualizado exitosamente');
      } else {
        // Crear nuevo documento si no existe
        const balanceData = {
          gymId: this.gymId || 'main',
          ...updates,
          syncStatus: 'synced'
        };
        
        const docRef = doc(collection(db, 'cashBalance'));
        await setDoc(docRef, balanceData);
        console.log('✅ Nuevo balance de caja creado exitosamente');
      }
    } catch (error) {
      console.error('Error actualizando balance de caja:', error);
      throw error;
    }
  }

  // ===== GESTIÓN DE ELIMINACIONES Y HISTORIAL =====

  // Eliminar usuario y crear registro en historial
  async deleteUser(userId: string, deletedByUser: User, reason?: string): Promise<void> {
    try {
      if (!this.checkConnection()) throw new Error('Sin conexión a internet');
      
      console.log(`🗑️ Eliminando usuario: ${userId}`);
      
      // Obtener datos del usuario a eliminar
      const userToDelete = await this.getUserById(userId);
      if (!userToDelete) {
        throw new Error('Usuario no encontrado');
      }

      // Crear registro en historial de eliminaciones
      const deletionHistory: Omit<DeletionHistory, 'id'> = {
        deletedUserId: userId,
        deletedUserName: userToDelete.name,
        deletedUserRole: userToDelete.role,
        deletedUserData: {
          code: userToDelete.code,
          dni: userToDelete.dni,
          email: userToDelete.email,
          birthday: userToDelete.birthday,
          status: userToDelete.status,
          remainingCoupons: userToDelete.remainingCoupons,
          hourlyRate: userToDelete.hourlyRate,
          createdAt: userToDelete.createdAt,
          updatedAt: userToDelete.updatedAt
        },
        deletedByUserId: deletedByUser.id,
        deletedByUserName: deletedByUser.name,
        deletedByUserRole: deletedByUser.role,
        deletionReason: reason || 'Sin motivo especificado',
        deletionDate: new Date().toISOString(),
        gymId: this.gymId
      };

      // Limpiar campos undefined antes de guardar
      const cleanedDeletionHistory = this.cleanUndefinedFields(deletionHistory);

      // Guardar en historial
      const historyRef = doc(collection(db, 'deletionHistory'));
      await setDoc(historyRef, cleanedDeletionHistory);

      // Eliminar usuario
      await deleteDoc(doc(db, 'users', userId));

      // Eliminar asistencias relacionadas
      const attendanceQuery = query(
        collection(db, 'attendance'),
        where('userId', '==', userId),
        where('gymId', '==', this.gymId)
      );
      const attendanceSnapshot = await getDocs(attendanceQuery);
      
      const batch = writeBatch(db);
      attendanceSnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });

      // Eliminar pagos de profesores si es un profesor
      if (userToDelete.role === 'professor') {
        const paymentsQuery = query(
          collection(db, 'professorPayments'),
          where('professorId', '==', userId),
          where('gymId', '==', this.gymId)
        );
        const paymentsSnapshot = await getDocs(paymentsQuery);
        paymentsSnapshot.docs.forEach(doc => {
          batch.delete(doc.ref);
        });
      }

      await batch.commit();
      console.log(`✅ Usuario ${userId} eliminado exitosamente`);
    } catch (error) {
      console.error('Error eliminando usuario:', error);
      throw error;
    }
  }

  // Obtener historial de eliminaciones
  async getDeletionHistory(): Promise<DeletionHistory[]> {
    try {
      if (!this.checkConnection()) throw new Error('Sin conexión a internet');
      
      console.log('📚 Obteniendo historial de eliminaciones...');
      
      const historyQuery = query(
        collection(db, 'deletionHistory'),
        where('gymId', '==', this.gymId),
        orderBy('deletionDate', 'desc')
      );
      
      const querySnapshot = await getDocs(historyQuery);
      const history = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as DeletionHistory[];
      
      console.log(`✅ Historial de eliminaciones obtenido: ${history.length} registros`);
      return history;
    } catch (error) {
      console.error('Error obteniendo historial de eliminaciones:', error);
      throw error;
    }
  }

  // Obtener usuario por ID
  async getUserById(userId: string): Promise<User | null> {
    try {
      if (!this.checkConnection()) throw new Error('Sin conexión a internet');
      
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        return { id: userDoc.id, ...userDoc.data() } as User;
      }
      return null;
    } catch (error) {
      console.error('Error obteniendo usuario por ID:', error);
      throw error;
    }
  }


}

export const firebaseService = new FirebaseService();
export default firebaseService;