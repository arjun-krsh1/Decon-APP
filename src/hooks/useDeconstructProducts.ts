import { useMemo } from 'react';
import bundled from '@/assets/deconstruct-products.json';

export type DeconstructProduct = {
  id: string;
  handle: string;
  name: string;
  category: string;
  tags: string[];
  price: string; // MRP (list price) — the store auto-applies the sitewide discount
  image: string;
  isSunscreen: boolean;
  isBestseller: boolean;
  bestsellerRank: number;
  isNew: boolean;
  shopifyUrl: string;
};

export const CATEGORIES = [
  'Sunscreen', 'Serums', 'Face Wash', 'Moisturiser', 'Toner', 'Lip Care', 'Body Care', 'Hair Care',
] as const;

// Tags that don't sell (generic / category / INCI chemical names).
const GENERIC_TAGS = new Set([
  'all', 'new launch', 'clean', 'cleanser', 'toner', 'sunscreen', 'sun protection',
  'face wash for men', 'acne pimple patch', 'pimple patch', 'pimple patch for acne', 'face cleanser',
]);

/** A short, benefit-led label for a product card (e.g. "Oil control · Pores"). */
export function benefitLabel(p: DeconstructProduct): string {
  const good = (p.tags || []).filter((t) => {
    const l = t.toLowerCase().trim();
    return (
      t.length <= 18 &&
      !GENERIC_TAGS.has(l) &&
      !/[0-9]/.test(t) &&
      !/benzoate|triazone|salicylate|olamine|ectoin|hexyl|hydroxybenzoyl|ethylhexyl|octyl/i.test(t)
    );
  });
  if (good.length) return good.slice(0, 2).join(' · ');
  return p.category;
}

export function isNewLaunch(p: DeconstructProduct): boolean {
  return p.isNew || (p.tags || []).some((t) => t.toLowerCase().includes('new launch'));
}

function withImageParams(src: string): string {
  return src.split('?')[0] + '?width=300&height=300&crop=center';
}

function load(): DeconstructProduct[] {
  return (bundled as any[]).map((p) => ({
    id: String(p.id),
    handle: p.handle,
    name: p.name,
    category: p.category ?? 'Other',
    tags: p.tags ?? [],
    price: String(p.price ?? '0'),
    image: withImageParams(p.image ?? ''),
    isSunscreen: !!p.isSunscreen,
    isBestseller: !!p.isBestseller,
    bestsellerRank: typeof p.bestsellerRank === 'number' ? p.bestsellerRank : 9999,
    isNew: !!p.isNew,
    shopifyUrl: p.shopifyUrl ?? 'https://thedeconstruct.in/products/' + p.handle,
  }));
}

export type UseDeconstructProducts = {
  products: DeconstructProduct[];
  byCategory: Record<string, DeconstructProduct[]>;
  bestsellers: DeconstructProduct[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
};

/** Catalogue from the bundled, enriched snapshot (price=MRP, bestseller rank, new flag). */
export function useDeconstructProducts(): UseDeconstructProducts {
  const products = useMemo(load, []);

  const byCategory = useMemo(() => {
    const map: Record<string, DeconstructProduct[]> = {};
    for (const p of products) (map[p.category] ??= []).push(p);
    return map;
  }, [products]);

  const bestsellers = useMemo(
    () => products.filter((p) => p.isBestseller).sort((a, b) => a.bestsellerRank - b.bestsellerRank),
    [products],
  );

  return { products, byCategory, bestsellers, loading: false, error: null, refetch: () => {} };
}
