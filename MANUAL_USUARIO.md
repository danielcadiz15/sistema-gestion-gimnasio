# 📚 MANUAL DE USUARIO - SISTEMA DE GIMNASIO

## 🎯 **INTRODUCCIÓN**

Bienvenido al Sistema de Gestión de Gimnasio, una plataforma completa diseñada para administrar todos los aspectos de tu gimnasio de manera eficiente y profesional.

### **Características Principales:**
- ✅ Gestión completa de usuarios (alumnos, profesores, secretarias)
- ✅ Sistema de check-in con reconocimiento facial
- ✅ Gestión de cupones y membresías
- ✅ Sistema de caja integrado
- ✅ Punto de venta (POS) para productos
- ✅ Control de asistencia y horarios
- ✅ Sistema de alertas y notificaciones
- ✅ Funcionalidad offline

---

## 🚀 **ACCESO AL SISTEMA**

### **1. Pantalla de Login**
- **URL**: Accede a tu aplicación web
- **Usuario**: Tu email registrado
- **Contraseña**: Tu contraseña personal

### **2. Roles de Usuario**
- **👑 Administrador**: Acceso completo al sistema
- **👨‍🏫 Profesor**: Acceso a check-in y gestión de asistencia
- **👩‍💼 Secretaria**: Acceso administrativo limitado
- **🏃‍♂️ Alumno**: Acceso solo a check-in

---

## 🏠 **PANEL PRINCIPAL (ADMINISTRADOR)**

### **Dashboard Principal**
El panel principal muestra un resumen completo de tu gimnasio:

#### **📊 Métricas en Tiempo Real:**
- **Total de Usuarios**: Número total de alumnos registrados
- **Usuarios Activos**: Alumnos con membresías vigentes
- **Asistencias Hoy**: Check-ins del día actual
- **Ventas del Día**: Ingresos por ventas de productos
- **Stock Bajo**: Productos que necesitan reposición

#### **🔔 Notificaciones Importantes:**
- Cupones próximos a vencer
- Cumpleaños de alumnos
- Stock bajo de productos
- Alertas del sistema

---

## 👥 **GESTIÓN DE USUARIOS**

### **1. Agregar Nuevo Alumno**

#### **Paso a Paso:**
1. **Acceder**: Panel Principal → "Usuarios" → "Agregar Usuario"
2. **Completar Formulario:**
   - **Nombre completo**: Nombre y apellido del alumno
   - **Email**: Correo electrónico (opcional)
   - **Teléfono**: Número de contacto
   - **Fecha de cumpleaños**: Para alertas y saludos
   - **DNI**: Número de identificación
   - **Plan**: Seleccionar tipo de membresía
   - **Cantidad**: Número de cupones o meses
   - **Método de Acceso**: Código numérico o huella dactilar

#### **Tipos de Plan:**
- **📅 Mensual**: Acceso ilimitado por mes
- **🎫 Cupones**: Número específico de visitas
- **🔄 Renovable**: Se renueva automáticamente

### **2. Editar Usuario Existente**
1. **Buscar**: Usar barra de búsqueda por nombre o código
2. **Seleccionar**: Hacer clic en el usuario deseado
3. **Modificar**: Cambiar cualquier campo necesario
4. **Guardar**: Confirmar cambios

### **3. Gestión de Profesores**

#### **Crear Nuevo Profesor:**
1. **Acceder**: Panel Principal → "Profesores" → "Agregar Profesor"
2. **Información Básica:**
   - Nombre, email, teléfono
   - Código de acceso único
3. **Configuración Laboral:**
   - **Tarifa por Hora**: Monto por hora trabajada
   - **Porcentaje de Comisión**: % sobre ventas/inscripciones
   - **Horario de Trabajo**: Días y horarios disponibles

#### **QR Code para Profesores:**
- Cada profesor tiene un código QR único
- Se escanea con el teléfono para marcar asistencia
- Se usa para calcular salarios y horarios

---

## 🎫 **SISTEMA DE CHECK-IN**

### **Check-In para Alumnos**

#### **Proceso Automático:**
1. **Ingresar Código**: Alumno ingresa su código numérico
2. **Verificación**: Sistema valida membresía y cupones
3. **Captura Facial**: Se toma foto automáticamente para verificación
4. **Confirmación**: Mensaje de bienvenida y estado de cupones

#### **Alertas Automáticas:**
- **⚠️ Cupones Bajos**: Si quedan menos de 4 cupones
- **⏰ Vencimiento Próximo**: 5 días antes del vencimiento
- **🎉 Cumpleaños**: Saludo especial si es su cumpleaños

