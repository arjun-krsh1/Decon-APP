import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { useProfile } from '@/hooks/useProfile';
import { PressableScale, fireHaptic } from '@/components/shared/PressableScale';

const SKIN_TYPES = [
  { label: 'Oily', value: 'oily' }, { label: 'Dry', value: 'dry' },
  { label: 'Combination', value: 'combination' }, { label: 'Normal', value: 'normal' },
  { label: 'Sensitive', value: 'sensitive' },
];
const CONCERNS = [
  { label: 'Acne', value: 'acne' }, { label: 'Pigmentation', value: 'pigmentation' },
  { label: 'Dryness', value: 'dryness' }, { label: 'Aging', value: 'aging' },
  { label: 'Dullness', value: 'dullness' }, { label: 'Pores', value: 'pores' },
  { label: 'Sensitivity', value: 'sensitivity' }, { label: 'Uneven tone', value: 'uneven tone' },
];

export default function EditProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, save } = useProfile();

  const [name, setName] = useState(profile.name ?? '');
  const [skinType, setSkinType] = useState<string | undefined>(profile.skinType);
  const [concerns, setConcerns] = useState<string[]>(profile.concerns ?? []);
  const [avatar, setAvatar] = useState<string | undefined>(profile.avatarUri);

  const pickAvatar = async () => {
    fireHaptic('selection');
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (!res.canceled && res.assets[0]?.uri) setAvatar(res.assets[0].uri);
    } catch { /* ignore */ }
  };

  const toggleConcern = (v: string) => {
    fireHaptic('selection');
    setConcerns((c) => (c.includes(v) ? c.filter((x) => x !== v) : [...c, v]));
  };

  const onSave = async () => {
    fireHaptic('success');
    await save({ name: name.trim(), skinType, concerns, avatarUri: avatar });
    router.back();
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.topBar}>
          <Pressable hitSlop={10} onPress={() => router.back()}>
            <Feather name="chevron-left" size={24} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.title}>Edit Profile</Text>
          <View style={{ width: 24 }} />
        </View>

        <PressableScale haptic="none" scaleTo={0.96} style={styles.avatarWrap} onPress={pickAvatar}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.initial}>{(name.trim().charAt(0) || '?').toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.camera}><Feather name="camera" size={12} color={colors.background} /></View>
        </PressableScale>
        <Text style={styles.changePhoto}>Change photo</Text>

        <View style={styles.field}>
          <TextInput
            style={styles.nameInput}
            placeholder="Your name"
            placeholderTextColor={colors.textMuted}
            value={name}
            maxLength={40}
            onChangeText={setName}
          />
          <Text style={styles.counter}>{name.length}/40</Text>
        </View>

        <Text style={styles.label}>SKIN TYPE</Text>
        <View style={styles.pills}>
          {SKIN_TYPES.map((t) => {
            const on = skinType === t.value;
            return (
              <Pressable key={t.value} style={[styles.pill, on && styles.pillOn]} onPress={() => { fireHaptic('selection'); setSkinType(t.value); }}>
                <Text style={[styles.pillText, on && styles.pillTextOn]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>SKIN CONCERNS</Text>
        <View style={styles.pills}>
          {CONCERNS.map((c) => {
            const on = concerns.includes(c.value);
            return (
              <Pressable key={c.value} style={[styles.pill, on && styles.pillOn]} onPress={() => toggleConcern(c.value)}>
                <Text style={[styles.pillText, on && styles.pillTextOn]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <PressableScale haptic="none" style={styles.save} onPress={onSave}>
          <Text style={styles.saveText}>Save changes</Text>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.screenH, paddingBottom: 40 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 8 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.textPrimary },
  avatarWrap: { alignSelf: 'center', marginTop: 24, width: 80, height: 80 },
  avatar: { width: 80, height: 80, borderRadius: 40 },
  avatarFallback: { backgroundColor: colors.textPrimary, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.bold, fontSize: 30, color: colors.background },
  camera: { position: 'absolute', bottom: -2, right: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.textPrimary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.background },
  changePhoto: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSecondary, textAlign: 'center', marginTop: 8 },
  field: { marginTop: 28 },
  nameInput: { fontFamily: fonts.regular, fontSize: 16, color: colors.textPrimary, borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 8 },
  counter: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, alignSelf: 'flex-end', marginTop: 6 },
  label: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted, letterSpacing: 0.5, marginTop: 28, marginBottom: 12 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { backgroundColor: colors.backgroundAlt, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, borderWidth: 0.5, borderColor: colors.border },
  pillOn: { backgroundColor: colors.textPrimary, borderColor: colors.textPrimary },
  pillText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textPrimary },
  pillTextOn: { color: colors.background },
  footer: { paddingHorizontal: spacing.screenH, paddingTop: 12, borderTopWidth: 0.5, borderTopColor: colors.border },
  save: { height: 56, borderRadius: 12, backgroundColor: colors.textPrimary, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.background },
});
