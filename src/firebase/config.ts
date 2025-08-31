import { initializeApp } from 'firebase/app';
import { getFirestore, enableIndexedDbPersistence, connectFirestoreEmulator } from 'firebase/firestore';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';

// Validar que las variables de entorno estén definidas
const requiredEnvVars = [
  'REACT_APP_FIREBASE_API_KEY',
  'REACT_APP_FIREBASE_AUTH_DOMAIN',
  'REACT_APP_FIREBASE_PROJECT_ID',
  'REACT_APP_FIREBASE_STORAGE_BUCKET',
  'REACT_APP_FIREBASE_MESSAGING_SENDER_ID',
  'REACT_APP_FIREBASE_APP_ID'
];

// Verificar variables de entorno requeridas
requiredEnvVars.forEach(varName => {
  if (!process.env[varName]) {
    throw new Error(`Variable de entorno requerida no encontrada: ${varName}`);
  }
});

// Configuración de Firebase desde variables de entorno
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Inicializar servicios
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

// Analytics solo si está soportado y configurado
let analytics: any = null;
isSupported().then(supported => {
  if (supported && process.env.REACT_APP_FIREBASE_MEASUREMENT_ID) {
    analytics = getAnalytics(app);
  }
}).catch(console.error);

export { analytics };

// Habilitar persistencia offline para Firestore
let persistenceEnabled = false;

export const enableOfflinePersistence = async () => {
  if (!persistenceEnabled) {
    try {
      await enableIndexedDbPersistence(db);
      persistenceEnabled = true;
      console.log("✅ Persistencia offline habilitada");
    } catch (err: any) {
      if (err.code === 'failed-precondition') {
        console.warn('⚠️ Múltiples pestañas abiertas. Persistencia offline solo funciona en una pestaña a la vez.');
      } else if (err.code === 'unimplemented') {
        console.warn('⚠️ El navegador no soporta persistencia offline.');
      } else {
        console.error('Error habilitando persistencia offline:', err);
      }
    }
  }
};

// Llamar automáticamente al importar
enableOfflinePersistence();

// Conectar a emuladores en desarrollo (opcional - comentado por defecto)
// if (process.env.NODE_ENV === 'development') {
//   connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
//   connectFirestoreEmulator(db, 'localhost', 8080);
//   connectStorageEmulator(storage, 'localhost', 9199);
// }

export default app;