### **Check-In para Profesores/Secretarias**

#### **Proceso de Verificación:**
1. **Ingresar Código**: Código de acceso del personal
2. **Captura Facial**: Foto automática para verificación de identidad
3. **Confirmación**: Acceso al sistema administrativo

---

## 💰 **SISTEMA DE CAJA INTEGRADO**

### **1. Gestión de Pagos**

#### **Procesar Pago de Membresía:**
1. **Acceder**: Panel Principal → "Caja" → "Gestión de Caja"
2. **Buscar Alumno**: Usar buscador por nombre o DNI
3. **Seleccionar Plan**: Tipo de membresía y duración
4. **Procesar Pago**: Método de pago (efectivo, tarjeta, transferencia)
5. **Confirmar**: Recibo automático y actualización de cupones

#### **Tipos de Pago:**
- **💵 Efectivo**: Pago en efectivo
- **💳 Tarjeta**: Débito o crédito
- **🏦 Transferencia**: Transferencia bancaria

### **2. Control de Gastos**

#### **Registrar Gasto:**
1. **Acceder**: Caja → "Registrar Gasto"
2. **Completar Formulario:**
   - **Descripción**: Concepto del gasto
   - **Monto**: Cantidad a descontar
   - **Categoría**: Tipo de gasto (mantenimiento, servicios, etc.)
   - **Notas**: Información adicional
3. **Confirmar**: Gasto registrado y descontado de caja

#### **Retiros de Dinero:**
- **Autorizado**: Solo administradores pueden hacer retiros
- **Registro**: Cada retiro queda documentado
- **Justificación**: Motivo obligatorio del retiro

### **3. Reportes Financieros**

#### **Balance Diario:**
- Ingresos por cuotas
- Ingresos por ventas
- Gastos registrados
- Balance neto

#### **Reportes por Período:**
- Seleccionar fechas de inicio y fin
- Resumen de movimientos
- Exportar datos (opcional)

---

## 🛒 **PUNTO DE VENTA (POS)**

### **1. Gestión de Productos**

#### **Agregar Nuevo Producto:**
1. **Acceder**: Panel Principal → "POS" → "Productos"
2. **Información del Producto:**
   - **Nombre**: Nombre del producto
   - **Precio**: Precio de venta
   - **Costo**: Costo de adquisición
   - **Stock**: Cantidad disponible
   - **Stock Mínimo**: Alerta cuando baje de este número
   - **Categoría**: Clasificación del producto
   - **Código de Barras**: Para escáner (opcional)

#### **Control de Inventario:**
- **Alertas Automáticas**: Cuando el stock baje del mínimo
- **Actualización en Tiempo Real**: Stock se actualiza con cada venta
- **Historial de Movimientos**: Registro de entradas y salidas

### **2. Proceso de Venta**

#### **Venta Rápida:**
1. **Agregar Productos**: Buscar y agregar al carrito
2. **Información del Cliente**:
   - **Cliente Existente**: Buscar en lista de alumnos
   - **Cliente Nuevo**: Registrar información básica
3. **Aplicar Descuentos**: Porcentaje o monto fijo
4. **Seleccionar Método de Pago**: Efectivo, tarjeta o transferencia
5. **Completar Venta**: Confirmar y generar recibo

#### **Búsqueda de Alumnos:**
- **Por Nombre**: Búsqueda por nombre completo
- **Por DNI**: Búsqueda por número de identificación
- **Ventas Vinculadas**: Las ventas se registran en la caja integrada

---

## 📊 **REPORTES Y ANÁLISIS**

### **1. Reporte de Asistencias**

#### **Consultar Asistencias:**
1. **Acceder**: Panel Principal → "Reportes" → "Asistencias"
2. **Filtros Disponibles:**
   - **Por Usuario**: Asistencias de un alumno específico
   - **Por Fecha**: Rango de fechas
   - **Por Horario**: Mañana, tarde, noche
3. **Exportar**: Descargar reporte en formato CSV

### **2. Reporte de Ventas**

#### **Análisis de Ventas:**
- **Productos Más Vendidos**: Ranking de productos
- **Horarios Pico**: Momentos de mayor actividad
- **Rendimiento por Categoría**: Análisis por tipo de producto

### **3. Reporte de Usuarios**

#### **Estadísticas de Usuarios:**
- **Crecimiento**: Nuevas inscripciones por mes
- **Retención**: Usuarios activos vs. inactivos
- **Plan Más Popular**: Tipo de membresía preferida

