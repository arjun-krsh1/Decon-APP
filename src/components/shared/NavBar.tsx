import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { Feather } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { colors, fonts, spacing } from '@/constants/theme';
import { fireHaptic } from '@/components/shared/PressableScale';

type TabDef = { name: string; label: string; icon: keyof typeof Feather.glyphMap };

// Visual order of the bottom tabs (positions unchanged). The "/" index route is a
// redirect to Shelf and is intentionally not listed here.
const TABS: TabDef[] = [
  { name: 'tracker', label: 'Tracker', icon: 'check-square' },
  { name: 'routine', label: 'Routine', icon: 'list' },
  { name: 'shelf', label: 'Shelf', icon: 'package' },
  { name: 'skin-ai', label: 'Skin AI', icon: 'aperture' },
  { name: 'accounts', label: 'Accounts', icon: 'user' },
];

/**
 * Frosted glass bottom tab bar. Five tabs, with a 4px black dot above the
 * active icon that slides horizontally when the tab changes.
 */
export function NavBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tabWidth = width / TABS.length;

  // Map navigation state index → our TABS index (routes may include non-tab screens).
  const activeRouteName = state.routes[state.index]?.name;
  const activeIndex = Math.max(
    0,
    TABS.findIndex((t) => t.name === activeRouteName),
  );

  const dotX = useSharedValue(activeIndex * tabWidth + tabWidth / 2 - 2);

  useEffect(() => {
    dotX.value = withTiming(activeIndex * tabWidth + tabWidth / 2 - 2, { duration: 220 });
  }, [activeIndex, tabWidth, dotX]);

  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: dotX.value }],
  }));

  return (
    <View style={[styles.container, { height: spacing.navHeight + insets.bottom }]}>
      <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
      <View style={styles.topBorder} />

      {/* Active indicator dot, above the icons. */}
      <Animated.View style={[styles.dot, dotStyle]} />

      <View style={[styles.row, { paddingBottom: insets.bottom }]}>
        {TABS.map((tab, i) => {
          const focused = i === activeIndex;
          const tint = focused ? colors.textPrimary : colors.navInactive;
          return (
            <Pressable
              key={tab.name}
              style={styles.tab}
              onPress={() => {
                fireHaptic('selection');
                const event = navigation.emit({
                  type: 'tabPress',
                  target: state.routes.find((r) => r.name === tab.name)?.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(tab.name);
                }
              }}
            >
              <Feather name={tab.icon} size={22} color={tint} />
              <Text style={[styles.label, { color: tint }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255,255,255,0.6)',
    overflow: 'hidden',
  },
  topBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 0.5,
    backgroundColor: colors.border,
  },
  dot: {
    position: 'absolute',
    top: 8,
    left: 0,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textPrimary,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 16,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontFamily: fonts.regular,
    fontSize: 10,
  },
});
