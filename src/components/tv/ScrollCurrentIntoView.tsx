'use client';

import { useEffect, useRef } from 'react';

/** Keeps the active size tab visible inside a horizontally scrolling row. */
export function ScrollCurrentIntoView({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const current = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el || !current) return;
    el.scrollLeft = current.offsetLeft - el.clientWidth / 2 + current.offsetWidth / 2;
  }, []);
  return (
    <div ref={ref} className="scroll-x -mx-5 px-5 md:mx-0 md:px-0">
      {children}
    </div>
  );
}
