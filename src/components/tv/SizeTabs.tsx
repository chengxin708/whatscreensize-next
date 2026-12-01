import Link from 'next/link';
import type { Lang } from '@/lib/i18n/copy';
import { tvSizePath } from '@/lib/i18n/paths';
import { ScrollCurrentIntoView } from './ScrollCurrentIntoView';

/** Size switcher at the top of every "Best TVs" page. */
export function SizeTabs({ lang, sizes, current, label }: { lang: Lang; sizes: number[]; current: number; label: string }) {
  return (
    <nav aria-label={label}>
      <p className="text-[15px] text-ink-2 mb-2">{label}</p>
      <ScrollCurrentIntoView>
        <ul className="seg !flex-nowrap md:!flex-wrap pb-1">
        {sizes.map((s) => (
          <li key={s} className="shrink-0">
            <Link href={tvSizePath(lang, s)} aria-current={s === current ? 'page' : undefined} className="num font-semibold">
              {s}&quot;
            </Link>
          </li>
        ))}
        </ul>
      </ScrollCurrentIntoView>
    </nav>
  );
}
