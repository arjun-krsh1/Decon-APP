import React from 'react';
import { Pressable, PressableProps, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type HapticKind = 'light' | 'medium' | 'selection' | 'success' | 'none';

function fireHaptic(kind: HapticKind) {
  // expo-haptics is a no-op on web; guard anyway.
  try {
    switch (kind) {
      case 'light':
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case 'medium':
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case 'selection':
        Haptics.selectionAsync();
        break;
      case 'success':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
    }
  } catch {
    // ignore
  }
}

/**
 * Pressable that springs down on press and fires a haptic — the base building
 * block for tactile, lively interactions across the app.
 */
export function PressableScale({
  children,
  style,
  haptic = 'light',
  scaleTo = 0.96,
  onPress,
  ...rest
}: PressableProps & {
  style?: ViewStyle | ViewStyle[];
  haptic?: HapticKind;
  scaleTo?: number;
  children: React.ReactNode;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      style={[style as ViewStyle, animStyle]}
      onPressIn={() => {
        scale.value = withTiming(scaleTo, { duration: 90 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 12, stiffness: 320 });
      }}
      onPress={(e) => {
        if (haptic !== 'none') fireHaptic(haptic);
        onPress?.(e);
      }}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}

export { fireHaptic };
