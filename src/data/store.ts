import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { DexieStore } from './dexieStore';
import type { DataStore } from './DataStore';

/** The single store instance used by the app. */
export const store: DataStore & { db: DexieStore['db'] } = new DexieStore();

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
