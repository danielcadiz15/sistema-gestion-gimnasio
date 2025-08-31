import React, { useState, useEffect } from 'react';
import { User, CheckInStatus, GymConfig, Attendance } from '../types';
import firebaseService from '../services/firebase.service';
import { useKioskMode } from '../hooks/useKioskMode';
import paymentService from '../services/payment.service';
import QRScanner from './QRScanner';
import FingerprintScanner from './FingerprintScanner';
import AdminLoginModal from './AdminLoginModal';
import FacialCaptureModal from './FacialCaptureModal';

// Interfaz extendida para usuarios activos con información completa
interface ActiveUserAttendance extends Attendance {
  user: User | null;
}

interface CheckInProps {
  gymConfig: GymConfig;
  onAdminLogin: (user: User) => void;
}

const CheckIn: React.FC<CheckInProps> = ({ gymConfig, onAdminLogin }) => {
  // ========================================
  // 🚫 SISTEMA ANTI-DUPLICADOS IMPLEMENTADO
  // ========================================
  // CAPA 1: Limpieza preventiva de duplicados
  // CAPA 2: Verificación de asistencias activas
  // CAPA 3: Verificación de usuario ya dentro
  // CAPA 4: Verificación de estado activo
  // CAPA 5: Verificación final de duplicados
  // ========================================
  
  // Configuración del modo kiosk para prevenir cierre/minimización
  const { isKioskActive, showAuthModal, deactivateKioskMode, closeAuthModal } = useKioskMode({
    preventClose: true,
    preventMinimize: true,
    requireAuthCode: gymConfig.kioskPin || '1234'
  });

  const [code, setCode] = useState<string>('');
  const [checkInStatus, setCheckInStatus] = useState<CheckInStatus | null>(null);
  const [showQRScanner, setShowQRScanner] = useState<boolean>(false);
  const [showFingerprintScanner, setShowFingerprintScanner] = useState<boolean>(false);
  const [showAdminLogin, setShowAdminLogin] = useState<boolean>(false);
  const [showFacialCapture, setShowFacialCapture] = useState<boolean>(false);
  const [userForFacialCapture, setUserForFacialCapture] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(firebaseService.getConnectionStatus());
  const [currentOccupancy, setCurrentOccupancy] = useState<number>(0);
  const [isBlinking, setIsBlinking] = useState<boolean>(false);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [showCheckOutModal, setShowCheckOutModal] = useState<boolean>(false);
  const [staffAttendance, setStaffAttendance] = useState<Attendance | null>(null);
  const [currentUserData, setCurrentUserData] = useState<User | null>(null);
  const [activeUsers, setActiveUsers] = useState<ActiveUserAttendance[]>([]);
  const [showActiveUsers, setShowActiveUsers] = useState<boolean>(false);
  const [autoCheckoutTimers, setAutoCheckoutTimers] = useState<Map<string, NodeJS.Timeout>>(new Map());
  const [lastOccupancySync, setLastOccupancySync] = useState<Date>(new Date());

  useEffect(() => {
    loadUsers();
    // Solo cargar ocupación inicial desde Firebase una vez
    loadCurrentOccupancy();
    loadActiveUsers();
    initializeAudio();

    // Escuchar cambios de conexión
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Prevenir cierre de la página
    const preventUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '¿Estás seguro de que quieres cerrar la aplicación?';
      return '¿Estás seguro de que quieres cerrar la aplicación?';
    };
    window.addEventListener('beforeunload', preventUnload);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeunload', preventUnload);
      
      // Limpiar todos los timers de auto-checkout
      autoCheckoutTimers.forEach(timer => clearTimeout(timer));
    };
  }, []); // SIN DEPENDENCIAS para evitar bucles

  // Configurar listener por separado para evitar re-suscripciones
  useEffect(() => {
    if (users.length === 0) return; // Solo configurar cuando tengamos usuarios

    console.log('🔧 Configurando listener de asistencias (una sola vez)');
    
    let lastAttendanceCount = 0; // Para detectar cambios reales
    
    // OPTIMIZACIÓN MÁXIMA: Solo actualizar ocupación cuando hay cambios reales
    const unsubscribeAttendance = firebaseService.subscribeToAttendance((attendance: Attendance[]) => {
      // Evitar procesamiento si no hay cambios en el número total de registros
      if (attendance.length === lastAttendanceCount) {
        return; // No hay cambios, no procesar
      }
      
      lastAttendanceCount = attendance.length;
      
      // Solo contar usuarios activos relevantes
      const currentActiveCount = attendance.filter((att: Attendance) => {
        if (att.checkOut) return false;
        const user = users.find(u => u.id === att.userId);
        return user && (user.role === 'client' || user.role === 'professor');
      }).length;
      
      // Solo actualizar si el conteo cambió realmente
      if (currentActiveCount !== currentOccupancy) {
        console.log(`📊 Cambio REAL detectado en ocupación: ${currentOccupancy} → ${currentActiveCount}`);
        setCurrentOccupancy(currentActiveCount);
        setLastOccupancySync(new Date());
      }
    });

    return () => {
      console.log('🧹 Limpiando listener de asistencias');
      unsubscribeAttendance();
    };
  }, [users.length > 0]); // Solo cuando tengamos usuarios por primera vez

  // Timer para actualizar tiempo en tiempo real
  useEffect(() => {
    if (!showActiveUsers || activeUsers.length === 0) return;

    const interval = setInterval(() => {
      // Forzar re-render para actualizar tiempos
      setActiveUsers(prev => [...prev]);
    }, 30000); // Actualizar cada 30 segundos

    return () => clearInterval(interval);
  }, [showActiveUsers, activeUsers.length]);

  const initializeAudio = () => {
    try {
      const audio = new (window.AudioContext || (window as any).webkitAudioContext)();
      setAudioContext(audio);
    } catch (error) {
      console.error('Error inicializando audio:', error);
    }
  };

  const playAlertSound = () => {
    if (!audioContext) return;

    try {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.2);

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
      console.error('Error reproduciendo sonido:', error);
    }
  };

  const playRepeatedAlertSound = () => {
    if (!audioContext) return;

    // Reproducir el sonido 5 veces con intervalos
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        try {
          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();

          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);

          // Sonido más agudo y molesto para alertas
          oscillator.frequency.setValueAtTime(1000, audioContext.currentTime);
          oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.1);
          oscillator.frequency.setValueAtTime(1200, audioContext.currentTime + 0.2);

          gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

          oscillator.start(audioContext.currentTime);
          oscillator.stop(audioContext.currentTime + 0.3);
        } catch (error) {
          console.error('Error reproduciendo sonido de alerta:', error);
        }
      }, i * 600); // 600ms entre cada sonido
    }
  };

  const playBirthdayMelody = () => {
    if (!audioContext) return;

    // Notas de "Feliz Cumpleaños" en Hz (versión armónica mejorada)
    // C4=261.63, D4=293.66, E4=329.63, F4=349.23, G4=392.00, A4=440.00, B4=493.88, C5=523.25
    const notes = [
      // Primera línea: "Feliz cumpleaños a ti"
      { freq: 261.63, duration: 0.8, chord: [261.63, 329.63, 392.00] }, // C4 - "Fe" (C major)
      { freq: 261.63, duration: 0.8, chord: [261.63, 329.63, 392.00] }, // C4 - "liz" (C major)
      { freq: 293.66, duration: 1.6, chord: [293.66, 349.23, 440.00] }, // D4 - "cum" (D minor)
      { freq: 261.63, duration: 1.6, chord: [261.63, 329.63, 392.00] }, // C4 - "ple" (C major)
      { freq: 349.23, duration: 1.6, chord: [349.23, 440.00, 523.25] }, // F4 - "a" (F major)
      { freq: 329.63, duration: 3.2, chord: [329.63, 392.00, 493.88] }, // E4 - "ti" (E minor)
      
      // Segunda línea: "Feliz cumpleaños a ti"
      { freq: 261.63, duration: 0.8, chord: [261.63, 329.63, 392.00] }, // C4 - "Fe" (C major)
      { freq: 261.63, duration: 0.8, chord: [261.63, 329.63, 392.00] }, // C4 - "liz" (C major)
      { freq: 293.66, duration: 1.6, chord: [293.66, 349.23, 440.00] }, // D4 - "cum" (D minor)
      { freq: 261.63, duration: 1.6, chord: [261.63, 329.63, 392.00] }, // C4 - "ple" (C major)
      { freq: 392.00, duration: 1.6, chord: [392.00, 493.88, 587.33] }, // G4 - "a" (G major)
      { freq: 349.23, duration: 3.2, chord: [349.23, 440.00, 523.25] }, // F4 - "ti" (F major)
      
      // Tercera línea: "Feliz cumpleaños querido/a [nombre]"
      { freq: 261.63, duration: 0.8, chord: [261.63, 329.63, 392.00] }, // C4 - "Fe" (C major)
      { freq: 261.63, duration: 0.8, chord: [261.63, 329.63, 392.00] }, // C4 - "liz" (C major)
      { freq: 523.25, duration: 1.6, chord: [523.25, 659.25, 783.99] }, // C5 - "cum" (C major octava)
      { freq: 440.00, duration: 1.6, chord: [440.00, 554.37, 659.25] }, // A4 - "ple" (A minor)
      { freq: 349.23, duration: 1.6, chord: [349.23, 440.00, 523.25] }, // F4 - "a" (F major)
      { freq: 329.63, duration: 1.6, chord: [329.63, 392.00, 493.88] }, // E4 - "queri" (E minor)
      { freq: 293.66, duration: 3.2, chord: [293.66, 349.23, 440.00] }, // D4 - "do/a" (D minor)
      
      // Cuarta línea: "Feliz cumpleaños a ti"
      { freq: 466.16, duration: 0.8, chord: [466.16, 587.33, 698.46] }, // A#4 - "Fe" (Bb major)
      { freq: 466.16, duration: 0.8, chord: [466.16, 587.33, 698.46] }, // A#4 - "liz" (Bb major)
      { freq: 440.00, duration: 1.6, chord: [440.00, 554.37, 659.25] }, // A4 - "cum" (A minor)
      { freq: 349.23, duration: 1.6, chord: [349.23, 440.00, 523.25] }, // F4 - "ple" (F major)
      { freq: 392.00, duration: 1.6, chord: [392.00, 493.88, 587.33] }, // G4 - "a" (G major)
      { freq: 349.23, duration: 3.2, chord: [349.23, 440.00, 523.25] }  // F4 - "ti" (F major)
    ];

    // Reproducir cada nota con acordes y timing armónico
    notes.forEach((note, index) => {
      setTimeout(() => {
        try {
          // Crear oscilador principal
          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();

          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);

          // Usar onda sinusoidal para sonido más suave y musical
          oscillator.type = 'sine';
          
          // Frecuencia de la nota principal
          oscillator.frequency.setValueAtTime(note.freq, audioContext.currentTime);
          
          // Control de volumen con fade in/out suave para evitar clicks
          gainNode.gain.setValueAtTime(0, audioContext.currentTime);
          gainNode.gain.linearRampToValueAtTime(0.2, audioContext.currentTime + 0.1);
          gainNode.gain.linearRampToValueAtTime(0.2, audioContext.currentTime + note.duration - 0.1);
          gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + note.duration);

          oscillator.start(audioContext.currentTime);
          oscillator.stop(audioContext.currentTime + note.duration);

          // Crear acordes armónicos para notas largas
          if (note.duration >= 1.6 && note.chord) {
            note.chord.forEach((chordFreq, chordIndex) => {
              if (chordIndex === 0) return; // Evitar duplicar la nota principal
              
              setTimeout(() => {
                try {
                  const chordOscillator = audioContext.createOscillator();
                  const chordGainNode = audioContext.createGain();

                  chordOscillator.connect(chordGainNode);
                  chordGainNode.connect(audioContext.destination);

                  chordOscillator.type = 'sine';
                  chordOscillator.frequency.setValueAtTime(chordFreq, audioContext.currentTime);
                  
                  // Volumen más bajo para acordes
                  chordGainNode.gain.setValueAtTime(0, audioContext.currentTime);
                  chordGainNode.gain.linearRampToValueAtTime(0.08, audioContext.currentTime + 0.1);
                  chordGainNode.gain.linearRampToValueAtTime(0.08, audioContext.currentTime + note.duration - 0.1);
                  chordGainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + note.duration);

                  chordOscillator.start(audioContext.currentTime);
                  chordOscillator.stop(audioContext.currentTime + note.duration);
                } catch (error) {
                  console.error('Error reproduciendo acorde:', error);
                }
              }, chordIndex * 50); // Pequeño delay entre acordes
            });
          }

        } catch (error) {
          console.error('Error reproduciendo melodía de cumpleaños:', error);
        }
      }, index * 100); // 100ms entre notas para mejor separación armónica
    });
  };

  const loadUsers = async () => {
    try {
      const usersList = await firebaseService.getUsers();
      setUsers(usersList);
    } catch (error) {
      console.error('Error cargando usuarios:', error);
    }
  };

  const loadCurrentOccupancy = async () => {
    try {
      const attendance = await firebaseService.getAttendance();
      // Solo contar usuarios activos (clientes y profesores), excluir secretarias y admins
      const activeCount = attendance.filter((att: Attendance) => {
        if (att.checkOut) return false; // Solo usuarios sin checkout
        
        // Buscar el usuario para verificar su rol
        const user = users.find(u => u.id === att.userId);
        if (!user) return false;
        
        // Solo contar clientes y profesores
        return user.role === 'client' || user.role === 'professor';
      }).length;
      
      console.log(`📊 Ocupación cargada desde Firebase: ${activeCount} usuarios activos`);
      setCurrentOccupancy(activeCount);
      setLastOccupancySync(new Date());
    } catch (error) {
      console.error('Error cargando ocupación:', error);
    }
  };

  // Función para actualizar ocupación localmente (actualización inmediata)
  // Luego se sincroniza con Firebase para mantener consistencia
  const updateOccupancyLocally = (increment: boolean, userRole: string) => {
    // Solo actualizar para clientes y profesores
    if (userRole === 'client' || userRole === 'professor') {
      setCurrentOccupancy(prev => {
        const newCount = increment ? prev + 1 : Math.max(0, prev - 1);
        console.log(`📊 Ocupación actualizada localmente: ${prev} → ${newCount} (${increment ? '+' : '-'}1)`);
        return newCount;
      });
    }
  };

  // Función para sincronizar ocupación con Firebase solo cuando sea necesario
  // Se ejecuta SOLO cuando el usuario hace clic en el botón de sincronización
  const syncOccupancyWithFirebase = async () => {
    console.log('🔄 Sincronización MANUAL con Firebase...');
    await loadCurrentOccupancy();
    await loadActiveUsers();
  };

  // VALIDACIÓN ESTRICTA: Verificar si un usuario ya está activo en el gimnasio
  const checkIfUserIsAlreadyActive = async (userId: string): Promise<boolean> => {
    try {
      // Buscar en las asistencias activas del usuario
      const today = new Date().toISOString().split('T')[0];
      const userAttendance = await firebaseService.getAttendanceByUserAndDate(userId, today);
      
      // Verificar si hay alguna asistencia sin check-out
      const hasActiveAttendance = userAttendance.some((att: Attendance) => !att.checkOut);
      
      if (hasActiveAttendance) {
        console.log(`🚫 Usuario ${userId} ya tiene asistencia activa para hoy`);
        return true;
      }
      
      // Verificar también en el estado local por si acaso
      const localActiveUser = activeUsers.find(au => au.userId === userId);
      if (localActiveUser) {
        console.log(`🚫 Usuario ${userId} encontrado en usuarios activos locales`);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error verificando si usuario está activo:', error);
      // En caso de error, ser conservador y no permitir el check-in
      return true;
    }
  };

  const loadActiveUsers = async () => {
    try {
      const attendance = await firebaseService.getAttendance();
      const activeAttendance = attendance.filter((att: Attendance) => !att.checkOut);
      
      // Validar que no haya usuarios duplicados
      const uniqueActiveUsers = new Map<string, Attendance>();
      activeAttendance.forEach((att: Attendance) => {
        if (!uniqueActiveUsers.has(att.userId)) {
          uniqueActiveUsers.set(att.userId, att);
        } else {
          console.warn(`⚠️ Usuario duplicado detectado: ${att.userId} - Múltiples asistencias activas`);
        }
      });
      
      // Obtener información completa de usuarios activos únicos
      const activeUsersWithDetails: ActiveUserAttendance[] = Array.from(uniqueActiveUsers.values()).map((att: Attendance) => {
        const user = users.find(u => u.id === att.userId);
        return {
          ...att,
          user: user || null
        };
      });
      
      setActiveUsers(activeUsersWithDetails);
      console.log(`👥 Usuarios activos cargados: ${activeUsersWithDetails.length}`);
    } catch (error) {
      console.error('Error cargando usuarios activos:', error);
    }
  };

  const setupAutoCheckout = (userId: string, userRole: string) => {
    // Solo configurar auto-checkout para alumnos
    if (userRole !== 'client') return;

    // Limpiar timer existente si hay uno
    if (autoCheckoutTimers.has(userId)) {
      clearTimeout(autoCheckoutTimers.get(userId)!);
    }

    // Configurar auto-checkout en 60 minutos
    const timer = setTimeout(async () => {
      try {
        console.log(`🕐 Auto-checkout para usuario ${userId} después de 60 minutos`);
        
        // Buscar la asistencia activa
        const today = new Date().toISOString().split('T')[0];
        const attendance = await firebaseService.getAttendanceByUserAndDate(userId, today);
        const activeAttendance = attendance.find((a: Attendance) => !a.checkOut);
        
        if (activeAttendance) {
          // Realizar checkout automático
          await firebaseService.updateAttendance(activeAttendance.id, {
            checkOut: new Date().toISOString()
          });
          
          // Actualizar ocupación localmente
          updateOccupancyLocally(false, 'client');
          
          // Actualizar ocupación desde Firebase después del auto-checkout
          await loadCurrentOccupancy();
          
          console.log(`✅ Auto-checkout completado para usuario ${userId}`);
        }
      } catch (error) {
        console.error(`❌ Error en auto-checkout para usuario ${userId}:`, error);
      }
      
      // Limpiar el timer
      setAutoCheckoutTimers(prev => {
        const newMap = new Map(prev);
        newMap.delete(userId);
        return newMap;
      });
    }, 60 * 60 * 1000); // 60 minutos

    // Guardar el timer
    setAutoCheckoutTimers(prev => {
      const newMap = new Map(prev);
      newMap.set(userId, timer);
      return newMap;
    });
  };

  const clearAutoCheckoutTimer = (userId: string) => {
    if (autoCheckoutTimers.has(userId)) {
      clearTimeout(autoCheckoutTimers.get(userId)!);
      setAutoCheckoutTimers(prev => {
        const newMap = new Map(prev);
        newMap.delete(userId);
        return newMap;
      });
    }
  };

  // Función para limpiar asistencias duplicadas o inconsistentes
  const cleanupInconsistentAttendances = async () => {
    try {
      console.log('🧹 Iniciando limpieza de asistencias inconsistentes...');
      
      const attendance = await firebaseService.getAttendance();
      const today = new Date().toISOString().split('T')[0];
      
      // Agrupar asistencias por usuario y fecha
      const attendanceByUser = new Map<string, Attendance[]>();
      attendance.forEach(att => {
        const date = att.checkIn.split('T')[0];
        if (date === today) {
          if (!attendanceByUser.has(att.userId)) {
            attendanceByUser.set(att.userId, []);
          }
          attendanceByUser.get(att.userId)!.push(att);
        }
      });
      
      let cleanedCount = 0;
      
      // Revisar cada usuario usando Array.from para compatibilidad
      const entries = Array.from(attendanceByUser.entries());
      for (const [userId, userAttendance] of entries) {
        if (userAttendance.length > 1) {
          console.warn(`⚠️ Usuario ${userId} tiene ${userAttendance.length} asistencias en la misma fecha`);
          
          // Mantener solo la más reciente sin check-out
          const sortedAttendance = userAttendance.sort((a: Attendance, b: Attendance) => 
            new Date(b.checkIn).getTime() - new Date(a.checkIn).getTime()
          );
          
          const latestAttendance = sortedAttendance[0];
          const olderAttendances = sortedAttendance.slice(1);
          
          // Marcar las más antiguas como check-out automático
          for (const oldAttendance of olderAttendances) {
            if (!oldAttendance.checkOut) {
              await firebaseService.updateAttendance(oldAttendance.id, {
                checkOut: oldAttendance.checkIn, // Check-out inmediato
                duration: 0,
                syncStatus: 'synced'
              });
              cleanedCount++;
            }
          }
        }
      }
      
      if (cleanedCount > 0) {
        console.log(`✅ Limpieza completada: ${cleanedCount} asistencias inconsistentes corregidas`);
        await firebaseService.createNotification(
          `Se limpiaron ${cleanedCount} asistencias inconsistentes`,
          'info'
        );
      } else {
        console.log('✅ No se encontraron asistencias inconsistentes');
      }
      
      // Recargar usuarios activos después de la limpieza
      await loadActiveUsers();
      
    } catch (error) {
      console.error('❌ Error durante la limpieza de asistencias:', error);
    }
  };

  // Función para verificar si hay múltiples asistencias activas para un usuario
  const checkForDuplicateAttendances = async (userId: string): Promise<boolean> => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const attendance = await firebaseService.getAttendanceByUserAndDate(userId, today);
      
      const activeAttendances = attendance.filter(a => !a.checkOut);
      
      if (activeAttendances.length > 1) {
        console.warn(`🚨 Usuario ${userId} tiene ${activeAttendances.length} asistencias activas simultáneas`);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error(`❌ Error verificando duplicados para ${userId}:`, error);
      return false;
    }
  };

  const handleManualCheckout = async (user: User) => {
    try {
      console.log(`🔄 Iniciando check-out para ${user.name}`);
      
      // Buscar la asistencia activa
      const today = new Date().toISOString().split('T')[0];
      const attendance = await firebaseService.getAttendanceByUserAndDate(user.id, today);
      const activeAttendance = attendance.find((a: Attendance) => !a.checkOut);
      
      if (activeAttendance) {
        // Calcular duración de la sesión
        const checkInTime = new Date(activeAttendance.checkIn);
        const checkOutTime = new Date();
        const durationMinutes = Math.floor((checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60));
        
        // Realizar checkout con información adicional
        await firebaseService.updateAttendance(activeAttendance.id, {
          checkOut: checkOutTime.toISOString(),
          duration: durationMinutes,
          syncStatus: isOnline ? 'synced' : 'pending'
        });
        
        // Limpiar timer de auto-checkout si existe
        clearAutoCheckoutTimer(user.id);
        
        // Actualizar ocupación
        setCurrentOccupancy(prev => Math.max(0, prev - 1));
        
        // Crear notificación de check-out
        await firebaseService.createNotification(
          `${user.name} realizó check-out después de ${durationMinutes} minutos`,
          'info'
        );
        
        // Mostrar mensaje de confirmación
        setCheckInStatus({
          type: 'success',
          message: 'Check-out realizado',
          userName: user.name,
          details: `Has marcado tu salida exitosamente. Tiempo en el gimnasio: ${durationMinutes} minutos`
        });
        
        // Recargar usuarios activos
        await loadActiveUsers();
        
        console.log(`✅ Check-out exitoso para ${user.name} - Duración: ${durationMinutes} minutos`);
        
        // Ocultar mensaje después de 5 segundos
        setTimeout(() => setCheckInStatus(null), 5000);
      } else {
        console.log(`⚠️ No se encontró asistencia activa para ${user.name}`);
        setCheckInStatus({
          type: 'error',
          message: 'Error en check-out',
          details: 'No se encontró un registro de entrada activo'
        });
        setTimeout(() => setCheckInStatus(null), 3000);
      }
    } catch (error) {
      console.error('Error en check-out manual:', error);
      setCheckInStatus({
        type: 'error',
        message: 'Error en check-out',
        details: 'No se pudo procesar tu salida. Por favor intenta nuevamente.'
      });
      setTimeout(() => setCheckInStatus(null), 3000);
    }
  };

  const handleNumberClick = (num: string): void => {
    if (code.length < 8) {
      setCode(code + num);
    }
  };

  const clearCode = (): void => {
    setCode('');
  };

  const checkIfBirthday = (birthday?: string): boolean => {
    if (!birthday) return false;
    
    const today = new Date();
    const birthDate = new Date(birthday);
    
    return today.getMonth() === birthDate.getMonth() && 
           today.getDate() === birthDate.getDate();
  };

  // Función mejorada para verificar si un usuario ya está activo
  const findActiveAttendance = async (userId: string): Promise<Attendance | null> => {
    try {
      console.log(`🔍 Buscando asistencia activa para usuario ${userId}`);
      
      // Buscar en la fecha actual
      const today = new Date().toISOString().split('T')[0];
      const attendance = await firebaseService.getAttendanceByUserAndDate(userId, today);
      
      // Buscar asistencia sin check-out
      const activeAttendance = attendance.find(a => !a.checkOut);
      
      if (activeAttendance) {
        console.log(`✅ Asistencia activa encontrada para ${userId} - Check-in: ${activeAttendance.checkIn}`);
        return activeAttendance;
      } else {
        console.log(`ℹ️ No hay asistencia activa para ${userId} en la fecha ${today}`);
        return null;
      }
    } catch (error) {
      console.error(`❌ Error buscando asistencia activa para ${userId}:`, error);
      return null;
    }
  };

  // Función para verificar si es el cumpleaños de un usuario
  const checkBirthday = (user: User): boolean => {
    if (!user.birthday) return false;
    
    const today = new Date();
    const birthday = new Date(user.birthday);
    
    // Comparar solo mes y día
    return today.getMonth() === birthday.getMonth() && 
           today.getDate() === birthday.getDate();
  };

  // Función para mostrar felicitación de cumpleaños
  const showBirthdayGreeting = (user: User) => {
    setCheckInStatus({
      type: 'success',
      message: '🎉 ¡FELIZ CUMPLEAÑOS! 🎉',
      userName: user.name,
      details: '¡Que tengas un día maravilloso en el gimnasio!',
      shouldPlaySound: true
    });
    
    // Reproducir sonido especial de cumpleaños
    playBirthdaySound();
    
    // Mostrar por más tiempo
    setTimeout(() => setCheckInStatus(null), 8000);
  };

  // Función para reproducir sonido de cumpleaños
  const playBirthdaySound = () => {
    try {
      // Crear un audio context para generar un tono de cumpleaños
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Frecuencias para "Happy Birthday" (notas básicas)
      const frequencies = [523.25, 523.25, 659.25, 523.25, 783.99, 739.99]; // C, C, E, C, G, F#
      
      frequencies.forEach((freq, index) => {
        setTimeout(() => {
          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();
          
          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);
          
          oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);
          oscillator.type = 'sine';
          
          gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
          
          oscillator.start(audioContext.currentTime);
          oscillator.stop(audioContext.currentTime + 0.5);
        }, index * 300);
      });
    } catch (error) {
      console.log('No se pudo reproducir sonido de cumpleaños:', error);
    }
  };

  const showLowCouponsAlert = (remainingCoupons: number) => {
    // Crear alerta visual de cupones bajos
    const alertDiv = document.createElement('div');
    alertDiv.innerHTML = `
      <div style="
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #ff6b6b, #ff8e8e);
        color: white;
        padding: 1.5rem;
        border-radius: 15px;
        box-shadow: 0 10px 30px rgba(255, 107, 107, 0.3);
        z-index: 9998;
        animation: slideInRight 0.5s ease-out;
        max-width: 300px;
      ">
        <div style="display: flex; align-items: center; gap: 1rem;">
          <span style="font-size: 2rem;">⚠️</span>
          <div>
            <h4 style="margin: 0 0 0.5rem 0; font-size: 1.1rem;">Cupones Bajos</h4>
            <p style="margin: 0; font-size: 0.9rem;">Te quedan solo ${remainingCoupons} cupones. ¡Renueva tu membresía!</p>
          </div>
        </div>
      </div>
      <style>
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      </style>
    `;
    
    document.body.appendChild(alertDiv);
    
    // Remover después de 8 segundos
    setTimeout(() => {
      if (alertDiv.parentNode) {
        alertDiv.parentNode.removeChild(alertDiv);
      }
    }, 8000);
  };

  const playBirthdayPreview = () => {
    // Función para probar la melodía de cumpleaños
    playBirthdayMelody();
  };

  const showExpiredPaymentAlert = (userName: string, planType: string | undefined) => {
    // Crear alerta visual de pantalla completa para pagos vencidos
    const alertDiv = document.createElement('div');
    alertDiv.innerHTML = `
      <div style="
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(135deg, #dc2626, #ef4444, #f87171, #fca5a5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        animation: expiredPaymentAnimation 4s ease-in-out;
      ">
        <div style="
          text-align: center;
          color: white;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
        ">
          <h1 style="font-size: 4rem; margin: 0; animation: shake 0.5s infinite;">🚨</h1>
          <h2 style="font-size: 3rem; margin: 1rem 0; animation: pulse 0.5s infinite;">¡PAGO VENCIDO!</h2>
          <h3 style="font-size: 2.5rem; margin: 1rem 0;">${userName}</h3>
          <p style="font-size: 1.5rem; margin: 1rem 0;">
            ${planType === 'monthly' ? 'Tu mensualidad ha expirado' : 
              planType === 'coupons' ? 'No tienes cupones disponibles' : 
              'Tu membresía ha expirado'}
          </p>
          <p style="font-size: 1.2rem; margin: 1rem 0; opacity: 0.9;">¡Renueva tu membresía para continuar!</p>
        </div>
      </div>
      <style>
        @keyframes expiredPaymentAnimation {
          0% { opacity: 0; transform: scale(0.5); }
          20% { opacity: 1; transform: scale(1.1); }
          80% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(0.8); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
          20%, 40%, 60%, 80% { transform: translateX(5px); }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
      </style>
    `;
    
    document.body.appendChild(alertDiv);
    
    // Remover después de 4 segundos
    setTimeout(() => {
      if (alertDiv.parentNode) {
        alertDiv.parentNode.removeChild(alertDiv);
      }
    }, 4000);
  };

  const captureFacialImage = async (): Promise<string> => {
    return new Promise((resolve, reject) => {
      // Crear un canvas temporal para capturar la imagen
      const canvas = document.createElement('canvas');
      const video = document.querySelector('video') as HTMLVideoElement;
      
      if (!video) {
        reject(new Error('No se encontró el video de la cámara'));
        return;
      }
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('No se pudo obtener el contexto del canvas'));
        return;
      }
      
      // Dibujar el frame actual del video en el canvas
      ctx.drawImage(video, 0, 0);
      
      // Convertir a base64
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      
      // Para simplificar, retornamos el base64 directamente
      // En producción, esto se subiría a Firebase Storage
      resolve(imageData);
    });
  };

  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const handleCheckIn = async (): Promise<void> => {
    // SISTEMA ANTI-DUPLICADOS: Prevenir múltiples ejecuciones simultáneas
    if (isProcessing) {
      console.log('⏳ Check-in ya en proceso, ignorando solicitud adicional');
      return;
    }

    setIsProcessing(true);
    
    try {
      const user = users.find(u => u.code === code);
      
      if (!user) {
        setCheckInStatus({
          type: 'error',
          message: 'Código no encontrado',
          details: 'Por favor verifica tu código'
        });
        setTimeout(() => setCheckInStatus(null), 3000);
        return;
      }

    // SISTEMA ANTI-DUPLICADOS - CAPA 1: Limpiar duplicados si existen
    const hasDuplicates = await checkForDuplicateAttendances(user.id);
    if (hasDuplicates) {
      console.log(`🧹 Limpiando duplicados para ${user.name} antes del check-in`);
      await cleanupInconsistentAttendances();
    }

    // SISTEMA ANTI-DUPLICADOS - CAPA 2: Verificar que no haya asistencias activas
    const today = new Date().toISOString().split('T')[0];
    const existingAttendances = await firebaseService.getAttendanceByUserAndDate(user.id, today);
    const hasActiveAttendance = existingAttendances.some((att: Attendance) => !att.checkOut);
    
    if (hasActiveAttendance) {
      console.log(`🚫 ACCESO DENEGADO: Usuario ${user.name} ya tiene asistencia activa`);
      
      setCheckInStatus({
        type: 'error',
        message: '❌ ACCESO DENEGADO',
        userName: user.name,
        details: 'Este usuario ya está registrado en el gimnasio. Debe hacer check-out antes de volver a ingresar.'
      });
      
      // Limpiar código y mostrar mensaje por más tiempo
      setCode('');
      setTimeout(() => setCheckInStatus(null), 8000);
      return;
    }

    // SISTEMA ANTI-DUPLICADOS - CAPA 3: Verificar si el usuario ya está dentro del gimnasio
    const existingAttendance = await findActiveAttendance(user.id);
    
    if (existingAttendance) {
      // El usuario ya está dentro - IMPEDIR NUEVO INGRESO
      console.log(`🚫 ACCESO DENEGADO: Usuario ${user.name} ya está dentro del gimnasio`);
      
      setCheckInStatus({
        type: 'error',
        message: '❌ ACCESO DENEGADO',
        userName: user.name,
        details: 'Este usuario ya está registrado en el gimnasio. Debe hacer check-out antes de volver a ingresar.'
      });
      
      // Limpiar código y mostrar mensaje por más tiempo
      setCode('');
      setTimeout(() => setCheckInStatus(null), 8000);
      return;
    }

    // SEGUNDO: Verificar acceso para profesores, secretarias y administradores
    if (user.role === 'professor' || user.role === 'secretary' || user.role === 'admin') {
      // Verificar estado activo del personal
      if (user.status !== 'active') {
        setCheckInStatus({
          type: 'expired',
          message: 'Usuario inactivo',
          userName: user.name,
          details: 'Tu cuenta no está activa'
        });
        setTimeout(() => setCheckInStatus(null), 5000);
        return;
      }
      
      // Solo profesores: activar cámara automáticamente
      if (user.role === 'professor') {
        console.log(`👨‍🏫 Profesor ${user.name} ingresando - activando cámara`);
        setUserForFacialCapture(user);
        setShowFacialCapture(true);
        return;
      }

      // Secretarias/Administradores: check-in directo sin cámara
      console.log(`👤 Personal ${user.name} ingresando sin cámara`);
      await performCheckIn(user);
      return;
    }

    // TERCERO: Verificar estado de pago para clientes
    const paymentStatus = await paymentService.checkUserPaymentStatus(user);
    
    if (paymentStatus.isExpired) {
      // Crear alerta de usuario vencido
      const alertType = user.plan === 'monthly' ? 'days_expired' : 'coupons_expired';
      await paymentService.createExpiredUserAlert(user, alertType);

      // Activar destello y sonido repetitivo
      setIsBlinking(true);
      playRepeatedAlertSound();

      // Mostrar alerta de pantalla completa
      showExpiredPaymentAlert(user.name, user.plan);

      setCheckInStatus({
        type: 'expired',
        message: '¡PAGO VENCIDO!',
        userName: user.name,
        details: user.plan === 'monthly' ? 'Tu mensualidad ha expirado' : 'No tienes cupones disponibles',
        shouldBlink: true,
        shouldPlaySound: true
      });

      // Enviar notificación
      await firebaseService.createNotification(
        `${user.name} intentó ingresar con pago vencido`,
        'warning'
      );

      // Detener destello después de 5 segundos
      setTimeout(() => setIsBlinking(false), 5000);
      setTimeout(() => setCheckInStatus(null), 8000);
      return;
    }

    // CUARTO: Verificar acceso válido para clientes
    const hasValidAccess = user.status === 'active' && 
      ((user.plan === 'monthly' && (user.remainingDays || 0) > 0) ||
       (user.plan === 'coupons' && (user.remainingCoupons || 0) > 0));

    if (!hasValidAccess) {
      // Activar destello y sonido repetitivo
      setIsBlinking(true);
      playRepeatedAlertSound();

      // Mostrar alerta de pantalla completa
      showExpiredPaymentAlert(user.name, user.plan);

      setCheckInStatus({
        type: 'expired',
        message: '¡PAGO VENCIDO!',
        userName: user.name,
        details: user.plan === 'monthly' ? 'Tu mensualidad ha expirado' : 'No tienes cupones disponibles'
      });

      // Enviar notificación
      await firebaseService.createNotification(
        `${user.name} intentó ingresar con pago vencido`,
        'warning'
      );

      // Detener destello después de 5 segundos
      setTimeout(() => setIsBlinking(false), 5000);
      setTimeout(() => setCheckInStatus(null), 8000);
      return;
    }

    // QUINTO: Check-in exitoso para clientes
    console.log(`✅ Cliente ${user.name} realizando check-in exitoso`);
    await performCheckIn(user);
    
    setCode('');
    
    } catch (error) {
      console.error('❌ Error general en handleCheckIn:', error);
      setCheckInStatus({
        type: 'error',
        message: 'Error en el proceso',
        details: 'Por favor intenta nuevamente'
      });
      setTimeout(() => setCheckInStatus(null), 3000);
    } finally {
      // Siempre limpiar el estado de procesamiento
      setIsProcessing(false);
    }
  };

  const handleQRScan = (qrData: string): void => {
    setCode(qrData);
    setShowQRScanner(false);
  };

  const handleFingerprintScan = async (userId: string): Promise<void> => {
    const user = users.find(u => u.id === userId);
    if (user) {
      setCode(user.code);
      setShowFingerprintScanner(false);
    }
  };

  const handleFacialCaptureSuccess = async (capturedImage?: string, accessCode?: string): Promise<void> => {
    if (!userForFacialCapture) return;
    
    try {
      // Usar la imagen capturada del modal o capturar una nueva si no se recibió
      let facialCapture = capturedImage;
      if (!facialCapture) {
        facialCapture = await captureFacialImage();
      }
      
      // Crear registro de asistencia para personal con información completa
      const attendance: Omit<Attendance, 'id'> = {
        userId: userForFacialCapture.id,
        userName: userForFacialCapture.name,
        userRole: userForFacialCapture.role,
        gymId: gymConfig.gymId,
        checkIn: new Date().toISOString(),
        facialCaptureIn: facialCapture,
        accessCodeUsed: accessCode || userForFacialCapture.code,
        verificationData: {
          timestamp: new Date().toISOString(),
          deviceInfo: navigator.userAgent,
          location: 'Recepción Principal'
        },
        syncStatus: isOnline ? 'synced' : 'pending',
        offlineCreated: !isOnline,
        createdAt: new Date().toISOString()
      };

      const attendanceId = await firebaseService.createAttendance(attendance);
      
      // Actualizar estado del usuario
      await firebaseService.updateUser(userForFacialCapture.id, { status: 'active' });
      
      setCheckInStatus({
        type: 'success',
        message: `${userForFacialCapture.role === 'professor' ? 'Profesor' : 'Secretaria'} ingresó correctamente`,
        userName: userForFacialCapture.name,
        details: userForFacialCapture.role === 'professor' ? '🚨 RECORDATORIO IMPORTANTE: ¡NO OLVIDES MARCAR TU SALIDA AL FINALIZAR TU TURNO!' : undefined
      });
      
      await firebaseService.createNotification(
        `${userForFacialCapture.role === 'professor' ? 'Profesor' : 'Secretaria'} ${userForFacialCapture.name} ingresó correctamente`,
        'info'
      );
      
      setShowFacialCapture(false);
      setUserForFacialCapture(null);
      setCode('');
      
      // Para profesores, el mensaje de recordatorio dura más tiempo
      const messageDuration = userForFacialCapture.role === 'professor' ? 15000 : 5000;
      setTimeout(() => setCheckInStatus(null), messageDuration);
      
    } catch (error) {
      console.error('Error en check-in de personal:', error);
      setCheckInStatus({
        type: 'error',
        message: 'Error en el check-in',
        details: 'Por favor intenta nuevamente'
      });
    }
  };

  const handleFacialCaptureClose = (): void => {
    setShowFacialCapture(false);
    setUserForFacialCapture(null);
    setCode('');
  };

  // Función para verificar la correspondencia entre código e imagen
  const verifyCodeImageCorrespondence = (attendance: Attendance): boolean => {
    if (!attendance.accessCodeUsed || !attendance.facialCaptureIn) {
      return false;
    }
    
    // Verificar que el código usado coincida con el código del usuario
    const user = users.find(u => u.id === attendance.userId);
    if (!user || user.code !== attendance.accessCodeUsed) {
      return false;
    }
    
    // Verificar que la imagen fue capturada en el momento del check-in
    const checkInTime = new Date(attendance.checkIn);
    const verificationTime = new Date(attendance.verificationData?.timestamp || attendance.createdAt);
    const timeDifference = Math.abs(checkInTime.getTime() - verificationTime.getTime());
    
    // La diferencia debe ser menor a 5 minutos
    return timeDifference < 5 * 60 * 1000;
  };

  const handleStaffCheckOut = async (attendance: Attendance): Promise<void> => {
    if (!currentUserData) return;
    
    try {
      // Captura facial automática al salir
      const facialCaptureOut = await captureFacialImage();
      
      // Calcular duración en minutos
      const checkInTime = new Date(attendance.checkIn);
      const checkOutTime = new Date();
      const durationMinutes = Math.floor((checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60));
      
      // Actualizar registro de asistencia con check-out
      await firebaseService.updateAttendance(attendance.id, {
        checkOut: checkOutTime.toISOString(),
        facialCaptureOut,
        duration: durationMinutes
      });
      
      // Crear registro de tiempo de trabajo
      await firebaseService.createStaffTimeTracking({
        staffId: currentUserData.id,
        staffName: currentUserData.name,
        staffRole: currentUserData.role === 'professor' ? 'professor' : 'secretary',
        date: new Date().toISOString().split('T')[0],
        checkIn: attendance.checkIn,
        checkOut: new Date().toISOString(),
        totalHours: Math.floor((new Date().getTime() - new Date(attendance.checkIn).getTime()) / (1000 * 60 * 60)),
        gymId: gymConfig.gymId,
        syncStatus: isOnline ? 'synced' : 'pending',
        createdAt: new Date().toISOString()
      });
      
      // Actualizar ocupación localmente si es un profesor
      if (currentUserData.role === 'professor') {
        updateOccupancyLocally(false, 'professor');
      }
      
      setCheckInStatus({
        type: 'success',
        message: `${currentUserData.role === 'professor' ? 'Profesor' : 'Secretaria'} salió correctamente`,
        userName: currentUserData.name
      });
      
      // Cerrar modal y limpiar estado
      setShowCheckOutModal(false);
      setStaffAttendance(null);
      setCurrentUserData(null);
      setCode('');
      
      setTimeout(() => setCheckInStatus(null), 5000);
      
    } catch (error) {
      console.error('Error en check-out de personal:', error);
      setCheckInStatus({
        type: 'error',
        message: 'Error en el check-out',
        details: 'Por favor intenta nuevamente'
      });
    }
  };



  const performCheckIn = async (user: User): Promise<void> => {
    try {
      console.log(`✅ Iniciando check-in para ${user.name} (${user.role})`);
      
      // SISTEMA ANTI-DUPLICADOS: Verificar si el usuario ya está activo
      const today = new Date().toISOString().split('T')[0];
      const existingAttendances = await firebaseService.getAttendanceByUserAndDate(user.id, today);
      const hasActiveAttendance = existingAttendances.some((att: Attendance) => !att.checkOut);
      
      if (hasActiveAttendance) {
        console.log(`🚫 Usuario ${user.name} ya está activo - CHECK-IN DENEGADO`);
        setCheckInStatus({
          type: 'error',
          message: '❌ ACCESO DENEGADO',
          userName: user.name,
          details: 'Este usuario ya está registrado en el gimnasio. Debe hacer check-out antes de volver a ingresar.'
        });
        
        // Limpiar código y mostrar mensaje por más tiempo
        setCode('');
        setTimeout(() => setCheckInStatus(null), 8000);
        return;
      }
      
      // Verificar si es cumpleaños
      const isBirthday = checkBirthday(user);
      
      // Verificar cupones restantes para clientes
      const remainingCoupons = user.remainingCoupons || 0;
      console.log(`🔍 Verificando cupones para ${user.name}: ${remainingCoupons} cupones restantes`);
      
      // Si el usuario tiene plan de cupones o tiene cupones definidos, verificar que tenga cupones disponibles
      if ((user.plan === 'coupons' || remainingCoupons > 0) && remainingCoupons <= 0) {
        console.log(`❌ Cupones agotados para ${user.name}`);
        setCheckInStatus({
          type: 'expired',
          message: '¡CUPONES AGOTADOS!',
          userName: user.name,
          details: 'No tienes cupones disponibles. Por favor renueva tu plan.'
        });
        setTimeout(() => setCheckInStatus(null), 5000);
        return;
      }
      
      const isLowCoupons = remainingCoupons <= 3;
      
      // Crear registro de asistencia
      const attendanceId = await firebaseService.createAttendance({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        checkIn: new Date().toISOString(),
        gymId: gymConfig.gymId,
        syncStatus: isOnline ? 'synced' : 'pending',
        offlineCreated: !isOnline,
        createdAt: new Date().toISOString()
      });

      console.log(`📝 Asistencia creada con ID: ${attendanceId}`);

      // Descontar cupón si aplica (solo para clientes con cupones)
      if (user.role === 'client' && remainingCoupons > 0) {
        await firebaseService.updateUser(user.id, {
          remainingCoupons: remainingCoupons - 1
        });
        console.log(`🎫 Cupón descontado para ${user.name}. Restantes: ${remainingCoupons - 1}`);
      }

      // Mostrar información detallada del usuario
      let remainingInfo: string | undefined;
      if (user.role === 'client') {
        if (user.plan === 'monthly') {
          remainingInfo = `Quedan ${user.remainingDays} días`;
        } else if (user.plan === 'coupons' || remainingCoupons > 0) {
          remainingInfo = `Quedan ${remainingCoupons - 1} cupones`;
        }
      }

      // Mostrar saludo de cumpleaños si aplica
      if (isBirthday) {
        showBirthdayGreeting(user);
      }

      // Mostrar alerta de cupones bajos si aplica
      if (isLowCoupons && user.role === 'client') {
        showLowCouponsAlert(remainingCoupons - 1);
      }

      setCheckInStatus({
        type: 'success',
        message: '¡Bienvenido!',
        userName: user.name,
        remaining: remainingInfo,
        details: user.role === 'professor' ? '🚨 RECORDATORIO IMPORTANTE: ¡NO OLVIDES MARCAR TU SALIDA AL FINALIZAR TU TURNO!' : undefined
      });

      await firebaseService.createNotification(
        `${user.name} realizó check-in`,
        'success'
      );
      
      // Actualizar ocupación localmente para clientes y profesores
      updateOccupancyLocally(true, user.role);
      
      // Configurar auto-checkout para alumnos
      if (user.role === 'client') {
        setupAutoCheckout(user.id, user.role);
        console.log(`⏰ Auto-checkout configurado para ${user.name} en 60 minutos`);
      }
      
      // Actualizar ocupación desde Firebase después del check-in exitoso
      await loadCurrentOccupancy();
      
      console.log(`🎉 Check-in exitoso para ${user.name}`);

      // Para profesores, el mensaje de recordatorio dura más tiempo
      const messageDuration = user.role === 'professor' ? 15000 : 5000;
      setTimeout(() => {
        setCode('');
        setCheckInStatus(null);
      }, messageDuration);

    } catch (error) {
      console.error('❌ Error en check-in:', error);
      setCheckInStatus({
        type: 'error',
        message: 'Error en check-in',
        details: 'Por favor intenta nuevamente'
      });
      setTimeout(() => setCheckInStatus(null), 3000);
    }
  };

  const handleFacialRecognition = async (): Promise<void> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.play();

      // Simular reconocimiento facial (en producción usarías una API real)
      setTimeout(() => {
        stream.getTracks().forEach(track => track.stop());
        
        // Buscar usuario con reconocimiento facial habilitado
        const userWithFace = users.find(u => u.accessMethods?.facial && u.role !== 'admin');
        
        if (userWithFace) {
          setCode(userWithFace.code);
        } else {
          setCheckInStatus({
            type: 'error',
            message: 'Reconocimiento facial fallido',
            details: 'No se encontró un usuario registrado con reconocimiento facial'
          });
          setTimeout(() => setCheckInStatus(null), 3000);
        }
      }, 2000);
    } catch (error) {
      console.error('Error en reconocimiento facial:', error);
      setCheckInStatus({
        type: 'error',
        message: 'Error de cámara',
        details: 'No se pudo acceder a la cámara'
      });
      setTimeout(() => setCheckInStatus(null), 3000);
    }
  };

  const toggleKioskMode = (): void => {
    // Abrir modal de login administrativo
    setShowAdminLogin(true);
  };

  const styles = {
    container: {
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '0',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    },
    navbar: {
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: 'blur(10px)',
      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
      padding: '1.5rem 2rem',
      display: 'flex' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      borderBottom: '3px solid #667eea'
    },
    title: {
      fontSize: '1.75rem',
      fontWeight: 'bold' as const,
      color: '#1e293b',
      display: 'flex' as const,
      alignItems: 'center' as const,
      gap: '0.75rem'
    },
    mainContent: {
      maxWidth: '1200px',
      margin: '3rem auto',
      padding: '0 2rem',
      display: 'flex' as const,
      gap: '2rem',
      alignItems: 'flex-start' as const
    },
    card: {
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: 'blur(10px)',
      borderRadius: '20px',
      padding: '1.5rem',
      boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
      marginBottom: '1rem',
      border: '1px solid rgba(255,255,255,0.2)'
    },
    sidePanel: {
      flex: 1,
      display: 'flex' as const,
      flexDirection: 'column' as const,
      gap: '1.5rem'
    },
    welcomeText: {
      textAlign: 'center' as const,
      marginBottom: '1rem'
    },
    welcomeTitle: {
      fontSize: '1.5rem',
      fontWeight: 'bold',
      color: '#1e293b',
      marginBottom: '0.25rem'
    },
    welcomeSubtitle: {
      fontSize: '0.875rem',
      color: '#64748b',
      marginBottom: '1rem'
    },
    input: {
      width: '100%',
      padding: '0.75rem',
      fontSize: '1.5rem',
      textAlign: 'center' as const,
      border: '2px solid #e2e8f0',
      borderRadius: '10px',
      marginBottom: '1rem',
      fontWeight: 'bold' as const,
      letterSpacing: '0.2em',
      transition: 'all 0.3s ease',
      backgroundColor: 'rgba(255,255,255,0.9)',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      minHeight: '50px'
    },
    numberGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gap: '0.5rem',
      marginBottom: '1rem'
    },
    numberButton: {
      padding: '0.75rem',
      fontSize: '1.25rem',
      fontWeight: 'bold' as const,
      backgroundColor: 'rgba(255,255,255,0.9)',
      border: '2px solid #e2e8f0',
      borderRadius: '10px',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      color: '#374151',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      minHeight: '50px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    clearButton: {
      padding: '0.75rem',
      fontSize: '1.25rem',
      fontWeight: 'bold' as const,
      backgroundColor: '#fef2f2',
      color: '#dc2626',
      border: '2px solid #fecaca',
      borderRadius: '10px',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      minHeight: '50px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    submitButton: {
      padding: '0.75rem 1.5rem',
      fontSize: '1.25rem',
      fontWeight: 'bold' as const,
      backgroundColor: '#10b981',
      color: 'white',
      border: 'none',
      borderRadius: '10px',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      minHeight: '50px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%'
    },
    statusCard: {
      padding: '2.5rem',
      borderRadius: '20px',
      textAlign: 'center' as const,
      color: 'white',
      marginBottom: '2rem',
      position: 'relative' as const,
      overflow: 'hidden' as const,
      backdropFilter: 'blur(10px)'
    },
    successStatus: {
      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      boxShadow: '0 20px 40px rgba(16, 185, 129, 0.3)'
    },
    professorSuccessStatus: {
      background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
      boxShadow: '0 20px 40px rgba(59, 130, 246, 0.4)',
      border: '3px solid #fbbf24',
      animation: 'professorPulse 2s infinite'
    },
    errorStatus: {
      background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      boxShadow: '0 20px 40px rgba(245, 158, 11, 0.3)'
    },
    expiredStatus: {
      background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
      boxShadow: '0 20px 40px rgba(220, 38, 38, 0.3)',
      animation: isBlinking ? 'pulse 0.5s infinite' : 'pulse 2s infinite'
    },
    actionButton: {
      width: '100%',
      padding: '1.25rem',
      fontSize: '1.1rem',
      fontWeight: '600' as const,
      border: 'none',
      borderRadius: '15px',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      display: 'flex' as const,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      gap: '0.75rem',
      marginBottom: '1rem',
      boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
    },
    qrButton: {
      backgroundColor: '#3b82f6',
      color: 'white'
    },
    facialButton: {
      backgroundColor: '#8b5cf6',
      color: 'white'
    },
    adminButton: {
      backgroundColor: '#1f2937',
      color: 'white'
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
      gap: '1rem',
      marginTop: '2rem'
    },
    statCard: {
      backgroundColor: 'rgba(255,255,255,0.9)',
      padding: '1.5rem',
      borderRadius: '15px',
      boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
      border: '1px solid rgba(255,255,255,0.2)',
      textAlign: 'center' as const,
      transition: 'all 0.3s ease',
      backdropFilter: 'blur(10px)'
    },
    connectionBadge: {
      padding: '0.5rem 1rem',
      borderRadius: '25px',
      fontSize: '0.875rem',
      fontWeight: '600' as const,
      display: 'flex' as const,
      alignItems: 'center' as const,
      gap: '0.5rem',
      backdropFilter: 'blur(10px)'
    },
    onlineBadge: {
      backgroundColor: 'rgba(16, 185, 129, 0.2)',
      color: '#166534',
      border: '1px solid rgba(16, 185, 129, 0.3)'
    },
    offlineBadge: {
      backgroundColor: 'rgba(220, 38, 38, 0.2)',
      color: '#991b1b',
      border: '1px solid rgba(220, 38, 38, 0.3)'
    },
    modalOverlay: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    },
    modal: {
      backgroundColor: 'white',
      borderRadius: '12px',
      padding: '2rem',
      maxWidth: '400px',
      width: '90%',
      textAlign: 'center' as const,
      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
    },
    modalTitle: {
      margin: '0 0 1rem 0',
      fontSize: '1.5rem',
      fontWeight: 'bold',
      color: '#1f2937'
    },
    modalText: {
      margin: '0 0 1.5rem 0',
      fontSize: '1rem',
      color: '#6b7280',
      lineHeight: '1.5'
    },
    modalButtons: {
      display: 'flex',
      gap: '1rem',
      justifyContent: 'center'
    },
    cancelButton: {
      padding: '0.75rem 1.5rem',
      border: '1px solid #d1d5db',
      borderRadius: '8px',
      backgroundColor: 'white',
      color: '#374151',
      fontSize: '1rem',
      cursor: 'pointer',
      transition: 'all 0.2s'
    },
    confirmButton: {
      padding: '0.75rem 1.5rem',
      border: 'none',
      borderRadius: '8px',
      backgroundColor: '#dc2626',
      color: 'white',
      fontSize: '1rem',
      cursor: 'pointer',
      transition: 'all 0.2s'
    }
  };

  // CSS para animaciones
  const animations = `
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }
    @keyframes professorPulse {
      0%, 100% { 
        transform: scale(1);
        box-shadow: 0 20px 40px rgba(59, 130, 246, 0.4);
      }
      50% { 
        transform: scale(1.02);
        box-shadow: 0 25px 50px rgba(59, 130, 246, 0.6);
      }
    }
    @keyframes scan {
      0% { transform: translateY(-100%); }
      100% { transform: translateY(400%); }
    }
    @keyframes progress {
      0% { width: 0%; }
      100% { width: 100%; }
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes slideIn {
      from { transform: translateX(-100%); }
      to { transform: translateX(0); }
    }
    @keyframes blink {
      0%, 50% { opacity: 1; }
      51%, 100% { opacity: 0.3; }
    }
    .fade-in {
      animation: fadeIn 0.6s ease-out;
    }
    .slide-in {
      animation: slideIn 0.4s ease-out;
    }
    .blink {
      animation: blink 0.5s infinite;
    }
  `;

  return (
    <>
      <style>{animations}</style>
      <div style={styles.container}>
        <nav style={styles.navbar}>
          <div style={styles.title}>
            <span role="img" aria-label="gym" style={{ fontSize: '2rem' }}>🏋️</span>
            <span style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {gymConfig.name}
            </span>
            {gymConfig.kioskMode && (
              <span style={{
                backgroundColor: '#fbbf24',
                color: '#92400e',
                padding: '0.5rem 1rem',
                borderRadius: '25px',
                fontSize: '0.75rem',
                fontWeight: 'bold',
                marginLeft: '1rem',
                boxShadow: '0 2px 10px rgba(251, 191, 36, 0.3)'
              }}>
                MODO KIOSCO
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <div style={{
              ...styles.connectionBadge,
              ...(isOnline ? styles.onlineBadge : styles.offlineBadge)
            }}>
              <span style={{ fontSize: '0.75rem' }}>
                {isOnline ? '🟢' : '🔴'}
              </span>
              {isOnline ? 'Online' : 'Offline'}
            </div>
            <div style={{ 
              fontSize: '0.875rem', 
              color: '#6b7280',
              backgroundColor: 'rgba(255,255,255,0.8)',
              padding: '0.5rem 1rem',
              borderRadius: '15px',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              👥 Ocupación: {currentOccupancy}/{gymConfig.maxCapacity}
              <button
                onClick={syncOccupancyWithFirebase}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  color: '#3b82f6',
                  padding: '0.25rem',
                  borderRadius: '4px',
                  transition: 'all 0.2s ease'
                }}
                title={`Sincronizar ocupación con Firebase (Última: ${lastOccupancySync.toLocaleTimeString()})`}
              >
                🔄
              </button>
            </div>
            
            {isKioskActive && (
              <div style={{
                backgroundColor: '#dc2626',
                color: 'white',
                padding: '0.5rem 1rem',
                borderRadius: '15px',
                fontSize: '0.875rem',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: '0 4px 15px rgba(220, 38, 38, 0.3)'
              }}>
                🔒 KIOSK ACTIVO
              </div>
            )}
            
            {/* Indicador de usuarios activos */}
            <div style={{
              backgroundColor: '#10b981',
              color: 'white',
              padding: '0.5rem 1rem',
              borderRadius: '15px',
              fontSize: '0.875rem',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 4px 15px rgba(16, 185, 129, 0.3)'
            }}>
              👥 {currentOccupancy} Activos
            </div>
            

            <button
              onClick={toggleKioskMode}
              style={{
                padding: '0.5rem',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1.25rem',
                color: '#6b7280',
                transition: 'all 0.3s ease'
              }}
              title="Acceso administrativo"
            >
              ⚙️
            </button>
          </div>
        </nav>
        
        <div style={{
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'flex-start', 
          gap: '2rem', 
          padding: '2rem 1rem', 
          maxWidth: '1200px', 
          margin: '0 auto',
          height: 'calc(100vh - 120px)',
          overflow: 'hidden'
        }}>
          <div style={{ flex: '0 0 400px' }}> {/* Columna izquierda para teclado */}
            <div style={{
              ...styles.card,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }} className="fade-in">
              <div style={styles.welcomeText}>
                <h1 style={styles.welcomeTitle}>¡Bienvenido!</h1>
                <p style={styles.welcomeSubtitle}>Ingresa tu código de acceso</p>
                
                {/* COMENTADO TEMPORALMENTE - Reglas de ingreso */}
                {/*
                <div style={{
                  backgroundColor: '#fef3c7',
                  border: '1px solid #f59e0b',
                  borderRadius: '8px',
                  padding: '0.75rem',
                  marginTop: '1rem',
                  textAlign: 'center'
                }}>
                  <p style={{
                    fontSize: '0.75rem',
                    color: '#92400e',
                    margin: 0,
                    fontWeight: '500'
                  }}>
                    ⚠️ <strong>IMPORTANTE:</strong> Cada usuario solo puede ingresar UNA VEZ por día. 
                    Debe hacer check-out antes de volver a ingresar.
                  </p>
                </div>
                */}
              </div>

              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ingresa tu código"
                style={{
                  ...styles.input,
                  borderColor: code.length > 0 ? '#667eea' : '#e2e8f0'
                }}
                onKeyPress={(e) => e.key === 'Enter' && handleCheckIn()}
              />

              <div style={styles.numberGrid}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                  <button
                    key={num}
                    onClick={() => handleNumberClick(num.toString())}
                    style={styles.numberButton}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'scale(1.05)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                    }}
                  >
                    {num}
                  </button>
                ))}
                <button
                  onClick={clearCode}
                  style={styles.clearButton}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.05)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                  }}
                >
                  C
                </button>
                <button
                  onClick={() => handleNumberClick('0')}
                  style={styles.numberButton}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.05)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                  }}
                >
                  0
                </button>
                <button
                  onClick={handleCheckIn}
                  disabled={isProcessing}
                  style={{
                    ...styles.submitButton,
                    opacity: isProcessing ? 0.6 : 1,
                    cursor: isProcessing ? 'not-allowed' : 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    if (!isProcessing) {
                      e.currentTarget.style.transform = 'scale(1.05)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                  }}
                >
                  {isProcessing ? '⏳ Procesando...' : 'Entrar'}
                </button>
              </div>
            </div>
          </div>

          <div style={{
            flex: '1',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            height: '100%',
            overflow: 'hidden'
          }}> {/* Columna derecha para estado y estadísticas */}
            {checkInStatus && (
              <div style={{
                ...styles.statusCard,
                ...(checkInStatus.type === 'success' ? 
                    (checkInStatus.details && checkInStatus.details.includes('RECORDATORIO IMPORTANTE') ? 
                     styles.professorSuccessStatus : styles.successStatus) :
                    checkInStatus.type === 'error' ? styles.errorStatus :
                    styles.expiredStatus),
                flex: '0 0 auto'
              }} className={`slide-in ${isBlinking ? 'blink' : ''}`}>
                <h2 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>
                  {checkInStatus.type === 'success' ? '✅' : 
                   checkInStatus.type === 'error' ? '⚠️' : '❌'} 
                  {checkInStatus.message}
                </h2>
                {checkInStatus.userName && (
                  <p style={{ fontSize: '1.125rem', marginBottom: '0.5rem' }}>
                    {checkInStatus.userName}
                  </p>
                )}
                {checkInStatus.professor && (
                  <p style={{ fontSize: '0.875rem', opacity: 0.9 }}>
                    Profesor: {checkInStatus.professor}
                  </p>
                )}
                {checkInStatus.remaining && (
                  <p style={{ fontSize: '0.875rem', opacity: 0.9 }}>
                    {checkInStatus.remaining}
                  </p>
                )}
                {checkInStatus.details && (
                  <p style={{ 
                    fontSize: checkInStatus.details.includes('RECORDATORIO IMPORTANTE') ? '1rem' : '0.75rem', 
                    opacity: checkInStatus.details.includes('RECORDATORIO IMPORTANTE') ? 1 : 0.8, 
                    marginTop: '0.5rem',
                    fontWeight: checkInStatus.details.includes('RECORDATORIO IMPORTANTE') ? 'bold' : 'normal',
                    textShadow: checkInStatus.details.includes('RECORDATORIO IMPORTANTE') ? '0 0 10px rgba(255,255,255,0.8)' : 'none'
                  }}>
                    {checkInStatus.details}
                  </p>
                )}
              </div>
            )}

            <div style={{
              ...styles.statsGrid,
              flex: '1',
              gap: '1rem',
              gridTemplateColumns: 'repeat(3, 1fr)'
            }}>
              <div style={{
                ...styles.statCard,
                padding: '1.5rem'
              }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#10b981', marginBottom: '0.5rem' }}>
                  {users.filter(u => u.role === 'client' && u.status === 'active').length}
                </div>
                <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
                  Alumnos Activos
                </div>
              </div>
              <div style={{
                ...styles.statCard,
                padding: '1.5rem'
              }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#3b82f6', marginBottom: '0.5rem' }}>
                  {users.filter(u => u.role === 'professor' && u.status === 'active').length}
                </div>
                <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
                  Profesores
                </div>
              </div>
              <div style={{
                ...styles.statCard,
                padding: '1.5rem'
              }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#f59e0b', marginBottom: '0.5rem' }}>
                  {!isOnline ? '🔴' : '🟢'}
                </div>
                <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
                  {isOnline ? 'Sincronizado' : 'Pendiente'}
                </div>
              </div>
            </div>


          </div>
        </div>

        {/* Modal QR Scanner */}
        {showQRScanner && (
          <QRScanner 
            onScan={handleQRScan}
            onClose={() => setShowQRScanner(false)}
          />
        )}

        {/* Modal Fingerprint Scanner */}
        {showFingerprintScanner && (
          <FingerprintScanner
            onSuccess={handleFingerprintScan}
            onClose={() => setShowFingerprintScanner(false)}
          />
        )}

        {/* Modal de Login Administrativo */}
        {showAdminLogin && (
          <AdminLoginModal
            onLogin={async (username: string, password: string) => {
              // La funcionalidad de contraseñas no está implementada en esta versión
              // Simplemente buscar admin por email y permitir acceso
              try {
                const admin = users.find(u => 
                  u.role === 'admin' && 
                  u.email === username
                );
                
                if (admin) {
                  // Login exitoso (sin verificación de contraseña)
                  onAdminLogin(admin);
                  setShowAdminLogin(false);
                  
                  await firebaseService.createNotification(
                    `Administrador ${admin.name} ha iniciado sesión`,
                    'info'
                  );
                  
                  return true;
                }
                
                return false;
              } catch (error) {
                console.error('Error en login:', error);
                return false;
              }
            }}
            onClose={() => setShowAdminLogin(false)}
          />
        )}

        {/* Modal de Captura Facial */}
        {showFacialCapture && userForFacialCapture && (
          <FacialCaptureModal
            user={userForFacialCapture}
            accessCode={code}
            onClose={handleFacialCaptureClose}
            onSuccess={handleFacialCaptureSuccess}
          />
        )}

        {/* Modal de Check-out para Personal */}
        {showCheckOutModal && staffAttendance && currentUserData && (
          <div style={styles.modalOverlay}>
            <div style={styles.modal}>
              <h2 style={styles.modalTitle}>
                Check-out: {currentUserData.name}
              </h2>
              <p style={styles.modalText}>
                ¿Confirmar salida del {currentUserData.role === 'professor' ? 'profesor' : 'secretaria'}?
              </p>
              <div style={styles.modalButtons}>
                <button
                  onClick={() => setShowCheckOutModal(false)}
                  style={styles.cancelButton}
                >
                  Cancelar
                </button>
                <button
                  onClick={() => handleStaffCheckOut(staffAttendance)}
                  style={styles.confirmButton}
                >
                  Confirmar Salida
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Autenticación del Kiosk */}
        {showAuthModal && (
          <div style={styles.modalOverlay}>
            <div style={styles.modal}>
              <h2 style={styles.modalTitle}>
                🔒 Modo Kiosk Activo
              </h2>
              <p style={styles.modalText}>
                La aplicación está en modo kiosk para prevenir cierre accidental.
                <br />
                Ingresa el código de autorización para desactivar este modo.
              </p>
              <input
                type="password"
                placeholder="Código de autorización"
                style={{
                  width: '100%',
                  padding: '1rem',
                  fontSize: '1.1rem',
                  border: '2px solid #e2e8f0',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  textAlign: 'center',
                  letterSpacing: '0.2em',
                  fontFamily: 'monospace'
                }}
                maxLength={6}
                autoFocus
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    const target = e.target as HTMLInputElement;
                    const success = deactivateKioskMode(target.value);
                    if (success) {
                      target.value = '';
                    }
                  }
                }}
              />
              <div style={styles.modalButtons}>
                <button
                  onClick={closeAuthModal}
                  style={styles.cancelButton}
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    const input = document.querySelector('input[type="password"]') as HTMLInputElement;
                    if (input) {
                      const success = deactivateKioskMode(input.value);
                      if (success) {
                        input.value = '';
                      }
                    }
                  }}
                  style={styles.confirmButton}
                >
                  Desactivar Kiosk
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default CheckIn;