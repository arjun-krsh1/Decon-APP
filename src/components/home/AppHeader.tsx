import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import type { WeatherData } from '@/hooks/useWeather';
import { useAppState } from '@/context/AppStateContext';
import { PressableScale } from '@/components/shared/PressableScale';
import { DoodlePattern } from '@/components/shared/DoodlePattern';
import { WeatherBottomSheet } from './WeatherBottomSheet';

const ON_DARK = '#FFFFFF';
const ON_DARK_MUTED = '#AAAAAA';
const HEADER_FILL = 260; // doodle canvas height — generously covers the block

function greetingFor(hour: number, name: string): string {
  if (hour >= 5 && hour < 12) return `Good morning, ${name}`;
  if (hour >= 12 && hour < 17) return `Good afternoon, ${name}`;
  if (hour >= 17 && hour < 21) return `Good evening, ${name}`;
  return `Burning the midnight oil, ${name}?`;
}

/**
 * Black header block. Leads with a time-aware greeting (the app name lives on the
 * splash/store, not here), with a compact weather row and a faint doodle backdrop.
 */
export function AppHeader({
  weather,
  streak,
  onOpenCalendar,
}: {
  weather: WeatherData;
  streak: number;
  onOpenCalendar: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { userName } = useAppState();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [hour, setHour] = useState(12);

  useEffect(() => {
    setHour(new Date().getHours());
  }, []);

  return (
    <>
      <View style={[styles.block, { paddingTop: insets.top + 20 }]}>
        {/* Faint doodle backdrop */}
        <View style={styles.doodleWrap} pointerEvents="none">
          <DoodlePattern width={width} height={HEADER_FILL} />
        </View>

        {/* Greeting row */}
        <View style={styles.titleRow}>
          <Text style={styles.greeting} numberOfLines={2}>
            {greetingFor(hour, userName)}
          </Text>
          <View style={styles.right}>
            {streak > 0 ? (
              <View style={styles.streak}>
                <Text style={styles.streakText}>🔥 {streak}</Text>
              </View>
            ) : null}
            <PressableScale haptic="selection" onPress={onOpenCalendar} style={styles.iconBtn}>
              <Feather name="calendar" size={22} color={ON_DARK} />
            </PressableScale>
          </View>
        </View>

        {/* Compact weather row: UV · city · info */}
        <PressableScale
          haptic="selection"
          onPress={() => setSheetOpen(true)}
          style={styles.weatherRow}
        >
          {weather.loading ? (
            <View style={styles.wRowInner}>
              <ActivityIndicator size="small" color={ON_DARK_MUTED} />
              <Text style={styles.wText}>Fetching weather…</Text>
              <Feather name="info" size={15} color={ON_DARK_MUTED} style={styles.info} />
            </View>
          ) : weather.error ? (
            <View style={styles.wRowInner}>
              <Feather name="cloud-off" size={14} color={ON_DARK_MUTED} />
              <Text style={styles.wText}>Weather unavailable — tap to retry</Text>
              <Feather name="info" size={15} color={ON_DARK_MUTED} style={styles.info} />
            </View>
          ) : (
            <View style={styles.wRowInner}>
              <Feather name="sun" size={15} color={ON_DARK} />
              <Text style={styles.wText}>UV {weather.uvIndex}</Text>
              <Text style={styles.wDot}>·</Text>
              <Feather name="map-pin" size={13} color={ON_DARK} />
              <Text style={styles.wText} numberOfLines={1}>
                {weather.city}
              </Text>
              <Feather name="info" size={15} color={ON_DARK} style={styles.info} />
            </View>
          )}
        </PressableScale>
      </View>

      <WeatherBottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        weather={weather}
      />
    </>
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: colors.textPrimary,
    paddingHorizontal: spacing.screenH,
    paddingBottom: 34,
    overflow: 'hidden',
  },
  doodleWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  greeting: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 22,
    color: ON_DARK,
    letterSpacing: -0.3,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 2,
  },
  streak: {
    backgroundColor: '#1C1C1C',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 0.5,
    borderColor: '#333333',
  },
  streakText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: ON_DARK,
  },
  iconBtn: {
    padding: 2,
  },
  weatherRow: {
    marginTop: 16,
    alignSelf: 'flex-start',
  },
  wRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  wText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: ON_DARK,
  },
  wDot: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: ON_DARK_MUTED,
    marginHorizontal: 2,
  },
  info: {
    marginLeft: 6,
  },
});
