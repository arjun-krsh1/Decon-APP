import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { colors } from '@/constants/theme';
import { useWeather } from '@/hooks/useWeather';
import { useSunscreenTimer } from '@/hooks/useSunscreenTimer';
import { useGamification } from '@/hooks/useGamification';
import { FadeInZone } from '@/components/shared/FadeInZone';
import { AppHeader } from '@/components/home/AppHeader';
import { DateStrip } from '@/components/home/DateStrip';
import { SunscreenCard } from '@/components/home/SunscreenCard';
import { RoutineList } from '@/components/home/RoutineList';
import { MeetTheDermat } from '@/components/home/MeetTheDermat';
import { SkinJournalFeed } from '@/components/home/SkinJournalFeed';
import { CalendarSheet } from '@/components/accounts/CalendarSheet';

export default function TrackerScreen() {
  const weather = useWeather();
  const { currentStreak } = useGamification();
  const timer = useSunscreenTimer(weather.uvIndex);
  const [calendarOpen, setCalendarOpen] = useState(false);

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Black header: greeting + weather (with doodle backdrop) */}
        <AppHeader
          weather={weather}
          streak={currentStreak}
          onOpenCalendar={() => setCalendarOpen(true)}
        />

        <FadeInZone index={0}>
          <DateStrip />
        </FadeInZone>

        {/*
          Sunscreen card visibility (Prompt 2):
            render only if uvIndex >= 3 AND morningRoutineStarted, and hide after 18:00.
          For Prompt 1 it is always shown. TODO: gate on morningRoutineStarted in Prompt 2
        */}
        <FadeInZone index={1} style={styles.zone}>
          <SunscreenCard
            weather={weather}
            progress={timer.progress}
            state={timer.state}
            formatted={timer.formatted}
            onApplied={timer.applyNow}
          />
        </FadeInZone>

        {/* HERO: the routine tracker — core of the app. */}
        <FadeInZone index={2}>
          <RoutineList />
        </FadeInZone>

        <FadeInZone index={3}>
          <MeetTheDermat />
        </FadeInZone>

        <FadeInZone index={4}>
          <SkinJournalFeed />
        </FadeInZone>
      </ScrollView>

      {/* Calendar icon (top-right) opens the progress sheet. */}
      <CalendarSheet visible={calendarOpen} onClose={() => setCalendarOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 100 },
  zone: { marginTop: 4 },
});
