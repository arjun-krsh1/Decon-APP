import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomSheet, { BottomSheetView, BottomSheetBackdrop } from '@gorhom/bottom-sheet';
import { colors, fonts, spacing } from '@/constants/theme';
import { fireHaptic } from '@/components/shared/PressableScale';

const KEY = 'notification_preferences';
type Prefs = {
  routineReminders: boolean;
  sunscreen: boolean;
  sunscreenHours: number;
  uvAlerts: boolean;
  restock: boolean;
  weeklyReport: boolean;
};
const DEFAULTS: Prefs = {
  routineReminders: true, sunscreen: true, sunscreenHours: 3, uvAlerts: true, restock: true, weeklyReport: true,
};

const TOGGLES: { key: keyof Prefs; label: string; desc: string }[] = [
  { key: 'routineReminders', label: 'Routine reminders', desc: "Get reminded when it's time for your routine" },
  { key: 'sunscreen', label: 'Sunscreen reapplication', desc: 'Remind me to reapply SPF' },
  { key: 'uvAlerts', label: 'UV alerts', desc: 'Alert me when UV index rises above 6' },
  { key: 'restock', label: 'Restock nudges', desc: 'Tell me when a product is running low' },
  { key: 'weeklyReport', label: 'Weekly skin report', desc: "Sunday summary of your week's consistency" },
];

export function NotificationsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const ref = useRef<BottomSheet>(null);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);

  useEffect(() => {
    if (visible) {
      AsyncStorage.getItem(KEY).then((raw) => { if (raw) setPrefs({ ...DEFAULTS, ...JSON.parse(raw) }); });
      ref.current?.snapToIndex(0);
    } else {
      ref.current?.close();
    }
  }, [visible]);

  const update = (patch: Partial<Prefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    fireHaptic('selection');
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  };

  return (
    <BottomSheet
      ref={ref}
      index={-1}
      snapPoints={['70%']}
      enableDynamicSizing={false}
      onClose={onClose}
      enablePanDownToClose
      backdropComponent={(p) => <BottomSheetBackdrop {...p} appearsOnIndex={0} disappearsOnIndex={-1} />}
      handleIndicatorStyle={styles.handle}
    >
      <BottomSheetView style={styles.body}>
        <Text style={styles.title}>Notifications</Text>
        {TOGGLES.map((t) => (
          <View key={t.key} style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.label}>{t.label}</Text>
              <Text style={styles.desc}>{t.desc}</Text>
              {t.key === 'sunscreen' && prefs.sunscreen ? (
                <View style={styles.hoursRow}>
                  {[2, 3, 4].map((h) => (
                    <Pressable
                      key={h}
                      style={[styles.hourPill, prefs.sunscreenHours === h && styles.hourPillOn]}
                      onPress={() => update({ sunscreenHours: h })}
                    >
                      <Text style={[styles.hourText, prefs.sunscreenHours === h && styles.hourTextOn]}>{h}hr</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
            <Switch
              value={prefs[t.key] as boolean}
              onValueChange={(v) => update({ [t.key]: v } as Partial<Prefs>)}
              trackColor={{ true: colors.textPrimary, false: '#E8E8E8' }}
              thumbColor="#FFFFFF"
            />
          </View>
        ))}
      </BottomSheetView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  handle: { backgroundColor: colors.border, width: 36 },
  body: { paddingHorizontal: spacing.screenH, paddingBottom: 32 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.textPrimary, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: colors.border },
  rowText: { flex: 1 },
  label: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary },
  desc: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  hoursRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  hourPill: { backgroundColor: colors.backgroundAlt, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 0.5, borderColor: colors.border },
  hourPillOn: { backgroundColor: colors.textPrimary, borderColor: colors.textPrimary },
  hourText: { fontFamily: fonts.regular, fontSize: 12, color: colors.textPrimary },
  hourTextOn: { color: colors.background },
});
