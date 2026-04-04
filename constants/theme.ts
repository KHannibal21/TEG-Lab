// constants/theme.ts
import { Platform } from 'react-native';

export const Colors = {
  light: {
    // базовые
    text: '#11181C',
    background: '#FFFFFF',
    tint: '#0a7ea4',      // акцентный цвет (сине-зелёный)
    icon: '#687076',
    // дополнительные
    card: '#F8F9FA',
    border: '#E1E4E8',
    success: '#2E7D32',
    warning: '#ED6C02',
    error: '#D32F2F',
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: '#4DA8C4',      // чуть светлее для тёмной темы
    icon: '#9BA1A6',
    card: '#1E1E1E',
    border: '#2C2C2E',
    success: '#4CAF50',
    warning: '#FFB74D',
    error: '#F44336',
  },
} as const;

// Тип для удобства (используйте: type ThemeColors = typeof Colors.light)
export type ThemeColors = typeof Colors.light;

// Шрифты остаются без изменений (они уже были хорошими)
export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});