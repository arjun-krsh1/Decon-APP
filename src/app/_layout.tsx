import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import {
  useFonts,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import { AppStateProvider } from '@/context/AppStateContext';
import { RoutinesProvider } from '@/context/RoutinesContext';
import { XPToast } from '@/components/shared/XPToast';
import { CloudSync } from '@/components/shared/CloudSync';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          <AppStateProvider>
            <RoutinesProvider>
              <StatusBar style="dark" />
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#FFFFFF' } }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="onboarding" options={{ gestureEnabled: false, animation: 'fade' }} />
                <Stack.Screen name="tracker/[id]" options={{ presentation: 'card' }} />
                <Stack.Screen name="blog/[id]" options={{ presentation: 'card' }} />
                <Stack.Screen name="calendar" options={{ presentation: 'modal' }} />
                <Stack.Screen name="routine-detail/[id]" options={{ presentation: 'card' }} />
                <Stack.Screen name="add-custom-product" options={{ presentation: 'card' }} />
                <Stack.Screen name="product-webview" options={{ presentation: 'card' }} />
                <Stack.Screen name="all-products" options={{ presentation: 'card' }} />
                <Stack.Screen name="edit-profile" options={{ presentation: 'card' }} />
                <Stack.Screen name="order-history" options={{ presentation: 'card' }} />
                <Stack.Screen name="order-detail" options={{ presentation: 'card' }} />
              </Stack>
              {/* Global XP toast overlay. */}
              <XPToast />
              {/* Headless: mirrors local state + events to Supabase when logged in. */}
              <CloudSync />
            </RoutinesProvider>
          </AppStateProvider>
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
