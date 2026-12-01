/**
 * Mark: a 16:9 screen with its diagonal measured by a strip of tape.
 * TV sizes are measured on the diagonal — that is the whole idea of the site.
 */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size * (16 / 11)} height={size} viewBox="0 0 32 22" aria-hidden="true" focusable="false">
      <rect x="1.25" y="1.25" width="29.5" height="17.5" rx="2" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path d="M5 15.5 L27 4.5" stroke="#FFC20E" strokeWidth="3.4" strokeLinecap="butt" />
      {[0.22, 0.4, 0.58, 0.76].map((t) => {
        const x = 5 + 22 * t;
        const y = 15.5 - 11 * t;
        return <path key={t} d={`M${x - 0.6} ${y - 1.2} L${x + 0.6} ${y + 1.2}`} stroke="#161A22" strokeWidth="0.8" />;
      })}
      <rect x="11" y="20" width="10" height="2" rx="1" fill="currentColor" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5 text-ink">
      <LogoMark />
      <span className="cond text-[21px] md:text-[22px] font-[780] leading-none tracking-[-0.005em] whitespace-nowrap">My Screen Size Calculator</span>
    </span>
  );
}
