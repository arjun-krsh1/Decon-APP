import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import type { Routine, RoutineProduct } from '@/context/RoutinesContext';

// ─────────────────────────────────────────────────────────────────────────
// Offline-first analytics + state sync.
//
// • track()        — append a behavioural event to a local queue, then try to
//                    flush. Works offline; the queue drains once a session +
//                    network are available.
// • flushEvents()  — push the queued events to Supabase `events`.
// • syncSnapshot() — mirror current routines / shelf / gamification stats up.
//
// Everything is best-effort: a logged-out or offline user never errors, the
// data simply syncs later. The app's source of truth stays in AsyncStorage.
// ─────────────────────────────────────────────────────────────────────────

const QUEUE_KEY = 'event_queue';

type QueuedEvent = { type: string; payload: Record<string, unknown>; occurred_at: string };

/** Record a behavioural event (queued locally, flushed when possible). */
export async function track(type: string, payload: Record<string, unknown> = {}): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    const queue: QueuedEvent[] = raw ? JSON.parse(raw) : [];
    queue.push({ type, payload, occurred_at: new Date().toISOString() });
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // ignore — never let analytics break a user action
  }
  flushEvents().catch(() => {});
}

/** Drain the local event queue into Supabase. No-op when logged out / offline. */
export async function flushEvents(): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;

  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  const queue: QueuedEvent[] = raw ? JSON.parse(raw) : [];
  if (queue.length === 0) return;

  const rows = queue.map((e) => ({
    user_id: session.user.id,
    type: e.type,
    payload: e.payload,
    platform: Platform.OS,
    occurred_at: e.occurred_at,
  }));

  const { error } = await supabase.from('events').insert(rows);
  if (!error) await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify([]));
}

function routineType(icon: string): 'am' | 'pm' | 'custom' {
  if (icon === 'sun') return 'am';
  if (icon === 'moon') return 'pm';
  return 'custom';
}

/**
 * Mirror the user's current local state to Supabase. Routines/items/shelf use
 * a delete-and-replace strategy so the cloud always matches the device. Doubles
 * as the first-login backfill — whatever's local gets pushed up.
 */
export async function syncSnapshot(args: {
  routines: Routine[];
  customProducts: RoutineProduct[];
  stats: { xp: number; streak: number; longest: number; checkIns: number };
}): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  const uid = session.user.id;

  // 1) Gamification mirror on the profile row.
  await supabase
    .from('profiles')
    .update({
      xp: args.stats.xp,
      streak: args.stats.streak,
      longest_streak: args.stats.longest,
      check_ins: args.stats.checkIns,
    })
    .eq('id', uid);

  // 2) Routines + items (delete-and-replace; routine_items cascade on delete).
  await supabase.from('routines').delete().eq('user_id', uid);
  for (const r of args.routines) {
    const { data: inserted, error } = await supabase
      .from('routines')
      .insert({
        user_id: uid,
        name: r.name,
        type: routineType(r.icon),
        reminder_time: r.reminderTime,
        frequency: r.frequency,
        created_at: r.createdAt,
      })
      .select('id')
      .single();
    if (error || !inserted) continue;

    if (r.products.length > 0) {
      const items = r.products.map((p, i) => ({
        routine_id: inserted.id,
        user_id: uid,
        product_id: p.isDeconstruct ? p.id : null,
        product_name: p.name,
        custom_product_name: p.isDeconstruct ? null : p.name,
        brand: p.isDeconstruct ? 'Deconstruct' : null,
        category: p.category,
        step_order: i,
      }));
      await supabase.from('routine_items').insert(items);
    }
  }

  // 3) Shelf = the products users add themselves (incl. competitor intel).
  await supabase.from('shelf_items').delete().eq('user_id', uid);
  if (args.customProducts.length > 0) {
    const shelf = args.customProducts.map((p) => ({
      user_id: uid,
      product_id: p.isDeconstruct ? p.id : null,
      product_name: p.name,
      custom_product_name: p.isDeconstruct ? null : p.name,
      brand: p.isDeconstruct ? 'Deconstruct' : null,
      category: p.category,
      status: 'active',
    }));
    await supabase.from('shelf_items').insert(shelf);
  }
}
