import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import BottomSheet, { BottomSheetView, BottomSheetBackdrop } from '@gorhom/bottom-sheet';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { fireHaptic } from '@/components/shared/PressableScale';

const ICONS: (keyof typeof Feather.glyphMap)[] = [
  'sun', 'moon', 'droplet', 'feather', 'star', 'shield', 'heart', 'zap',
  'wind', 'cloud', 'thermometer', 'activity', 'eye', 'smile', 'coffee', 'gift',
];
const SWATCHES = ['#FFF8E7', '#F0F0F5', '#E8F5E9', '#FFF3E0', '#F3E5F5', '#E3F2FD', '#FCE4EC', '#F5F5F5'];

export function IconPickerSheet({
  visible,
  onClose,
  icon,
  iconColor,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  icon: string;
  iconColor: string;
  onSave: (icon: string, color: string) => void;
}) {
  const ref = useRef<BottomSheet>(null);
  const [sel, setSel] = useState(icon);
  const [col, setCol] = useState(iconColor);

  useEffect(() => {
    if (visible) {
      setSel(icon);
      setCol(iconColor);
      ref.current?.snapToIndex(0);
    } else {
      ref.current?.close();
    }
  }, [visible, icon, iconColor]);

  return (
    <BottomSheet
      ref={ref}
      index={-1}
      snapPoints={['80%']}
      enableDynamicSizing={false}
      onClose={onClose}
      enablePanDownToClose
      backdropComponent={(p) => <BottomSheetBackdrop {...p} appearsOnIndex={0} disappearsOnIndex={-1} />}
      handleIndicatorStyle={styles.handle}
    >
      <BottomSheetView style={styles.body}>
        <Text style={styles.title}>Choose Icon</Text>

        <View style={styles.grid}>
          {ICONS.map((name) => {
            const active = sel === name;
            return (
              <Pressable
                key={name}
                style={[styles.cell, active && styles.cellActive]}
                onPress={() => {
                  fireHaptic('selection');
                  setSel(name);
                }}
              >
                <Feather name={name} size={22} color={active ? colors.background : colors.textSecondary} />
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.colourLabel}>Colour</Text>
        <View style={styles.swatchRow}>
          {SWATCHES.map((c) => (
            <Pressable
              key={c}
              style={[styles.swatch, { backgroundColor: c }, col === c && styles.swatchActive]}
              onPress={() => {
                fireHaptic('selection');
                setCol(c);
              }}
            />
          ))}
        </View>

        <Pressable
          style={styles.cta}
          onPress={() => {
            fireHaptic('medium');
            onSave(sel, col);
            onClose();
          }}
        >
          <Text style={styles.ctaText}>Done</Text>
        </Pressable>
      </BottomSheetView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  handle: { backgroundColor: colors.border, width: 36 },
  body: { paddingHorizontal: spacing.screenH, paddingBottom: 32 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.textPrimary, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: {
    width: 56, height: 56, borderRadius: 10, backgroundColor: colors.backgroundAlt,
    alignItems: 'center', justifyContent: 'center',
  },
  cellActive: { backgroundColor: colors.textPrimary },
  colourLabel: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textPrimary, marginTop: 20, marginBottom: 10 },
  swatchRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 0.5, borderColor: colors.border },
  swatchActive: { borderWidth: 2, borderColor: colors.textPrimary },
  cta: {
    height: 56, borderRadius: 12, backgroundColor: colors.textPrimary,
    alignItems: 'center', justifyContent: 'center', marginTop: 24,
  },
  ctaText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.background },
});
