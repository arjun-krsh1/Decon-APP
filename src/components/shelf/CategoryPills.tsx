import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { colors, fonts, spacing } from '@/constants/theme';
import { PressableScale } from '@/components/shared/PressableScale';

export const SHELF_CATEGORIES = ['All', 'Serums', 'Sunscreen', 'Face Wash', 'Moisturiser', 'Toner', 'Lip', 'Body', 'Hair'];

export function CategoryPills({
  active,
  onSelect,
}: {
  active: string;
  onSelect: (c: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {SHELF_CATEGORIES.map((c) => {
        const on = active === c;
        return (
          <PressableScale
            key={c}
            haptic="selection"
            scaleTo={0.95}
            style={[styles.pill, on ? styles.pillOn : styles.pillOff]}
            onPress={() => onSelect(c)}
          >
            <Text style={[styles.text, on ? styles.textOn : styles.textOff]}>{c}</Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.screenH, paddingVertical: 12, gap: 8 },
  pill: { height: 36, paddingHorizontal: 16, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  pillOn: { backgroundColor: colors.textPrimary },
  pillOff: { backgroundColor: colors.backgroundAlt, borderWidth: 0.5, borderColor: colors.border },
  text: { fontSize: 13 },
  textOn: { fontFamily: fonts.semiBold, color: colors.background },
  textOff: { fontFamily: fonts.regular, color: colors.textPrimary },
});
