import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { CLOUD, supabase, TEACHER_CLOUD, TEACHER_FLAG } from '@/cloud/config';
import { SyncingLocalStore } from '@/cloud/studentSync';
import { CloudTeacherStore } from '@/cloud/teacherStore';
import { DexieStore } from './dexieStore';
import type { DataStore } from './DataStore';

/**
 * The single store instance used by the app, chosen once at start-up:
 *  • no server configured → this browser's IndexedDB (the original behaviour);
 *  • server configured, student device → IndexedDB + upload queue (SyncingLocalStore);
 *  • server configured, teacher signed in → server data held in memory (CloudTeacherStore).
 */
export const store: DataStore & { db: DexieStore['db'] } = TEACHER_CLOUD
  ? new CloudTeacherStore(supabase())
  : CLOUD
    ? new SyncingLocalStore()
    : new DexieStore();

/** Runs before the first render. */
export async function initStore() {
  if (store instanceof CloudTeacherStore) {
    const { data } = await supabase().auth.getSession();
    if (!data.session) {
      // The sign-in ended (tab restored, token expired): back to the normal view.
      sessionStorage.removeItem(TEACHER_FLAG);
      location.reload();
      return new Promise<void>(() => {});
    }
    try {
      await store.load();
    } catch (e) {
      store.loadError = e instanceof Error ? e.message : String(e);
    }
  } else if (store instanceof SyncingLocalStore) {
    store.start(supabase());
  }
}

/**
 * Subscribe to a Dexie query; re-runs whenever the underlying tables change.
 * Returns `undefined` while the first result is loading.
 */
export function useLive<T>(query: () => Promise<T>, deps: unknown[]): T | undefined {
  const [value, setValue] = useState<T | undefined>(undefined);
  useEffect(() => {
    const sub = liveQuery(query).subscribe({
      next: (v) => setValue(v),
      error: (e) => console.error(e),
    });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}
