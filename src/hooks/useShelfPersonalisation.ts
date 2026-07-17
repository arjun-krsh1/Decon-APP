import { useDeconstructProducts, type DeconstructProduct } from './useDeconstructProducts';
import { useProfile } from './useProfile';
import { useRoutines } from '@/context/RoutinesContext';

export type SkinProfile = { skinType?: string; concerns?: string[] };

export type PersonalisedProduct = DeconstructProduct & {
  score: number;
  reason: string;
};

export type Gap = {
  category: string; // catalogue category to filter to
  headline: string;
  product: DeconstructProduct | null;
};

// Real Deconstruct tags are phrases — match by keyword (substring, case-insensitive)
// against tags + name + category.
const CONCERN_KEYWORDS: Record<string, string[]> = {
  pigmentation: ['dark spot', 'brighten', 'even', 'vitamin c', 'tan', 'fade'],
  acne: ['acne', 'salicylic', 'oil control', 'pore', 'sebum', 'pimple', 'whitehead', 'blackhead'],
  aging: ['anti-aging', 'anti aging', 'retinol', 'peptide', 'firm'],
  dryness: ['hydrat', 'barrier', 'ceramide', 'moistur', 'dry'],
  dullness: ['brighten', 'vitamin c', 'exfoliat', 'dull', 'glow'],
  pores: ['pore', 'salicylic', 'sebum', 'unclog'],
};
const CONCERN_LABEL: Record<string, string> = {
  pigmentation: 'FADES DARK SPOTS',
  acne: 'CLEARS ACNE',
  aging: 'ANTI-AGEING',
  dryness: 'DEEP HYDRATION',
  dullness: 'BOOSTS GLOW',
  pores: 'UNCLOGS PORES',
};
const SKINTYPE_KEYWORDS: Record<string, string[]> = {
  oily: ['oil control', 'oil-free', 'oily', 'sebum'],
  dry: ['hydrat', 'moistur', 'barrier', 'ceramide', 'dry'],
  combination: ['balance', 'combination'],
  sensitive: ['sensitive', 'soothing', 'gentle', 'barrier'],
  normal: [],
};

function haystack(p: DeconstructProduct): string {
  return `${p.name} ${p.category} ${(p.tags || []).join(' ')}`.toLowerCase();
}
function matchesAny(hay: string, keywords: string[]): boolean {
  return keywords.some((k) => hay.includes(k));
}

export function useShelfPersonalisation() {
  const { products } = useDeconstructProducts();
  const { routines } = useRoutines();
  const { profile, loaded: profileLoaded } = useProfile();

  const hasProfile = !!(profile && (profile.skinType || (profile.concerns && profile.concerns.length)));

  // Handles already in a routine (deprioritise / "owned").
  const ownedHandles = new Set<string>();
  routines.forEach((r) => r.products.forEach((p) => p.handle && ownedHandles.add(p.handle)));

  // Score products.
  const picks: PersonalisedProduct[] = products
    .map((p) => {
      const hay = haystack(p);
      let score = 0;
      let reason = p.isSunscreen ? 'SPF PROTECTION' : 'TOP PICK';

      const concerns = profile?.concerns ?? [];
      for (const c of concerns) {
        if (CONCERN_KEYWORDS[c] && matchesAny(hay, CONCERN_KEYWORDS[c])) {
          score += 3;
          reason = CONCERN_LABEL[c] ?? reason;
          break;
        }
      }
      const st = profile?.skinType;
      if (st && SKINTYPE_KEYWORDS[st] && matchesAny(hay, SKINTYPE_KEYWORDS[st])) {
        score += 2;
        if (reason === 'TOP PICK' || reason === 'SPF PROTECTION') reason = `FOR ${st.toUpperCase()} SKIN`;
      }
      if (p.handle && ownedHandles.has(p.handle)) score -= 3;
      else score += 2; // not in routine yet

      return { ...p, score, reason };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  // ---- Gap detection ----
  const findRoutine = (kw: string) =>
    routines.find((r) => r.icon === (kw === 'morning' ? 'sun' : 'moon') || r.name.toLowerCase().includes(kw));
  const am = findRoutine('morning');
  const firstInCategory = (cat: string) => products.find((p) => p.category === cat) ?? null;

  let gap: Gap | null = null;
  if (am) {
    const cats = new Set(am.products.map((p) => p.category));
    const hasSunscreen = am.products.some((p) => p.isSunscreen);
    if (!hasSunscreen) {
      gap = { category: 'Sunscreen', headline: 'Your AM routine has no SPF', product: firstInCategory('Sunscreen') };
    } else if (!cats.has('Serums')) {
      gap = { category: 'Serums', headline: 'Add a serum to boost your AM routine', product: firstInCategory('Serums') };
    } else if (!cats.has('Moisturiser')) {
      gap = { category: 'Moisturiser', headline: 'Your skin needs hydration in the AM', product: firstInCategory('Moisturiser') };
    }
  }

  return { picks, hasProfile, profile, profileLoaded, gap };
}
