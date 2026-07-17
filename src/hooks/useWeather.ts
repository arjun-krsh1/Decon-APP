import { useCallback, useEffect, useState } from 'react';
import * as Location from 'expo-location';

export type WeatherData = {
  city: string;
  temperature: number;
  humidity: number;
  uvIndex: number;
  peakUvIndex: number;
  weatherCode: number;
  condition: string;
  loading: boolean;
  error: string | null;
};

const INITIAL: WeatherData = {
  city: '',
  temperature: 0,
  humidity: 0,
  uvIndex: 0,
  peakUvIndex: 0,
  weatherCode: 0,
  condition: '',
  loading: true,
  error: null,
};

/** Map a WMO weather code to a human-readable condition string. */
export function conditionFromCode(code: number): string {
  if (code === 0) return 'Clear sky';
  if ([1, 2, 3].includes(code)) return 'Partly cloudy';
  if ([45, 48].includes(code)) return 'Foggy';
  if ([51, 53, 55].includes(code)) return 'Drizzle';
  if ([61, 63, 65].includes(code)) return 'Rain';
  if ([71, 73, 75].includes(code)) return 'Snow';
  if ([80, 81, 82].includes(code)) return 'Showers';
  if (code === 95) return 'Thunderstorm';
  return 'Cloudy';
}

type Coords = { lat: number; lon: number; city: string | null };

/** Precise GPS first (accurate city); fall back to IP geolocation if denied/unavailable. */
async function resolveLocation(): Promise<Coords | null> {
  // 1) GPS via expo-location.
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      return { lat: pos.coords.latitude, lon: pos.coords.longitude, city: null };
    }
  } catch {
    // fall through to IP
  }

  // 2) IP-based fallback (approximate — ISP-level).
  try {
    const res = await fetch('https://ipapi.co/json/');
    const j = await res.json();
    if (typeof j.latitude === 'number' && typeof j.longitude === 'number') {
      return { lat: j.latitude, lon: j.longitude, city: j.city ?? null };
    }
  } catch {
    // give up
  }
  return null;
}

async function reverseGeocodeCity(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
      { headers: { 'User-Agent': 'DeconstructApp/1.0 (skincare tracker)' } },
    );
    const geo = await res.json();
    const a = geo?.address ?? {};
    return a.city || a.town || a.village || a.suburb || a.county || a.state || geo?.name || 'Your area';
  } catch {
    return 'Your area';
  }
}

export function useWeather(): WeatherData & { refetch: () => void } {
  const [data, setData] = useState<WeatherData>(INITIAL);

  const load = useCallback(async () => {
    setData((d) => ({ ...d, loading: true, error: null }));
    try {
      const loc = await resolveLocation();
      if (!loc) {
        setData({ ...INITIAL, loading: false, error: 'Location unavailable' });
        return;
      }

      // GPS gives no city name → reverse geocode; IP provides one directly.
      const city = loc.city ?? (await reverseGeocodeCity(loc.lat, loc.lon));

      const params = new URLSearchParams({
        latitude: String(loc.lat),
        longitude: String(loc.lon),
        current: 'temperature_2m,relative_humidity_2m,uv_index,weathercode',
        daily: 'uv_index_max',
        timezone: 'auto',
      });
      const wRes = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
      if (!wRes.ok) throw new Error(`Weather request failed (${wRes.status})`);
      const w = await wRes.json();

      const current = w.current ?? {};
      const weatherCode: number = current.weathercode ?? current.weather_code ?? 0;

      setData({
        city,
        temperature: Math.round(current.temperature_2m ?? 0),
        humidity: Math.round(current.relative_humidity_2m ?? 0),
        uvIndex: Math.round((current.uv_index ?? 0) * 10) / 10,
        peakUvIndex: Math.round((w.daily?.uv_index_max?.[0] ?? 0) * 10) / 10,
        weatherCode,
        condition: conditionFromCode(weatherCode),
        loading: false,
        error: null,
      });
    } catch (e) {
      setData({
        ...INITIAL,
        loading: false,
        error: e instanceof Error ? e.message : 'Could not load weather',
      });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...data, refetch: load };
}
