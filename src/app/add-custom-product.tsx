import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { useRoutines, type RoutineProduct } from '@/context/RoutinesContext';
import { fireHaptic } from '@/components/shared/PressableScale';

const TYPES = ['Serum', 'Sunscreen', 'Moisturiser', 'Face Wash', 'Toner', 'Lip', 'Body', 'Hair', 'Other'];

export default function AddCustomProductScreen() {
  const { routineId } = useLocalSearchParams<{ routineId?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { addCustomProduct, getRoutineById, updateRoutine } = useRoutines();

  const [name, setName] = useState('');
  const [type, setType] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  const pickPhoto = async () => {
    fireHaptic('selection');
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!res.canceled && res.assets[0]?.uri) setPhoto(res.assets[0].uri);
    } catch {
      // ignore
    }
  };

  const canSave = name.trim().length > 0;

  const save = async () => {
    if (!canSave) return;
    fireHaptic('success');
    const product: RoutineProduct = {
      id: 'custom-' + Date.now().toString(36),
      name: name.trim(),
      category: type ?? 'Other',
      image: photo ?? '',
      isDeconstruct: false,
      isSunscreen: type === 'Sunscreen',
    };
    await addCustomProduct(product);
    if (routineId) {
      const r = getRoutineById(routineId);
      if (r) await updateRoutine(routineId, { products: [...r.products, product] });
    }
    router.back();
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.topBar}>
          <Pressable hitSlop={10} onPress={() => router.back()}>
            <Feather name="chevron-left" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.headerRow}>
          <Text style={styles.title}>New Product</Text>
          <Pressable style={styles.photo} onPress={pickPhoto}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.photoImg} />
            ) : (
              <Feather name="image" size={24} color={colors.textMuted} />
            )}
            <View style={styles.pencil}>
              <Feather name="edit-2" size={11} color={colors.background} />
            </View>
          </Pressable>
        </View>

        {/* Name */}
        <View style={styles.field}>
          <TextInput
            style={styles.nameInput}
            placeholder="Product name*"
            placeholderTextColor={colors.textMuted}
            value={name}
            maxLength={40}
            onChangeText={setName}
          />
          <Text style={styles.counter}>{name.length}/40</Text>
        </View>

        {/* Type pills */}
        <Text style={styles.sectionLabel}>Product type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
          {TYPES.map((t) => {
            const on = type === t;
            return (
              <Pressable
                key={t}
                style={[styles.pill, on && styles.pillOn]}
                onPress={() => { fireHaptic('selection'); setType(t); }}
              >
                <Text style={[styles.pillText, on && styles.pillTextOn]}>{t}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          disabled={!canSave}
          style={[styles.save, !canSave && styles.saveDisabled]}
          onPress={save}
        >
          <Text style={styles.saveText}>Save Product</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.screenH, paddingBottom: 40 },
  topBar: { paddingBottom: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginTop: 8 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.textPrimary, flex: 1 },
  photo: {
    width: 80, height: 80, borderRadius: 12, backgroundColor: colors.backgroundAlt,
    alignItems: 'center', justifyContent: 'center',
  },
  photoImg: { width: 80, height: 80, borderRadius: 12 },
  pencil: {
    position: 'absolute', bottom: -4, right: -4, width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.textPrimary, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.background,
  },
  field: { marginTop: 32 },
  nameInput: {
    fontFamily: fonts.regular, fontSize: 16, color: colors.textPrimary,
    borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 8,
  },
  counter: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, marginTop: 6, alignSelf: 'flex-end' },
  sectionLabel: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textPrimary, marginTop: 28, marginBottom: 12 },
  pills: { gap: 8, paddingRight: 20 },
  pill: { backgroundColor: colors.backgroundAlt, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, borderWidth: 0.5, borderColor: colors.border },
  pillOn: { backgroundColor: colors.textPrimary, borderColor: colors.textPrimary },
  pillText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textPrimary },
  pillTextOn: { color: colors.background },
  footer: { paddingHorizontal: spacing.screenH, paddingTop: 12, borderTopWidth: 0.5, borderTopColor: colors.border },
  save: { height: 56, borderRadius: 12, backgroundColor: colors.textPrimary, alignItems: 'center', justifyContent: 'center' },
  saveDisabled: { backgroundColor: colors.textMuted },
  saveText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.background },
});