---

## 🔧 **CONFIGURACIÓN DEL SISTEMA**

### **1. Configuración del Gimnasio**

#### **Información Básica:**
- **Nombre del Gimnasio**: Nombre comercial
- **Dirección**: Ubicación física
- **Horarios**: Horarios de operación
- **Capacidad Máxima**: Número máximo de usuarios

#### **Configuración de Seguridad:**
- **PIN de Administrador**: Código de acceso administrativo
- **PIN de Kiosko**: Código para modo público
- **Reconocimiento Facial**: Habilitar/deshabilitar
- **Nivel de Confianza**: Precisión del reconocimiento facial

### **2. Configuración de Alertas**

#### **Alertas Automáticas:**
- **Cupones Vencidos**: Notificar cuando expiren
- **Stock Bajo**: Alertar sobre productos con poco stock
- **Cumpleaños**: Recordatorios de cumpleaños
- **Backup Automático**: Respaldo automático de datos

---

## 📱 **FUNCIONALIDADES OFFLINE**

### **Modo Offline Automático**

#### **Características:**
- **Detección Automática**: El sistema detecta cuando no hay internet
- **Funcionalidad Completa**: Todas las funciones siguen funcionando
- **Sincronización**: Los datos se sincronizan cuando vuelve la conexión
- **Indicador Visual**: Barra de estado muestra el modo offline

#### **Operaciones Offline:**
- ✅ Check-in de usuarios
- ✅ Registro de ventas
- ✅ Gestión de pagos
- ✅ Creación de usuarios
- ✅ Control de inventario

---

## 🚨 **SISTEMA DE ALERTAS Y NOTIFICACIONES**

### **1. Tipos de Alertas**

#### **Alertas de Cupones:**
- **Vencimiento Próximo**: 5 días antes del vencimiento
- **Cupones Bajos**: Menos de 4 cupones restantes
- **Cupones Vencidos**: Cupones expirados automáticamente

#### **Alertas de Cumpleaños:**
- **Un Día Antes**: Recordatorio al administrador
- **Día del Cumpleaños**: Saludo especial al alumno
- **Historial**: Registro de cumpleaños celebrados

#### **Alertas de Stock:**
- **Stock Bajo**: Productos por debajo del mínimo
- **Stock Agotado**: Productos sin disponibilidad
- **Reposición**: Recordatorio de productos a reponer

### **2. Gestión de Notificaciones**

#### **Panel de Notificaciones:**
- **Ver Todas**: Lista completa de notificaciones
- **Marcar como Leída**: Marcar notificaciones procesadas
- **Filtrar por Tipo**: Alertas, información, errores
- **Historial**: Notificaciones anteriores

---

## 🔐 **SEGURIDAD Y RESPALDO**

### **1. Sistema de Autenticación**

#### **Seguridad de Acceso:**
- **Contraseñas Encriptadas**: Almacenamiento seguro
- **Sesiones Temporales**: Cierre automático por inactividad
- **Acceso por Roles**: Permisos específicos por usuario
- **Registro de Accesos**: Historial de logins

### **2. Respaldo de Datos**

#### **Backup Automático:**
- **Frecuencia**: Diario automático
- **Almacenamiento**: Firebase Cloud (seguro)
- **Recuperación**: Restauración automática en caso de error
- **Verificación**: Confirmación de integridad de datos

---

## 📋 **CHECKLIST DE OPERACIÓN DIARIA**

### **✅ Tareas Matutinas:**
- [ ] Verificar conexión a internet
- [ ] Revisar notificaciones del sistema
- [ ] Verificar stock de productos críticos
- [ ] Revisar cupones próximos a vencer

### **✅ Tareas Durante el Día:**
- [ ] Monitorear check-ins de usuarios
- [ ] Procesar pagos y ventas
- [ ] Registrar gastos y retiros
- [ ] Atender consultas de usuarios

### **✅ Tareas Vespertinas:**
- [ ] Revisar reporte de asistencias
- [ ] Verificar balance de caja
- [ ] Preparar reporte diario
- [ ] Hacer backup de datos críticos

---

## 🆘 **SOLUCIÓN DE PROBLEMAS COMUNES**

### **1. Problemas de Conexión**

#### **Sistema Offline:**
- **Verificar Internet**: Comprobar conexión a internet
- **Modo Offline**: El sistema funciona sin conexión
- **Sincronización**: Los datos se sincronizan automáticamente

