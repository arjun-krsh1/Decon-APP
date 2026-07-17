import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomSheet, {
  BottomSheetScrollView,
  BottomSheetTextInput,
  BottomSheetBackdrop,
  BottomSheetFooter,
  type BottomSheetFooterProps,
} from '@gorhom/bottom-sheet';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { useDeconstructProducts } from '@/hooks/useDeconstructProducts';
import { useRoutines, type RoutineProduct } from '@/context/RoutinesContext';
import { fireHaptic } from '@/components/shared/PressableScale';

export function AddProductSheet({
  visible,
  onClose,
  selectedIds,
  onToggle,
  onAddCustom,
}: {
  visible: boolean;
  onClose: () => void;
  selectedIds: string[];
  onToggle: (p: RoutineProduct) => void;
  onAddCustom: () => void;
}) {
  const ref = useRef<BottomSheet>(null);
  const insets = useSafeAreaInsets();
  const { products, loading, error, refetch } = useDeconstructProducts();
  const { customProducts } = useRoutines();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (visible) {
      setQuery('');
      ref.current?.snapToIndex(0);
    } else {
      ref.current?.close();
    }
  }, [visible]);

  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);

  const grouped = useMemo(() => {
    const all: RoutineProduct[] = [
      ...products.map((p) => ({
        id: p.id, name: p.name, category: p.category, image: p.image,
        isDeconstruct: true, isSunscreen: p.isSunscreen, handle: p.handle,
      })),
      ...customProducts,
    ];
    const q = query.trim().toLowerCase();
    const filtered = q ? all.filter((p) => p.name.toLowerCase().includes(q)) : all;
    const byCat: Record<string, RoutineProduct[]> = {};
    for (const p of filtered) (byCat[p.category || 'Other'] ??= []).push(p);
    return Object.entries(byCat);
  }, [products, customProducts, query]);

  // Persistent footer — always visible while the list scrolls.
  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props} bottomInset={0}>
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <Pressable style={styles.addNew} onPress={() => { fireHaptic('selection'); onAddCustom(); }}>
            <Feather name="plus" size={20} color={colors.textPrimary} />
            <Text style={styles.addNewText}>Add new product</Text>
          </Pressable>
          <Pressable style={styles.done} onPress={() => { fireHaptic('medium'); onClose(); }}>
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </View>
      </BottomSheetFooter>
    ),
    [insets.bottom, onAddCustom, onClose],
  );

  return (
    <BottomSheet
      ref={ref}
      index={-1}
      snapPoints={['90%']}
      enableDynamicSizing={false}
      onClose={onClose}
      enablePanDownToClose
      backdropComponent={(p) => <BottomSheetBackdrop {...p} appearsOnIndex={0} disappearsOnIndex={-1} />}
      handleIndicatorStyle={styles.handle}
      footerComponent={renderFooter}
    >
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.textMuted} /></View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.muted}>Couldn&apos;t load products</Text>
          <Pressable style={styles.retry} onPress={() => refetch()}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <BottomSheetScrollView stickyHeaderIndices={[0]} contentContainerStyle={styles.list}>
          {/* Sticky header — search pinned to top */}
          <View style={styles.header}>
            <Text style={styles.title}>Add Product</Text>
            <View style={styles.search}>
              <Feather name="search" size={16} color={colors.textMuted} />
              <BottomSheetTextInput
                style={styles.searchInput}
                placeholder="Search products"
                placeholderTextColor={colors.textMuted}
                value={query}
                onChangeText={setQuery}
              />
            </View>
          </View>

          {grouped.map(([cat, items]) => (
            <View key={cat}>
              <Text style={styles.section}>{cat.toUpperCase()}</Text>
              {items.map((p) => {
                const added = selected.has(p.id);
                return (
                  <View key={p.id} style={styles.row}>
                    {p.image ? (
                      <Image source={{ uri: p.image }} style={styles.thumb} />
                    ) : (
                      <View style={[styles.thumb, styles.thumbFallback]}>
                        <Feather name="package" size={18} color={colors.textMuted} />
                      </View>
                    )}
                    <View style={styles.rowMid}>
                      <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
                      <Text style={styles.cat}>{p.category}</Text>
                    </View>
                    <Pressable
                      hitSlop={8}
                      onPress={() => { fireHaptic(added ? 'light' : 'success'); onToggle(p); }}
                    >
                      <Feather
                        name={added ? 'check-circle' : 'plus-circle'}
                        size={26}
                        color={added ? colors.accentGreen : colors.textPrimary}
                      />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ))}
        </BottomSheetScrollView>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  handle: { backgroundColor: colors.border, width: 36 },
  center: { flex: 1, paddingVertical: 80, alignItems: 'center', gap: 12 },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  retry: { backgroundColor: colors.textPrimary, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 8 },
  retryText: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.background },
  // No horizontal padding here so the sticky header spans full width.
  list: { paddingBottom: 190 },
  header: {
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screenH,
    paddingTop: 4,
    paddingBottom: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.textPrimary, marginBottom: 12 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.backgroundAlt, borderRadius: 12, height: 48, paddingHorizontal: 14,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.textPrimary },
  section: {
    fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted, letterSpacing: 0.5,
    backgroundColor: colors.background, paddingVertical: 10, marginTop: 8, paddingHorizontal: spacing.screenH,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: spacing.screenH },
  thumb: { width: 52, height: 52, borderRadius: 8, backgroundColor: colors.backgroundAlt },
  thumbFallback: { alignItems: 'center', justifyContent: 'center' },
  rowMid: { flex: 1 },
  name: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textPrimary },
  cat: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 2 },
  footer: {
    marginHorizontal: spacing.screenH, paddingTop: 10, gap: 10,
  },
  addNew: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: colors.backgroundAlt, borderRadius: 12, height: 50,
    borderWidth: 0.5, borderColor: colors.border,
  },
  addNewText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textPrimary },
  done: {
    height: 54, borderRadius: 12, backgroundColor: colors.textPrimary,
    alignItems: 'center', justifyContent: 'center',
  },
  doneText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.background },
});
