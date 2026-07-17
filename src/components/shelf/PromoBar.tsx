import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fonts } from '@/constants/theme';
import { PressableScale } from '@/components/shared/PressableScale';

export function PromoBar({
  discount,
  code,
  onPress,
}: {
  discount: number;
  code: string | null;
  onPress: () => void;
}) {
  if (!discount) return null;
  return (
    <PressableScale haptic="selection" scaleTo={0.99} style={styles.bar} onPress={onPress}>
      <Feather name="zap" size={13} color={colors.background} />
      <Text style={styles.text}>FLAT {discount}% OFF SITEWIDE</Text>
      {code ? (
        <View style={styles.codePill}>
          <Text style={styles.codeText}>{code}</Text>
        </View>
      ) : (
        <Text style={styles.sub}>· auto-applied</Text>
      )}
      <Feather name="chevron-right" size={14} color="rgba(255,255,255,0.7)" />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    backgroundColor: colors.textPrimary, paddingVertical: 9, paddingHorizontal: 16,
  },
  text: { fontFamily: fonts.bold, fontSize: 12, color: colors.background, letterSpacing: 0.5 },
  sub: { fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  codePill: { backgroundColor: colors.background, borderRadius: 5, paddingHorizontal: 8, paddingVertical: 2 },
  codeText: { fontFamily: fonts.bold, fontSize: 11, color: colors.textPrimary, letterSpacing: 0.5 },
});
