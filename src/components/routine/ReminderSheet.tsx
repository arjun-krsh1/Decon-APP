import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import BottomSheet, { BottomSheetView, BottomSheetBackdrop } from '@gorhom/bottom-sheet';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import type { ReminderType } from '@/context/RoutinesContext';
import { fireHaptic } from '@/components/shared/PressableScale';

function fmt(time: string | null): string {
  if (!time) return '9:00 AM';
  const [h, m] = time.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

const OPTIONS: { type: ReminderType; label: string; desc: string }[] = [
  { type: 'automatic', label: 'Automatic', desc: "We'll remind you based on UV index and weather" },
  { type: 'custom', label: 'Custom time', desc: 'Pick a specific time each day' },
  { type: 'off', label: 'Off', desc: 'No reminders for this routine' },
];

export function ReminderSheet({
  visible,
  onClose,
  reminderType,
  reminderTime,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  reminderType: ReminderType;
  reminderTime: string | null;
  onSave: (type: ReminderType, time: string | null) => void;
}) {
  const ref = useRef<BottomSheet>(null);
  const [type, setType] = useState<ReminderType>(reminderType);
  const [time, setTime] = useState<string | null>(reminderTime);
  const [showPicker, setShowPicker] = useState(false);

  useEffect(() => {
    if (visible) {
      setType(reminderType);
      setTime(reminderTime);
      ref.current?.snapToIndex(0);
    } else {
      ref.current?.close();
    }
  }, [visible, reminderType, reminderTime]);

  const pickerDate = (() => {
    const d = new Date();
    if (time) {
      const [h, m] = time.split(':').map(Number);
      d.setHours(h, m, 0, 0);
    } else {
      d.setHours(9, 0, 0, 0);
    }
    return d;
  })();

  return (
    <BottomSheet
      ref={ref}
      index={-1}
      snapPoints={['55%']}
      enableDynamicSizing={false}
      onClose={onClose}
      enablePanDownToClose
      backdropComponent={(p) => <BottomSheetBackdrop {...p} appearsOnIndex={0} disappearsOnIndex={-1} />}
      handleIndicatorStyle={styles.handle}
    >
      <BottomSheetView style={styles.body}>
        <Text style={styles.title}>Reminder</Text>

        {OPTIONS.map((o) => {
          const active = type === o.type;
          return (
            <Pressable
              key={o.type}
              style={styles.row}
              onPress={() => {
                fireHaptic('selection');
                setType(o.type);
                if (o.type === 'custom') {
                  if (!time) setTime('09:00');
                  setShowPicker(true);
                }
              }}
            >
              <View style={[styles.radio, active && styles.radioOn]}>
                {active ? <View style={styles.radioDot} /> : null}
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>
                  {o.label}
                  {o.type === 'custom' && type === 'custom' ? `  ·  ${fmt(time)}` : ''}
                </Text>
                <Text style={styles.rowDesc}>{o.desc}</Text>
              </View>
            </Pressable>
          );
        })}

        {type === 'custom' && showPicker ? (
          <DateTimePicker
            value={pickerDate}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            textColor={colors.textPrimary}
            themeVariant="light"
            onChange={(_e, d) => {
              if (Platform.OS !== 'ios') setShowPicker(false);
              if (d) setTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
            }}
          />
        ) : null}

        <Pressable
          style={styles.cta}
          onPress={() => {
            fireHaptic('medium');
            onSave(type, type === 'custom' ? time : null);
            onClose();
          }}
        >
          <Text style={styles.ctaText}>Save</Text>
        </Pressable>
      </BottomSheetView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  handle: { backgroundColor: colors.border, width: 36 },
  body: { paddingHorizontal: spacing.screenH, paddingBottom: 32 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.textPrimary, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 16 },
  radio: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.textMuted,
    alignItems: 'center', justifyContent: 'center', marginTop: 1,
  },
  radioOn: { borderColor: colors.textPrimary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.textPrimary },
  rowText: { flex: 1 },
  rowLabel: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary },
  rowDesc: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 3 },
  cta: {
    height: 56, borderRadius: 12, backgroundColor: colors.textPrimary,
    alignItems: 'center', justifyContent: 'center', marginTop: 20,
  },
  ctaText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.background },
});