#### **Error de Firebase:**
- **Verificar Configuración**: Revisar variables de entorno
- **Reiniciar Aplicación**: Cerrar y abrir nuevamente
- **Contactar Soporte**: Si el problema persiste

### **2. Problemas de Usuarios**

#### **Usuario No Encontrado:**
- **Verificar Código**: Confirmar código de acceso
- **Estado de Cuenta**: Verificar si la membresía está activa
- **Revisar Registro**: Buscar en la base de datos

#### **Error en Check-in:**
- **Verificar Cupones**: Confirmar cupones disponibles
- **Fecha de Vencimiento**: Revisar si la membresía expiró
- **Reconocimiento Facial**: Verificar configuración de cámara

### **3. Problemas de Caja**

#### **Error en Pago:**
- **Verificar Monto**: Confirmar cantidad correcta
- **Método de Pago**: Verificar opción seleccionada
- **Datos del Cliente**: Confirmar información completa

#### **Desbalance en Caja:**
- **Revisar Transacciones**: Verificar movimientos del día
- **Verificar Gastos**: Confirmar gastos registrados
- **Auditoría**: Revisar historial completo

---

## 📞 **CONTACTO Y SOPORTE**

### **Información de Contacto:**
- **Soporte Técnico**: [Email de soporte]
- **Documentación**: [Link a documentación]
- **Horarios de Atención**: Lunes a Viernes 9:00 - 18:00

### **Recursos Adicionales:**
- **Videos Tutoriales**: [Link a videos]
- **FAQ**: [Preguntas frecuentes]
- **Comunidad**: [Foro de usuarios]

---

## 🎯 **CONSEJOS PARA UN USO OPTIMIZADO**

### **1. Organización del Sistema:**
- **Categorizar Productos**: Usar categorías claras para productos
- **Códigos de Usuario**: Usar códigos fáciles de recordar
- **Backup Regular**: Verificar respaldos automáticos

### **2. Gestión de Usuarios:**
- **Verificar Datos**: Confirmar información al registrar usuarios
- **Foto de Perfil**: Usar fotos claras para reconocimiento facial
- **Comunicación**: Mantener usuarios informados sobre su estado

### **3. Control Financiero:**
- **Revisión Diaria**: Verificar balance de caja diariamente
- **Registro de Gastos**: Documentar todos los gastos
- **Reportes Mensuales**: Generar reportes de rendimiento

---

## 📈 **MÉTRICAS Y KPIs IMPORTANTES**

### **Indicadores de Rendimiento:**

#### **📊 Usuarios:**
- **Tasa de Retención**: % de usuarios que renuevan
- **Crecimiento Mensual**: Nuevas inscripciones
- **Actividad Promedio**: Frecuencia de visitas

#### **💰 Financiero:**
- **Ingresos Mensuales**: Total de cuotas y ventas
- **Margen de Productos**: Diferencia entre costo y venta
- **Gastos Operativos**: Costos de operación

#### **🏃‍♂️ Operacional:**
- **Capacidad Utilizada**: % de capacidad del gimnasio
- **Tiempo de Check-in**: Velocidad del proceso
- **Satisfacción del Usuario**: Evaluaciones y feedback

---

## 🔄 **ACTUALIZACIONES Y MANTENIMIENTO**

### **1. Actualizaciones del Sistema:**
- **Automáticas**: El sistema se actualiza automáticamente
- **Notificaciones**: Avisos sobre nuevas funcionalidades
- **Compatibilidad**: Funciona en todos los navegadores modernos

### **2. Mantenimiento Preventivo:**
- **Verificación Diaria**: Revisar funcionamiento del sistema
- **Limpieza de Datos**: Eliminar información obsoleta
- **Optimización**: Mantener el sistema funcionando óptimamente

---

## 🎉 **CONCLUSIÓN**

El Sistema de Gestión de Gimnasio está diseñado para simplificar y optimizar todas las operaciones de tu gimnasio. Con este manual, tendrás acceso completo a todas las funcionalidades y podrás aprovechar al máximo las capacidades del sistema.

### **Recuerda:**
- ✅ **Usar el sistema regularmente** para familiarizarte con todas las funciones
- ✅ **Mantener actualizada la información** de usuarios y productos
- ✅ **Revisar reportes periódicamente** para tomar decisiones informadas
- ✅ **Contactar soporte** si tienes alguna duda o problema

¡Gracias por confiar en nuestro sistema para la gestión de tu gimnasio!

---

*Manual de Usuario v1.0 - Sistema de Gestión de Gimnasio*
*Última actualización: [Fecha actual]* 