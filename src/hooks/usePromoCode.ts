import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const NOTION_API_KEY = process.env.EXPO_PUBLIC_NOTION_API_KEY;
const PROMO_DB = process.env.EXPO_PUBLIC_NOTION_PROMO_DATABASE_ID;
const NOTION_VERSION = '2022-06-28';
const CACHE_KEY = 'deconstruct_promo_cache';
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export type Promo = { code: string; discount: number };

// The store auto-applies a sitewide discount at checkout (not in products.json).
// price in the catalogue is the MRP; this is the % off shown on cards by default.
// A live Notion promo overrides it.
export const SITEWIDE_DISCOUNT = 25;

function plainText(rich: any[] | undefined): string {
  if (!Array.isArray(rich)) return '';
  return rich.map((t) => t?.plain_text ?? '').join('');
}

async function fetchPromo(): Promise<Promo | null> {
  if (!NOTION_API_KEY || !PROMO_DB) return null;
  try {
    const res = await fetch(`https://api.notion.com/v1/databases/${PROMO_DB}/query`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${NOTION_API_KEY}`,
        'Notion-Version': NOTION_VERSION,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        filter: { property: 'Active', checkbox: { equals: true } },
        page_size: 5,
      }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const today = new Date().toISOString().slice(0, 10);
    for (const page of json.results ?? []) {
      const props = page.properties ?? {};
      const code = plainText(props.Code?.title);
      const discount = props.Discount?.number ?? 0;
      const expiry = props.ExpiryDate?.date?.start ?? null;
      if (code && discount > 0 && (!expiry || expiry >= today)) {
        return { code, discount };
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Current sitewide promo (from Notion), cached 1h. Returns null when none/unconfigured —
 * Banner C then shows its fallback and product cards show plain prices.
 */
export function usePromoCode(): { promo: Promo | null; loading: boolean } {
  const [promo, setPromo] = useState<Promo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      // Fresh cache?
      try {
        const raw = await AsyncStorage.getItem(CACHE_KEY);
        if (raw) {
          const cached = JSON.parse(raw) as { ts: number; promo: Promo | null };
          if (Date.now() - cached.ts < CACHE_TTL_MS) {
            if (active) { setPromo(cached.promo); setLoading(false); }
            return;
          }
        }
      } catch {
        // ignore
      }
      const fresh = await fetchPromo();
      if (active) { setPromo(fresh); setLoading(false); }
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), promo: fresh })).catch(() => {});
    })();
    return () => { active = false; };
  }, []);

  return { promo, loading };
}

export type Pricing = {
  original: number;
  sale: number;
  hasDiscount: boolean;
  discountPct: number;
};

/** Promo-driven pricing: a live sitewide promo creates the sale price + discount badge. */
export function computePricing(priceStr: string | undefined, promoDiscount: number | null): Pricing {
  const price = Math.round(parseFloat(priceStr || '0')) || 0;
  if (promoDiscount && promoDiscount > 0) {
    const sale = Math.round(price * (1 - promoDiscount / 100));
    return { original: price, sale, hasDiscount: true, discountPct: promoDiscount };
  }
  return { original: price, sale: price, hasDiscount: false, discountPct: 0 };
}
