import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors, fonts, spacing } from '@/constants/theme';
import { useWeather } from '@/hooks/useWeather';
import { usePromoCode, SITEWIDE_DISCOUNT } from '@/hooks/usePromoCode';
import { useShelfPersonalisation } from '@/hooks/useShelfPersonalisation';
import { useRunningLow } from '@/hooks/useRunningLow';
import { useDeconstructProducts } from '@/hooks/useDeconstructProducts';
import { useWishlist } from '@/hooks/useWishlist';
import { useRoutines } from '@/context/RoutinesContext';
import { PromoBar } from '@/components/shelf/PromoBar';
import { HeroBanner } from '@/components/shelf/HeroBanner';
import { ProductShowcase } from '@/components/shelf/ProductShowcase';
import { CategoryPills } from '@/components/shelf/CategoryPills';
import { EssentialsTracker } from '@/components/shelf/EssentialsTracker';
import { ForYouSection } from '@/components/shelf/ForYouSection';
import { BestsellersSection } from '@/components/shelf/BestsellersSection';
import { CompleteTheSet } from '@/components/shelf/CompleteTheSet';
import { RoutineGapNudge } from '@/components/shelf/RoutineGapNudge';
import { RunningLowCard } from '@/components/shelf/RunningLowCard';
import { TrustBanner } from '@/components/shelf/TrustBanner';
import { ProductCard } from '@/components/shelf/ProductCard';
import { PressableScale } from '@/components/shared/PressableScale';

// Same matching rule the catalogue page uses, so the inline grid behaves identically.
function matchesCategory(productCategory: string, pill: string): boolean {
  if (pill === 'All') return true;
  return productCategory === pill || productCategory.startsWith(pill);
}

