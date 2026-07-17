import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DraggableFlatList, { type RenderItemParams } from 'react-native-draggable-flatlist';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, hairline, spacing } from '@/constants/theme';
import {
  useRoutines,
  type Frequency,
  type ReminderType,
  type RoutineProduct,
} from '@/context/RoutinesContext';
import { ProductRow } from '@/components/routine/ProductRow';
import { RegularitySheet } from '@/components/routine/RegularitySheet';
import { ReminderSheet } from '@/components/routine/ReminderSheet';
import { AddProductSheet } from '@/components/routine/AddProductSheet';
import { IconPickerSheet } from '@/components/routine/IconPickerSheet';
import { fireHaptic } from '@/components/shared/PressableScale';

function regularityValue(freq: Frequency, interval: number): string {
  const n = Math.max(1, interval);
  if (freq === 'daily') return n === 1 ? 'Every day' : `Every ${n} days`;
  if (freq === 'weekly') return n === 1 ? 'Every week' : `Every ${n} weeks`;
  return n === 1 ? 'Every month' : `Every ${n} months`;
}

function reminderValue(type: ReminderType, time: string | null): string {
  if (type === 'off') return 'Off';
  if (type === 'custom' && time) {
    const [h, m] = time.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  }
  return 'Automatic';
}

export default function RoutineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getRoutineById, updateRoutine, deleteRoutine } = useRoutines();

  const routine = getRoutineById(id);
  const [editingName, setEditingName] = useState(false);
  const [regOpen, setRegOpen] = useState(false);
  const [remOpen, setRemOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [iconOpen, setIconOpen] = useState(false);

  if (!routine) {
    return (
      <View style={[styles.root, styles.center]}>
        <Text style={styles.missing}>Routine not found</Text>
        <Pressable onPress={() => router.back()}><Text style={styles.link}>Go back</Text></Pressable>
      </View>
    );
  }

  const confirmDelete = () => {
    fireHaptic('medium');
    Alert.alert(
      'Delete routine?',
      `This will remove ${routine.name} from your Home screen too.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => { await deleteRoutine(routine.id); router.back(); },
        },
      ],
    );
  };

  const removeProduct = (pid: string) =>
    updateRoutine(routine.id, { products: routine.products.filter((p) => p.id !== pid) });

  const toggleProduct = (p: RoutineProduct) => {
    const exists = routine.products.some((x) => x.id === p.id);
    updateRoutine(routine.id, {
      products: exists ? routine.products.filter((x) => x.id !== p.id) : [...routine.products, p],
    });
  };

  const renderItem = ({ item, drag, isActive }: RenderItemParams<RoutineProduct>) => (
    <ProductRow product={item} drag={drag} isActive={isActive} onRemove={() => removeProduct(item.id)} />
  );

  const Header = (
    <View>
      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable hitSlop={10} onPress={() => router.back()}>
          <Feather name="chevron-left" size={24} color={colors.textPrimary} />
        </Pressable>
        <Pressable hitSlop={10} onPress={confirmDelete}>
          <Feather name="more-horizontal" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Name + icon */}
      <View style={styles.nameRow}>
        <View style={styles.nameCol}>
          {editingName ? (
            <TextInput
              style={styles.nameInput}
              value={routine.name}
              autoFocus
              maxLength={40}
              onChangeText={(t) => updateRoutine(routine.id, { name: t })}
              onBlur={() => setEditingName(false)}
              returnKeyType="done"
              onSubmitEditing={() => setEditingName(false)}
            />
          ) : (
            <Pressable onPress={() => { fireHaptic('selection'); setEditingName(true); }}>
              <Text style={styles.name}>{routine.name || 'Untitled'}</Text>
            </Pressable>
          )}
          {editingName ? <Text style={styles.counter}>{routine.name.length}/40</Text> : null}
        </View>

        <Pressable
          style={[styles.iconSquare, { backgroundColor: routine.iconColor }]}
          onPress={() => { fireHaptic('selection'); setIconOpen(true); }}
        >
          <Feather name={routine.icon as keyof typeof Feather.glyphMap} size={28} color={colors.textPrimary} />
          <View style={styles.pencil}>
            <Feather name="edit-2" size={11} color={colors.background} />
          </View>
        </Pressable>
      </View>

      {/* Settings */}
      <View style={styles.settings}>
        <Pressable style={styles.settingRow} onPress={() => { fireHaptic('selection'); setRegOpen(true); }}>
          <Text style={styles.settingLabel}>Regularity</Text>
          <View style={styles.settingRight}>
            <Text style={styles.settingValue}>{regularityValue(routine.frequency, routine.interval)}</Text>
            <Feather name="chevron-right" size={16} color={colors.textMuted} />
          </View>
        </Pressable>
        <View style={hairline} />
        <Pressable style={styles.settingRow} onPress={() => { fireHaptic('selection'); setRemOpen(true); }}>
          <Text style={styles.settingLabel}>Reminder</Text>
          <View style={styles.settingRight}>
            <Text style={styles.settingValue}>{reminderValue(routine.reminderType, routine.reminderTime)}</Text>
            <Feather name="chevron-right" size={16} color={colors.textMuted} />
          </View>
        </Pressable>
        <View style={hairline} />
      </View>

      {/* Products header */}
      <View style={styles.productsHeader}>
        <Text style={styles.productsTitle}>Products</Text>
        <Pressable hitSlop={8} onPress={() => { fireHaptic('selection'); setAddOpen(true); }}>
          <Text style={styles.addProduct}>ADD PRODUCT</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      <DraggableFlatList
        data={routine.products}
        keyExtractor={(p) => p.id}
        renderItem={renderItem}
        onDragEnd={({ data }) => updateRoutine(routine.id, { products: data })}
        ListHeaderComponent={Header}
        ListEmptyComponent={
          <View style={styles.emptyProducts}>
            <Text style={styles.emptyTitle}>No products added yet</Text>
            <Text style={styles.emptySub}>Tap ADD PRODUCT to build your routine</Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      />

      <RegularitySheet
        visible={regOpen}
        onClose={() => setRegOpen(false)}
        frequency={routine.frequency}
        interval={routine.interval}
        startDate={routine.startDate}
        onSave={(frequency, interval, startDate) => updateRoutine(routine.id, { frequency, interval, startDate })}
      />
      <ReminderSheet
        visible={remOpen}
        onClose={() => setRemOpen(false)}
        reminderType={routine.reminderType}
        reminderTime={routine.reminderTime}
        onSave={(reminderType, reminderTime) => updateRoutine(routine.id, { reminderType, reminderTime })}
      />
      <AddProductSheet
        visible={addOpen}
        onClose={() => setAddOpen(false)}
        selectedIds={routine.products.map((p) => p.id)}
        onToggle={toggleProduct}
        onAddCustom={() => { setAddOpen(false); router.push(`/add-custom-product?routineId=${routine.id}`); }}
      />
      <IconPickerSheet
        visible={iconOpen}
        onClose={() => setIconOpen(false)}
        icon={routine.icon}
        iconColor={routine.iconColor}
        onSave={(icon, iconColor) => updateRoutine(routine.id, { icon, iconColor })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  missing: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary },
  link: { fontFamily: fonts.regular, fontSize: 14, color: colors.textSecondary },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.screenH, paddingBottom: 8,
  },
  nameRow: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: spacing.screenH, marginTop: 12 },
  nameCol: { flex: 1, paddingRight: 12 },
  name: { fontFamily: fonts.bold, fontSize: 28, color: colors.textPrimary },
  nameInput: { fontFamily: fonts.bold, fontSize: 28, color: colors.textPrimary, padding: 0 },
  counter: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, marginTop: 4 },
  iconSquare: { width: 72, height: 72, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pencil: {
    position: 'absolute', bottom: -4, right: -4, width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.textPrimary, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.background,
  },
  settings: { marginTop: 28, paddingHorizontal: spacing.screenH },
  settingRow: { height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  settingLabel: { fontFamily: fonts.semiBold, fontSize: 17, color: colors.textPrimary },
  settingRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  settingValue: { fontFamily: fonts.regular, fontSize: 15, color: colors.textSecondary },
  productsHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.screenH, marginTop: 24, marginBottom: 8,
  },
  productsTitle: { fontFamily: fonts.semiBold, fontSize: 18, color: colors.textPrimary },
  addProduct: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textPrimary, letterSpacing: 0.3 },
  emptyProducts: { alignItems: 'center', paddingVertical: 40, gap: 6 },
  emptyTitle: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  emptySub: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
});
