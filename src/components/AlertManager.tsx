import React, { useState, useEffect } from 'react';
import { User, BirthdayAlert, CouponExpiryAlert } from '../types';
import firebaseService from '../services/firebase.service';

interface AlertManagerProps {
  users: User[];
  gymId: string;
}

const AlertManager: React.FC<AlertManagerProps> = ({ users, gymId }) => {
  const [birthdayAlerts, setBirthdayAlerts] = useState<BirthdayAlert[]>([]);
  const [couponAlerts, setCouponAlerts] = useState<CouponExpiryAlert[]>([]);
  const [showBirthdayGreeting, setShowBirthdayGreeting] = useState(false);
  const [birthdayUser, setBirthdayUser] = useState<User | null>(null);

  useEffect(() => {
    // Verificar alertas cada hora
    const interval = setInterval(() => {
      checkBirthdays();
      checkCouponExpiry();
    }, 60 * 60 * 1000); // 1 hora

    // Verificar al cargar
    checkBirthdays();
    checkCouponExpiry();

    return () => clearInterval(interval);
  }, [users]);

  const checkBirthdays = async () => {
    try {
      const now = new Date();
      const today = now.toISOString().split('T')[0]; // YYYY-MM-DD
      
      for (const user of users) {
        if (user.birthday) {
          const birthday = new Date(user.birthday);
          const birthdayToday = new Date(now.getFullYear(), birthday.getMonth(), birthday.getDate());
          const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          
          // Si es el cumpleaños hoy
          if (birthdayToday.getTime() === todayDate.getTime()) {
            // Crear alerta de cumpleaños
            await firebaseService.createBirthdayAlert({
              id: `birthday_${user.id}_${Date.now()}`,
              userId: user.id,
              userName: user.name,
              birthday: user.birthday,
              alertType: 'birthday_day',
              message: `¡Hoy es el cumpleaños de ${user.name}!`,
              timestamp: new Date().toISOString(),
              acknowledged: false,
              gymId: gymId
            });
          }
        }
      }
    } catch (error) {
      console.error('Error verificando cumpleaños:', error);
    }
  };

  const checkCouponExpiry = async () => {
    try {
      const now = new Date();
      
      for (const user of users) {
        if (user.plan === 'coupons' && user.couponExpiryDate) {
          const expiryDate = new Date(user.couponExpiryDate);
          const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          
          // Si faltan 5 días o menos para el vencimiento
          if (daysUntilExpiry <= 5 && daysUntilExpiry > 0) {
            await firebaseService.createCouponExpiryAlert({
              id: `coupon_${user.id}_${Date.now()}`,
              userId: user.id,
              userName: user.name,
              remainingCoupons: user.remainingCoupons || 0,
              expiryDate: user.couponExpiryDate,
              daysUntilExpiry: daysUntilExpiry,
              alertType: 'approaching',
              message: `Los cupones de ${user.name} vencen en ${daysUntilExpiry} días`,
              timestamp: new Date().toISOString(),
              acknowledged: false,
              gymId: gymId
            });
          }
          
          // Si los cupones han vencido
          if (daysUntilExpiry < 0 && user.remainingCoupons && user.remainingCoupons > 0) {
            // Anular cupones automáticamente
            await firebaseService.updateUser(user.id, {
              remainingCoupons: 0,
              status: 'inactive'
            });
            
            await firebaseService.createCouponExpiryAlert({
              id: `expired_${user.id}_${Date.now()}`,
              userId: user.id,
              userName: user.name,
              remainingCoupons: 0,
              expiryDate: user.couponExpiryDate,
              daysUntilExpiry: daysUntilExpiry,
              alertType: 'expired',
              message: `Los cupones de ${user.name} han vencido y han sido anulados automáticamente`,
              timestamp: new Date().toISOString(),
              acknowledged: false,
              gymId: gymId
            });
          }
        }
      }
    } catch (error) {
      console.error('Error verificando vencimiento de cupones:', error);
    }
  };

  const showBirthdayGreetingForUser = (user: User) => {
    setBirthdayUser(user);
    setShowBirthdayGreeting(true);
    
    // Ocultar después de 10 segundos
    setTimeout(() => {
      setShowBirthdayGreeting(false);
      setBirthdayUser(null);
    }, 10000);
  };

  const getCouponReminderMessage = (user: User): string | null => {
    if (user.plan !== 'coupons' || !user.couponExpiryDate) return null;
    
    const now = new Date();
    const expiryDate = new Date(user.couponExpiryDate);
    const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilExpiry <= 5 && daysUntilExpiry > 0) {
      return `⚠️ Tus cupones vencen en ${daysUntilExpiry} días. Te quedan ${user.remainingCoupons || 0} cupones.`;
    }
    
    if ((user.remainingCoupons || 0) < 4) {
      return `⚠️ Te quedan pocos cupones: ${user.remainingCoupons || 0}. Considera renovar tu plan.`;
    }
    
    return null;
  };

  return (
    <>
      {/* Saludo de cumpleaños */}
      {showBirthdayGreeting && birthdayUser && (
        <div className="birthday-greeting">
          <div className="birthday-content">
            <div className="birthday-icon">🎉</div>
            <h2>¡Feliz Cumpleaños!</h2>
            <p className="birthday-name">{birthdayUser.name}</p>
            <p className="birthday-message">
              ¡Que tengas un día maravilloso! 
              <br />
              Gracias por ser parte de nuestra familia fitness.
            </p>
            <div className="birthday-cake">🎂</div>
          </div>
        </div>
      )}

      <style>{`
        .birthday-greeting {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 3000;
          animation: fadeIn 0.5s ease-in;
        }

        .birthday-content {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 3rem;
          border-radius: 20px;
          text-align: center;
          max-width: 500px;
          width: 90%;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
          animation: slideIn 0.5s ease-out;
        }

        .birthday-icon {
          font-size: 4rem;
          margin-bottom: 1rem;
          animation: bounce 2s infinite;
        }

        .birthday-content h2 {
          font-size: 2.5rem;
          margin-bottom: 1rem;
          font-weight: bold;
        }

        .birthday-name {
          font-size: 1.5rem;
          margin-bottom: 1rem;
          font-weight: 600;
        }

        .birthday-message {
          font-size: 1.1rem;
          line-height: 1.6;
          margin-bottom: 2rem;
          opacity: 0.9;
        }

        .birthday-cake {
          font-size: 3rem;
          animation: rotate 3s infinite linear;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes slideIn {
          from { 
            transform: translateY(-50px);
            opacity: 0;
          }
          to { 
            transform: translateY(0);
            opacity: 1;
          }
        }

        @keyframes bounce {
          0%, 20%, 50%, 80%, 100% {
            transform: translateY(0);
          }
          40% {
            transform: translateY(-20px);
          }
          60% {
            transform: translateY(-10px);
          }
        }

        @keyframes rotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
};

export default AlertManager; 