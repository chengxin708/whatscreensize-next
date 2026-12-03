'use client';

import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdUnit({
  client,
  slot,
  label,
  className,
}: {
  client: string;
  slot: string;
  label: string;
  className?: string;
}) {
  const insRef = useRef<HTMLModElement>(null);
  const pushedRef = useRef(false);

  useEffect(() => {
    if (pushedRef.current) return;
    const el = insRef.current;
    if (!el || el.getAttribute('data-adsbygoogle-status')) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Blocked by an ad-blocker or script not loaded; fail silently without breaking the page.
    }
  }, [client, slot]);

  return (
    <aside
      aria-label={label}
      className={`ad-slot border-y border-line py-4 ${className ?? ''}`.trim()}
    >
      <p className="mb-2 text-[12px] tracking-wide text-ink-3">{label}</p>
      <div className="min-h-[100px] w-full overflow-hidden">
        <ins
          ref={insRef}
          className="adsbygoogle block"
          style={{ display: 'block' }}
          data-ad-client={client}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
