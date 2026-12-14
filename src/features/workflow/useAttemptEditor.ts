import { useCallback, useEffect, useRef, useState } from 'react';
import { store } from '@/data/store';
import type { Attempt } from '@/data/types';
import { useToast } from '@/components/ui';
import { onBeforeLangReload, tr } from '@/i18n';

/**
 * Local editable copy of an attempt with debounced autosave.
 * The repository refuses changes to a locked prediction, so the UI cannot silently alter it.
 */
/**
 * Local editable copy of an attempt with debounced autosave.
 * The repository refuses changes to a locked prediction, so the UI cannot silently alter it.
 */
export function useAttemptEditor(attemptId: string | undefined) {
  const [attempt, setAttempt] = useState<Attempt | null | undefined>(undefined);
  const [saving, setSaving] = useState<'idle' | 'pending' | 'saved' | 'error'>('idle');
  const current = useRef<Attempt | null>(null);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = useToast();

  useEffect(() => {
    let alive = true;
    setAttempt(undefined);
    current.current = null;
    if (!attemptId) return;
    store.getAttempt(attemptId).then((a) => {
      if (!alive) return;
      current.current = a ?? null;
      setAttempt(a ?? null);
    });
    return () => {
      alive = false;
    };
  }, [attemptId]);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!dirty.current || !current.current) return;
    dirty.current = false;
    try {
      await store.saveAttempt(current.current);
      setSaving('saved');
    } catch (e) {
      setSaving('error');
      toast(e instanceof Error ? e.message : tr("Сақтау кезінде қате шықты"), 'error');
    }
  }, [toast]);

  useEffect(() => () => void flush(), [flush]);
  // Save pending edits before a language switch reloads the page, and (best effort) when the page is hidden.
  useEffect(() => onBeforeLangReload(flush), [flush]);
  useEffect(() => {
    const onHide = () => void flush();
    window.addEventListener('pagehide', onHide);
    return () => window.removeEventListener('pagehide', onHide);
  }, [flush]);

  /** Apply a change. `immediate` saves at once and resolves when stored. */
  const update = useCallback(
    async (fn: (a: Attempt) => Attempt, immediate = false) => {
      if (!current.current) return;
      const next = fn(current.current);
      current.current = next;
      dirty.current = true;
      setAttempt(next);
      setSaving('pending');
      if (timer.current) clearTimeout(timer.current);
      if (immediate) await flush();
      else timer.current = setTimeout(() => void flush(), 500);
    },
    [flush],
  );

  return { attempt, update, saving, flush };
}
