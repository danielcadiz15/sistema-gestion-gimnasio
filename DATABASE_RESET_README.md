# 🔄 Reset Completo de la Base de Datos del Gimnasio

Este directorio contiene scripts para limpiar completamente la base de datos del sistema de gimnasio y configurarlo desde cero.

## ⚠️ ADVERTENCIA IMPORTANTE

**ESTOS SCRIPTS ELIMINARÁN TODOS LOS DATOS DEL SISTEMA PERMANENTEMENTE.**
- Usuarios (clientes y profesores)
- Asistencias
- Pagos y cuotas
- Ventas y productos
- Transacciones de caja
- Alertas y notificaciones
- **NO SE PUEDE DESHACER**

## 📁 Scripts Disponibles

### 1. `resetAndSetup.js` (RECOMENDADO)
**Script completo que limpia TODO y configura el sistema inicial**
- ✅ Limpia toda la base de datos
- ✅ Crea usuario administrador
- ✅ Configura el gimnasio
- ✅ Todo en un solo comando

### 2. `clearDatabase.js`
**Solo limpia la base de datos**
- ✅ Elimina todos los datos
- ❌ No crea configuración inicial

### 3. `createInitialAdmin.js`
**Solo crea usuario administrador y configuración**
- ❌ No limpia datos existentes
- ✅ Crea usuario admin
- ✅ Configura el gimnasio

## 🚀 Cómo Usar (Paso a Paso)

### Paso 1: Preparar el entorno
```bash
# Navegar al directorio del proyecto
cd gimnasio-app

# Instalar dependencias si no están instaladas
npm install firebase-admin
```

### Paso 2: Configurar Firebase
Asegúrate de tener el archivo `firebase-key.json` en el directorio raíz del proyecto.
Este archivo debe contener las credenciales de servicio de Firebase.

### Paso 3: Ejecutar el reset completo
```bash
# Ejecutar el script principal (RECOMENDADO)
node resetAndSetup.js
```

### Paso 4: Esperar la confirmación
El script mostrará:
- ⚠️ Advertencia de 5 segundos
- 🧹 Proceso de limpieza
- 🔧 Configuración inicial
- 📋 Resumen completo

## 🔑 Credenciales por Defecto

Después del reset, podrás acceder con:

- **PIN de acceso**: `1234`
- **Email**: `admin@gimnasiozeus.com`
- **Rol**: Administrador

## 📋 Qué se Elimina

El script elimina TODAS las siguientes colecciones:
- 👥 `users` - Usuarios, clientes y profesores
- 📊 `attendance` - Registros de asistencia
- 💰 `payments` - Pagos y cuotas
- 🛒 `sales` - Ventas del punto de venta
- 📦 `products` - Productos del inventario
- 🏦 `cashTransactions` - Transacciones de caja
- 💸 `cashWithdrawals` - Retiros de caja
- ⚠️ `expiredUserAlerts` - Alertas de usuarios vencidos
- 🔔 `notifications` - Notificaciones del sistema
- 👨‍🏫 `professorCommissions` - Comisiones de profesores
- ⏰ `staffTimeTracking` - Seguimiento de tiempo del personal
- 📦 `stockAlerts` - Alertas de stock bajo

## 🏢 Qué se Mantiene/Crea

- ✅ Configuración del gimnasio (`gymConfigs`)
- ✅ Usuario administrador inicial
- ✅ Estructura de la base de datos

## 🆘 En Caso de Problemas

### Error: "Cannot find module 'firebase-admin'"
```bash
npm install firebase-admin
```

### Error: "Cannot find module './firebase-key.json'"
- Verifica que el archivo `firebase-key.json` esté en el directorio raíz
- Descarga las credenciales de servicio desde Firebase Console

### Error de permisos
- Verifica que las credenciales de Firebase tengan permisos de escritura
- Asegúrate de que la base de datos esté activa

## 🔒 Seguridad

**IMPORTANTE**: Después del reset:
1. Cambia el PIN por defecto (`1234`)
2. Configura contraseñas seguras
3. Revisa la configuración del gimnasio
4. Configura los métodos de acceso (huella, facial)

## 📱 Después del Reset

Una vez completado el reset:
1. 🚀 El sistema estará completamente limpio
2. 🔑 Podrás acceder con el PIN: `1234`
3. 👥 Podrás crear nuevos usuarios reales
4. 💰 Podrás registrar pagos reales
5. 🛒 Podrás usar el punto de venta
6. 🏦 Podrás gestionar la caja

## 🎯 Casos de Uso

### ✅ Cuándo usar este reset:
- 🆕 Instalación inicial del sistema
- 🧪 Cambio de entorno de desarrollo a producción
- 🔄 Migración a una nueva base de datos
- 🧹 Limpieza completa para empezar de nuevo

### ❌ Cuándo NO usar:
- 📊 Sistema en producción con datos reales
- 👥 Gimnasio funcionando con usuarios activos
- 💰 Período fiscal activo
- 🔒 Sin respaldo de datos

## 📞 Soporte

Si tienes problemas con el reset:
1. Verifica la configuración de Firebase
2. Revisa los logs de error
3. Asegúrate de tener permisos de administrador
4. Verifica la conectividad a internet

---

**⚠️ RECUERDA: Este proceso es IRREVERSIBLE. Asegúrate de que realmente quieres eliminar todos los datos antes de ejecutarlo.** 