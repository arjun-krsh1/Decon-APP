import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { useGamification, type Badge } from '@/hooks/useGamification';
import { PressableScale, fireHaptic } from '@/components/shared/PressableScale';

function BadgeCard({ badge }: { badge: Badge }) {
  const onPress = () => {
    fireHaptic('selection');
    Alert.alert(
      `${badge.icon}  ${badge.label}`,
      badge.earned ? `Earned! ${badge.desc}` : `Locked — ${badge.desc}`,
    );
  };
  return (
    <PressableScale haptic="none" scaleTo={0.95} style={[styles.card, badge.earned ? styles.earned : styles.locked]} onPress={onPress}>
      <Text style={[styles.icon, !badge.earned && styles.iconLocked]}>{badge.icon}</Text>
      {!badge.earned ? (
        <View style={styles.lockBadge}><Feather name="lock" size={10} color="#CCCCCC" /></View>
      ) : null}
      <Text style={[styles.label, badge.earned ? styles.labelEarned : styles.labelLocked]} numberOfLines={2}>
        {badge.label}
      </Text>
    </PressableScale>
  );
}

export function BadgesGrid({ earnedOnly = false }: { earnedOnly?: boolean }) {
  const { badges, earnedBadges } = useGamification();
  const list = earnedOnly ? earnedBadges : badges;

  if (earnedOnly && list.length === 0) {
    return <Text style={styles.empty}>Complete routines to earn badges</Text>;
  }

  return (
    <View>
      {!earnedOnly ? <Text style={styles.heading}>Badges</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {list.map((b) => <BadgeCard key={b.id} badge={b} />)}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary, paddingHorizontal: spacing.screenH, marginTop: 24, marginBottom: 12 },
  scroll: { paddingHorizontal: spacing.screenH, gap: 12 },
  card: { width: 84, height: 104, borderRadius: 14, alignItems: 'center', paddingTop: 16, paddingHorizontal: 6 },
  earned: { backgroundColor: colors.textPrimary },
  locked: { backgroundColor: colors.backgroundAlt, borderWidth: 0.5, borderColor: colors.border },
  icon: { fontSize: 28 },
  iconLocked: { opacity: 0.35 },
  lockBadge: { position: 'absolute', top: 8, right: 8 },
  label: { fontFamily: fonts.semiBold, fontSize: 10, textAlign: 'center', marginTop: 10 },
  labelEarned: { color: '#FFFFFF' },
  labelLocked: { color: '#CCCCCC' },
  empty: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, paddingHorizontal: spacing.screenH, marginTop: 8 },
});
