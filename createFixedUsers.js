// createFixedUsers.js
// Script para crear usuarios del gimnasio con códigos FIJOS para acceso

const admin = require('firebase-admin');

// Inicializar Firebase Admin con tu archivo de credenciales
const serviceAccount = require('./gimnasio-service-account.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://gimnasio-d3fee.firebaseapp.com"
});

const db = admin.firestore();

async function createFixedUsers() {
  const gymId = 'gym_001';
  
  try {
    console.log('🏋️ CREANDO USUARIOS CON CÓDIGOS FIJOS PARA ACCESO');
    console.log('==================================================\n');
    
    // 1. Configuración del Gimnasio
    console.log('📋 Creando configuración del gimnasio...');
    await db.collection('gymConfigs').doc(gymId).set({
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
    });
    console.log('✅ Configuración creada');

    // 2. ADMINISTRADOR - CÓDIGO FIJO: 123456
    console.log('\n👑 Creando ADMINISTRADOR...');
    const adminId = `user_admin_${Date.now()}`;
    
    await db.collection('users').doc(adminId).set({
      id: adminId,
      name: 'Administrador Principal',
      email: 'admin@gimnasiozeus.com',
      phone: '+1234567890',
      code: '123456', // CÓDIGO FIJO
      qrCode: 'GYM-ADMIN-123456',
      role: 'admin',
      status: 'active',
      gymId: gymId,
      accessMethods: {
        code: '123456'
      },
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log('✅ ADMINISTRADOR creado');
    console.log('   📱 CÓDIGO DE ACCESO: 123456');
    console.log('   📧 Email: admin@gimnasiozeus.com');

    // 3. PROFESOR - CÓDIGO FIJO: 1111
    console.log('\n👨‍🏫 Creando PROFESOR...');
    const professorId = `user_prof_${Date.now()}`;
    
    await db.collection('users').doc(professorId).set({
      id: professorId,
      name: 'Juan Pérez',
      email: 'juan.perez@gimnasiozeus.com',
      phone: '+1234567891',
      code: '1111', // CÓDIGO FIJO
      qrCode: 'GYM-1111-JUAN',
      role: 'professor',
      status: 'active',
      gymId: gymId,
      hourlyRate: 5000,
      commissionType: 'percentage',
      commissionValue: 15,
      workSchedule: [
        { day: 'Lunes', startTime: '08:00', endTime: '14:00' },
        { day: 'Martes', startTime: '08:00', endTime: '14:00' },
        { day: 'Miércoles', startTime: '08:00', endTime: '14:00' },
        { day: 'Jueves', startTime: '08:00', endTime: '14:00' },
        { day: 'Viernes', startTime: '08:00', endTime: '14:00' }
      ],
      accessMethods: {
        code: '1111'
      },
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log('✅ PROFESOR creado');
    console.log('   📱 CÓDIGO DE ACCESO: 1111');
    console.log('   👤 Nombre: Juan Pérez');

    // 4. ALUMNOS CON CÓDIGOS FIJOS
    console.log('\n👥 Creando ALUMNOS...');
    
    const students = [
      { name: 'María García', code: '2222', plan: 'monthly', remainingDays: 30 },
      { name: 'Carlos López', code: '3333', plan: 'coupons', remainingCoupons: 10 },
      { name: 'Ana Martínez', code: '4444', plan: 'monthly', remainingDays: 15 },
      { name: 'Pedro Rodríguez', code: '5555', plan: 'coupons', remainingCoupons: 5 },
      { name: 'Laura Sánchez', code: '6666', plan: 'monthly', remainingDays: 0, status: 'inactive' }
    ];

    for (const student of students) {
      const studentId = `user_client_${Date.now()}_${Math.random()}`;
      
      await db.collection('users').doc(studentId).set({
        id: studentId,
        name: student.name,
        email: `${student.name.toLowerCase().replace(' ', '.')}@email.com`,
        phone: '+123456' + Math.floor(1000 + Math.random() * 9000),
        code: student.code, // CÓDIGO FIJO
        qrCode: `GYM-${student.code}-${student.name.split(' ')[0].toUpperCase()}`,
        role: 'client',
        status: student.status || 'active',
        plan: student.plan,
        remainingDays: student.remainingDays || 0,
        remainingCoupons: student.remainingCoupons || 0,
        gymId: gymId,
        enrollmentDate: new Date().toISOString(),
        birthday: new Date(1990, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toISOString(),
        dni: Math.floor(10000000 + Math.random() * 90000000).toString(),
        accessMethods: {
          code: student.code
        },
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      
      console.log(`✅ ${student.name} creado - CÓDIGO: ${student.code}`);
    }

    console.log('\n🎉 ¡USUARIOS CREADOS EXITOSAMENTE!');
    console.log('=====================================');
    console.log('\n🔑 CÓDIGOS DE ACCESO:');
    console.log('   👑 ADMINISTRADOR: 123456');
    console.log('   👨‍🏫 PROFESOR: 1111');
    console.log('   👥 ALUMNOS:');
    console.log('      María García: 2222');
    console.log('      Carlos López: 3333');
    console.log('      Ana Martínez: 4444');
    console.log('      Pedro Rodríguez: 5555');
    console.log('      Laura Sánchez: 6666');
    console.log('\n💡 INSTRUCCIONES:');
    console.log('   1. Ve a la pantalla de login del sistema');
    console.log('   2. Ingresa el código del usuario que quieras usar');
    console.log('   3. Para admin, usa el código 123456');
    console.log('   4. Para alumnos, usa cualquiera de los códigos 2222, 3333, 4444, 5555, 6666');

  } catch (error) {
    console.error('❌ Error creando usuarios:', error);
  } finally {
    process.exit(0);
  }
}

createFixedUsers(); 