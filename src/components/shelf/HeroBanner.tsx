import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import type { WeatherData } from '@/hooks/useWeather';
import type { Promo } from '@/hooks/usePromoCode';
import { PressableScale } from '@/components/shared/PressableScale';

type Action =
  | { type: 'category'; cat: string }
  | { type: 'forYou' }
  | { type: 'scan' }
  | { type: 'all' };

type IconName = keyof typeof Feather.glyphMap;
type Banner = {
  key: string; eyebrow: string; icon: IconName;
  headline: string; subline: string; cta: string; code?: string; action: Action;
};

function weatherBanner(weather: WeatherData, hour: number): Banner {
  const uv = weather.uvIndex;
  const base = { key: 'w', eyebrow: 'TODAY' as const };
  if (hour >= 6 && hour < 12 && uv >= 6)
    return { ...base, icon: 'sun', headline: `UV ${uv} today ☀`, subline: 'Your skin needs SPF protection right now', cta: 'Shop Sunscreen →', action: { type: 'category', cat: 'Sunscreen' } };
  if (hour >= 6 && hour < 12)
    return { ...base, icon: 'sun', headline: 'Good morning ☀', subline: 'Start your AM routine — your skin is ready', cta: 'Shop AM picks →', action: { type: 'forYou' } };
  if (hour >= 17 && hour < 21)
    return { ...base, icon: 'moon', headline: 'Time for your PM routine', subline: 'Your skin repairs overnight — help it along', cta: 'Shop PM picks →', action: { type: 'forYou' } };
  if (hour >= 21 || hour < 5)
    return { ...base, icon: 'moon', headline: 'Night mode activated', subline: 'Retinol & peptides work while you sleep', cta: 'Shop night care →', action: { type: 'forYou' } };
  return { ...base, icon: 'sun', headline: `UV ${uv} today`, subline: 'Protect and hydrate through the day', cta: 'Shop picks →', action: { type: 'forYou' } };
}

export function HeroBanner({
  weather, hasProfile, skinType, promo, sitewideDiscount,
  onShopCategory, onScanSkin, onScrollForYou, onShopAll,
}: {
  weather: WeatherData;
  hasProfile: boolean;
  skinType?: string;
  promo: Promo | null;
  sitewideDiscount: number;
  onShopCategory: (c: string) => void;
  onScanSkin: () => void;
  onScrollForYou: () => void;
  onShopAll: () => void;
}) {
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList>(null);
  const [index, setIndex] = useState(0);
  const [hour, setHour] = useState(10);
  const paused = useRef(false);

  useEffect(() => { setHour(new Date().getHours()); }, []);

  const banners: Banner[] = useMemo(() => {
    const b: Banner[] = [weatherBanner(weather, hour)];
    b.push(
      hasProfile && skinType
        ? { key: 'p', eyebrow: 'FOR YOU', icon: 'user', headline: `Made for ${skinType} skin`, subline: 'Products your skin actually needs', cta: 'See your picks →', action: { type: 'forYou' } }
        : { key: 'p', eyebrow: 'FOR YOU', icon: 'aperture', headline: 'What does your skin need?', subline: 'Take a 30-second scan for personalised picks', cta: 'Scan my skin →', action: { type: 'scan' } },
    );
    b.push(
      promo
        ? { key: 'c', eyebrow: 'OFFER', icon: 'zap', headline: `Flat ${promo.discount}% off sitewide`, subline: `Use code ${promo.code} — limited time`, cta: 'Shop now →', code: promo.code, action: { type: 'all' } }
        : { key: 'c', eyebrow: 'OFFER', icon: 'zap', headline: `Flat ${sitewideDiscount}% off sitewide`, subline: 'Auto-applied at checkout — every product', cta: 'Shop now →', action: { type: 'all' } },
    );
    return b;
  }, [weather, hour, hasProfile, skinType, promo, sitewideDiscount]);

  useEffect(() => {
    const id = setInterval(() => {
      if (paused.current) return;
      setIndex((prev) => {
        const next = (prev + 1) % banners.length;
        listRef.current?.scrollToOffset({ offset: next * width, animated: true });
        return next;
      });
    }, 5000);
    return () => clearInterval(id);
  }, [banners.length, width]);

  const runAction = (a: Action) => {
    if (a.type === 'category') onShopCategory(a.cat);
    else if (a.type === 'forYou') onScrollForYou();
    else if (a.type === 'scan') onScanSkin();
    else onShopAll();
  };

  return (
    <View>
      <FlatList
        ref={listRef}
        data={banners}
        keyExtractor={(_, i) => String(i)}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => { paused.current = true; }}
        onMomentumScrollEnd={(e) => {
          paused.current = false;
          setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
        }}
        renderItem={({ item }) => (
          <View style={{ width }}>
            <View style={styles.banner}>
              {/* Layered decorative motif */}
              <View style={styles.decor} pointerEvents="none">
                <Svg width={170} height={170}>
                  <Circle cx={110} cy={82} r={78} stroke="rgba(255,255,255,0.10)" strokeWidth={1} fill="none" />
                  <Circle cx={110} cy={82} r={54} stroke="rgba(255,255,255,0.10)" strokeWidth={1} fill="none" />
                  <Circle cx={110} cy={82} r={30} fill="rgba(255,255,255,0.06)" />
                </Svg>
                <Feather name={item.icon} size={26} color="rgba(255,255,255,0.30)" style={styles.decorIcon} />
              </View>

              <View style={styles.left}>
                <Text style={styles.eyebrow}>{item.eyebrow}</Text>
                <Text style={styles.headline} numberOfLines={1}>{item.headline}</Text>
                <Text style={styles.subline} numberOfLines={1}>{item.subline}</Text>
                <View style={styles.ctaRow}>
                  <PressableScale haptic="medium" style={styles.cta} onPress={() => runAction(item.action)}>
                    <Text style={styles.ctaText}>{item.cta}</Text>
                  </PressableScale>
                  {item.code ? (
                    <View style={styles.codePill}><Text style={styles.codeText}>{item.code}</Text></View>
                  ) : null}
                </View>
              </View>
            </View>
          </View>
        )}
      />
      <View style={styles.dots}>
        {banners.map((_, i) => (
          <View key={i} style={[styles.dot, i === index ? styles.dotOn : styles.dotOff]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginHorizontal: spacing.screenH, height: 132, backgroundColor: colors.textPrimary,
    borderRadius: 18, overflow: 'hidden', justifyContent: 'center',
  },
  decor: { position: 'absolute', right: -6, top: -8 },
  decorIcon: { position: 'absolute', right: 44, top: 56 },
  left: { width: '74%', paddingLeft: 20, paddingVertical: 16 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, color: 'rgba(255,255,255,0.55)', letterSpacing: 1.5, marginBottom: 6 },
  headline: { fontFamily: fonts.bold, fontSize: 19, color: '#FFFFFF', letterSpacing: -0.3 },
  subline: { fontFamily: fonts.regular, fontSize: 12, color: 'rgba(255,255,255,0.72)', marginTop: 4 },
  ctaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  cta: { backgroundColor: '#FFFFFF', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  ctaText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textPrimary },
  codePill: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.textPrimary, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  codeText: { fontFamily: fonts.bold, fontSize: 13, color: colors.textPrimary },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { height: 6, borderRadius: 3 },
  dotOn: { width: 18, backgroundColor: colors.textPrimary },
  dotOff: { width: 6, backgroundColor: colors.border },
});
