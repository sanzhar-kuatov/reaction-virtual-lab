import type { ExperimentId } from '@/content/types';
import type { Attempt } from '@/data/types';

export type ExpStatus = 'new' | 'inProgress' | 'done';

export function statusByExperiment(attempts: Attempt[]) {
  const map = new Map<ExperimentId, { status: ExpStatus; open?: Attempt; count: number; completed: number }>();
  for (const a of attempts) {
    const cur = map.get(a.experimentId) ?? { status: 'new' as ExpStatus, count: 0, completed: 0 };
    cur.count++;
    if (a.stage === 'done') cur.completed++;
    else if (!cur.open || a.attemptNo > cur.open.attemptNo) cur.open = a;
    map.set(a.experimentId, cur);
  }
  for (const v of map.values()) v.status = v.open ? 'inProgress' : v.completed ? 'done' : 'new';
  return map;
}
