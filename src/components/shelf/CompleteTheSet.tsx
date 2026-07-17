import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, spacing } from '@/constants/theme';
import type { DeconstructProduct } from '@/hooks/useDeconstructProducts';
import { ProductCard } from './ProductCard';

const ORDER = ['Sunscreen', 'Serums', 'Moisturiser', 'Face Wash', 'Toner'];

export function CompleteTheSet({
  products,
  ownedCategories,
  ownedHandles,
  promoDiscount,
}: {
  products: DeconstructProduct[];
  ownedCategories: Set<string>;
  ownedHandles: Set<string>;
  promoDiscount: number | null;
}) {
  // One top pick per missing essential category.
  const suggestions: DeconstructProduct[] = [];
  for (const cat of ORDER) {
    if (ownedCategories.has(cat)) continue;
    const pick = products
      .filter((p) => p.category === cat)
      .sort((a, b) => a.bestsellerRank - b.bestsellerRank)[0];
    if (pick) suggestions.push(pick);
  }

  if (suggestions.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.heading}>Complete the set</Text>
        <Text style={styles.sub}>Pairs with what&apos;s already in your routine</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {suggestions.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            promoDiscount={promoDiscount}
            inRoutine={!!p.handle && ownedHandles.has(p.handle)}
            width={160}
          />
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
  scroll: { paddingHorizontal: spacing.screenH, gap: 12 },
});
