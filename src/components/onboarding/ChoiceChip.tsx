import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { Pressable } from 'react-native';
import { colors, fonts } from '@/constants/theme';
import { fireHaptic } from '@/components/shared/PressableScale';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Selectable pill used across the onboarding steps. Pops on press and fills
 * solid black when selected. Works for both single- and multi-select; pass
 * `multi` to show a check icon on the selected state.
 */
export function ChoiceChip({
  label,
  emoji,
  selected,
  multi = false,
  onPress,
}: {
  label: string;
  emoji?: string;
  selected: boolean;
  multi?: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const fill = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    fill.value = withTiming(selected ? 1 : 0, { duration: 180 });
  }, [selected, fill]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: fill.value > 0.5 ? colors.textPrimary : colors.backgroundAlt,
    borderColor: fill.value > 0.5 ? colors.textPrimary : colors.border,
  }));

  return (
    <AnimatedPressable
      style={[styles.chip, containerStyle]}
      onPressIn={() => {
        scale.value = withTiming(0.94, { duration: 80 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 12, stiffness: 320 });
      }}
      onPress={() => {
        fireHaptic('selection');
        onPress();
      }}
    >
      {emoji ? <Text style={styles.emoji}>{emoji}</Text> : null}
      <Text style={[styles.label, selected && styles.labelOn]}>{label}</Text>
      {multi && selected ? (
        <Feather name="check" size={14} color={colors.background} style={styles.check} />
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderWidth: 0.5,
  },
  emoji: { fontSize: 15 },
  label: { fontFamily: fonts.medium, fontSize: 14, color: colors.textPrimary },
  labelOn: { color: colors.background },
  check: { marginLeft: 1 },
});
