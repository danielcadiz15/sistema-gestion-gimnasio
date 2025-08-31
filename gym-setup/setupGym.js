// setupGym.js
// Script mejorado con mejor manejo de errores y logging

const admin = require('firebase-admin');
const crypto = require('crypto');

// Configuración
const GYM_ID = 'gym_001';
const SERVICE_ACCOUNT_PATH = './serviceAccount.json'; // Cambia esto a tu archivo

// Verificar que el archivo de credenciales existe
const fs = require('fs');
if (!fs.existsSync(SERVICE_ACCOUNT_PATH)) {
  console.error('❌ ERROR: No se encontró el archivo de credenciales de servicio');
  console.error(`   Esperado en: ${SERVICE_ACCOUNT_PATH}`);
  console.error('\n📋 Instrucciones:');
  console.error('1. Ve a Firebase Console > Configuración del proyecto > Cuentas de servicio');
  console.error('2. Genera nueva clave privada');
  console.error('3. Guarda el archivo JSON descargado como: serviceAccount.json');
  console.error('4. Colócalo en la misma carpeta que este script');
  process.exit(1);
}

// Cargar credenciales
const serviceAccount = require(SERVICE_ACCOUNT_PATH);

// Inicializar Firebase Admin
console.log('🔧 Inicializando Firebase Admin...');
try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: 'gimnasio-d3fee'
  });
  console.log('✅ Firebase Admin inicializado correctamente');
} catch (error) {
  console.error('❌ Error inicializando Firebase Admin:', error.message);
  process.exit(1);
}

const db = admin.firestore();

// Función para hashear contraseñas
async function hashPassword(password) {
  const data = password + 'gym-salt-2024';
  const hash = crypto.createHash('sha256');
  hash.update(data);
  return hash.digest('hex');
}

// Función para generar código único
function generateCode(role) {
  if (role === 'admin') {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }
  return Math.floor(1000 + Math.random() * 9000).toString();
}

