import React from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScaleDecorator } from 'react-native-draggable-flatlist';
import { Feather } from '@expo/vector-icons';
import { colors, fonts } from '@/constants/theme';
import { fireHaptic } from '@/components/shared/PressableScale';
import type { RoutineProduct } from '@/context/RoutinesContext';

export function ProductRow({
  product,
  drag,
  isActive,
  onRemove,
}: {
  product: RoutineProduct;
  drag: () => void;
  isActive: boolean;
  onRemove: () => void;
}) {
  const confirmRemove = () => {
    fireHaptic('light');
    Alert.alert('Remove product?', `Remove ${product.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: onRemove },
    ]);
  };

  return (
    <ScaleDecorator>
      <View style={[styles.row, isActive && styles.rowActive]}>
        <Pressable hitSlop={8} onPress={confirmRemove}>
          <Feather name="minus-circle" size={20} color={colors.danger} />
        </Pressable>

        {product.image ? (
          <Image source={{ uri: product.image }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.thumbFallback]}>
            <Feather name="package" size={18} color={colors.textMuted} />
          </View>
        )}

        <View style={styles.mid}>
          <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
          <Text style={styles.cat}>{product.category}</Text>
        </View>

        <Pressable
          hitSlop={8}
          onLongPress={() => { fireHaptic('medium'); drag(); }}
          delayLongPress={150}
        >
          <Feather name="menu" size={18} color="#CCCCCC" />
        </Pressable>
      </View>
    </ScaleDecorator>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, paddingHorizontal: 20, backgroundColor: colors.background,
    borderBottomWidth: 0.5, borderBottomColor: colors.border,
  },
  rowActive: { backgroundColor: '#FAFAFA', borderRadius: 12, borderBottomWidth: 0 },
  thumb: { width: 48, height: 48, borderRadius: 8, backgroundColor: colors.backgroundAlt },
  thumbFallback: { alignItems: 'center', justifyContent: 'center' },
  mid: { flex: 1 },
  name: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary },
  cat: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
