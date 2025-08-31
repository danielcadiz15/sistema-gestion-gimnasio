import React, { useState, useEffect } from 'react';
import { ProfessorAttendance } from '../types';
import firebaseService from '../services/firebase.service';

interface ProfessorTimeStatsProps {
  userId: string;
}

const ProfessorTimeStats: React.FC<ProfessorTimeStatsProps> = ({ userId }) => {
  const [totalHours, setTotalHours] = useState<number>(0);
  const [totalMinutes, setTotalMinutes] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadTimeStats = async () => {
      try {
        setIsLoading(true);
        
        // Obtener todas las asistencias del profesor
        const attendance = await firebaseService.getProfessorAttendance();
        const professorAttendance = attendance.filter(att => att.professorId === userId);
        
        let totalTimeMs = 0;
        
        professorAttendance.forEach(att => {
          if (att.checkIn && att.checkOut) {
            const checkInTime = new Date(att.checkIn).getTime();
            const checkOutTime = new Date(att.checkOut).getTime();
            totalTimeMs += (checkOutTime - checkInTime);
          }
        });
        
        const totalMinutes = Math.floor(totalTimeMs / (1000 * 60));
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        
        setTotalHours(hours);
        setTotalMinutes(minutes);
      } catch (error) {
        console.error('Error cargando estadísticas de tiempo:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadTimeStats();
  }, [userId]);

  if (isLoading) {
    return (
      <span style={{
        padding: '0.25rem 0.5rem',
        borderRadius: '6px',
        fontSize: '0.75rem',
        backgroundColor: '#f3f4f6',
        color: '#6b7280'
      }}>
        Cargando...
      </span>
    );
  }

  if (totalHours === 0 && totalMinutes === 0) {
    return (
      <span style={{
        padding: '0.25rem 0.5rem',
        borderRadius: '6px',
        fontSize: '0.75rem',
        backgroundColor: '#fef2f2',
        color: '#dc2626'
      }}>
        Sin registros
      </span>
    );
  }

  return (
    <span style={{
      padding: '0.25rem 0.5rem',
      borderRadius: '6px',
      fontSize: '0.75rem',
      fontWeight: '600',
      backgroundColor: '#ecfdf5',
      color: '#059669'
    }}>
      {totalHours > 0 ? `${totalHours}h ` : ''}{totalMinutes}m
    </span>
  );
};

export default ProfessorTimeStats;
