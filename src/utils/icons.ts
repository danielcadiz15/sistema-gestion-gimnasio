// src/utils/icons.ts
// Solución para iconos sin JSX

// OPCIÓN 1: Caracteres Unicode directos
export const UNICODE_ICONS = {
  // Status
  success: '✓',
  successBox: '✅',
  error: '✗',
  errorBox: '❌',
  warning: '⚠',
  warningTriangle: '⚠️',
  info: 'ℹ',
  
  // Lugares y objetos
  gym: '🏋',
  phone: '📱',
  lock: '🔒',
  key: '🔑',
  unlock: '🔓',
  target: '🎯',
  chart: '📈',
  chartDown: '📉',
  timer: '⏱',
  clock: '🕐',
  calendar: '📅',
  ticket: '🎫',
  money: '💰',
  dollar: '💵',
  package: '📦',
  bell: '🔔',
  gear: '⚙',
  settings: '⚙️',
  
  // Personas
  person: '👤',
  group: '👥',
  teacher: '👨‍🏫',
  student: '👨‍🎓',
  finger: '👆',
  face: '😊',
  
  // UI Elements
  plus: '➕',
  minus: '➖',
  check: '✓',
  cross: '✕',
  backspace: '⌫',
  download: '⬇',
  downloadBox: '📥',
  upload: '⬆',
  uploadBox: '📤',
  print: '🖨',
  camera: '📷',
  cameraFlash: '📸',
  edit: '✏',
  editPencil: '✏️',
  save: '💾',
  refresh: '🔄',
  search: '🔍',
  filter: '🔽',
  sort: '↕',
  menu: '☰',
  dots: '⋯',
  
  // Estados de conexión
  online: '🟢',
  offline: '🔴',
  pending: '🟡',
  
  // Flechas
  arrowRight: '→',
  arrowLeft: '←',
  arrowUp: '↑',
  arrowDown: '↓',
  
  // Otros
  star: '⭐',
  fire: '🔥',
  rocket: '🚀',
  bulb: '💡',
  shield: '🛡',
  barcode: '📊',
  qrcode: '▦',
};

// OPCIÓN 2: Entidades HTML como strings
export const HTML_ENTITIES = {
  // Status
  success: '&#10003;', // ✓
  error: '&#10060;', // ❌
  warning: '&#9888;', // ⚠
  info: '&#8505;', // ℹ
  
  // UI
  plus: '&#43;', // +
  minus: '&#8722;', // −
  cross: '&#215;', // ×
  check: '&#10003;', // ✓
  
  // Lugares
  gym: '&#127947;', // 🏋
  phone: '&#128241;', // 📱
  lock: '&#128274;', // 🔒
  person: '&#128100;', // 👤
  group: '&#128101;', // 👥
  target: '&#127919;', // 🎯
  chart: '&#128200;', // 📈
  gear: '&#9881;', // ⚙
  bell: '&#128276;', // 🔔
  calendar: '&#128197;', // 📅
  ticket: '&#127915;', // 🎫
  money: '&#128176;', // 💰
  
  // Estados
  online: '&#128994;', // 🟢
  offline: '&#128308;', // 🔴
};

// OPCIÓN 3: Códigos Unicode
export const UNICODE_CODES = {
  success: '\u2713', // ✓
  error: '\u2717', // ✗
  warning: '\u26A0', // ⚠
  info: '\u2139', // ℹ
  
  plus: '\u002B', // +
  minus: '\u2212', // −
  cross: '\u00D7', // ×
  check: '\u2713', // ✓
  
  arrowRight: '\u2192', // →
  arrowLeft: '\u2190', // ←
  arrowUp: '\u2191', // ↑
  arrowDown: '\u2193', // ↓
  
  gear: '\u2699', // ⚙
  star: '\u2605', // ★
  heart: '\u2665', // ♥
};

// OPCIÓN 4: Texto alternativo (máxima compatibilidad)
export const TEXT_ICONS = {
  success: '[OK]',
  error: '[X]',
  warning: '[!]',
  info: '[i]',
  
  gym: '[GYM]',
  phone: '[TEL]',
  lock: '[LOCK]',
  person: '[USER]',
  group: '[USERS]',
  target: '[TARGET]',
  chart: '[CHART]',
  gear: '[CONFIG]',
  bell: '[ALERT]',
  calendar: '[CAL]',
  ticket: '[TICKET]',
  money: '[$$]',
  
  online: '[ON]',
  offline: '[OFF]',
  
  plus: '[+]',
  minus: '[-]',
  check: '[✓]',
  cross: '[X]',
  
  download: '[↓]',
  upload: '[↑]',
  print: '[PRINT]',
  camera: '[CAM]',
  edit: '[EDIT]',
  save: '[SAVE]',
  refresh: '[↻]',
  search: '[SEARCH]',
};

// Función helper para obtener el icono según el tipo
export const getIcon = (name: string, type: 'unicode' | 'html' | 'code' | 'text' = 'unicode'): string => {
  switch (type) {
    case 'unicode':
      return UNICODE_ICONS[name as keyof typeof UNICODE_ICONS] || '•';
    case 'html':
      return HTML_ENTITIES[name as keyof typeof HTML_ENTITIES] || '&bull;';
    case 'code':
      return UNICODE_CODES[name as keyof typeof UNICODE_CODES] || '\u2022';
    case 'text':
      return TEXT_ICONS[name as keyof typeof TEXT_ICONS] || '[?]';
    default:
      return '•';
  }
};

// Detectar si el navegador soporta emojis
export const supportsEmoji = (): boolean => {
  if (typeof document === 'undefined') return false;
  
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  
  ctx.fillText('😀', -2, 4);
  return ctx.getImageData(0, 0, 1, 1).data[3] > 0;
};

// Obtener el mejor tipo de icono para el navegador actual
export const getBestIconType = (): 'unicode' | 'html' | 'code' | 'text' => {
  if (supportsEmoji()) {
    return 'unicode';
  }
  return 'text'; // Más seguro para navegadores antiguos
};

// Exportar iconos optimizados según el navegador
const iconType = getBestIconType();
export const ICONS = iconType === 'unicode' ? UNICODE_ICONS : TEXT_ICONS;

// Mapa para React Icons (si está instalado)
export const REACT_ICONS_MAP = {
  gym: 'FaDumbbell',
  phone: 'FaMobileAlt',
  lock: 'FaLock',
  unlock: 'FaUnlock',
  person: 'FaUser',
  group: 'FaUsers',
  chart: 'FaChartLine',
  gear: 'FaCog',
  bell: 'FaBell',
  calendar: 'FaCalendarAlt',
  ticket: 'FaTicketAlt',
  money: 'FaMoneyBillWave',
  
  plus: 'FaPlus',
  check: 'FaCheck',
  cross: 'FaTimes',
  download: 'FaDownload',
  upload: 'FaUpload',
  print: 'FaPrint',
  camera: 'FaCamera',
  edit: 'FaEdit',
  save: 'FaSave',
  refresh: 'FaSync',
  search: 'FaSearch',
  
  success: 'FaCheckCircle',
  error: 'FaTimesCircle',
  warning: 'FaExclamationTriangle',
  info: 'FaInfoCircle',
  
  online: 'FaCircle',
  offline: 'FaCircle',
};

// Función para renderizar entidades HTML de forma segura
export const renderHtmlEntity = (entity: string): string => {
  if (typeof document === 'undefined') return entity;
  
  const div = document.createElement('div');
  div.innerHTML = entity;
  return div.textContent || entity;
};

export default ICONS;