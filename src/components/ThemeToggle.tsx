import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

interface ThemeToggleProps {
  showLabel?: boolean;
  size?: 'small' | 'medium' | 'large';
}

const ThemeToggle: React.FC<ThemeToggleProps> = ({ 
  showLabel = true, 
  size = 'medium' 
}) => {
  const { theme, isDark, setTheme, toggleTheme } = useTheme();

  const handleThemeChange = (newTheme: 'light' | 'dark' | 'auto') => {
    setTheme(newTheme);
  };

  return (
    <div className={`theme-toggle ${size}`}>
      {showLabel && (
        <span className="theme-label">
          {isDark ? 'Modo Oscuro' : 'Modo Claro'}
        </span>
      )}
      
      <div className="theme-controls">
        <button
          className={`theme-btn ${theme === 'light' ? 'active' : ''}`}
          onClick={() => handleThemeChange('light')}
          title="Modo Claro"
        >
          ☀️
        </button>
        
        <button
          className={`theme-btn ${theme === 'auto' ? 'active' : ''}`}
          onClick={() => handleThemeChange('auto')}
          title="Automático"
        >
          🌓
        </button>
        
        <button
          className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
          onClick={() => handleThemeChange('dark')}
          title="Modo Oscuro"
        >
          🌙
        </button>
      </div>
    </div>
  );
};

export default ThemeToggle; 