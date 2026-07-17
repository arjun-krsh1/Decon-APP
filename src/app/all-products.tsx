import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { useDeconstructProducts } from '@/hooks/useDeconstructProducts';
import { usePromoCode, SITEWIDE_DISCOUNT } from '@/hooks/usePromoCode';
import { useRoutines } from '@/context/RoutinesContext';
import { ProductCard } from '@/components/shelf/ProductCard';
import { PressableScale } from '@/components/shared/PressableScale';

const SIDEBAR = ['All', 'Serums', 'Sunscreen', 'Face Wash', 'Moisturiser', 'Toner', 'Lip', 'Body', 'Hair'];

function matchesCategory(productCategory: string, pill: string): boolean {
  if (pill === 'All') return true;
  return productCategory === pill || productCategory.startsWith(pill);
}

export default function AllProductsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { category: initialCat } = useLocalSearchParams<{ category?: string }>();
  const { products } = useDeconstructProducts();
  const { promo } = usePromoCode();
  const { routines } = useRoutines();

  const [active, setActive] = useState(initialCat && SIDEBAR.includes(initialCat) ? initialCat : 'All');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const discount = promo?.discount ?? SITEWIDE_DISCOUNT;
  const SIDEBAR_W = 96;
  const cardW = (width - SIDEBAR_W - 12 * 2 - 10) / 2;

  const ownedHandles = useMemo(() => {
    const s = new Set<string>();
    routines.forEach((r) => r.products.forEach((p) => p.handle && s.add(p.handle)));
    return s;
  }, [routines]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => matchesCategory(p.category, active) && (!q || p.name.toLowerCase().includes(q)));
  }, [products, active, query]);

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable hitSlop={10} onPress={() => router.back()}>
          <Feather name="chevron-left" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>All Products</Text>
        <PressableScale haptic="selection" hitSlop={10} onPress={() => setSearchOpen((s) => !s)}>
          <Feather name={searchOpen ? 'x' : 'search'} size={22} color={colors.textPrimary} />
        </PressableScale>
      </View>

      {searchOpen ? (
        <View style={styles.search}>
          <Feather name="search" size={16} color={colors.textMuted} />
          <TextInput
            autoFocus
            style={styles.searchInput}
            placeholder="Search products"
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
          />
        </View>
      ) : null}

      <View style={styles.body}>
        {/* Category sidebar */}
        <View style={[styles.sidebar, { width: SIDEBAR_W }]}>
          {SIDEBAR.map((c) => {
            const on = active === c;
            return (
              <PressableScale
                key={c}
                haptic="selection"
                scaleTo={0.97}
                style={[styles.sideItem, on && styles.sideItemOn]}
                onPress={() => setActive(c)}
              >
                {on ? <View style={styles.sideAccent} /> : null}
                <Text style={[styles.sideText, on && styles.sideTextOn]}>{c}</Text>
              </PressableScale>
            );
          })}
        </View>

        {/* Product grid */}
        <FlatList
          data={filtered}
          key={active}
          keyExtractor={(p) => p.id}
          numColumns={2}
          columnWrapperStyle={styles.col}
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              promoDiscount={discount}
              inRoutine={!!item.handle && ownedHandles.has(item.handle)}
              width={cardW}
            />
          )}
          ListEmptyComponent={<Text style={styles.empty}>No products in this category yet</Text>}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.screenH, paddingBottom: 8 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.textPrimary },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 46,
    marginHorizontal: spacing.screenH, marginBottom: 8,
    backgroundColor: colors.backgroundAlt, borderRadius: 12, paddingHorizontal: 14,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.textPrimary },
  body: { flex: 1, flexDirection: 'row' },
  sidebar: { backgroundColor: colors.backgroundAlt, paddingTop: 8 },
  sideItem: { paddingVertical: 14, paddingHorizontal: 12, justifyContent: 'center' },
  sideItemOn: { backgroundColor: colors.background },
  sideAccent: { position: 'absolute', left: 0, top: 10, bottom: 10, width: 3, backgroundColor: colors.textPrimary, borderTopRightRadius: 2, borderBottomRightRadius: 2 },
  sideText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSecondary },
  sideTextOn: { fontFamily: fonts.semiBold, color: colors.textPrimary },
  grid: { padding: 12, paddingBottom: 40 },
  col: { gap: 10, marginBottom: 10 },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, textAlign: 'center', marginTop: 40, width: '100%' },
});
