import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

// Saves study data to the signed-in person's account (table public.user_data) so it follows them
// to any device. The app still reads and writes the local copy first; this keeps the two in step.
// Guests are not synced. Their data is uploaded when they create an account or log in.

const KEYS = {
  history: 'tutorly_history',
  decks: 'tutorly_decks',
  summaries: 'tutorly_summaries',
  writing: 'tutorly_writing',
  chats: 'tutorly_tutor_chats',
} as const;
export type SyncKind = keyof typeof KEYS;
const KINDS = Object.keys(KEYS) as SyncKind[];

/** The account the local data was last synced with. */
const OWNER_KEY = 'tutorly_sync_owner';

type Item = { id: string; [key: string]: unknown };

async function accountId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  return user && !user.is_anonymous ? user.id : null;
}

async function readLocal(kind: SyncKind): Promise<Item[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS[kind]);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x) => x && typeof x.id === 'string') : [];
  } catch {
    return [];
  }
}

/** Photos taken on this phone are stored as large inline images or local file paths; neither belongs in the account. */
function forUpload(value: unknown): unknown {
  if (typeof value === 'string') {
    if (value.startsWith('data:') && value.length > 2000) return '';
    if (value.startsWith('file:') || value.startsWith('blob:')) return '';
    return value;
  }
  if (Array.isArray(value)) return value.map(forUpload);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, forUpload(v)]));
  }
  return value;
}

function when(item: Item): number {
  const v = item.timestamp ?? item.updatedAt ?? item.createdAt;
  const t = typeof v === 'string' || typeof v === 'number' ? new Date(v).getTime() : NaN;
  return Number.isFinite(t) ? t : 0;
}

async function upload(userId: string, kind: SyncKind, items: Item[]): Promise<void> {
  if (!items.length) return;
  const rows = items.map((item) => ({
    user_id: userId,
    kind,
    item_id: item.id,
    data: forUpload(item),
    updated_at: new Date().toISOString(),
  }));
  const { error } = await supabase.from('user_data').upsert(rows);
  if (error) throw error;
}

const timers: Partial<Record<SyncKind, ReturnType<typeof setTimeout>>> = {};

/** Call after saving locally. Uploads that kind a moment later, if someone is signed in. */
export function notifyChanged(kind: SyncKind): void {
  clearTimeout(timers[kind]);
  timers[kind] = setTimeout(async () => {
    try {
      const id = await accountId();
      if (id) await upload(id, kind, await readLocal(kind));
    } catch {
      // Offline or the table is not there yet: the next full sync catches up.
    }
  }, 1500);
}

/** Call after deleting locally, so the item does not come back from the account. */
export async function notifyDeleted(kind: SyncKind, ids: string[]): Promise<void> {
  try {
    const id = await accountId();
    if (!id || !ids.length) return;
    await supabase.from('user_data').delete().eq('user_id', id).eq('kind', kind).in('item_id', ids);
  } catch {
    // Best effort.
  }
}

const listeners = new Set<() => void>();

/** Calls back after a sync changes the local copy, so open screens can reload. */
export function onSynced(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

let running: Promise<void> | null = null;

/**
 * Two-way sync for the signed-in account: adds account items missing here, and uploads items made here.
 * If this device last synced with a different account, its local copy is replaced by this account's data.
 */
export function syncNow(): Promise<void> {
  if (!running) {
    running = (async () => {
      const id = await accountId();
      if (!id) return;
      const owner = await AsyncStorage.getItem(OWNER_KEY).catch(() => null);
      const sameOwner = !owner || owner === id; // no owner yet: guest data, which joins this account
      const { data, error } = await supabase.from('user_data').select('kind, item_id, data');
      if (error) throw error;
      for (const kind of KINDS) {
        const remote = (data ?? []).filter((r) => r.kind === kind).map((r) => r.data as Item);
        const local = sameOwner ? await readLocal(kind) : [];
        const byId = new Map<string, Item>();
        for (const item of remote) byId.set(item.id, item);
        for (const item of local) {
          // Keep this device's copy when both have one: it still has the photo.
          byId.set(item.id, item);
        }
        const merged = [...byId.values()].sort((a, b) => when(b) - when(a));
        await AsyncStorage.setItem(KEYS[kind], JSON.stringify(merged));
        const remoteIds = new Set(remote.map((r) => r.id));
        await upload(id, kind, local.filter((item) => !remoteIds.has(item.id)));
      }
      await AsyncStorage.setItem(OWNER_KEY, id);
      listeners.forEach((cb) => cb());
    })().finally(() => {
      running = null;
    });
  }
  return running;
}

/** Keeps the account in step: syncs on start-up and whenever someone signs in. */
export function startCloudSync(onSynced?: () => void): () => void {
  const run = () => syncNow().then(() => onSynced?.()).catch(() => undefined);
  run();
  const { data } = supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_IN') run();
  });
  return () => data.subscription.unsubscribe();
}
