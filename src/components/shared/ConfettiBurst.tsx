import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { absoluteFill, colors } from '@/constants/theme';

const COUNT = 14;

function Particle({ angle, fire }: { angle: number; fire: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (fire === 0) return;
    progress.value = 0;
    progress.value = withTiming(1, { duration: 650 });
  }, [fire, progress]);

  const distance = 70;
  const dx = Math.cos(angle) * distance;
  const dy = Math.sin(angle) * distance;

  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [
      { translateX: progress.value * dx },
      { translateY: progress.value * dy },
      { scale: 1 - progress.value * 0.4 },
    ],
  }));

  return <Animated.View style={[styles.dot, style]} />;
}

/**
 * A simple particle burst of small black dots radiating from a centre point.
 * Re-fires whenever `fire` changes to a new non-zero value.
 */
export function ConfettiBurst({ fire }: { fire: number }) {
  if (fire === 0) return null;
  return (
    <View pointerEvents="none" style={styles.wrap}>
      {Array.from({ length: COUNT }).map((_, i) => (
        <Particle key={`${fire}-${i}`} angle={(i / COUNT) * Math.PI * 2} fire={fire} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.textPrimary,
  },
});
