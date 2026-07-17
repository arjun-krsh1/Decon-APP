import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** True once the project URL + publishable key are present in the env. */
export const isSupabaseConfigured = url.length > 0 && key.length > 0;

/**
 * Single Supabase client for the whole app. Sessions persist in AsyncStorage so
 * users stay logged in across launches. The publishable key is safe to ship —
 * row-level security on the database is what actually protects each user's data.
 */
export const supabase = createClient(url, key, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
