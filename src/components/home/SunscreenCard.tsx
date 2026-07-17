import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { absoluteFill, colors, fonts, riskFromUv, spacing } from '@/constants/theme';
import type { SunscreenState } from '@/hooks/useSunscreenTimer';
import type { WeatherData } from '@/hooks/useWeather';
import { PressableScale, fireHaptic } from '@/components/shared/PressableScale';
import { WeatherBottomSheet } from './WeatherBottomSheet';

const SIZE = 60;
const STROKE = 6;
const R = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * R;

function ringColor(state: SunscreenState): string {
  if (state === 'overdue') return colors.danger;
  if (state === 'dueSoon') return colors.accentYellow;
  return colors.accentGreen;
}

function headlineFor(state: SunscreenState): string {
  if (state === 'overdue') return 'Reapply now ☀️';
  if (state === 'dueSoon') return 'Reapply soon';
  return "You're protected ☀️";
}

export function SunscreenCard({
  weather,
  progress,
  state,
  formatted,
  onApplied,
}: {
  weather: WeatherData;
  progress: number;
  state: SunscreenState;
  formatted: string;
  onApplied: () => void;
}) {
  const uvIndex = weather.uvIndex;
  const risk = riskFromUv(uvIndex);
  const color = ringColor(state);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Ring progress is set directly (no animated SVG props — those crash on the
  // New Architecture). It updates as `progress` changes, which is fine.
  const clamped = Math.min(1, Math.max(0, progress));
  const dashoffset = CIRCUMFERENCE * (1 - clamped);

  // "Alive" pulse: animate the OPACITY of an overlay border (a safe property).
  const pulse = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(pulse);
    if (state === 'overdue') {
      pulse.value = withRepeat(
        withSequence(withTiming(1, { duration: 500 }), withTiming(0, { duration: 500 })),
        -1,
        false,
      );
    } else if (state === 'dueSoon') {
      pulse.value = withRepeat(
        withSequence(withTiming(1, { duration: 1000 }), withTiming(0, { duration: 1000 })),
        -1,
        false,
      );
    } else {
      // Gentle idle breathing so it never feels static.
      pulse.value = withRepeat(
        withSequence(withTiming(0.55, { duration: 1800 }), withTiming(0, { duration: 1800 })),
        -1,
        false,
      );
    }
  }, [state, pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  // Apply button bounce — transform scale is safe to animate.
  const btnScale = useSharedValue(1);
  const btnStyle = useAnimatedStyle(() => ({ transform: [{ scale: btnScale.value }] }));
  const handleApply = () => {
    fireHaptic('success');
    btnScale.value = withSequence(withTiming(0.92, { duration: 90 }), withTiming(1, { duration: 180 }));
    onApplied();
  };

  const sub =
    state === 'overdue'
      ? `Your SPF window is up · UV ${uvIndex}`
      : state === 'dueSoon'
        ? `${formatted} left · UV ${uvIndex}`
        : `Reapply in ${formatted} · UV ${uvIndex}`;

  return (
    <>
      <View style={[styles.card, { borderColor: color }]}>
        {/* Pulsing accent border overlay (opacity-animated). */}
        <Animated.View
          pointerEvents="none"
          style={[styles.pulseBorder, { borderColor: color }, pulseStyle]}
        />

        <PressableScale haptic="selection" style={styles.row} onPress={() => setSheetOpen(true)}>
          <View style={styles.ringWrap}>
            <Svg width={SIZE} height={SIZE}>
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.ringTrack} strokeWidth={STROKE} fill="none" />
              <Circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={R}
                stroke={color}
                strokeWidth={STROKE}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={dashoffset}
                transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Feather name="sun" size={18} color={color} />
            </View>
          </View>

          <View style={styles.middle}>
            <Text style={styles.headline}>{headlineFor(state)}</Text>
            <Text style={styles.sub}>{sub}</Text>
            <View style={styles.detailsRow}>
              <Text style={styles.detailsLink}>SPF tips & UV details</Text>
              <Feather name="chevron-right" size={14} color={colors.textSecondary} />
            </View>
          </View>
        </PressableScale>

        <Animated.View style={btnStyle}>
          <PressableScale haptic="none" style={styles.button} onPress={handleApply}>
            <Feather name="check" size={16} color={colors.background} />
            <Text style={styles.buttonText}>Applied my SPF</Text>
          </PressableScale>
        </Animated.View>
      </View>

      <WeatherBottomSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} weather={weather} />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.screenH,
    backgroundColor: colors.sunscreenCardBg,
    borderWidth: 1.5,
    borderColor: colors.accentYellow,
    borderRadius: spacing.cardRadius,
    padding: spacing.cardPadding,
    gap: 14,
  },
  pulseBorder: {
    ...absoluteFill,
    borderWidth: 2,
    borderRadius: spacing.cardRadius,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  ringWrap: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: {
    flex: 1,
  },
  headline: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  sub: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 6,
  },
  detailsLink: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.textPrimary,
    borderRadius: 10,
    paddingVertical: 13,
  },
  buttonText: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.background,
  },
});
