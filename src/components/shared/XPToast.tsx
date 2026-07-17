import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSequence,
  withDelay,
  runOnJS,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '@/constants/theme';
import { useAppState } from '@/context/AppStateContext';

/**
 * Global XP toast: slides up 40px from the bottom, holds 1200ms, fades out.
 * Driven by `xpToast` in app state — set via showXp(amount).
 */
export function XPToast() {
  const { xpToast, hideXp } = useAppState();
  const insets = useSafeAreaInsets();

  const opacity = useSharedValue(0);
  const translateY = useSharedValue(40);

  useEffect(() => {
    if (!xpToast) return;
    opacity.value = 0;
    translateY.value = 40;
    opacity.value = withSequence(
      withTiming(1, { duration: 250 }),
      withDelay(1200, withTiming(0, { duration: 300 }, (finished) => {
        if (finished) runOnJS(hideXp)();
      })),
    );
    translateY.value = withSequence(
      withTiming(0, { duration: 250 }),
      withDelay(1200, withTiming(40, { duration: 300 })),
    );
    // Re-run whenever a new toast id appears.
  }, [xpToast?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!xpToast) return null;

  return (
    <View pointerEvents="none" style={[styles.wrap, { bottom: insets.bottom + 90 }]}>
      <Animated.View style={[styles.pill, style]}>
        <Text style={styles.text}>+{xpToast.amount} XP</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  pill: {
    backgroundColor: colors.textPrimary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  text: {
    color: colors.background,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
});
