import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, fonts, spacing } from '@/constants/theme';
import type { Order } from '@/hooks/useOrders';
import { PressableScale } from '@/components/shared/PressableScale';

function statusStyle(status: Order['status']) {
  if (status === 'Delivered') return { bg: colors.accentGreen, fg: '#FFFFFF' };
  if (status === 'Shipped') return { bg: colors.textPrimary, fg: '#FFFFFF' };
  return { bg: colors.backgroundAlt, fg: colors.textSecondary };
}

export function OrderCard({ order }: { order: Order }) {
  const router = useRouter();
  const active = order.status !== 'Delivered';
  const s = statusStyle(order.status);

  return (
    <PressableScale
      haptic="selection"
      scaleTo={0.98}
      style={[styles.card, active ? styles.activeCard : styles.pastCard]}
      onPress={() => router.push({ pathname: '/order-detail', params: { id: order.id } })}
    >
      <View style={styles.top}>
        <Text style={styles.id}>Order {order.id}</Text>
        <View style={[styles.pill, { backgroundColor: s.bg }]}>
          <Text style={[styles.pillText, { color: s.fg }]}>{order.status}</Text>
        </View>
      </View>

      <Text style={styles.items} numberOfLines={1}>{order.items.join(', ')}</Text>
      <Text style={styles.meta}>{order.date} · {order.total}</Text>

      <View style={styles.actionRow}>
        {active ? (
          <PressableScale
            haptic="medium"
            style={styles.track}
            onPress={() => router.push({ pathname: '/product-webview', params: { url: order.trackingUrl, name: `Track ${order.id}` } })}
          >
            <Text style={styles.trackText}>Track order →</Text>
          </PressableScale>
        ) : (
          <Text style={styles.viewLink}>View details →</Text>
        )}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: spacing.screenH, borderRadius: 14, padding: 16, marginBottom: 12 },
  activeCard: { backgroundColor: '#FFFDF0', borderWidth: 1, borderColor: colors.accentYellow },
  pastCard: { backgroundColor: colors.background, borderWidth: 0.5, borderColor: colors.border },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  id: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontFamily: fonts.semiBold, fontSize: 11 },
  items: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSecondary, marginTop: 10 },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 4 },
  actionRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12 },
  track: { backgroundColor: colors.textPrimary, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  trackText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.background },
  viewLink: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textPrimary },
});
