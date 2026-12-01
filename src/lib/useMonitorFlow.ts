'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_MONITOR_FLOW,
  onMonitorFlowChange,
  readMonitorFlow,
  saveMonitorFlow,
  type MonitorFlow,
} from './monitorFlow';

export function useMonitorFlow() {
  const [flow, setFlow] = useState<MonitorFlow>(DEFAULT_MONITOR_FLOW);
  const [ready, setReady] = useState(false);
  const latest = useRef<MonitorFlow>(DEFAULT_MONITOR_FLOW);

  useEffect(() => {
    const f = readMonitorFlow(true);
    latest.current = f;
    setFlow(f);
    saveMonitorFlow(f);
    setReady(true);
    return onMonitorFlowChange(() => {
      const next = readMonitorFlow();
      latest.current = next;
      setFlow(next);
    });
  }, []);

  const update = useCallback((patch: Partial<MonitorFlow>) => {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setFlow(next);
    saveMonitorFlow(next);
  }, []);

  return { flow, update, ready };
}
