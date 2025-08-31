const admin = require('firebase-admin');

// Configuración de Firebase (ajusta según tu configuración)
const serviceAccount = require('./firebase-key.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://gimnasio-zeus.firebaseio.com"
});

const db = admin.firestore();

async function resetAndSetup() {
  try {
    console.log('🚀 Iniciando reset completo del sistema...');
    console.log('⚠️  ADVERTENCIA: Esto eliminará TODOS los datos del sistema!');
    console.log('⏳ Esperando 5 segundos antes de continuar...\n');
    
    // Esperar 5 segundos para dar tiempo de cancelar si es necesario
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // ===== LIMPIEZA COMPLETA =====
    console.log('🧹 FASE 1: Limpieza completa de la base de datos...\n');
    
    // 1. Limpiar usuarios (clientes y profesores)
    console.log('👥 Limpiando usuarios...');
    const usersSnapshot = await db.collection('users').get();
    const userDeletions = usersSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(userDeletions);
    console.log(`✅ ${usersSnapshot.size} usuarios eliminados`);
    
    // 2. Limpiar asistencias
    console.log('📊 Limpiando asistencias...');
    const attendanceSnapshot = await db.collection('attendance').get();
    const attendanceDeletions = attendanceSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(attendanceDeletions);
    console.log(`✅ ${attendanceSnapshot.size} asistencias eliminadas`);
    
    // 3. Limpiar pagos
    console.log('💰 Limpiando pagos...');
    const paymentsSnapshot = await db.collection('payments').get();
    const paymentDeletions = paymentsSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(paymentDeletions);
    console.log(`✅ ${paymentsSnapshot.size} pagos eliminados`);
    
    // 4. Limpiar ventas
    console.log('🛒 Limpiando ventas...');
    const salesSnapshot = await db.collection('sales').get();
    const salesDeletions = salesSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(salesDeletions);
    console.log(`✅ ${salesSnapshot.size} ventas eliminadas`);
    
    // 5. Limpiar productos
    console.log('📦 Limpiando productos...');
    const productsSnapshot = await db.collection('products').get();
    const productDeletions = productsSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(productDeletions);
    console.log(`✅ ${productsSnapshot.size} productos eliminados`);
    
    // 6. Limpiar transacciones de caja
    console.log('🏦 Limpiando transacciones de caja...');
    const cashTransactionsSnapshot = await db.collection('cashTransactions').get();
    const cashTransactionDeletions = cashTransactionsSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(cashTransactionDeletions);
    console.log(`✅ ${cashTransactionsSnapshot.size} transacciones de caja eliminadas`);
    
    // 7. Limpiar retiros de caja
    console.log('💸 Limpiando retiros de caja...');
    const withdrawalsSnapshot = await db.collection('cashWithdrawals').get();
    const withdrawalDeletions = withdrawalsSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(withdrawalDeletions);
    console.log(`✅ ${withdrawalsSnapshot.size} retiros de caja eliminados`);
    
    // 8. Limpiar alertas de usuarios vencidos
    console.log('⚠️ Limpiando alertas de usuarios vencidos...');
    const alertsSnapshot = await db.collection('expiredUserAlerts').get();
    const alertDeletions = alertsSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(alertDeletions);
    console.log(`✅ ${alertsSnapshot.size} alertas eliminadas`);
    
    // 9. Limpiar notificaciones
    console.log('🔔 Limpiando notificaciones...');
    const notificationsSnapshot = await db.collection('notifications').get();
    const notificationDeletions = notificationsSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(notificationDeletions);
    console.log(`✅ ${notificationsSnapshot.size} notificaciones eliminadas`);
    
    // 10. Limpiar comisiones de profesores
    console.log('👨‍🏫 Limpiando comisiones de profesores...');
    const commissionsSnapshot = await db.collection('professorCommissions').get();
    const commissionDeletions = commissionsSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(commissionDeletions);
    console.log(`✅ ${commissionsSnapshot.size} comisiones eliminadas`);
    
    // 11. Limpiar seguimiento de tiempo del personal
    console.log('⏰ Limpiando seguimiento de tiempo del personal...');
    const timeTrackingSnapshot = await db.collection('staffTimeTracking').get();
    const timeTrackingDeletions = timeTrackingSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(timeTrackingDeletions);
    console.log(`✅ ${timeTrackingSnapshot.size} registros de tiempo eliminados`);
    
    // 12. Limpiar alertas de stock
    console.log('📦 Limpiando alertas de stock...');
    const stockAlertsSnapshot = await db.collection('stockAlerts').get();
    const stockAlertDeletions = stockAlertsSnapshot.docs.map(doc => doc.ref.delete());
    await Promise.all(stockAlertDeletions);
    console.log(`✅ ${stockAlertsSnapshot.size} alertas de stock eliminadas`);
    
    console.log('\n🎉 ¡Limpieza completada exitosamente!');
    
    // ===== CONFIGURACIÓN INICIAL =====
    console.log('\n🔧 FASE 2: Configuración inicial del sistema...\n');
    
    // Crear usuario administrador
    console.log('👑 Creando usuario administrador...');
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
    
    await db.collection('users').doc(adminUser.id).set(adminUser);
    console.log('✅ Usuario administrador creado');
    
    // Crear configuración del gimnasio
    console.log('🏢 Creando configuración del gimnasio...');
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
    console.log('✅ Configuración del gimnasio creada');
    
    // ===== RESUMEN FINAL =====
    console.log('\n🎉 ¡Sistema completamente resetado y configurado!');
    console.log('\n📋 Resumen de limpieza:');
    console.log(`   👥 Usuarios: ${usersSnapshot.size}`);
    console.log(`   📊 Asistencias: ${attendanceSnapshot.size}`);
    console.log(`   💰 Pagos: ${paymentsSnapshot.size}`);
    console.log(`   🛒 Ventas: ${salesSnapshot.size}`);
    console.log(`   📦 Productos: ${productsSnapshot.size}`);
    console.log(`   🏦 Transacciones de caja: ${cashTransactionsSnapshot.size}`);
    console.log(`   💸 Retiros de caja: ${withdrawalsSnapshot.size}`);
    console.log(`   ⚠️ Alertas: ${alertsSnapshot.size}`);
    console.log(`   🔔 Notificaciones: ${notificationsSnapshot.size}`);
    console.log(`   👨‍🏫 Comisiones: ${commissionsSnapshot.size}`);
    console.log(`   ⏰ Tiempo del personal: ${timeTrackingSnapshot.size}`);
    console.log(`   📦 Alertas de stock: ${stockAlertsSnapshot.size}`);
    
    console.log('\n🔑 Credenciales de acceso:');
    console.log(`   👤 Nombre: ${adminUser.name}`);
    console.log(`   📧 Email: ${adminUser.email}`);
    console.log(`   🔑 PIN de acceso: ${adminUser.code}`);
    console.log(`   🏋️ Rol: ${adminUser.role}`);
    
    console.log('\n🚀 El sistema está listo para empezar a usar con datos reales.');
    console.log('💡 Recuerda cambiar el PIN por defecto por seguridad.');
    console.log('📱 Puedes acceder al sistema usando el PIN: 1234');
    
  } catch (error) {
    console.error('❌ Error durante el reset del sistema:', error);
  } finally {
    process.exit(0);
  }
}

// Ejecutar el reset completo
resetAndSetup(); 