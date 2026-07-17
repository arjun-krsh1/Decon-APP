import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { absoluteFill, colors, fonts, spacing } from '@/constants/theme';
import { computePricing } from '@/hooks/usePromoCode';
import type { PersonalisedProduct } from '@/hooks/useShelfPersonalisation';
import { PressableScale } from '@/components/shared/PressableScale';

function ForYouCard({ product, promoDiscount }: { product: PersonalisedProduct; promoDiscount: number | null }) {
  const router = useRouter();
  const pricing = computePricing(product.price, promoDiscount);
  return (
    <PressableScale
      haptic="selection"
      scaleTo={0.97}
      style={styles.card}
      onPress={() => router.push({ pathname: '/product-webview', params: { url: product.shopifyUrl, name: product.name } })}
    >
      <View style={styles.imageWrap}>
        <Image source={{ uri: product.image }} style={styles.image} resizeMode="contain" />
        <View style={styles.reason}>
          <Text style={styles.reasonText}>{product.reason}</Text>
        </View>
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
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

export function ForYouSection({
  picks,
  hasProfile,
  promoDiscount,
  onScanSkin,
}: {
  picks: PersonalisedProduct[];
  hasProfile: boolean;
  promoDiscount: number | null;
  onScanSkin: () => void;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.heading}>Made for you</Text>
      </View>

      {!hasProfile ? (
        <View style={styles.locked}>
          <View style={styles.lockedCards}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={styles.ghostCard} />
            ))}
          </View>
          <View style={styles.lockOverlay}>
            <Text style={styles.lockText}>Take a skin scan to unlock your picks</Text>
            <PressableScale haptic="medium" style={styles.scanBtn} onPress={onScanSkin}>
              <Text style={styles.scanText}>Scan now →</Text>
            </PressableScale>
          </View>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {picks.map((p) => (
            <ForYouCard key={p.id} product={p} promoDiscount={promoDiscount} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.sectionGap },
  header: { paddingHorizontal: spacing.screenH, marginBottom: 12 },
  heading: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary },
  scroll: { paddingHorizontal: spacing.screenH, gap: 12 },
  card: { width: 160, backgroundColor: colors.background, borderWidth: 0.5, borderColor: colors.border, borderRadius: 14, overflow: 'hidden' },
  imageWrap: { height: 120, backgroundColor: '#F8F8F8' },
  image: { width: '100%', height: '100%' },
  reason: { position: 'absolute', top: 8, left: 8, backgroundColor: colors.textPrimary, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 3 },
  reasonText: { fontFamily: fonts.semiBold, fontSize: 9, color: colors.background, letterSpacing: 0.4 },
  body: { padding: 10, gap: 6 },
  name: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textPrimary, lineHeight: 16 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  original: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, textDecorationLine: 'line-through' },
  sale: { fontFamily: fonts.bold, fontSize: 13, color: colors.textPrimary },
  viewBtn: { height: 30, borderRadius: 8, backgroundColor: colors.textPrimary, alignItems: 'center', justifyContent: 'center' },
  viewText: { fontFamily: fonts.semiBold, fontSize: 11, color: colors.background },
  locked: { marginHorizontal: spacing.screenH, height: 200, borderRadius: 14, overflow: 'hidden' },
  lockedCards: { flexDirection: 'row', gap: 12 },
  ghostCard: { width: 160, height: 200, borderRadius: 14, backgroundColor: colors.backgroundAlt },
  lockOverlay: { ...absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: 'rgba(255,255,255,0.78)' },
  lockText: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary, textAlign: 'center', paddingHorizontal: 24 },
  scanBtn: { backgroundColor: colors.textPrimary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 12 },
  scanText: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.background },
});
