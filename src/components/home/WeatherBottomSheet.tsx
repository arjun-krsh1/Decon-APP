import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, riskFromUv, spacing, spfFromUv } from '@/constants/theme';
import type { WeatherData } from '@/hooks/useWeather';

function humidityDescription(h: number): string {
  if (h >= 70) return 'Humid — skin may feel oily';
  if (h >= 40) return 'Comfortable';
  return 'Dry — layer a moisturiser';
}

export function WeatherBottomSheet({
  visible,
  onClose,
  weather,
}: {
  visible: boolean;
  onClose: () => void;
  weather: WeatherData;
}) {
  const risk = riskFromUv(weather.uvIndex);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        {/* Close button — top left. */}
        <Pressable style={styles.close} onPress={onClose} hitSlop={12}>
          <Feather name="x" size={22} color={colors.textPrimary} />
        </Pressable>

        <Text style={styles.title}>UV Index · Today</Text>
        <Text style={styles.subtitle}>
          {weather.city || 'Your area'} · {weather.condition || '—'} · {weather.temperature}°
        </Text>

        <View style={styles.cardRow}>
          <View style={styles.uvCard}>
            <Text style={styles.uvLabel}>Current UVI</Text>
            <Text style={styles.uvNumber}>{weather.uvIndex}</Text>
            <Text style={styles.spf}>SPF to use: {spfFromUv(weather.uvIndex)}</Text>
          </View>
          <View style={styles.uvCard}>
            <Text style={styles.uvLabel}>Peak UVI</Text>
            <Text style={styles.uvNumber}>{weather.peakUvIndex}</Text>
            <Text style={styles.spf}>SPF to use: {spfFromUv(weather.peakUvIndex)}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Humidity</Text>
          <Text style={styles.infoValue}>
            {weather.humidity}% · {humidityDescription(weather.humidity)}
          </Text>
        </View>

        <View style={styles.riskRow}>
          <View style={[styles.riskDot, { backgroundColor: risk.color }]} />
          <Text style={styles.riskLabel}>{risk.label}</Text>
          <Text style={styles.riskDesc}>{risk.description}</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: spacing.screenH,
    paddingTop: 48,
    paddingBottom: 40,
  },
  close: {
    position: 'absolute',
    top: 16,
    left: 16,
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 20,
  },
  cardRow: {
    flexDirection: 'row',
    gap: spacing.itemGap,
  },
  uvCard: {
    flex: 1,
    backgroundColor: colors.backgroundAlt,
    borderRadius: spacing.cardRadius,
    padding: spacing.cardPadding,
  },
  uvLabel: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  uvNumber: {
    fontFamily: fonts.bold,
    fontSize: 32,
    color: colors.textPrimary,
    marginVertical: 4,
  },
  spf: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  infoRow: {
    marginTop: 20,
  },
  infoLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  infoValue: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  riskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    gap: 8,
  },
  riskDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  riskLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  riskDesc: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
    flexShrink: 1,
  },
});
