import React, { useState, useEffect } from 'react';
import { Attendance } from '../types';
import firebaseService from '../services/firebase.service';

interface TimeRemainingIndicatorProps {
  userId: string;
}

const TimeRemainingIndicator: React.FC<TimeRemainingIndicatorProps> = ({ userId }) => {
  const [timeRemaining, setTimeRemaining] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean>(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;

    const updateTimeRemaining = async () => {
      try {
        // Obtener la asistencia activa del usuario
        const attendance = await firebaseService.getAttendance();
        const userAttendance = attendance.find(att => 
          att.userId === userId && !att.checkOut
        );

        if (userAttendance) {
          setIsActive(true);
          const checkInTime = new Date(userAttendance.checkIn).getTime();
          const currentTime = new Date().getTime();
          const elapsedMinutes = Math.floor((currentTime - checkInTime) / (1000 * 60));
          const remainingMinutes = Math.max(0, 60 - elapsedMinutes);

          if (remainingMinutes > 0) {
            const hours = Math.floor(remainingMinutes / 60);
            const minutes = remainingMinutes % 60;
            
            if (hours > 0) {
              setTimeRemaining(`${hours}h ${minutes}m`);
            } else {
              setTimeRemaining(`${minutes}m`);
            }
          } else {
            setTimeRemaining('¡Tiempo agotado!');
          }
        } else {
          setIsActive(false);
          setTimeRemaining('No activo');
        }
      } catch (error) {
        console.error('Error obteniendo tiempo restante:', error);
        setTimeRemaining('Error');
      }
    };

    // Actualizar inmediatamente
    updateTimeRemaining();

    // Actualizar cada minuto
    interval = setInterval(updateTimeRemaining, 60000);

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [userId]);

  if (!isActive) {
    return (
      <span style={{
        padding: '0.25rem 0.5rem',
        borderRadius: '6px',
        fontSize: '0.75rem',
        backgroundColor: '#f3f4f6',
        color: '#6b7280'
      }}>
        No activo
      </span>
    );
  }

  const isWarning = timeRemaining.includes('¡Tiempo agotado!') || 
                   (timeRemaining.includes('m') && parseInt(timeRemaining) <= 10);

  return (
    <span style={{
      padding: '0.25rem 0.5rem',
      borderRadius: '6px',
      fontSize: '0.75rem',
      fontWeight: '600',
      backgroundColor: isWarning ? '#fef2f2' : '#ecfdf5',
      color: isWarning ? '#dc2626' : '#059669',
      animation: isWarning ? 'pulse 2s infinite' : 'none'
    }}>
      {timeRemaining}
    </span>
  );
};

export default TimeRemainingIndicator;


