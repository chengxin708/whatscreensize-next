import 'server-only';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import type { Lang } from '@/lib/i18n/copy';

const DIR = path.join(process.cwd(), 'src', 'content', 'guides');

export interface GuideMeta {
  slug: string;
  title: string;
  description: string;
  minutes: number;
  topic: 'tv' | 'monitor';
  /** language the text is actually in (a Chinese page falls back to English until translated) */
  contentLang: Lang;
}

const TV_FIRST = [
  'tv-size-buying-guide',
  'tv-size-comparison',
  'cinema-experience-fov',
  'tv-mounting-height',
  'projector-vs-tv',
  'why-8k-is-unnecessary',
];

function fileFor(slug: string, lang: Lang): { file: string; contentLang: Lang } {
  const zh = path.join(DIR, 'zh', `${slug}.md`);
  if (lang === 'zh' && existsSync(zh)) return { file: zh, contentLang: 'zh' };
  return { file: path.join(DIR, `${slug}.md`), contentLang: 'en' };
}

function parse(slug: string, md: string, contentLang: Lang): GuideMeta {
  const title = /^#\s+(.+)$/m.exec(md)?.[1]?.trim() ?? slug;
  const body = md.replace(/^#\s+.+$/m, '').trim();
  const firstPara = body.split(/\n\s*\n/).find((p) => p.trim() && !p.startsWith('#')) ?? '';
  const description = firstPara.replace(/[*_`>#]/g, '').replace(/\s+/g, ' ').trim();
  const max = contentLang === 'zh' ? 90 : 158;
  const short =
    description.length > max
      ? (contentLang === 'zh' ? description.slice(0, max - 1) : description.slice(0, max - 3).replace(/\s+\S*$/, '')) + '…'
      : description;
  // Chinese reads ~400 characters a minute; English ~230 words
  const minutes =
    contentLang === 'zh' ? Math.round(md.replace(/\s/g, '').length / 400) : Math.round(md.split(/\s+/).length / 230);
  const topic = /monitor|ppi|ultrawide|1440p|refresh|aspect/.test(slug) ? 'monitor' : 'tv';
  return { slug, title, description: short, minutes: Math.max(2, minutes), topic, contentLang };
}

export function guideSlugs(): string[] {
  const rank = (s: string) => {
    const i = TV_FIRST.indexOf(s);
    return i === -1 ? 100 : i;
  };
  return readdirSync(DIR)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, ''))
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

export function hasTranslation(slug: string): boolean {
  return existsSync(path.join(DIR, 'zh', `${slug}.md`));
}

export function listGuides(lang: Lang = 'en'): GuideMeta[] {
  return guideSlugs().map((slug) => {
    const { file, contentLang } = fileFor(slug, lang);
    return parse(slug, readFileSync(file, 'utf8'), contentLang);
  });
}

export function getGuide(slug: string, lang: Lang = 'en'): (GuideMeta & { html: string; modified: string }) | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    const { file, contentLang } = fileFor(slug, lang);
    const md = readFileSync(file, 'utf8');
    // content is our own markdown, rendered once at build time
    return {
      ...parse(slug, md, contentLang),
      html: marked.parse(md, { async: false }) as string,
      modified: statSync(file).mtime.toISOString().slice(0, 10),
    };
  } catch {
    return null;
  }
}
