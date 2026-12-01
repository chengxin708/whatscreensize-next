import { SiteShell } from '@/components/site/SiteShell';
import { HtmlLang } from '@/components/site/HtmlLang';

export default function ChineseLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* one root layout serves both languages: set lang before paint on first load, and after client navigation */}
      <script dangerouslySetInnerHTML={{ __html: "document.documentElement.lang='zh-CN'" }} />
      <HtmlLang lang="zh-CN" />
      <SiteShell lang="zh">{children}</SiteShell>
    </>
  );
}
