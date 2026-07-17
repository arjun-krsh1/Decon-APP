import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Feather } from '@expo/vector-icons';
import { absoluteFill, colors, fonts } from '@/constants/theme';
import { fireHaptic } from '@/components/shared/PressableScale';

export default function ProductWebView() {
  const { url, name } = useLocalSearchParams<{ url: string; name?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const webRef = useRef<WebView>(null);

  return (
    <View style={styles.root}>
      {url && !error ? (
        <WebView
          ref={webRef}
          source={{ uri: url }}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          onError={() => { setLoading(false); setError(true); }}
          startInLoadingState={false}
        />
      ) : (
        <View style={styles.errorBox}>
          <Feather name="cloud-off" size={36} color={colors.textMuted} />
          <Text style={styles.errorTitle}>Couldn&apos;t load product page</Text>
          <Text style={styles.errorSub}>Check your connection and try again</Text>
          <Pressable
            style={styles.retry}
            onPress={() => { setError(false); setLoading(true); webRef.current?.reload(); }}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      )}

      {/* Loading shimmer overlay */}
      {loading && !error ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.textPrimary} />
          {name ? <Text style={styles.loadingText}>{name}</Text> : null}
        </View>
      ) : null}

      {/* Back button overlay */}
      <Pressable
        style={[styles.back, { top: insets.top + 8 }]}
        hitSlop={10}
        onPress={() => { fireHaptic('light'); router.back(); }}
      >
        <Feather name="chevron-left" size={24} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  back: {
    position: 'absolute', left: 16, width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center',
  },
  loading: { ...absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, gap: 12 },
  loadingText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, paddingHorizontal: 40, textAlign: 'center' },
  errorBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 30 },
  errorTitle: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary },
  errorSub: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  retry: { backgroundColor: colors.textPrimary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10, marginTop: 8 },
  retryText: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.background },
});
