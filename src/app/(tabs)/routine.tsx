import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { colors, fonts, spacing } from '@/constants/theme';
import { useRoutines } from '@/context/RoutinesContext';
import { RoutineCard } from '@/components/routine/RoutineCard';
import { CreateRoutineSheet } from '@/components/routine/CreateRoutineSheet';
import { PressableScale } from '@/components/shared/PressableScale';

export default function RoutineScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { routines, loading } = useRoutines();
  const [query, setQuery] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? routines.filter((r) => r.name.toLowerCase().includes(q)) : routines;
  }, [routines, query]);

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Routines</Text>

        <View style={styles.search}>
          <Feather name="search" size={16} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search routines"
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
          />
        </View>

        <View style={styles.list}>
          {!loading && filtered.length === 0 ? (
            <View style={styles.empty}>
              <Feather name="inbox" size={40} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>{query ? 'No matches' : 'No routines yet'}</Text>
              <Text style={styles.emptySub}>
                {query ? 'Try a different search' : 'Tap Create Routine to get started'}
              </Text>
            </View>
          ) : (
            filtered.map((r, i) => (
              <RoutineCard
                key={r.id}
                routine={r}
                index={i}
                onPress={() => router.push(`/routine-detail/${r.id}`)}
              />
            ))
          )}
        </View>
      </ScrollView>

      <Animated.View
        entering={FadeInDown.duration(300)}
        style={[styles.pillWrap, { bottom: insets.bottom + 88 }]}
        pointerEvents="box-none"
      >
        <PressableScale haptic="medium" style={styles.pill} onPress={() => setSheetOpen(true)}>
          <Feather name="plus" size={18} color={colors.background} />
          <Text style={styles.pillText}>Create Routine</Text>
        </PressableScale>
      </Animated.View>

      <CreateRoutineSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.screenH, paddingBottom: 160 },
  title: { fontFamily: fonts.bold, fontSize: 30, color: colors.textPrimary, letterSpacing: -0.5 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 52,
    backgroundColor: colors.backgroundAlt, borderRadius: 14, paddingHorizontal: 14, marginTop: 14, marginBottom: 8,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.textPrimary },
  list: { paddingTop: 8 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80, gap: 8 },
  emptyTitle: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary, marginTop: 6 },
  emptySub: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  pillWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.textPrimary, borderRadius: 999, paddingHorizontal: 28, paddingVertical: 14,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  pillText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.background },
});
