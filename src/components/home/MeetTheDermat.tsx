import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { PressableScale } from '@/components/shared/PressableScale';

const CONCERNS: { label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { label: 'Acne', icon: 'droplet' },
  { label: 'Tanning', icon: 'sun' },
  { label: 'Dark spots', icon: 'circle' },
  { label: 'Pigmentation', icon: 'aperture' },
];

/**
 * "Meet the dermat" promo section — a dermatologist consultation offer (₹150).
 * Recreated as an on-brand banner card; swap for the photo banner asset when available.
 */
export function MeetTheDermat({ onConsult }: { onConsult?: () => void }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionHeading}>Meet the dermat</Text>

      <View style={styles.banner}>
        <View style={styles.priceTag}>
          <Text style={styles.priceText}>JUST ₹150</Text>
        </View>

        <Text style={styles.title}>Expert skin guidance,{'\n'}one session away</Text>
        <Text style={styles.subtitle}>Book your dermatologist consultation today.</Text>

        <View style={styles.chips}>
          {CONCERNS.map((c) => (
            <View key={c.label} style={styles.chip}>
              <Feather name={c.icon} size={12} color={colors.textSecondary} />
              <Text style={styles.chipText}>{c.label}</Text>
            </View>
          ))}
        </View>

        <PressableScale haptic="medium" style={styles.cta} onPress={onConsult}>
          <Text style={styles.ctaText}>CONSULT NOW</Text>
          <Feather name="arrow-right" size={16} color={colors.background} />
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.sectionGap,
    paddingHorizontal: spacing.screenH,
  },
  sectionHeading: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: spacing.itemGap,
  },
  banner: {
    backgroundColor: colors.background,
    borderRadius: spacing.cardRadius,
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: 20,
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  priceTag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.backgroundAlt,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 12,
  },
  priceText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.textPrimary,
    letterSpacing: 0.5,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.textPrimary,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.backgroundAlt,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.textPrimary,
    borderRadius: 10,
    paddingVertical: 14,
    marginTop: 20,
  },
  ctaText: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.background,
    letterSpacing: 0.5,
  },
});
