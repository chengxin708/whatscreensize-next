'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_FLOW, flowQuery, onFlowChange, readFlow, saveFlow, type TvFlow } from './flow';
import { pageLang, rememberUnit } from './unitPref';
import { mirrorQuery, TV_PAGES } from './urlState';

/** Shared TV-flow answers for any step. `ready` is false during SSR / first paint. */
export function useTvFlow() {
  const [flow, setFlow] = useState<TvFlow>(DEFAULT_FLOW);
  const [ready, setReady] = useState(false);
  const latest = useRef<TvFlow>(DEFAULT_FLOW);

  useEffect(() => {
    const f = readFlow(true);
    latest.current = f;
    setFlow(f);
    saveFlow(f); // adopt answers that arrived through a shared link
    setReady(true);
    return onFlowChange(() => {
      const next = readFlow();
      latest.current = next;
      setFlow(next);
    });
  }, []);

  // save and notify outside React's render/updater phase: other components
  // listening for flow changes must not update while this one renders
  const update = useCallback((patch: Partial<TvFlow>) => {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setFlow(next);
    if (patch.u) rememberUnit(pageLang(), patch.u);
    saveFlow(next);
    mirrorQuery(flowQuery(next), TV_PAGES);
  }, []);

  return { flow, update, ready };
}
