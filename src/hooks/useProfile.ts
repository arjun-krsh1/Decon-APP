import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LOCAL_KEY = 'user_skin_profile';

export type Profile = {
  name?: string;
  dob?: string; // ISO yyyy-mm-dd
  gender?: string;
  skinType?: string;
  concerns?: string[];
  goals?: string[];
  sensitivities?: string[];
  avatarUri?: string;
};

/**
 * Local skin profile hook — reads/writes to AsyncStorage only.
 */
export function useProfile() {
  const [profile, setProfile] = useState<Profile>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(LOCAL_KEY)
      .then((raw) => {
        setProfile(raw ? JSON.parse(raw) : {});
      })
      .catch(() => {
        setProfile({});
      })
      .finally(() => {
        setLoaded(true);
      });
  }, []);

  const save = async (patch: Profile) => {
    const next = { ...profile, ...patch };
    setProfile(next);
    await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(next));
  };

  return {
    profile,
    loaded,
    save,
  };
}
