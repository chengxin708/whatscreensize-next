import Link from 'next/link';
import { SiteShell } from '@/components/site/SiteShell';
import { copyFor } from '@/lib/i18n/copy';

export default function NotFound() {
  const t = copyFor('en');
  return (
    <SiteShell lang="en">
      <section className="pt-16 pb-10">
        <h1 className="cond text-[48px] md:text-[72px] font-[820] leading-none">{t.notFound.title}</h1>
        <p className="mt-4 text-[18px] text-ink-2 max-w-[50ch]">{t.notFound.body}</p>
        <p className="mt-8">
          <Link href="/" className="btn">{t.notFound.home}</Link>
        </p>
      </section>
    </SiteShell>
  );
}
