'use client';

import { useEffect, useState } from 'react';

/**
 * The model last looked at in each flow, so the third step ("worth it?") in the phone's
 * top bar has somewhere to go from screens one and two.
 */
export interface LastTv {
  size: number;
  family: string;
}

const TV_KEY = 'wss-tv-model';
const MONITOR_KEY = 'wss-monitor-model';

export function rememberTv(m: LastTv): void {
  localStorage.setItem(TV_KEY, JSON.stringify(m));
}

export function rememberMonitor(slug: string): void {
  localStorage.setItem(MONITOR_KEY, slug);
}

function readTv(): LastTv | null {
  try {
    const v = JSON.parse(localStorage.getItem(TV_KEY) ?? 'null');
    return v && v.size > 0 && typeof v.family === 'string' && /^[a-z0-9-]+$/.test(v.family)
      ? { size: Number(v.size), family: v.family }
      : null;
  } catch {
    return null;
  }
}

export function useLastTv(): LastTv | null {
  const [m, setM] = useState<LastTv | null>(null);
  useEffect(() => setM(readTv()), []);
  return m;
}

export function useLastMonitor(): string | null {
  const [slug, setSlug] = useState<string | null>(null);
  useEffect(() => {
    const v = localStorage.getItem(MONITOR_KEY);
    setSlug(v && /^[a-z0-9-]+$/.test(v) ? v : null);
  }, []);
  return slug;
}
