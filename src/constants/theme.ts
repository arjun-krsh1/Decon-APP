/**
 * Deconstruct design system — single source of truth.
 * No hardcoded colors, fonts, or spacing should live outside this file.
 */

export const colors = {
  background: '#FFFFFF', // primary surface
  backgroundAlt: '#F5F5F5', // secondary surface, cards
  textPrimary: '#000000',
  textSecondary: '#555555',
  textMuted: '#999999',
  border: '#E8E8E8', // 0.5px hairline
  accentYellow: '#FBD333', // ONLY for sunscreen card
  accentGreen: '#94CE90', // completion / safe states
  danger: '#E8593C', // overdue states
  // Supporting tones used by the design spec
  sunscreenCardBg: '#FFFDF0', // faint yellow tint — the only non-white card bg
  ringTrack: '#F0F0F0',
  navInactive: '#BBBBBB',
  skeletonBase: '#F5F5F5',
  skeletonHighlight: '#EBEBEB',
  // UV risk scale
  riskHigh: '#F99D25',
  riskExtreme: '#B376B0',
} as const;

/**
 * DM Sans font family names. These keys map to the names registered in
 * the root layout via @expo-google-fonts/dm-sans.
 */
export const fonts = {
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semiBold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
} as const;

/**
 * Named typography presets from the design system. Spread directly onto Text style.
 */
export const typography = {
  screenTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.textPrimary },
  sectionHeading: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary },
  body: { fontFamily: fonts.regular, fontSize: 14, color: colors.textPrimary },
  subBody: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSecondary },
  caption: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  greeting: { fontFamily: fonts.regular, fontSize: 14, color: colors.textSecondary },
} as const;

export const spacing = {
  screenH: 20, // screen horizontal padding
  cardRadius: 12,
  cardPadding: 16,
  sectionGap: 24,
  itemGap: 12,
  navHeight: 64, // excludes safe-area inset
} as const;

/**
 * Standard card surface: white bg, hairline border, 12px radius, subtle elevation.
 */
export const cardSurface = {
  backgroundColor: colors.background,
  borderRadius: spacing.cardRadius,
  borderWidth: 0.5,
  borderColor: colors.border,
  shadowColor: '#000000',
  shadowOpacity: 0.04,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
} as const;

export const hairline = {
  height: 0.5,
  backgroundColor: colors.border,
} as const;

/** Fills the parent — spread onto a style. (RN 0.85 types omit StyleSheet.absoluteFillObject.) */
export const absoluteFill = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
} as const;

export type RiskLevel = {
  label: string;
  color: string;
  description: string;
};

/** Risk level derived from a UV index value. */
export function riskFromUv(uv: number): RiskLevel {
  if (uv <= 2) return { label: 'Low', color: colors.accentGreen, description: 'Minimal protection needed' };
  if (uv <= 5) return { label: 'Moderate', color: colors.accentYellow, description: 'SPF 30+ recommended' };
  if (uv <= 7) return { label: 'High', color: colors.riskHigh, description: 'SPF 50+ and cover up' };
  if (uv <= 10) return { label: 'Very high', color: colors.danger, description: 'Avoid midday sun' };
  return { label: 'Extreme', color: colors.riskExtreme, description: 'Full protection essential' };
}

/** SPF recommendation string from a UV index value. */
export function spfFromUv(uv: number): string {
  if (uv <= 2) return '15+';
  if (uv <= 5) return '30+';
  if (uv <= 7) return '50+';
  return '50+ PA++++';
}

/** Reapply timer duration (minutes) based on current UV. */
export function timerMinutesFromUv(uv: number): number {
  if (uv >= 9) return 120; // 2 hours
  if (uv >= 6) return 180; // 3 hours
  return 240; // UV 3–5 → 4 hours
}
