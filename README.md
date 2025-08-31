# 🏋️ **SISTEMA DE GESTIÓN DE GIMNASIO**

Un sistema completo y moderno para la gestión integral de gimnasios, desarrollado con React 19, TypeScript y Firebase.

## ✨ **CARACTERÍSTICAS PRINCIPALES**

### 🎯 **Gestión de Usuarios**
- ✅ **Alumnos**: Registro, membresías, cupones, check-in
- ✅ **Profesores**: Gestión laboral, horarios, comisiones
- ✅ **Secretarias**: Acceso administrativo limitado
- ✅ **Administradores**: Control total del sistema

### 🔐 **Sistema de Acceso**
- ✅ **Reconocimiento Facial**: Captura automática para verificación
- ✅ **Códigos de Acceso**: Sistema numérico personalizado
- ✅ **Huellas Dactilares**: Soporte para biometría (opcional)
- ✅ **QR Codes**: Para profesores y personal

### 💰 **Gestión Financiera**
- ✅ **Sistema de Caja Integrado**: Unificado para ventas, cuotas y gastos
- ✅ **Punto de Venta (POS)**: Gestión de productos e inventario
- ✅ **Control de Gastos**: Registro de gastos operativos
- ✅ **Reportes Financieros**: Balance y análisis en tiempo real

### 📊 **Monitoreo y Alertas**
- ✅ **Alertas de Cupones**: Vencimiento próximo y cupones bajos
- ✅ **Cumpleaños**: Recordatorios y saludos automáticos
- ✅ **Stock Bajo**: Alertas de inventario
- ✅ **Notificaciones**: Sistema completo de alertas

### 📱 **Funcionalidades Avanzadas**
- ✅ **Modo Offline**: Funciona sin conexión a internet
- ✅ **Sincronización**: Datos se sincronizan automáticamente
- ✅ **Responsive Design**: Funciona en todos los dispositivos
- ✅ **Tema Oscuro/Claro**: Personalización visual

---

## 🚀 **INSTALACIÓN Y CONFIGURACIÓN**

### **Requisitos Previos**
- Node.js 18+ 
- npm 9+
- Firebase CLI 14+
- Cuenta de Firebase

### **Pasos de Instalación**
```bash
# 1. Clonar repositorio
git clone [URL_DEL_REPOSITORIO]
cd gimnasio-app

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp env.example .env
# Editar .env con tus credenciales de Firebase

# 4. Ejecutar en desarrollo
npm start

# 5. Build de producción
npm run build
```

