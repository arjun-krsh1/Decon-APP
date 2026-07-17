import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { useProfile } from '@/hooks/useProfile';
import { PressableScale, fireHaptic } from '@/components/shared/PressableScale';

export function ProfileCard() {
  const router = useRouter();
  const { profile, save } = useProfile();
  const name = profile.name?.trim() || 'there';
  const initial = name.charAt(0).toUpperCase();

  const pickAvatar = async () => {
    fireHaptic('selection');
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (!res.canceled && res.assets[0]?.uri) save({ avatarUri: res.assets[0].uri });
    } catch {
      // ignore
    }
  };

  return (
    <Animated.View entering={FadeInDown.duration(400)} style={styles.card}>
      <PressableScale haptic="none" scaleTo={0.97} onPress={pickAvatar} style={styles.avatarWrap}>
        {profile.avatarUri ? (
          <Image source={{ uri: profile.avatarUri }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Text style={styles.initial}>{initial}</Text>
          </View>
        )}
        <View style={styles.camera}>
          <Feather name="camera" size={10} color={colors.textPrimary} />
        </View>
      </PressableScale>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{name === 'there' ? 'Your profile' : name}</Text>
        {profile.skinType ? (
          <View style={styles.typePill}>
            <Text style={styles.typeText}>{profile.skinType} skin</Text>
          </View>
        ) : (
          <Text style={styles.prompt}>Add your skin type →</Text>
        )}
        {profile.concerns && profile.concerns.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.concernsRow}>
            {profile.concerns.map((c) => (
              <View key={c} style={styles.concernPill}>
                <Text style={styles.concernText}>{c}</Text>
              </View>
            ))}
          </ScrollView>
        ) : null}
      </View>

      <PressableScale haptic="selection" style={styles.edit} onPress={() => router.push('/edit-profile')}>
        <Feather name="edit-2" size={13} color="rgba(255,255,255,0.7)" />
        <Text style={styles.editText}>Edit</Text>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', marginHorizontal: spacing.screenH, marginTop: 16,
    backgroundColor: colors.textPrimary, borderRadius: 16, padding: 20, gap: 16,
  },
  avatarWrap: { width: 72, height: 72 },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  avatarFallback: { backgroundColor: '#333333', alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.bold, fontSize: 28, color: '#FFFFFF' },
  camera: {
    position: 'absolute', bottom: -2, right: -2, width: 22, height: 22, borderRadius: 11,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
  },
  info: { flex: 1, justifyContent: 'center' },
  name: { fontFamily: fonts.bold, fontSize: 20, color: '#FFFFFF' },
  typePill: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginTop: 8 },
  typeText: { fontFamily: fonts.regular, fontSize: 12, color: '#FFFFFF' },
  prompt: { fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 8 },
  concernsRow: { marginTop: 8 },
  concernPill: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginRight: 6 },
  concernText: { fontFamily: fonts.regular, fontSize: 11, color: 'rgba(255,255,255,0.8)' },
  edit: { position: 'absolute', top: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 4 },
  editText: { fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.7)' },
});
