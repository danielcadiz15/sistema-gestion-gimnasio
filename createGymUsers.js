// createGymUsers.js
// Script para crear usuarios del gimnasio directamente en Firestore

const admin = require('firebase-admin');
const crypto = require('crypto');

// Inicializar Firebase Admin con tu archivo de credenciales
const serviceAccount = require('./gimnasio-service-account.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://gimnasio-d3fee.firebaseapp.com"
});

const db = admin.firestore();

// Función para hashear contraseñas (misma lógica que auth.service.ts)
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

// Función para limpiar objetos de valores undefined
function cleanObject(obj) {
  const cleaned = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

async function createUsers() {
  const gymId = 'gym_001'; // ID del gimnasio
  
  try {
    // 1. Crear Configuración del Gimnasio
    console.log('Creando configuración del gimnasio...');
    await db.collection('gymConfigs').doc(gymId).set(cleanObject({
      gymId: gymId,
      name: 'Gimnasio Zeus',
      address: 'Av. Principal 123',
      phone: '+1234567890',
      email: 'info@gimnasiozeus.com',
      adminPin: '1234',
      kioskPin: '5678',
      kioskMode: false,
      facialRecognition: true,
      facialConfidence: 0.8,
      alertOnExpired: true,
      autoBackup: true,
      maxCapacity: 50,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }));

    // 2. Crear Administrador
    console.log('Creando administrador...');
    const adminId = `user_admin_${Date.now()}`;
    const adminPasswordHash = await hashPassword('admin123');
    
    await db.collection('users').doc(adminId).set(cleanObject({
      id: adminId,
      name: 'Administrador Principal',
      email: 'admin@gimnasiozeus.com',
      username: 'admin',
      passwordHash: adminPasswordHash,
      phone: '+1234567890',
      code: generateCode('admin'),
      qrCode: 'GYM-ADMIN-PRINCIPAL',
      role: 'admin',
      status: 'active',
      gymId: gymId,
      accessMethods: {
        code: generateCode('admin')
      },
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }));

    // 3. Crear Profesor
    console.log('Creando profesor...');
    const professorId = `user_prof_${Date.now()}`;
    
    await db.collection('users').doc(professorId).set(cleanObject({
      id: professorId,
      name: 'Juan Pérez',
      email: 'juan.perez@gimnasiozeus.com',
      phone: '+1234567891',
      code: generateCode('professor'),
      qrCode: 'GYM-PROF-JUAN',
      role: 'professor',
      status: 'active',
      gymId: gymId,
      specialties: ['Pesas', 'Cardio', 'CrossFit'],
      schedule: 'Lunes a Viernes 8:00 - 14:00',
      accessMethods: {
        code: generateCode('professor')
      },
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    }));

    // 4. Crear Clientes de Ejemplo
    console.log('Creando clientes de ejemplo...');
    
    const clients = [
      {
        name: 'María González',
        email: 'maria.gonzalez@email.com',
        phone: '+1234567892',
        plan: 'monthly',
        remainingDays: 15
      },
      {
        name: 'Carlos Rodríguez',
        email: 'carlos.rodriguez@email.com',
        phone: '+1234567893',
        plan: 'coupons',
        remainingCoupons: 8
      },
      {
        name: 'Ana Martínez',
        email: 'ana.martinez@email.com',
        phone: '+1234567894',
        plan: 'monthly',
        remainingDays: 3
      },
      {
        name: 'Luis Pérez',
        email: 'luis.perez@email.com',
        phone: '+1234567895',
        plan: 'monthly',
        remainingDays: 0 // Vencido
      },
      {
        name: 'Sofia García',
        email: 'sofia.garcia@email.com',
        phone: '+1234567896',
        plan: 'coupons',
        remainingCoupons: 0 // Vencido
      },
      {
        name: 'Diego López',
        email: 'diego.lopez@email.com',
        phone: '+1234567897',
        plan: 'monthly',
        remainingDays: -5 // Vencido hace 5 días
      }
    ];

    for (let i = 0; i < clients.length; i++) {
      const client = clients[i];
      const clientId = `user_client_${Date.now()}_${i}`;
      
      const clientData = {
        id: clientId,
        name: client.name,
        email: client.email,
        phone: client.phone,
        code: generateCode('client'),
        qrCode: `GYM-CLIENT-${i + 1}`,
        role: 'client',
        status: 'active',
        plan: client.plan,
        gymId: gymId,
        accessMethods: {
          code: generateCode('client')
        },
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      // Agregar campos específicos según el plan
      if (client.plan === 'monthly') {
        clientData.remainingDays = client.remainingDays;
      } else if (client.plan === 'coupons') {
        clientData.remainingCoupons = client.remainingCoupons;
      }

      await db.collection('users').doc(clientId).set(cleanObject(clientData));
    }

    console.log('✅ Usuarios creados exitosamente!');
    console.log('\n📋 Credenciales de Acceso:');
    console.log('🔐 Admin:');
    console.log('   Usuario: admin');
    console.log('   Contraseña: admin123');
    console.log('\n👥 Profesor:');
    console.log('   Nombre: Juan Pérez');
    console.log('   Código: [generado automáticamente]');
    console.log('\n👤 Clientes:');
    console.log('   María González - Plan Mensual (15 días)');
    console.log('   Carlos Rodríguez - Plan Cupones (8 cupones)');
    console.log('   Ana Martínez - Plan Mensual (3 días)');

  } catch (error) {
    console.error('❌ Error creando usuarios:', error);
  } finally {
    process.exit(0);
  }
}

createUsers();