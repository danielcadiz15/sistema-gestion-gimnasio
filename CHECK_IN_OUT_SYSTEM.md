# 🔄 Sistema de Check-In/Check-Out del Gimnasio

## 📋 Descripción General

El sistema de check-in/check-out del gimnasio está diseñado para **evitar que un mismo usuario esté "duplicado" en el gimnasio**. Cada usuario solo puede tener **una asistencia activa** a la vez.

## 🎯 Principios Fundamentales

### 1. **Un Usuario = Una Asistencia Activa**
- ❌ **NO** puede haber múltiples asistencias activas para el mismo usuario
- ✅ **SÍ** puede haber múltiples asistencias históricas (con check-out)
- 🔄 **El segundo ingreso del mismo código siempre es check-out**

### 2. **Flujo de Entrada/Salida**
```
Primera vez: Código → Check-In ✅
Segunda vez: Código → Check-Out ✅
Tercera vez: Código → Check-In ✅ (nueva sesión)
```

## 🚀 Funcionamiento del Sistema

### **FASE 1: Verificación de Estado**
1. **Buscar asistencia activa**: El sistema verifica si el usuario ya está dentro
2. **Si está dentro**: Procede automáticamente con check-out
3. **Si no está dentro**: Procede con check-in

### **FASE 2: Validación de Acceso**
- **Personal (Profesores/Secretarias)**: Verifica estado activo
- **Clientes**: Verifica estado de pago y cupones/días restantes
- **Administradores**: Acceso directo

### **FASE 3: Ejecución**
- **Check-In**: Crea nueva asistencia, descuenta cupón si aplica
- **Check-Out**: Marca salida, calcula duración, actualiza ocupación

## 👥 Comportamiento por Tipo de Usuario

### **🏋️ Alumnos (Clientes)**
```
✅ Check-In:
   - Verifica cupones/días restantes
   - Crea registro de asistencia
   - Descuenta cupón (si aplica)
   - Configura auto-checkout en 60 minutos
   - Muestra información restante

🔄 Check-Out:
   - Automático al ingresar código nuevamente
   - Calcula duración de la sesión
   - Actualiza ocupación del gimnasio
   - Crea notificación de salida
```

### **👨‍🏫 Profesores**
```
✅ Check-In:
   - Verifica estado activo
   - Captura facial automática
   - Crea registro de asistencia
   - Muestra recordatorio de marcar salida

🔄 Check-Out:
   - Modal de confirmación
   - Captura facial de salida
   - Registra tiempo de trabajo
   - Crea registro de comisiones
```

### **👩‍💼 Secretarias**
```
✅ Check-In:
   - Similar a profesores
   - Verifica estado activo
   - Captura facial automática

🔄 Check-Out:
   - Modal de confirmación
   - Registra tiempo de trabajo
   - Actualiza estadísticas
```

### **🔒 Administradores**
```
✅ Check-In:
   - Acceso directo sin restricciones
   - No requiere captura facial
   - Acceso completo al sistema

🔄 Check-Out:
   - No aplica (acceso administrativo)
```

## 🛡️ Protecciones del Sistema

### **1. Prevención de Duplicados**
```typescript
// Verificación automática en cada check-in
const existingAttendance = await findActiveAttendance(user.id);
if (existingAttendance) {
  // Usuario ya está dentro - hacer check-out
  return handleManualCheckout(user);
}
```

### **2. Validación de Estado**
```typescript
// Verifica que no haya múltiples asistencias activas
const uniqueActiveUsers = new Map<string, Attendance>();
activeAttendance.forEach(att => {
  if (!uniqueActiveUsers.has(att.userId)) {
    uniqueActiveUsers.set(att.userId, att);
  } else {
    console.warn(`⚠️ Usuario duplicado detectado: ${att.userId}`);
  }
});
```

### **3. Limpieza Automática**
```typescript
// Función para corregir inconsistencias
const cleanupInconsistentAttendances = async () => {
  // Detecta y corrige asistencias duplicadas
  // Mantiene solo la más reciente
  // Marca las antiguas como check-out automático
};
```

## 📊 Estados de Asistencia

### **🟢 Activa (Dentro del Gimnasio)**
- `checkIn`: Timestamp de entrada
- `checkOut`: `null` o `undefined`
- `duration`: No calculada aún

