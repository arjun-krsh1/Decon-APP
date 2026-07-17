import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { colors, fonts } from '@/constants/theme';
import { computePricing } from '@/hooks/usePromoCode';
import { benefitLabel, isNewLaunch, type DeconstructProduct } from '@/hooks/useDeconstructProducts';
import { useWishlist } from '@/hooks/useWishlist';
import { PressableScale, fireHaptic } from '@/components/shared/PressableScale';

export function ProductCard({
  product,
  promoDiscount,
  inRoutine,
  width,
}: {
  product: DeconstructProduct;
  promoDiscount: number | null;
  inRoutine: boolean;
  width: number;
}) {
  const router = useRouter();
  const pricing = computePricing(product.price, promoDiscount);
  const { has, toggle } = useWishlist();
  const saved = has(product.id);

  const open = () =>
    router.push({ pathname: '/product-webview', params: { url: product.shopifyUrl, name: product.name } });

  return (
    <PressableScale haptic="selection" scaleTo={0.97} style={[styles.card, { width }]} onPress={open}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: product.image }} style={styles.image} resizeMode="contain" />

        {pricing.hasDiscount ? (
          <View style={styles.discount}>
            <Text style={styles.discountText}>-{pricing.discountPct}%</Text>
          </View>
        ) : null}

        <PressableScale
          haptic="light"
          scaleTo={0.85}
          style={styles.heart}
          onPress={() => { fireHaptic(saved ? 'light' : 'success'); toggle(product.id); }}
        >
          <Feather name="heart" size={15} color={saved ? colors.danger : colors.textMuted} />
        </PressableScale>
      </View>

      <View style={styles.content}>
        {/* status line */}
        {inRoutine ? (
          <Text style={[styles.status, { color: colors.accentGreen }]}>✓ In your routine</Text>
        ) : product.isBestseller ? (
          <Text style={styles.status}>★ Bestseller</Text>
        ) : isNewLaunch(product) ? (
          <Text style={styles.status}>● New launch</Text>
        ) : (
          <Text style={[styles.status, styles.statusMuted]}>{product.category}</Text>
        )}

        <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
        <Text style={styles.concern} numberOfLines={1}>{benefitLabel(product)}</Text>

        <View style={styles.priceRow}>
          {pricing.hasDiscount ? <Text style={styles.original}>₹{pricing.original}</Text> : null}
          <Text style={styles.sale}>₹{pricing.sale}</Text>
        </View>

        <View style={styles.viewBtn}>
          <Text style={styles.viewText}>View →</Text>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.background, borderWidth: 0.5, borderColor: colors.border, borderRadius: 14, overflow: 'hidden' },
  imageWrap: { height: 160, backgroundColor: '#F8F8F8' },
  image: { width: '100%', height: '100%' },
  discount: {
    position: 'absolute', top: 8, left: 8, backgroundColor: colors.textPrimary,
    borderRadius: 5, paddingHorizontal: 6, paddingVertical: 3,
  },
  discountText: { fontFamily: fonts.bold, fontSize: 10, color: colors.background, letterSpacing: 0.5 },
  heart: {
    position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center',
  },
  content: { padding: 12, gap: 5 },
  status: { fontFamily: fonts.semiBold, fontSize: 10, color: colors.textPrimary, letterSpacing: 0.3 },
  statusMuted: { color: colors.textMuted, fontFamily: fonts.regular },
  name: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textPrimary, lineHeight: 17 },
  concern: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 },
  original: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, textDecorationLine: 'line-through' },
  sale: { fontFamily: fonts.bold, fontSize: 15, color: colors.textPrimary },
  viewBtn: { height: 36, borderRadius: 8, backgroundColor: colors.textPrimary, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  viewText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.background },
});
