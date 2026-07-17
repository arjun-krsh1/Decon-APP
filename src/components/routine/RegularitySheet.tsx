import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import BottomSheet, { BottomSheetView, BottomSheetBackdrop } from '@gorhom/bottom-sheet';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import type { Frequency } from '@/context/RoutinesContext';
import { todayISO } from '@/context/RoutinesContext';
import { fireHaptic } from '@/components/shared/PressableScale';

const FREQS: Frequency[] = ['daily', 'weekly', 'monthly'];
const FREQ_LABEL: Record<Frequency, string> = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };
const UNIT: Record<Frequency, string> = { daily: 'day', weekly: 'week', monthly: 'month' };
const INTERVALS: Record<Frequency, number[]> = { daily: [1, 2, 3], weekly: [1, 2], monthly: [1, 2, 3] };

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function RegularitySheet({
  visible,
  onClose,
  frequency,
  interval,
  startDate,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  frequency: Frequency;
  interval: number;
  startDate: string;
  onSave: (frequency: Frequency, interval: number, startDate: string) => void;
}) {
  const ref = useRef<BottomSheet>(null);
  const [freq, setFreq] = useState<Frequency>(frequency);
  const [iv, setIv] = useState(interval);
  const [date, setDate] = useState(startDate || todayISO());
  const [open, setOpen] = useState<'freq' | 'interval' | null>(null);
  const [showDate, setShowDate] = useState(false);

  useEffect(() => {
    if (visible) {
      setFreq(frequency);
      setIv(interval);
      setDate(startDate || todayISO());
      setOpen(null);
      ref.current?.snapToIndex(0);
    } else {
      ref.current?.close();
    }
  }, [visible, frequency, interval, startDate]);

  const intervalLabel = `${iv} ${UNIT[freq]}${iv > 1 ? 's' : ''}`;

  return (
    <BottomSheet
      ref={ref}
      index={-1}
      snapPoints={['52%']}
      enableDynamicSizing={false}
      onClose={onClose}
      enablePanDownToClose
      backdropComponent={(p) => <BottomSheetBackdrop {...p} appearsOnIndex={0} disappearsOnIndex={-1} />}
      handleIndicatorStyle={styles.handle}
    >
      <BottomSheetView style={styles.body}>
        <Text style={styles.title}>Regularity</Text>

        {/* Row 1 — frequency */}
        <View style={styles.line}>
          <Text style={styles.sentence}>I want to repeat this</Text>
          <Pressable style={styles.pill} onPress={() => { fireHaptic('selection'); setOpen(open === 'freq' ? null : 'freq'); }}>
            <Text style={styles.pillText}>{FREQ_LABEL[freq]}</Text>
            <Feather name="chevron-down" size={14} color={colors.textPrimary} />
          </Pressable>
        </View>
        {open === 'freq' ? (
          <View style={styles.options}>
            {FREQS.map((f) => (
              <Pressable
                key={f}
                style={[styles.opt, freq === f && styles.optOn]}
                onPress={() => {
                  fireHaptic('selection');
                  setFreq(f);
                  if (!INTERVALS[f].includes(iv)) setIv(1);
                  setOpen(null);
                }}
              >
                <Text style={[styles.optText, freq === f && styles.optTextOn]}>{FREQ_LABEL[f]}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* Row 2 — interval */}
        <View style={styles.line}>
          <Text style={styles.sentence}>Every</Text>
          <Pressable style={styles.pill} onPress={() => { fireHaptic('selection'); setOpen(open === 'interval' ? null : 'interval'); }}>
            <Text style={styles.pillText}>{intervalLabel}</Text>
            <Feather name="chevron-down" size={14} color={colors.textPrimary} />
          </Pressable>
        </View>
        {open === 'interval' ? (
          <View style={styles.options}>
            {INTERVALS[freq].map((n) => (
              <Pressable
                key={n}
                style={[styles.opt, iv === n && styles.optOn]}
                onPress={() => { fireHaptic('selection'); setIv(n); setOpen(null); }}
              >
                <Text style={[styles.optText, iv === n && styles.optTextOn]}>{n} {UNIT[freq]}{n > 1 ? 's' : ''}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* Row 3 — start date */}
        <View style={styles.line}>
          <Text style={styles.sentence}>Start my routine from</Text>
          <Pressable style={styles.pill} onPress={() => { fireHaptic('selection'); setShowDate(true); }}>
            <Text style={styles.pillText}>{fmtDate(date)}</Text>
            <Feather name="chevron-down" size={14} color={colors.textPrimary} />
          </Pressable>
        </View>
        {showDate ? (
          <DateTimePicker
            value={(() => { const [y, m, d] = date.split('-').map(Number); return new Date(y, m - 1, d); })()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            textColor={colors.textPrimary}
            themeVariant="light"
            onChange={(_e, d) => {
              if (Platform.OS !== 'ios') setShowDate(false);
              if (d) setDate(todayISO(d));
            }}
          />
        ) : null}

        <Pressable
          style={styles.cta}
          onPress={() => { fireHaptic('medium'); onSave(freq, iv, date); onClose(); }}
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
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.textPrimary, marginBottom: 16 },
  line: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  sentence: { fontFamily: fonts.regular, fontSize: 16, color: colors.textPrimary },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.backgroundAlt, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10,
  },
  pillText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textPrimary },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  opt: { backgroundColor: colors.backgroundAlt, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 0.5, borderColor: colors.border },
  optOn: { backgroundColor: colors.textPrimary, borderColor: colors.textPrimary },
  optText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textPrimary },
  optTextOn: { color: colors.background },
  cta: {
    height: 56, borderRadius: 12, backgroundColor: colors.textPrimary,
    alignItems: 'center', justifyContent: 'center', marginTop: 28,
  },
  ctaText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.background },
});
