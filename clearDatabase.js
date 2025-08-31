const admin = require('firebase-admin');

// Configuración de Firebase (ajusta según tu configuración)
const serviceAccount = require('./firebase-key.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://gimnasio-zeus.firebaseio.com"
});

const db = admin.firestore();

async function clearDatabase() {
  try {
    console.log('🧹 Iniciando limpieza de la base de datos...');
    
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
    
    console.log('\n🎉 ¡Base de datos limpiada exitosamente!');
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
    
    console.log('\n🚀 El sistema está listo para empezar a usar con datos reales.');
    console.log('💡 Recuerda crear al menos un usuario administrador para poder acceder al sistema.');
    
  } catch (error) {
    console.error('❌ Error durante la limpieza de la base de datos:', error);
  } finally {
    process.exit(0);
  }
}

// Ejecutar la limpieza
clearDatabase(); 