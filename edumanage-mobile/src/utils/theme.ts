// src/utils/theme.ts

export const Colors = {
  // Palette principale (vert MENA CI)
  primary: {
    50:  '#E8F5E9',
    100: '#C8E6C9',
    200: '#A5D6A7',
    300: '#81C784',
    400: '#66BB6A',
    500: '#4CAF50',
    600: '#43A047',
    700: '#388E3C',
    800: '#2E7D32',
    900: '#1B5E20',
  },

  // Couleurs CI (drapeau)
  ci: {
    orange: '#FF6200',
    white:  '#FFFFFF',
    green:  '#009A44',
  },

  // Neutrals
  gray: {
    50:  '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
  },

  // Status
  success: '#16A34A',
  warning: '#D97706',
  error:   '#DC2626',
  info:    '#2563EB',

  // Backgrounds
  background: '#F9FAFB',
  surface:    '#FFFFFF',
  border:     '#E5E7EB',

  // Text
  textPrimary:   '#111827',
  textSecondary: '#6B7280',
  textDisabled:  '#D1D5DB',
  textInverse:   '#FFFFFF',
}

export const Typography = {
  fontSizes: {
    xs:   10,
    sm:   12,
    base: 14,
    md:   16,
    lg:   18,
    xl:   20,
    '2xl': 24,
    '3xl': 30,
  },
  fontWeights: {
    normal:   '400' as const,
    medium:   '500' as const,
    semibold: '600' as const,
    bold:     '700' as const,
    extrabold:'800' as const,
  },
  lineHeights: {
    tight:  1.25,
    normal: 1.5,
    relaxed:1.75,
  },
}

export const Spacing = {
  0:   0,
  1:   4,
  2:   8,
  3:   12,
  4:   16,
  5:   20,
  6:   24,
  7:   28,
  8:   32,
  10:  40,
  12:  48,
  16:  64,
}

export const BorderRadius = {
  sm:   6,
  md:   10,
  lg:   14,
  xl:   18,
  '2xl':22,
  full: 9999,
}

export const Shadows = {
  sm: {
    shadowColor:   '#000',
    shadowOffset:  { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius:  2,
    elevation:     1,
  },
  md: {
    shadowColor:   '#000',
    shadowOffset:  { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius:  6,
    elevation:     3,
  },
  lg: {
    shadowColor:   '#000',
    shadowOffset:  { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius:  12,
    elevation:     6,
  },
}
