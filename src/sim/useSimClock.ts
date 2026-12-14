import { useCallback, useEffect, useRef, useState } from 'react';

export interface SimClockOptions {
  /** Model seconds at which the run ends. */
  duration: number;
  /** Model seconds per real second. */
  speed?: number;
  /** Model times at which the clock pauses automatically (measurement points). */
  stops?: number[];
  onStop?: (t: number) => void;
  onFinish?: () => void;
}

export type ClockStatus = 'idle' | 'running' | 'paused' | 'finished';

/**
 * requestAnimationFrame clock in *model time*. Deterministic: callers compute state from `t`.
 */
export function useSimClock({ duration, speed = 1, stops = [], onStop, onFinish }: SimClockOptions) {
  const [t, setT] = useState(0);
  const [status, setStatus] = useState<ClockStatus>('idle');
  const [speedState, setSpeed] = useState(speed);
  const raf = useRef<number | null>(null);
  const last = useRef<number | null>(null);
  const tRef = useRef(0);
  const passed = useRef<Set<number>>(new Set());
  const cb = useRef({ onStop, onFinish, stops, duration, speed: speedState });
  cb.current = { onStop, onFinish, stops, duration, speed: speedState };

  const cancel = () => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    last.current = null;
  };

  const tick = useCallback((now: number) => {
    if (last.current === null) last.current = now;
    const dt = ((now - last.current) / 1000) * cb.current.speed;
    last.current = now;
    let next = tRef.current + dt;
    const stop = cb.current.stops.find((s) => !passed.current.has(s) && tRef.current < s && next >= s);
    if (stop !== undefined) {
      next = stop;
      passed.current.add(stop);
      tRef.current = next;
      setT(next);
      cancel();
      setStatus('paused');
      cb.current.onStop?.(stop);
      return;
    }
    if (next >= cb.current.duration) {
      tRef.current = cb.current.duration;
      setT(cb.current.duration);
      cancel();
      setStatus('finished');
      cb.current.onFinish?.();
      return;
    }
    tRef.current = next;
    setT(next);
    raf.current = requestAnimationFrame(tick);
  }, []);

  const play = useCallback(() => {
    if (tRef.current >= cb.current.duration) return;
    cancel();
    setStatus('running');
    raf.current = requestAnimationFrame(tick);
  }, [tick]);

  const pause = useCallback(() => {
    cancel();
    setStatus((s) => (s === 'running' ? 'paused' : s));
  }, []);

  const reset = useCallback(() => {
    cancel();
    tRef.current = 0;
    passed.current = new Set();
    setT(0);
    setStatus('idle');
  }, []);

  /** Jump to the end (e.g. «Соңына дейін»). */
  const finish = useCallback(() => {
    cancel();
    tRef.current = cb.current.duration;
    setT(cb.current.duration);
    setStatus('finished');
    cb.current.onFinish?.();
  }, []);

  useEffect(() => cancel, []);

  return { t, status, play, pause, reset, finish, speed: speedState, setSpeed, running: status === 'running' };
}
