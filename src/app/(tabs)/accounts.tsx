import React, { useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Feather } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { colors, fonts, hairline, spacing } from '@/constants/theme';
import { useOrders } from '@/hooks/useOrders';
import { ProfileCard } from '@/components/accounts/ProfileCard';
import { OrderCard } from '@/components/accounts/OrderCard';
import { SettingsRow } from '@/components/accounts/SettingsRow';
import { NotificationsSheet } from '@/components/accounts/NotificationsSheet';
import { PressableScale } from '@/components/shared/PressableScale';

const PRIVACY = 'https://thedeconstruct.in/policies/privacy-policy';
const TERMS = 'https://thedeconstruct.in/policies/terms-of-service';

export default function AccountsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { orders } = useOrders();
  const [notifOpen, setNotifOpen] = useState(false);

  const openWeb = (url: string, name: string) => router.push({ pathname: '/product-webview', params: { url, name } });

  const logout = () => {
    Alert.alert('Log out?', "You'll need to sign in again to access your data.", [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          try { await supabase.auth.signOut(); } catch { /* ignore */ }
          await AsyncStorage.clear();
          router.replace('/(tabs)');
        },
      },
    ]);
  };

  const deleteAccount = () => {
    const doDelete = async () => {
      try { await supabase.auth.signOut(); } catch { /* ignore */ }
      await AsyncStorage.clear();
      router.replace('/(tabs)');
    };
    if (Platform.OS === 'ios' && Alert.prompt) {
      Alert.prompt(
        'Delete account?',
        'This cannot be undone. Type DELETE to confirm.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: (t?: string) => { if ((t || '').trim().toUpperCase() === 'DELETE') doDelete(); } },
        ],
        'plain-text',
      );
    } else {
      Alert.alert('Delete account?', 'This cannot be undone. All your data will be permanently deleted.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
        <Text style={styles.title}>Account</Text>

        <ProfileCard />

        {/* Progress, streaks & badges now live behind the calendar icon on Home. */}
        <PressableScale
          haptic="selection"
          scaleTo={0.98}
          style={styles.progressLink}
          onPress={() => router.push('/(tabs)/tracker')}
        >
          <View style={styles.progressLeft}>
            <Feather name="calendar" size={18} color={colors.textPrimary} />
            <View>
              <Text style={styles.progressTitle}>Your progress</Text>
              <Text style={styles.progressSub}>Streaks, XP & badges — tap the calendar on Tracker</Text>
            </View>
          </View>
          <Feather name="chevron-right" size={16} color={colors.textMuted} />
        </PressableScale>

        {/* Orders */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Orders</Text>
          {orders.length > 0 ? (
            <PressableScale haptic="selection" onPress={() => router.push('/order-history')}>
              <Text style={styles.seeAll}>See all →</Text>
            </PressableScale>
          ) : null}
        </View>
        {orders.length === 0 ? (
          <View style={styles.noOrders}>
            <Text style={styles.noOrdersTitle}>No orders yet</Text>
            <Text style={styles.noOrdersSub}>Products you buy through the app will appear here</Text>
            <PressableScale haptic="medium" style={styles.shopBtn} onPress={() => router.push('/(tabs)/shelf')}>
              <Text style={styles.shopText}>Shop now →</Text>
            </PressableScale>
          </View>
        ) : (
          orders.slice(0, 2).map((o) => <OrderCard key={o.id} order={o} />)
        )}

        {/* Settings */}
        <Text style={[styles.sectionTitle, styles.settingsTitle]}>Settings</Text>
        <SettingsRow icon="bell" label="Notifications" onPress={() => setNotifOpen(true)} />
        <View style={hairline} />
        <SettingsRow icon="shield" label="Privacy Policy" onPress={() => openWeb(PRIVACY, 'Privacy Policy')} />
        <View style={hairline} />
        <SettingsRow icon="file-text" label="Terms & Conditions" onPress={() => openWeb(TERMS, 'Terms & Conditions')} />
        <View style={hairline} />
        <SettingsRow icon="mail" label="Contact Support" onPress={() => Linking.openURL('mailto:wecare@thedeconstruct.in')} />
        <View style={hairline} />
        <SettingsRow icon="star" label="Rate the App" onPress={() => Linking.openURL(Platform.select({ ios: 'itms-apps://itunes.apple.com/app/id000000000', android: 'market://details?id=com.deconstruct.app', default: 'https://thedeconstruct.in' })!)} />
        <View style={hairline} />
        <SettingsRow icon="info" label="App Version" value="v1.0.0" />

        <Text style={styles.dangerLabel}>ACCOUNT</Text>
        <SettingsRow icon="log-out" label="Log Out" destructive onPress={logout} />
        <View style={hairline} />
        <SettingsRow icon="trash-2" label="Delete Account" destructive onPress={deleteAccount} />
      </ScrollView>

      <NotificationsSheet visible={notifOpen} onClose={() => setNotifOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 100 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.textPrimary, paddingHorizontal: spacing.screenH },
  progressLink: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginHorizontal: spacing.screenH, marginTop: 16, padding: 16,
    backgroundColor: colors.background, borderWidth: 0.5, borderColor: colors.border, borderRadius: 14,
  },
  progressLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  progressTitle: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary },
  progressSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.screenH, marginTop: 28, marginBottom: 12 },
  sectionTitle: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary },
  seeAll: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSecondary },
  noOrders: { alignItems: 'center', paddingVertical: 24, gap: 6, marginHorizontal: spacing.screenH, backgroundColor: colors.backgroundAlt, borderRadius: 14 },
  noOrdersTitle: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary },
  noOrdersSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, textAlign: 'center', paddingHorizontal: 24 },
  shopBtn: { backgroundColor: colors.textPrimary, borderRadius: 999, paddingHorizontal: 20, paddingVertical: 10, marginTop: 6 },
  shopText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.background },
  settingsTitle: { paddingHorizontal: spacing.screenH, marginTop: 28, marginBottom: 8 },
  dangerLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, letterSpacing: 1, paddingHorizontal: spacing.screenH, marginTop: 24, marginBottom: 4 },
});
