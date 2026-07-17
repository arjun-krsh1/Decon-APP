import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors } from '@/constants/theme';

/**
 * Slim animated progress bar for the onboarding steps. `progress` is 0..1.
 */
export function OnboardingProgress({ progress }: { progress: number }) {
  const [trackW, setTrackW] = useState(0);
  const fillW = useSharedValue(0);

  useEffect(() => {
    fillW.value = withTiming(trackW * Math.max(0, Math.min(1, progress)), {
      duration: 360,
    });
  }, [trackW, progress, fillW]);

  const fillStyle = useAnimatedStyle(() => ({ width: fillW.value }));

  const onLayout = (e: LayoutChangeEvent) => setTrackW(e.nativeEvent.layout.width);

  return (
    <View style={styles.track} onLayout={onLayout}>
      <Animated.View style={[styles.fill, fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 5,
    borderRadius: 999,
    backgroundColor: colors.backgroundAlt,
    overflow: 'hidden',
  },
  fill: {
    height: 5,
    borderRadius: 999,
    backgroundColor: colors.textPrimary,
  },
});
