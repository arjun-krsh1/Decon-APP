import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, spacing } from '@/constants/theme';
import type { DeconstructProduct } from '@/hooks/useDeconstructProducts';
import { ProductCard } from './ProductCard';

export function BestsellersSection({
  products,
  promoDiscount,
  ownedHandles,
}: {
  products: DeconstructProduct[];
  promoDiscount: number | null;
  ownedHandles: Set<string>;
}) {
  if (products.length === 0) return null;
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.heading}>★ Bestsellers</Text>
        <Text style={styles.sub}>What everyone&apos;s buying</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {products.map((p, i) => (
          <View key={p.id} style={styles.cardWrap}>
            <View style={styles.rank}>
              <Text style={styles.rankText}>#{i + 1}</Text>
            </View>
            <ProductCard
              product={p}
              promoDiscount={promoDiscount}
              inRoutine={!!p.handle && ownedHandles.has(p.handle)}
              width={168}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.sectionGap },
  header: { paddingHorizontal: spacing.screenH, marginBottom: 12 },
  heading: { fontFamily: fonts.bold, fontSize: 18, color: colors.textPrimary, letterSpacing: -0.2 },
  sub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  scroll: { paddingHorizontal: spacing.screenH, gap: 12, paddingTop: 10 },
  cardWrap: { position: 'relative' },
  rank: {
    position: 'absolute', top: -8, left: -6, zIndex: 2,
    backgroundColor: colors.textPrimary, borderRadius: 999, width: 26, height: 26,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.background,
  },
  rankText: { fontFamily: fonts.bold, fontSize: 11, color: colors.background },
});