// Función principal
async function setupGym() {
  console.log('\n🏋️ INICIANDO CONFIGURACIÓN DEL GIMNASIO ZEUS');
  console.log('==========================================\n');
  
  const createdUsers = [];
  const createdProducts = [];
  
  try {
    // 1. CONFIGURACIÓN DEL GIMNASIO
    console.log('📋 Paso 1/6: Creando configuración del gimnasio...');
    try {
      await db.collection('gymConfigs').doc(GYM_ID).set({
        gymId: GYM_ID,
        name: 'Gimnasio Zeus',
        address: 'Av. Principal 123',
        phone: '+1234567890',
        email: 'info@gimnasiozeus.com',
        adminPin: '9999',
        kioskPin: '1234',
        kioskMode: false,
        facialRecognition: true,
        facialConfidence: 0.8,
        alertOnExpired: true,
        autoBackup: true,
        maxCapacity: 50,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      console.log('✅ Configuración del gimnasio creada');
    } catch (error) {
      console.error('❌ Error creando configuración:', error.message);
      throw error;
    }

    // 2. ADMINISTRADOR
    console.log('\n👤 Paso 2/6: Creando administrador...');
    try {
      const adminId = `user_admin_${Date.now()}`;
      const adminCode = generateCode('admin');
      
      const adminData = {
        id: adminId,
        name: 'Administrador Principal',
        email: 'admin@gimnasiozeus.com',
        username: 'admin',
        passwordHash: await hashPassword('admin123'),
        phone: '+1234567890',
        code: adminCode,
        qrCode: 'GYM-ADMIN-PRINCIPAL',
        role: 'admin',
        status: 'active',
        gymId: GYM_ID,
        accessMethods: {
          code: adminCode
        },
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };
      
      await db.collection('users').doc(adminId).set(adminData);
      console.log(`✅ Administrador creado - Usuario: admin, Código: ${adminCode}`);
      createdUsers.push({ ...adminData, type: 'Administrador' });
    } catch (error) {
      console.error('❌ Error creando administrador:', error.message);
      throw error;
    }

    // 3. PROFESOR
    console.log('\n👨‍🏫 Paso 3/6: Creando profesor...');
    let professorId;
    try {
      professorId = `user_prof_${Date.now()}`;
      const profCode = generateCode('professor');
      
      const professorData = {
        id: professorId,
        name: 'Juan Pérez',
        email: 'juan.perez@gimnasiozeus.com',
        phone: '+1234567891',
        code: profCode,
        qrCode: `GYM-${profCode}-JUAN`,
        role: 'professor',
        status: 'active',
        gymId: GYM_ID,
        specialties: ['Pesas', 'Cardio', 'CrossFit'],
        schedule: 'Lunes a Viernes 8:00 - 14:00',
        accessMethods: {
          code: profCode
        },
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };
      
      await db.collection('users').doc(professorId).set(professorData);
      console.log(`✅ Profesor creado - Nombre: Juan Pérez, Código: ${profCode}`);
      createdUsers.push({ ...professorData, type: 'Profesor' });
    } catch (error) {
      console.error('❌ Error creando profesor:', error.message);
      throw error;
    }

    // 4. CLIENTES
    console.log('\n👥 Paso 4/6: Creando clientes...');
    const clients = [
      { name: 'María García', email: 'maria.garcia@email.com', plan: 'monthly', remainingDays: 30 },
      { name: 'Carlos López', email: 'carlos.lopez@email.com', plan: 'coupons', remainingCoupons: 10 },
      { name: 'Ana Martínez', email: 'ana.martinez@email.com', plan: 'monthly', remainingDays: 15 },
      { name: 'Pedro Rodríguez', email: 'pedro.rodriguez@email.com', plan: 'coupons', remainingCoupons: 5 },
      { name: 'Laura Sánchez', email: 'laura.sanchez@email.com', plan: 'monthly', remainingDays: 0, status: 'inactive' }
    ];

    for (let i = 0; i < clients.length; i++) {
      const client = clients[i];
      try {
        await new Promise(resolve => setTimeout(resolve, 200)); // Pausa para evitar IDs duplicados
        
        const clientId = `user_client_${Date.now()}_${i}`;
        const clientCode = generateCode('client');
        
        const clientData = {
          id: clientId,
          name: client.name,
          email: client.email,
          phone: '+123456' + Math.floor(1000 + Math.random() * 9000),
          code: clientCode,
          qrCode: `GYM-${clientCode}-${client.name.split(' ')[0].toUpperCase()}`,
          role: 'client',
          status: client.status || 'active',
          plan: client.plan,
          remainingDays: client.remainingDays || 0,
          remainingCoupons: client.remainingCoupons || 0,
          gymId: GYM_ID,
          registrationDate: new Date().toISOString(),
          lastPayment: new Date().toISOString(),
          accessMethods: {
            code: clientCode
          },
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        };
        
        await db.collection('users').doc(clientId).set(clientData);
        console.log(`✅ Cliente ${i+1}/${clients.length}: ${client.name} - Código: ${clientCode}`);
        createdUsers.push({ ...clientData, type: 'Cliente' });
      } catch (error) {
        console.error(`❌ Error creando cliente ${client.name}:`, error.message);
      }
    }

    // 5. PRODUCTOS
    console.log('\n📦 Paso 5/6: Creando productos...');
    const products = [
      { name: 'Agua 500ml', price: 100, stock: 50, category: 'Bebidas', cost: 50 },
      { name: 'Gatorade', price: 250, stock: 30, category: 'Bebidas', cost: 150 },
      { name: 'Barrita Proteica', price: 300, stock: 25, category: 'Suplementos', cost: 200 },
      { name: 'Toalla Gimnasio', price: 1500, stock: 10, category: 'Accesorios', cost: 800 },
      { name: 'Guantes Entrenamiento', price: 2500, stock: 15, category: 'Accesorios', cost: 1500 }
    ];

    for (let i = 0; i < products.length; i++) {
      const product = products[i];
      try {
        await new Promise(resolve => setTimeout(resolve, 200));
        
        const productId = `prod_${Date.now()}_${i}`;
        
        const productData = {
          id: productId,
          ...product,
          barcode: Math.floor(1000000000 + Math.random() * 9000000000).toString(),
          description: `${product.name} - Producto de calidad para el gimnasio`,
          minStock: 5,
          gymId: GYM_ID,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        };
        
        await db.collection('products').doc(productId).set(productData);
        console.log(`✅ Producto ${i+1}/${products.length}: ${product.name} - $${product.price}`);
        createdProducts.push(productData);
      } catch (error) {
        console.error(`❌ Error creando producto ${product.name}:`, error.message);
      }
    }

    // 6. ASISTENCIAS DE EJEMPLO
    console.log('\n📊 Paso 6/6: Creando registros de asistencia de ejemplo...');
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    for (let i = 0; i < 3; i++) {
      try {
        await new Promise(resolve => setTimeout(resolve, 200));
        
        const attendanceId = `att_${Date.now()}_${i}`;
        const randomClient = clients[Math.floor(Math.random() * clients.length)];
        
        await db.collection('attendance').doc(attendanceId).set({
          id: attendanceId,
          userId: `user_client_placeholder_${i}`,
          userName: randomClient.name,
          checkIn: yesterday.toISOString(),
          checkOut: new Date(yesterday.getTime() + (60 + Math.random() * 60) * 60000).toISOString(),
          duration: 60 + Math.floor(Math.random() * 60),
          professorId: professorId,
          gymId: GYM_ID,
          syncStatus: 'synced',
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log(`