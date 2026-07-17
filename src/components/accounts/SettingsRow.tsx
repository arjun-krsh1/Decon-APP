import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { PressableScale } from '@/components/shared/PressableScale';

export function SettingsRow({
  icon,
  label,
  onPress,
  value,
  destructive,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress?: () => void;
  value?: string;
  destructive?: boolean;
}) {
  const color = destructive ? colors.danger : colors.textPrimary;
  return (
    <PressableScale haptic="selection" scaleTo={0.98} style={styles.row} onPress={onPress} disabled={!onPress}>
      <View style={styles.left}>
        <Feather name={icon} size={18} color={color} />
        <Text style={[styles.label, { color }]}>{label}</Text>
      </View>
      {value ? (
        <Text style={styles.value}>{value}</Text>
      ) : onPress ? (
        <Feather name="chevron-right" size={16} color={colors.textMuted} />
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.screenH },
  left: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  label: { fontFamily: fonts.regular, fontSize: 14 },
  value: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
});
