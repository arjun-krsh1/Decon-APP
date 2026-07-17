import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { colors, fonts, spacing } from '@/constants/theme';
import type { DeconstructProduct } from '@/hooks/useDeconstructProducts';
import { ProductCard } from './ProductCard';

export function ProductGrid({
  products,
  promoDiscount,
  ownedHandles,
}: {
  products: DeconstructProduct[];
  promoDiscount: number | null;
  ownedHandles: Set<string>;
}) {
  const { width } = useWindowDimensions();
  const cardW = (width - spacing.screenH * 2 - 12) / 2;

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>All products</Text>
      {products.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No products in this category yet</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {products.map((p, i) => (
            <Animated.View key={p.id} entering={FadeInDown.duration(280).delay(Math.min(i, 10) * 40)}>
              <ProductCard
                product={p}
                promoDiscount={promoDiscount}
                inRoutine={!!p.handle && ownedHandles.has(p.handle)}
                width={cardW}
              />
            </Animated.View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.sectionGap, paddingHorizontal: spacing.screenH },
  heading: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  empty: { alignItems: 'center', paddingVertical: 50 },
  emptyText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
});