export default function ShelfScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const weather = useWeather();
  const { promo } = usePromoCode();
  const { picks, hasProfile, profile, gap } = useShelfPersonalisation();
  const { low, setOverride } = useRunningLow();
  const { products, bestsellers } = useDeconstructProducts();
  const { routines } = useRoutines();
  const wishlist = useWishlist();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');

  const effectiveDiscount = promo?.discount ?? SITEWIDE_DISCOUNT;

  // Width for a 2-up grid that lives inside the Shelf's ScrollView.
  const gridCardW = (width - spacing.screenH * 2 - 12) / 2;

  // Every category/CTA tap goes to the full catalogue (never filters the Shelf itself).
  const openCatalogue = (cat?: string) =>
    router.push((cat ? { pathname: '/all-products', params: { category: cat } } : '/all-products') as Href);

  const ownedHandles = useMemo(() => {
    const s = new Set<string>();
    routines.forEach((r) => r.products.forEach((p) => p.handle && s.add(p.handle)));
    return s;
  }, [routines]);

  const ownedCategories = useMemo(() => {
    const s = new Set<string>();
    routines.forEach((r) => r.products.forEach((p) => p.category && s.add(p.category)));
    return s;
  }, [routines]);

  const saved = useMemo(() => products.filter((p) => wishlist.ids.has(p.id)), [products, wishlist.ids]);
  // Showcase: bestsellers first, then the rest, de-duped, capped for a snappy loop.
  const showcaseProducts = useMemo(() => {
    const seen = new Set<string>();
    const list = [...bestsellers, ...products].filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
    return list.slice(0, 10);
  }, [bestsellers, products]);

  // Full catalogue, filtered by the active category pill + the search query.
  const allFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) => matchesCategory(p.category, activeCategory) && (!q || p.name.toLowerCase().includes(q)),
    );
  }, [products, activeCategory, query]);

  // Everything above the grid becomes the FlatList header. Passed as an element
  // (not a function component) so the search input keeps focus while typing.
  const listHeader = (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>Shelf</Text>
        <PressableScale haptic="selection" hitSlop={8} onPress={() => setSearchOpen((s) => !s)}>
          <Feather name={searchOpen ? 'x' : 'search'} size={22} color={colors.textPrimary} />
        </PressableScale>
      </View>

      {searchOpen ? (
        <Animated.View entering={FadeIn.duration(180)} style={styles.search}>
          <Feather name="search" size={16} color={colors.textMuted} />
          <TextInput autoFocus style={styles.searchInput} placeholder="Search products" placeholderTextColor={colors.textMuted} value={query} onChangeText={setQuery} />
        </Animated.View>
      ) : null}

      {/* Hero banner — weather/offers/posters, rotating (unchanged). */}
      <HeroBanner
        weather={weather}
        hasProfile={hasProfile}
        skinType={profile?.skinType}
        promo={promo}
        sitewideDiscount={SITEWIDE_DISCOUNT}
        onShopCategory={openCatalogue}
        onScanSkin={() => router.push('/(tabs)/skin-ai')}
        onScrollForYou={() => openCatalogue()}
        onShopAll={() => openCatalogue()}
      />

      {/* Auto-scrolling product showcase → catalogue */}
      <ProductShowcase products={showcaseProducts} promoDiscount={effectiveDiscount} onOpen={() => openCatalogue()} />

      {saved.length > 0 ? (
        <View style={styles.savedSection}>
          <Text style={styles.savedHeading}>♥ Saved ({saved.length})</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.savedScroll}>
            {saved.map((p) => (
              <ProductCard key={p.id} product={p} promoDiscount={effectiveDiscount} inRoutine={!!p.handle && ownedHandles.has(p.handle)} width={160} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <EssentialsTracker ownedCategories={ownedCategories} onShopCategory={openCatalogue} />

      <ForYouSection picks={picks} hasProfile={hasProfile} promoDiscount={effectiveDiscount} onScanSkin={() => router.push('/(tabs)/skin-ai')} />

      <BestsellersSection products={bestsellers} promoDiscount={effectiveDiscount} ownedHandles={ownedHandles} />

      <CompleteTheSet products={products} ownedCategories={ownedCategories} ownedHandles={ownedHandles} promoDiscount={effectiveDiscount} />

      {gap ? <RoutineGapNudge gap={gap} weather={weather} onShopCategory={openCatalogue} /> : null}

      <RunningLowCard low={low} onAdjust={setOverride} />

      <TrustBanner />

      {/* All products — filter by category pill, full grid listed below */}
      <View style={styles.allHeader}>
        <Text style={styles.allTitle}>All products</Text>
        <Text style={styles.allCount}>{allFiltered.length}</Text>
      </View>
      <CategoryPills active={activeCategory} onSelect={setActiveCategory} />
    </>
  );

  return (
    <View style={styles.root}>
      <View style={{ paddingTop: insets.top }}>
        <PromoBar discount={effectiveDiscount} code={promo?.code ?? null} onPress={() => openCatalogue()} />
      </View>

      <FlatList
        data={allFiltered}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperStyle={styles.gridCol}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={listHeader}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            promoDiscount={effectiveDiscount}
            inRoutine={!!item.handle && ownedHandles.has(item.handle)}
            width={gridCardW}
          />
        )}
        ListEmptyComponent={<Text style={styles.allEmpty}>No products match your search.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: 14, paddingBottom: 100 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.screenH, marginBottom: 8 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.textPrimary },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, marginHorizontal: spacing.screenH, marginBottom: 8, backgroundColor: colors.backgroundAlt, borderRadius: 12, paddingHorizontal: 14 },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.textPrimary },
  savedSection: { marginTop: spacing.sectionGap },
  savedHeading: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary, paddingHorizontal: spacing.screenH, marginBottom: 12 },
  savedScroll: { paddingHorizontal: spacing.screenH, gap: 12 },
  allHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: spacing.screenH, marginTop: spacing.sectionGap },
  allTitle: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary },
  allCount: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  gridCol: { gap: 12, paddingHorizontal: spacing.screenH, marginTop: 12 },
  allEmpty: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, textAlign: 'center', width: '100%', marginTop: 24, paddingHorizontal: spacing.screenH },
});
