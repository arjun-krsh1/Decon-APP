import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import type { Href } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Launch gate. First-time users go through onboarding; returning users land
 * on the Shelf tab. Tab bar order is unchanged either way.
 */
export default function Index() {
  const [target, setTarget] = useState<Href | null>(null);

  useEffect(() => {
    AsyncStorage.getItem('onboarding_complete')
      .then((v) => setTarget((v === 'true' ? '/shelf' : '/onboarding') as Href))
      .catch(() => setTarget('/onboarding' as Href));
  }, []);

  if (!target) return null; // brief: white splash background holds
  return <Redirect href={target} />;
}
