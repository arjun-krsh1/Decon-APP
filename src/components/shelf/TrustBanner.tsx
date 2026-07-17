import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';

const PILLARS: { icon: keyof typeof Feather.glyphMap; text: string }[] = [
  { icon: 'award', text: 'Co-created with dermatologists' },
  { icon: 'thermometer', text: 'Science-backed actives' },
  { icon: 'shield', text: 'Dermatologically tested' },
];

export function TrustBanner() {
  return (
    <View style={styles.card}>
      {PILLARS.map((p, i) => (
        <React.Fragment key={p.text}>
          {i > 0 ? <View style={styles.divider} /> : null}
          <View style={styles.pillar}>
            <Feather name={p.icon} size={20} color={colors.textSecondary} />
            <Text style={styles.text} numberOfLines={2}>{p.text}</Text>
          </View>
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: spacing.screenH, marginTop: spacing.sectionGap,
    backgroundColor: colors.backgroundAlt, borderRadius: 14, padding: 20,
  },
  pillar: { flex: 1, alignItems: 'center', gap: 8, paddingHorizontal: 6 },
  text: { fontFamily: fonts.regular, fontSize: 11, color: colors.textSecondary, textAlign: 'center', lineHeight: 15 },
  divider: { width: 0.5, alignSelf: 'stretch', backgroundColor: colors.border },
});
