import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, spacing } from '@/constants/theme';
import { fireHaptic } from '@/components/shared/PressableScale';
import { useAppState } from '@/context/AppStateContext';
import { todayISO as isoLocal } from '@/context/RoutinesContext';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ITEM_WIDTH = 44 + 8; // circle + horizontal margin
const RANGE = 14; // days before today to render

type DayItem = {
  key: string;
  label: string;
  dayNum: number;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
  completed: boolean; // mock: past days shown as completed for Prompt 1
};

export function DateStrip() {
  const scrollRef = useRef<ScrollView>(null);
  const { selectedDate, setSelectedDate, todayISO } = useAppState();
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => {
    setToday(new Date());
  }, []);

  const days: DayItem[] = useMemo(() => {
    if (!today) return [];
    const base = new Date(today);
    base.setHours(0, 0, 0, 0);
    const out: DayItem[] = [];
    for (let offset = -RANGE; offset <= 7; offset++) {
      const d = new Date(base);
      d.setDate(base.getDate() + offset);
      out.push({
        key: isoLocal(d),
        label: DAY_LABELS[d.getDay()],
        dayNum: d.getDate(),
        isToday: offset === 0,
        isPast: offset < 0,
        isFuture: offset > 0,
        completed: offset < 0, // mock — real completion comes from Supabase in Prompt 2
      });
    }
    return out;
  }, [today]);

  const todayIndex = RANGE;

  useEffect(() => {
    if (!days.length) return;
    const id = setTimeout(() => {
      scrollRef.current?.scrollTo({ x: Math.max(0, todayIndex * ITEM_WIDTH - 120), animated: false });
    }, 0);
    return () => clearTimeout(id);
  }, [days.length, todayIndex]);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {days.map((d) => {
        const isSelected = selectedDate === d.key;
        const markToday = d.key === todayISO;
        return (
          <Pressable
            key={d.key}
            style={styles.item}
            disabled={d.isFuture} // future dates have no data yet
            onPress={() => {
              fireHaptic('selection');
              setSelectedDate(d.key);
            }}
          >
            <Text style={[styles.dayLabel, d.isFuture && styles.dayLabelFuture]}>{d.label}</Text>
            <View
              style={[
                styles.circle,
                isSelected && styles.circleSelected,
                !isSelected && markToday && styles.circleToday,
              ]}
            >
              <Text
                style={[
                  styles.dayNum,
                  isSelected && styles.dayNumSelected,
                  d.isFuture && styles.dayNumFuture,
                ]}
              >
                {d.dayNum}
              </Text>
            </View>
            {/* Completed past day → small dot below (hidden when selected). */}
            <View style={styles.dotSlot}>
              {d.completed && !isSelected ? <View style={styles.completedDot} /> : null}
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screenH,
    paddingVertical: 12,
  },
  item: {
    width: 44,
    alignItems: 'center',
    marginRight: 8,
  },
  dayLabel: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 6,
  },
  dayLabelFuture: {
    color: '#CFCFCF',
  },
  circle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  circleSelected: {
    backgroundColor: colors.textPrimary,
  },
  circleToday: {
    borderWidth: 1.5,
    borderColor: colors.textPrimary,
  },
  dayNum: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textPrimary,
  },
  dayNumSelected: {
    fontFamily: fonts.bold,
    color: colors.background,
  },
  dayNumFuture: {
    color: '#CFCFCF',
  },
  dotSlot: {
    height: 8,
    justifyContent: 'center',
    marginTop: 2,
  },
  completedDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textPrimary,
  },
});
