import React, { useCallback, useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors, fonts, spacing } from '@/constants/theme';
import { useNotionBlogs, type Blog } from '@/hooks/useNotionBlogs';
import { PressableScale } from '@/components/shared/PressableScale';

const CARD_W = 240;
const CARD_H = 168;

function formatDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function SkeletonCard() {
  const shimmer = useSharedValue(0.4);
  useEffect(() => {
    shimmer.value = withRepeat(
      withSequence(withTiming(0.8, { duration: 600 }), withTiming(0.4, { duration: 600 })),
      -1,
      false,
    );
  }, [shimmer]);
  const style = useAnimatedStyle(() => ({ opacity: shimmer.value }));
  return (
    <Animated.View style={[styles.card, style]}>
      <View style={[styles.skelBlock, { width: 70, height: 16 }]} />
      <View style={[styles.skelBlock, { width: '90%', height: 14, marginTop: 14 }]} />
      <View style={[styles.skelBlock, { width: '60%', height: 14, marginTop: 8 }]} />
      <View style={[styles.skelBlock, { width: 80, height: 11, marginTop: 'auto' }]} />
    </Animated.View>
  );
}

function BlogCard({ blog }: { blog: Blog }) {
  const router = useRouter();
  return (
    <PressableScale
      haptic="selection"
      scaleTo={0.97}
      style={styles.card}
      onPress={() =>
        router.push({
          pathname: '/blog/[id]',
          params: {
            id: blog.id,
            title: blog.title,
            category: blog.category,
            date: blog.date,
            excerpt: blog.excerpt,
          },
        })
      }
    >
      <View style={styles.tag}>
        <Text style={styles.tagText}>{blog.category.toUpperCase()}</Text>
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {blog.title}
      </Text>
      {blog.excerpt ? (
        <Text style={styles.excerpt} numberOfLines={2}>
          {blog.excerpt}
        </Text>
      ) : null}
      <View style={styles.footer}>
        <Text style={styles.date}>{formatDate(blog.date)}</Text>
        <Feather name="arrow-up-right" size={16} color={colors.textSecondary} />
      </View>
    </PressableScale>
  );
}

export function SkinJournalFeed() {
  const { blogs, loading, error, refetch } = useNotionBlogs();

  // Refetch when returning to Home (e.g. after editing Notion or reading an article).
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.heading}>Skin journal</Text>
        <PressableScale haptic="light" style={styles.headerBtn} onPress={() => refetch()}>
          <Feather name="refresh-cw" size={18} color={colors.textPrimary} />
        </PressableScale>
      </View>

      {loading ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </ScrollView>
      ) : error ? (
        <View style={styles.stateBox}>
          <Feather name="cloud-off" size={22} color={colors.textMuted} />
          <Text style={styles.stateText}>Could not load articles</Text>
        </View>
      ) : blogs.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateText}>No articles yet</Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {blogs.map((b) => (
            <BlogCard key={b.id} blog={b} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.sectionGap,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.itemGap,
    paddingHorizontal: spacing.screenH,
  },
  heading: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  headerBtn: {
    padding: 2,
  },
  scroll: {
    paddingHorizontal: spacing.screenH,
  },
  card: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: spacing.cardRadius,
    backgroundColor: colors.backgroundAlt,
    padding: spacing.cardPadding,
    marginRight: spacing.itemGap,
  },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.textPrimary,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tagText: {
    fontFamily: fonts.semiBold,
    fontSize: 10,
    color: colors.background,
    letterSpacing: 0.5,
  },
  title: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
    marginTop: 12,
  },
  excerpt: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 17,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 'auto',
  },
  date: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.textMuted,
  },
  skelBlock: {
    backgroundColor: colors.skeletonHighlight,
    borderRadius: 6,
  },
  stateBox: {
    height: CARD_H,
    marginHorizontal: spacing.screenH,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.backgroundAlt,
    borderRadius: spacing.cardRadius,
  },
  stateText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textMuted,
  },
});
