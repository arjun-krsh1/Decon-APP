import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BottomSheet, { BottomSheetScrollView, BottomSheetBackdrop } from '@gorhom/bottom-sheet';
import { colors, fonts, spacing } from '@/constants/theme';
import { StatsRow } from './StatsRow';
import { XPProgressBar } from './XPProgressBar';
import { StreakCalendar } from './StreakCalendar';
import { BadgesGrid } from './BadgesGrid';

export function CalendarSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const ref = useRef<BottomSheet>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (visible) ref.current?.snapToIndex(0);
    else ref.current?.close();
  }, [visible]);

  return (
    <BottomSheet
      ref={ref}
      index={-1}
      snapPoints={['90%']}
      enableDynamicSizing={false}
      onClose={onClose}
      enablePanDownToClose
      backdropComponent={(p) => <BottomSheetBackdrop {...p} appearsOnIndex={0} disappearsOnIndex={-1} />}
      handleIndicatorStyle={styles.handle}
    >
      <BottomSheetScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.navHeight + 32 }]}>
        <Text style={styles.title}>Your Progress</Text>
        <StatsRow />
        <XPProgressBar />
        <StreakCalendar />
        <BadgesGrid />
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  handle: { backgroundColor: colors.border, width: 36 },
  content: {},
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.textPrimary, paddingHorizontal: spacing.screenH, marginTop: 4 },
});
