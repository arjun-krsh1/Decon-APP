import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomSheet, {
  BottomSheetScrollView,
  BottomSheetBackdrop,
  BottomSheetFooter,
  type BottomSheetFooterProps,
} from '@gorhom/bottom-sheet';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { useDeconstructProducts } from '@/hooks/useDeconstructProducts';
import { useRoutines, todayISO, type Routine, type RoutineProduct } from '@/context/RoutinesContext';
import { fireHaptic } from '@/components/shared/PressableScale';

function genId(): string {
  return 'r' + Date.now().toString(36);
}

const CATEGORY_ICON: Record<string, keyof typeof Feather.glyphMap> = {
  Sunscreen: 'sun', Serums: 'droplet', 'Face Wash': 'wind', Moisturiser: 'cloud',
  Toner: 'feather', 'Lip Care': 'smile', 'Body Care': 'heart', 'Hair Care': 'zap',
};

export function CreateRoutineSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const ref = useRef<BottomSheet>(null);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { byCategory, loading } = useDeconstructProducts();
  const { addRoutine } = useRoutines();

  const [view, setView] = useState<'categories' | 'products'>('categories');
  const [cat, setCat] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (visible) {
      setView('categories');
      setCat(null);
      setPicked(new Set());
      ref.current?.snapToIndex(0);
    } else {
      ref.current?.close();
    }
  }, [visible]);

  const cardW = (width - spacing.screenH * 2 - 12) / 2;
  const categories = useMemo(
    () => Object.entries(byCategory).filter(([, items]) => items.length > 0),
    [byCategory],
  );
  const catProducts = cat ? byCategory[cat] ?? [] : [];

  const createRoutine = useCallback(
    async (products: RoutineProduct[], name: string, icon: keyof typeof Feather.glyphMap) => {
      const routine: Routine = {
        id: genId(),
        name,
        icon,
        iconColor: '#F5F5F5',
        frequency: 'daily',
        interval: 1,
        startDate: todayISO(),
        reminderType: 'automatic',
        reminderTime: null,
        products,
        createdAt: new Date().toISOString(),
      };
      await addRoutine(routine);
      onClose();
      router.push(`/routine-detail/${routine.id}`);
    },
    [addRoutine, onClose, router],
  );

  // Persistent footer — always visible; switches with the view.
  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props} bottomInset={0}>
        {/* Pad above the tab bar — this sheet opens on a tab screen with the nav bar overlay. */}
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.navHeight + 12 }]}>
          {view === 'categories' ? (
            <Pressable
              style={styles.cta}
              onPress={() => { fireHaptic('medium'); createRoutine([], 'My routine', 'sun'); }}
            >
              <Text style={styles.ctaText}>Create my own routine</Text>
            </Pressable>
          ) : (
            <Pressable
              disabled={picked.size === 0}
              style={[styles.cta, picked.size === 0 && styles.ctaDisabled]}
              onPress={() => {
                fireHaptic('success');
                const products: RoutineProduct[] = catProducts
                  .filter((p) => picked.has(p.id))
                  .map((p) => ({
                    id: p.id, name: p.name, category: p.category, image: p.image,
                    isDeconstruct: true, isSunscreen: p.isSunscreen, handle: p.handle,
                  }));
                createRoutine(products, `${cat} routine`, cat ? CATEGORY_ICON[cat] ?? 'sun' : 'sun');
              }}
            >
              <Text style={styles.ctaText}>
                Add {picked.size} product{picked.size === 1 ? '' : 's'} to routine
              </Text>
            </Pressable>
          )}
        </View>
      </BottomSheetFooter>
    ),
    [view, picked, cat, catProducts, createRoutine, insets.bottom],
  );

  return (
    <BottomSheet
      ref={ref}
      index={-1}
      snapPoints={['85%']}
      enableDynamicSizing={false}
      onClose={onClose}
      enablePanDownToClose
      backdropComponent={(p) => <BottomSheetBackdrop {...p} appearsOnIndex={0} disappearsOnIndex={-1} />}
      handleIndicatorStyle={styles.handle}
      footerComponent={renderFooter}
    >
      {view === 'categories' ? (
        loading ? (
          <View style={styles.center}><ActivityIndicator color={colors.textMuted} /></View>
        ) : (
          <BottomSheetScrollView contentContainerStyle={styles.scroll}>
            <Text style={styles.title}>Create Routine</Text>
            <Text style={styles.subtitle}>Select a category to get started</Text>
            <View style={styles.grid}>
              {categories.map(([name, items]) => (
                <Pressable
                  key={name}
                  style={[styles.catCard, { width: cardW }]}
                  onPress={() => { fireHaptic('selection'); setCat(name); setPicked(new Set()); setView('products'); }}
                >
                  {items[0]?.image ? (
                    <Image source={{ uri: items[0].image }} style={styles.catImg} resizeMode="contain" />
                  ) : (
                    <View style={[styles.catImg, styles.catImgFallback]}>
                      <Feather name={CATEGORY_ICON[name] ?? 'package'} size={20} color={colors.textMuted} />
                    </View>
                  )}
                  <Text style={styles.catName}>{name}</Text>
                  <Text style={styles.catCount}>{items.length} products</Text>
                </Pressable>
              ))}
            </View>
          </BottomSheetScrollView>
        )
      ) : (
        <BottomSheetScrollView contentContainerStyle={styles.scroll}>
          <Pressable
            hitSlop={8}
            onPress={() => { fireHaptic('selection'); setView('categories'); }}
            style={styles.backBtn}
          >
            <Feather name="chevron-left" size={22} color={colors.textPrimary} />
            <Text style={styles.backText}>Create Routine</Text>
          </Pressable>
          <Text style={styles.title}>{cat}</Text>

          {catProducts.map((p) => {
            const on = picked.has(p.id);
            return (
              <Pressable
                key={p.id}
                style={styles.prodRow}
                onPress={() => {
                  fireHaptic(on ? 'light' : 'success');
                  setPicked((prev) => {
                    const next = new Set(prev);
                    if (next.has(p.id)) next.delete(p.id); else next.add(p.id);
                    return next;
                  });
                }}
              >
                <Image source={{ uri: p.image }} style={styles.prodImg} />
                <View style={styles.prodMid}>
                  <Text style={styles.prodName} numberOfLines={2}>{p.name}</Text>
                  <Text style={styles.cat}>{p.category}</Text>
                </View>
                <View style={[styles.check, on && styles.checkOn]}>
                  {on ? <Feather name="check" size={14} color={colors.background} /> : null}
                </View>
              </Pressable>
            );
          })}
        </BottomSheetScrollView>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  handle: { backgroundColor: colors.border, width: 36 },
  center: { flex: 1, paddingVertical: 80, alignItems: 'center' },
  scroll: { paddingHorizontal: spacing.screenH, paddingBottom: 200 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.textPrimary, marginTop: 4 },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, marginTop: 4, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  catCard: {
    height: 116, backgroundColor: colors.backgroundAlt, borderRadius: 12, borderWidth: 0.5,
    borderColor: colors.border, padding: 14, justifyContent: 'space-between',
  },
  catImg: { width: 44, height: 44, borderRadius: 6 },
  catImgFallback: { backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  catName: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textPrimary },
  catCount: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 6 },
  backText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textSecondary },
  prodRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  prodImg: { width: 56, height: 56, borderRadius: 8, backgroundColor: colors.backgroundAlt },
  prodMid: { flex: 1 },
  prodName: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textPrimary },
  cat: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 2 },
  check: {
    width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.textPrimary,
    alignItems: 'center', justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.textPrimary },
  footer: { marginHorizontal: spacing.screenH, paddingTop: 10 },
  cta: { height: 56, borderRadius: 12, backgroundColor: colors.textPrimary, alignItems: 'center', justifyContent: 'center' },
  ctaDisabled: { backgroundColor: colors.textMuted },
  ctaText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.background },
});