### **🔴 Completada (Fuera del Gimnasio)**
- `checkIn`: Timestamp de entrada
- `checkOut`: Timestamp de salida
- `duration`: Minutos totales en el gimnasio

### **⚠️ Inconsistente (Error del Sistema)**
- Múltiples asistencias activas para el mismo usuario
- Asistencias sin fecha de entrada
- Asistencias con duración negativa

## 🔧 Funciones del Sistema

### **`findActiveAttendance(userId)`**
- Busca asistencia activa para un usuario
- Solo considera asistencias del día actual
- Retorna `null` si no hay asistencia activa

### **`handleManualCheckout(user)`**
- Procesa check-out manual de usuarios
- Calcula duración de la sesión
- Limpia timers de auto-checkout
- Actualiza ocupación del gimnasio

### **`cleanupInconsistentAttendances()`**
- Detecta asistencias duplicadas
- Corrige inconsistencias automáticamente
- Mantiene integridad de datos
- Crea notificaciones de limpieza

## 📱 Interfaz de Usuario

### **Mensajes Informativos**
- **Check-In**: "¡Bienvenido! [Nombre] - [Información restante]"
- **Check-Out**: "Check-out realizado - [Nombre] - [Duración]"
- **Error**: "Usuario ya está dentro" → Procede con check-out
- **Vencido**: "¡PAGO VENCIDO!" → No permite acceso

### **Botones de Acción**
- **🧹 Limpiar Asistencias**: Corrige inconsistencias
- **📱 Escanear QR**: Check-in/out por código QR
- **👁️ Reconocimiento Facial**: Check-in/out facial
- **👆 Huella Digital**: Check-in/out por huella

## 🚨 Casos Especiales

### **1. Usuario con Múltiples Códigos**
- El sistema usa el `userId` único, no el código
- Múltiples códigos para el mismo usuario = una sola asistencia

### **2. Cambio de Código Durante Sesión**
- Si se cambia el código de un usuario activo
- La asistencia sigue siendo válida
- El check-out funciona con el código anterior o nuevo

### **3. Sesiones Interrumpidas**
- Si se cierra el navegador durante una sesión
- El auto-checkout se ejecuta en 60 minutos
- La limpieza automática corrige inconsistencias

### **4. Modo Offline**
- Las asistencias se guardan localmente
- Se sincronizan cuando vuelve la conexión
- Se valida integridad después de sincronización

## 🔍 Monitoreo y Debugging

### **Logs del Sistema**
```typescript
console.log(`🔍 Buscando asistencia activa para usuario ${userId}`);
console.log(`✅ Asistencia activa encontrada para ${userId}`);
console.log(`⚠️ Usuario duplicado detectado: ${userId}`);
console.log(`🧹 Limpieza completada: ${cleanedCount} asistencias corregidas`);
```

### **Notificaciones del Sistema**
- Check-in exitoso
- Check-out completado
- Usuarios vencidos
- Limpieza de inconsistencias
- Errores del sistema

## 📈 Métricas y Estadísticas

### **Ocupación en Tiempo Real**
- Usuarios activos actualmente
- Capacidad máxima del gimnasio
- Tiempo promedio de sesión
- Horarios pico de uso

### **Reportes de Asistencia**
- Check-ins por día/semana/mes
- Duración promedio de sesiones
- Usuarios más frecuentes
- Patrones de uso

## 🚀 Mejoras Futuras

### **1. Validación Biométrica**
- Verificación de identidad en check-out
- Prevención de check-outs no autorizados
- Registro de intentos de fraude

### **2. Sistema de Reservas**
- Reservas anticipadas de horarios
- Límites de capacidad por franja horaria
- Notificaciones de disponibilidad

### **3. Integración con Wearables**
- Check-in/out automático por proximidad
- Monitoreo de actividad física
- Sincronización con apps de fitness

---

## ✅ Resumen de Garantías

1. **🔒 Un usuario = Una asistencia activa**
2. **🔄 Segundo código = Siempre check-out**
3. **🛡️ Prevención automática de duplicados**
4. **🧹 Limpieza automática de inconsistencias**
5. **📊 Monitoreo en tiempo real**
6. **⚡ Check-out automático para alumnos**
7. **👨‍🏫 Check-out obligatorio para personal**

El sistema garantiza que **nunca** habrá usuarios duplicados en el gimnasio y que cada entrada/salida esté correctamente registrada y validada. 