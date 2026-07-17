import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, hairline, spacing } from '@/constants/theme';
import { getOrderById } from '@/hooks/useOrders';
import { PressableScale } from '@/components/shared/PressableScale';

function statusStyle(status: string) {
  if (status === 'Delivered') return { bg: colors.accentGreen, fg: '#FFFFFF' };
  if (status === 'Shipped') return { bg: colors.textPrimary, fg: '#FFFFFF' };
  return { bg: colors.backgroundAlt, fg: colors.textSecondary };
}

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const order = getOrderById(id ?? '');

  if (!order) {
    return (
      <View style={[styles.root, styles.center]}>
        <Text style={styles.missing}>Order not found</Text>
        <Pressable onPress={() => router.back()}><Text style={styles.link}>Go back</Text></Pressable>
      </View>
    );
  }

  const s = statusStyle(order.status);

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable hitSlop={10} onPress={() => router.back()}>
          <Feather name="chevron-left" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Order {order.id}</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.body}>
        <View style={styles.statusRow}>
          <View style={[styles.pill, { backgroundColor: s.bg }]}>
            <Text style={[styles.pillText, { color: s.fg }]}>{order.status}</Text>
          </View>
          <Text style={styles.date}>{order.date}</Text>
        </View>

        <Text style={styles.sectionLabel}>Items</Text>
        {order.items.map((it, i) => (
          <View key={i}>
            <View style={styles.itemRow}>
              <Feather name="package" size={16} color={colors.textMuted} />
              <Text style={styles.itemName}>{it}</Text>
            </View>
            <View style={hairline} />
          </View>
        ))}

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{order.total}</Text>
        </View>

        {order.status !== 'Delivered' ? (
          <PressableScale
            haptic="medium"
            style={styles.track}
            onPress={() => router.push({ pathname: '/product-webview', params: { url: order.trackingUrl, name: `Track ${order.id}` } })}
          >
            <Text style={styles.trackText}>Track order →</Text>
          </PressableScale>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  missing: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary },
  link: { fontFamily: fonts.regular, fontSize: 14, color: colors.textSecondary },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.screenH, paddingBottom: 8 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.textPrimary },
  body: { paddingHorizontal: spacing.screenH, marginTop: 12 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  pillText: { fontFamily: fonts.semiBold, fontSize: 12 },
  date: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  sectionLabel: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary, marginTop: 24, marginBottom: 8 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  itemName: { fontFamily: fonts.regular, fontSize: 14, color: colors.textPrimary, flex: 1 },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20 },
  totalLabel: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textPrimary },
  totalValue: { fontFamily: fonts.bold, fontSize: 18, color: colors.textPrimary },
  track: { backgroundColor: colors.textPrimary, borderRadius: 12, height: 52, alignItems: 'center', justifyContent: 'center', marginTop: 28 },
  trackText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.background },
});
