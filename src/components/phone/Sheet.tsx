'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';

/** A panel that slides over the bottom of the screen: filters, the sections menu, the size list. */
export function Sheet({
  label,
  closeLabel,
  onClose,
  children,
}: {
  label: string;
  closeLabel: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      before?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button
        type="button"
        aria-label={closeLabel}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[rgba(22,26,34,0.45)]"
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="relative mx-auto max-h-[86%] w-full max-w-[560px] overflow-y-auto rounded-t-[18px] bg-white px-4 pt-4 pb-[max(12px,env(safe-area-inset-bottom))] focus:outline-none"
      >
        {children}
      </div>
    </div>
  );
}

/** A pill option inside a sheet or a chip row. */
export function Chip({ on, onClick, href, children }: { on: boolean; onClick?: () => void; href?: string; children: React.ReactNode }) {
  const cls = `inline-flex h-11 shrink-0 items-center rounded-full px-3.5 text-[14px] font-semibold no-underline whitespace-nowrap ${
    on ? 'bg-ink text-white' : 'bg-white text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]'
  }`;
  if (href)
    return (
      <Link href={href} aria-current={on ? 'page' : undefined} onClick={onClick} className={cls}>
        {children}
      </Link>
    );
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cls}>
      {children}
    </button>
  );
}
