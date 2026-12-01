import { SiteShell } from '@/components/site/SiteShell';
import { HtmlLang } from '@/components/site/HtmlLang';

export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <HtmlLang lang="en" />
      <SiteShell lang="en">{children}</SiteShell>
    </>
  );
}
