import React, { useEffect, useRef, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, spacing } from '@/constants/theme';
import { computePricing } from '@/hooks/usePromoCode';
import type { DeconstructProduct } from '@/hooks/useDeconstructProducts';
import { PressableScale } from '@/components/shared/PressableScale';

const CARD_W = 132;
const GAP = 12;
const ITEM_W = CARD_W + GAP;
const STEP_MS = 2200;

function ShowcaseCard({ product, promoDiscount, onPress }: { product: DeconstructProduct; promoDiscount: number | null; onPress: () => void }) {
  const pricing = computePricing(product.price, promoDiscount);
  return (
    <PressableScale haptic="selection" scaleTo={0.96} style={styles.card} onPress={onPress}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: product.image }} style={styles.image} resizeMode="contain" />
        {pricing.hasDiscount ? (
          <View style={styles.discount}><Text style={styles.discountText}>-{pricing.discountPct}%</Text></View>
        ) : null}
      </View>
      <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
      <View style={styles.priceRow}>
        {pricing.hasDiscount ? <Text style={styles.original}>₹{pricing.original}</Text> : null}
        <Text style={styles.sale}>₹{pricing.sale}</Text>
      </View>
    </PressableScale>
  );
}

export function ProductShowcase({
  products,
  promoDiscount,
  onOpen,
}: {
  products: DeconstructProduct[];
  promoDiscount: number | null;
  onOpen: () => void;
}) {
  const listRef = useRef<FlatList>(null);
  const [index, setIndex] = useState(0);
  const paused = useRef(false);

  // Duplicate the list so the auto-scroll loops seamlessly.
  const data = products.length > 1 ? [...products, ...products] : products;

  useEffect(() => {
    if (products.length < 2) return;
    const id = setInterval(() => {
      if (paused.current) return;
      setIndex((prev) => {
        const next = prev + 1;
        listRef.current?.scrollToOffset({ offset: next * ITEM_W, animated: true });
        if (next >= products.length) {
          // Snap back to the identical first copy with no animation → seamless loop.
          setTimeout(() => {
            listRef.current?.scrollToOffset({ offset: 0, animated: false });
            setIndex(0);
          }, 450);
        }
        return next;
      });
    }, STEP_MS);
    return () => clearInterval(id);
  }, [products.length]);

  if (products.length === 0) return null;
  const activeDot = index % products.length;

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Discover products</Text>
      <View style={styles.panel}>
        <FlatList
          ref={listRef}
          data={data}
          keyExtractor={(item, i) => `${item.id}-${i}`}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
          onScrollBeginDrag={() => { paused.current = true; }}
          onScrollEndDrag={() => { paused.current = false; }}
          renderItem={({ item }) => (
            <ShowcaseCard product={item} promoDiscount={promoDiscount} onPress={onOpen} />
          )}
        />

        <View style={styles.dots}>
          {products.map((_, i) => (
            <View key={i} style={[styles.dot, i === activeDot ? styles.dotOn : styles.dotOff]} />
          ))}
        </View>

        <PressableScale haptic="medium" style={styles.seeAll} onPress={onOpen}>
          <Text style={styles.seeAllText}>See all products →</Text>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.sectionGap },
  heading: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary, paddingHorizontal: spacing.screenH, marginBottom: 12 },
  panel: {
    marginHorizontal: spacing.screenH, backgroundColor: colors.backgroundAlt, borderRadius: 18,
    paddingVertical: 16, alignItems: 'center',
  },
  row: { paddingHorizontal: 16, gap: GAP },
  card: { width: CARD_W },
  imageWrap: { width: CARD_W, height: 130, borderRadius: 12, backgroundColor: colors.background, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  discount: { position: 'absolute', top: 6, left: 6, backgroundColor: colors.textPrimary, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 },
  discountText: { fontFamily: fonts.bold, fontSize: 9, color: colors.background, letterSpacing: 0.5 },
  name: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textPrimary, marginTop: 8 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 3 },
  original: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, textDecorationLine: 'line-through' },
  sale: { fontFamily: fonts.bold, fontSize: 13, color: colors.textPrimary },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 14 },
  dot: { height: 6, borderRadius: 3 },
  dotOn: { width: 16, backgroundColor: colors.textPrimary },
  dotOff: { width: 6, backgroundColor: colors.border },
  seeAll: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.textPrimary, borderRadius: 999, paddingHorizontal: 22, paddingVertical: 11, marginTop: 14,
  },
  seeAllText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.background },
});
