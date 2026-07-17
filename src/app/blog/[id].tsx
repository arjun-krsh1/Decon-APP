import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { fetchNotionPageBlocks } from '@/hooks/useNotionBlogs';
import { PressableScale } from '@/components/shared/PressableScale';

function formatDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
}

export default function BlogReader() {
  const { id, title, category, date, excerpt } = useLocalSearchParams<{
    id: string;
    title: string;
    category: string;
    date: string;
    excerpt: string;
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [body, setBody] = useState<string[] | null>(null);

  useEffect(() => {
    let active = true;
    if (id) {
      fetchNotionPageBlocks(id).then((blocks) => {
        if (active) setBody(blocks);
      });
    }
    return () => {
      active = false;
    };
  }, [id]);

  // Body: full page blocks if available, else fall back to the excerpt.
  const paragraphs =
    body && body.length > 0 ? body : excerpt ? [excerpt] : [];

  return (
    <View style={styles.root}>
      <PressableScale
        haptic="light"
        style={[styles.back, { top: insets.top + 8 }]}
        onPress={() => router.back()}
      >
        <Feather name="chevron-left" size={26} color={colors.textPrimary} />
      </PressableScale>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 40 },
        ]}
      >
        {category ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>{category.toUpperCase()}</Text>
          </View>
        ) : null}

        <Text style={styles.title}>{title}</Text>
        {date ? <Text style={styles.date}>{formatDate(date)}</Text> : null}

        <View style={styles.divider} />

        {paragraphs.length > 0 ? (
          paragraphs.map((p, i) => (
            <Text key={i} style={styles.body}>
              {p}
            </Text>
          ))
        ) : body === null ? (
          <Text style={styles.loading}>Loading article…</Text>
        ) : (
          <Text style={styles.loading}>No content yet.</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  back: {
    position: 'absolute',
    left: 12,
    zIndex: 10,
    padding: 4,
  },
  content: {
    paddingHorizontal: spacing.screenH,
  },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.textPrimary,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 14,
  },
  tagText: {
    fontFamily: fonts.semiBold,
    fontSize: 10,
    color: colors.background,
    letterSpacing: 0.5,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.textPrimary,
    lineHeight: 30,
  },
  date: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 8,
  },
  divider: {
    height: 0.5,
    backgroundColor: colors.border,
    marginVertical: 20,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textPrimary,
    lineHeight: 24,
    marginBottom: 16,
  },
  loading: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textMuted,
  },
});
