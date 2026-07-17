import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Slider from '@react-native-community/slider';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import type { RunningLowItem } from '@/hooks/useRunningLow';
import { PressableScale, fireHaptic } from '@/components/shared/PressableScale';

function ProgressBar({ pct }: { pct: number }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withSpring(pct / 100, { damping: 16, stiffness: 90 });
  }, [pct, w]);
  const style = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, style]} />
    </View>
  );
}

function LowRow({
  item,
  onAdjust,
}: {
  item: RunningLowItem;
  onAdjust: (productId: string, pct: number) => void;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState(item.remainingPercent);
  const [saved, setSaved] = useState(false);

  const reorder = () => {
    const url = item.product.handle
      ? `https://thedeconstruct.in/products/${item.product.handle}`
      : 'https://thedeconstruct.in';
    router.push({ pathname: '/product-webview', params: { url, name: item.product.name } });
  };

  return (
    <View style={styles.itemBlock}>
      <View style={styles.infoRow}>
        {item.product.image ? (
          <Image source={{ uri: item.product.image }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.thumbFallback]}>
            <Feather name="package" size={16} color={colors.textMuted} />
          </View>
        )}
        <View style={styles.infoMid}>
          <Text style={styles.name} numberOfLines={1}>{item.product.name}</Text>
          <Text style={styles.usage}>Used daily for {item.checkIns} day{item.checkIns === 1 ? '' : 's'}</Text>
        </View>
        <Text style={styles.percent}>{draft}%</Text>
      </View>

      <ProgressBar pct={draft} />

      <View style={styles.bottomRow}>
        <Text style={styles.daysLeft}>~{item.daysRemaining} days left</Text>
        <PressableScale haptic="medium" style={styles.reorder} onPress={reorder}>
          <Text style={styles.reorderText}>Reorder →</Text>
        </PressableScale>
      </View>

      <Pressable hitSlop={6} onPress={() => { fireHaptic('selection'); setExpanded((e) => !e); }}>
        <Text style={styles.adjustLink}>{expanded ? 'Hide' : 'Adjust estimate'}{saved ? '   Updated ✓' : ''}</Text>
      </Pressable>

      {expanded ? (
        <Slider
          style={styles.slider}
          minimumValue={0}
          maximumValue={100}
          step={5}
          value={draft}
          minimumTrackTintColor={colors.accentYellow}
          maximumTrackTintColor={colors.ringTrack}
          thumbTintColor={colors.textPrimary}
          onValueChange={setDraft}
          onSlidingComplete={(v) => {
            fireHaptic('light');
            onAdjust(item.product.id, v);
            setSaved(true);
            setTimeout(() => setSaved(false), 1500);
          }}
        />
      ) : null}
    </View>
  );
}

export function RunningLowCard({
  low,
  onAdjust,
}: {
  low: RunningLowItem[];
  onAdjust: (productId: string, pct: number) => void;
}) {
  if (low.length === 0) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.header}>🧴 Almost empty</Text>
      {low.map((item, i) => (
        <View key={item.product.id}>
          {i > 0 ? <View style={styles.divider} /> : null}
          <LowRow item={item} onAdjust={onAdjust} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.screenH, marginTop: spacing.sectionGap,
    backgroundColor: '#FFFDF0', borderWidth: 1, borderColor: colors.accentYellow, borderRadius: 14, padding: 16,
  },
  header: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary, marginBottom: 12 },
  itemBlock: { gap: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 40, height: 40, borderRadius: 8, backgroundColor: '#F8F8F8' },
  thumbFallback: { alignItems: 'center', justifyContent: 'center' },
  infoMid: { flex: 1 },
  name: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textPrimary },
  usage: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, marginTop: 1 },
  percent: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textPrimary },
  track: { height: 8, borderRadius: 4, backgroundColor: '#F0F0F0', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.accentYellow },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  daysLeft: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSecondary },
  reorder: { backgroundColor: colors.textPrimary, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  reorderText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.background },
  adjustLink: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  slider: { width: '100%', height: 36 },
  divider: { height: 0.5, backgroundColor: colors.accentYellow, marginVertical: 14, opacity: 0.5 },
});
