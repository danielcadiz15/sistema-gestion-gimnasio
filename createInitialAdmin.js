const admin = require('firebase-admin');

// Configuración de Firebase (ajusta según tu configuración)
const serviceAccount = require('./firebase-key.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://gimnasio-zeus.firebaseio.com"
});

const db = admin.firestore();

async function createInitialAdmin() {
  try {
    console.log('👑 Creando usuario administrador inicial...');
    
    // Datos del administrador
    const adminUser = {
      id: 'admin_001',
      name: 'Administrador',
      email: 'admin@gimnasiozeus.com',
      phone: '+54 9 11 1234-5678',
      role: 'admin',
      status: 'active',
      code: '1234', // PIN de acceso
      gymId: 'gimnasio_zeus',
      
      // Métodos de acceso
      accessMethods: {
        code: '1234',
        fingerprint: null,
        facial: null
      },
      
      // Timestamps
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    // Crear el usuario administrador
    await db.collection('users').doc(adminUser.id).set(adminUser);
    
    console.log('✅ Usuario administrador creado exitosamente!');
    console.log('\n📋 Credenciales de acceso:');
    console.log(`   👤 Nombre: ${adminUser.name}`);
    console.log(`   📧 Email: ${adminUser.email}`);
    console.log(`   🔑 PIN de acceso: ${adminUser.code}`);
    console.log(`   🏋️ Rol: ${adminUser.role}`);
    
    console.log('\n🚀 Ahora puedes acceder al sistema con estas credenciales.');
    console.log('💡 Recuerda cambiar el PIN por defecto por seguridad.');
    
    // Crear configuración básica del gimnasio si no existe
    console.log('\n🏢 Verificando configuración del gimnasio...');
    
    const gymConfig = {
      gymId: 'gimnasio_zeus',
      name: 'Gimnasio Zeus',
      address: 'Av. Principal 123, Ciudad',
      phone: '+54 9 11 1234-5678',
      email: 'info@gimnasiozeus.com',
      adminPin: '1234',
      kioskPin: '5678',
      kioskMode: false,
      facialRecognition: true,
      facialConfidence: 0.8,
      alertOnExpired: true,
      autoBackup: true,
      backupTime: '02:00',
      maxCapacity: 100
    };
    
    await db.collection('gymConfigs').doc(gymConfig.gymId).set(gymConfig);
    console.log('✅ Configuración del gimnasio creada/actualizada');
    
    console.log('\n🎉 Sistema completamente configurado y listo para usar!');
    
  } catch (error) {
    console.error('❌ Error creando usuario administrador:', error);
  } finally {
    process.exit(0);
  }
}

// Ejecutar la creación del administrador
createInitialAdmin(); 