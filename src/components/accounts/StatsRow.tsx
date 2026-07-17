import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, spacing } from '@/constants/theme';
import { useGamification } from '@/hooks/useGamification';

function useCountUp(target: number, duration = 800): number {
  const [val, setVal] = useState(0);
  const raf = useRef<number | null>(null);
  useEffect(() => {
    let start: number | null = null;
    const tick = (t: number) => {
      if (start == null) start = t;
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(eased * target));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [target, duration]);
  return val;
}

function Stat({ value, label }: { value: number; label: string }) {
  const n = useCountUp(value);
  return (
    <View style={styles.stat}>
      <Text style={styles.number}>{n}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

export function StatsRow() {
  const { currentStreak, xp, checkIns } = useGamification();
  return (
    <View style={styles.row}>
      <Stat value={currentStreak} label="🔥 Day streak" />
      <View style={styles.divider} />
      <Stat value={xp} label="✦ Total XP" />
      <View style={styles.divider} />
      <Stat value={checkIns} label="📅 Check-ins" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.screenH, marginTop: 20 },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  number: { fontFamily: fonts.bold, fontSize: 32, color: colors.textPrimary },
  label: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  divider: { width: 0.5, height: 40, backgroundColor: colors.border },
});
