// src/services/firebaseServiceInstance.ts
// Este archivo crea una instancia singleton del servicio para evitar importaciones circulares

import firebaseService from './firebase.service';

// Exportar la instancia para usar en toda la aplicación
export default firebaseService;