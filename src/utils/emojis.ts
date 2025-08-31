// src/utils/emojis.ts
// Constantes de emojis para evitar problemas de codificación

export const EMOJIS = {
  // Status
  success: '✅',
  error: '❌',
  warning: '⚠️',
  info: 'ℹ️',
  
  // Lugares y objetos
  gym: '🏋️',
  phone: '📱',
  lock: '🔒',
  key: '🔑',
  target: '🎯',
  chart: '📈',
  timer: '⏱️',
  calendar: '📅',
  ticket: '🎫',
  money: '💰',
  package: '📦',
  bell: '🔔',
  gear: '⚙️',
  
  // Personas
  person: '👤',
  group: '👥',
  teacher: '👨‍🏫',
  finger: '👆',
  face: '😊',
  
  // UI
  plus: '➕',
  check: '✓',
  cross: '✕',
  backspace: '⌫',
  download: '📥',
  upload: '📤',
  print: '🖨️',
  camera: '📸',
  edit: '✏️',
  save: '💾',
  refresh: '🔄',
  
  // Estados
  online: '🟢',
  offline: '🔴',
  pending: '🟡',
  
  // Acciones
  scan: '📷',
  search: '🔍',
  filter: '🔽',
  sort: '↕️',
  
  // Otros
  star: '⭐',
  fire: '🔥',
  rocket: '🚀',
  bulb: '💡',
  shield: '🛡️'
};

// Función helper para obtener emoji con fallback
export const getEmoji = (name: keyof typeof EMOJIS, fallback: string = '•'): string => {
  return EMOJIS[name] || fallback;
};