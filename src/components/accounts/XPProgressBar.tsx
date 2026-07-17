import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, fonts, spacing } from '@/constants/theme';
import { useGamification } from '@/hooks/useGamification';

export function XPProgressBar() {
  const { level, xpProgress } = useGamification();
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withSpring(xpProgress.percent, { damping: 18, stiffness: 90 });
  }, [xpProgress.percent, w]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.level}>Level {level.level} · {level.title}</Text>
        <Text style={styles.xp}>
          {level.maxXP === Infinity ? 'MAX' : `${xpProgress.current}/${xpProgress.required} XP`}
        </Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, fillStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.screenH, marginTop: 22 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  level: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary },
  xp: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  track: { height: 8, borderRadius: 4, backgroundColor: '#F0F0F0', overflow: 'hidden', marginTop: 8 },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.textPrimary },
});