### **Configuración de Firebase**
1. Crear proyecto en [Firebase Console](https://console.firebase.google.com/)
2. Habilitar Authentication, Firestore y Storage
3. Configurar reglas de seguridad
4. Copiar credenciales al archivo `.env`

---

## 📚 **DOCUMENTACIÓN**

### **📖 Manual de Usuario**
- **Archivo**: `MANUAL_USUARIO.md`
- **Contenido**: Guía completa para usuarios finales
- **Incluye**: Instrucciones paso a paso, capturas de pantalla, solución de problemas

### **🔧 Manual Técnico**
- **Archivo**: `MANUAL_TECNICO.md`
- **Contenido**: Documentación técnica para desarrolladores
- **Incluye**: Arquitectura, APIs, configuración, troubleshooting

### **📋 Documentación Adicional**
- `ARCHITECTURE_IMPROVEMENTS.md`: Mejoras arquitectónicas implementadas
- `NEW_FEATURES.md`: Nuevas funcionalidades agregadas
- `SECURITY_IMPROVEMENTS.md`: Mejoras de seguridad
- `UX_UI_IMPROVEMENTS.md`: Mejoras de interfaz de usuario

---

## 🏗️ **ARQUITECTURA DEL SISTEMA**

### **Frontend**
```
src/
├── components/          # Componentes React
│   ├── AdminPanel.tsx  # Panel principal administrativo
│   ├── CheckIn.tsx     # Sistema de check-in
│   ├── POSModule.tsx   # Punto de venta
│   ├── IntegratedCashRegister.tsx # Sistema de caja
│   └── ...            # Otros componentes
├── contexts/           # Contextos de estado
├── services/           # Servicios de Firebase
├── types/              # Tipos TypeScript
└── utils/              # Utilidades
```

### **Backend (Firebase)**
- **Firestore**: Base de datos principal
- **Authentication**: Sistema de autenticación
- **Storage**: Almacenamiento de archivos
- **Hosting**: Alojamiento web

---

## 🎨 **INTERFAZ DE USUARIO**

### **Dashboard Principal**
- Métricas en tiempo real
- Resumen de usuarios activos
- Alertas y notificaciones
- Acceso rápido a funciones principales

### **Gestión de Usuarios**
- Formularios intuitivos
- Búsqueda avanzada
- Edición en línea
- Gestión de roles y permisos

### **Sistema de Caja**
- Balance en tiempo real
- Historial de transacciones
- Registro de gastos
- Reportes financieros

---

## 🔐 **SEGURIDAD**

### **Autenticación**
- Login seguro con Firebase Auth
- Roles y permisos granulares
- Sesiones temporales
- Logout automático por inactividad

### **Datos**
- Encriptación de información sensible
- Validación de datos con Zod
- Reglas de Firestore configuradas
- Backup automático diario

---

## 📱 **FUNCIONALIDADES OFFLINE**

### **Características**
- ✅ Funciona sin conexión a internet
- ✅ Datos se almacenan localmente
- ✅ Sincronización automática al reconectar
- ✅ Cola de operaciones pendientes

### **Operaciones Disponibles**
- Check-in de usuarios
- Registro de ventas
- Gestión de pagos
- Creación de usuarios
- Control de inventario

---

## 🚀 **DEPLOY A PRODUCCIÓN**

### **Build de Producción**
```bash
npm run build
```

### **Deploy a Firebase**
```bash
# Deploy solo del hosting
firebase deploy --only hosting

# Deploy completo
firebase deploy
```

### **Verificación**
```bash
# Verificar proyecto activo
firebase use

# Listar proyectos disponibles
firebase projects:list
```

---

## 🛠️ **DESARROLLO**

### **Scripts Disponibles**
```bash
npm start          # Desarrollo local
npm run build      # Build de producción
npm run test       # Ejecutar tests
npm run eject      # Eject de Create React App
```

### **Estructura de Desarrollo**
- **TypeScript**: Tipado estático completo
- **ESLint**: Linting de código
- **Prettier**: Formateo automático
- **Husky**: Git hooks

---

## 📊 **ESTADO DEL PROYECTO**

### **✅ Funcionalidades Completadas**
- [x] Sistema de autenticación completo
- [x] Gestión de usuarios y profesores
- [x] Sistema de check-in con reconocimiento facial
- [x] Gestión de cupones y membresías
- [x] Sistema de caja integrado
- [x] Punto de venta (POS)
- [x] Sistema de alertas y notificaciones
- [x] Funcionalidad offline
- [x] Gestión de inventario
- [x] Reportes y análisis

### **🔄 En Desarrollo**
- [ ] Testing automatizado
- [ ] Optimizaciones de rendimiento
- [ ] Documentación de API

### **📋 Planificado**
- [ ] App móvil nativa
- [ ] Integración de pagos online
- [ ] Analytics avanzado
- [ ] Notificaciones push

---

## 🆘 **SOPORTE Y AYUDA**

### **Documentación**
- **Manual de Usuario**: Para usuarios finales
- **Manual Técnico**: Para desarrolladores
- **README**: Información general del proyecto

### **Recursos Adicionales**
- **Firebase Docs**: [Documentación oficial](https://firebase.google.com/docs)
- **React Docs**: [Documentación oficial](https://react.dev/)
- **TypeScript Docs**: [Documentación oficial](https://www.typescriptlang.org/docs/)

### **Reportar Problemas**
- Crear issue en GitHub
- Incluir detalles del problema
- Adjuntar logs de error si es posible

---

## 🤝 **CONTRIBUCIONES**

### **Cómo Contribuir**
1. Fork del repositorio
2. Crear rama para tu feature
3. Implementar cambios
4. Crear Pull Request
5. Esperar revisión y merge

### **Estándares de Código**
- Usar TypeScript
- Seguir convenciones de React
- Documentar funciones complejas
- Incluir tests para nuevas funcionalidades

---

## 📄 **LICENCIA**

Este proyecto está bajo la licencia MIT. Ver el archivo `LICENSE` para más detalles.

---

## 👥 **EQUIPO**

- **Desarrollador Principal**: [Tu Nombre]
- **Contribuidores**: [Lista de contribuidores]
- **Soporte**: [Información de contacto]

---

## 🎉 **AGRADECIMIENTOS**

- **Firebase**: Por la infraestructura backend
- **React Team**: Por el framework frontend
- **Comunidad Open Source**: Por las librerías utilizadas

---

## 📞 **CONTACTO**

- **Email**: [tu-email@ejemplo.com]
- **GitHub**: [tu-usuario-github]
- **LinkedIn**: [tu-perfil-linkedin]

---

*Sistema de Gestión de Gimnasio v1.0.0*
*Última actualización: [Fecha actual]*
*Desarrollado con ❤️ usando React y Firebase*
