import 'server-only';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';

const DIR = path.join(process.cwd(), 'src', 'content', 'guides');

export interface GuideMeta {
  slug: string;
  title: string;
  description: string;
  minutes: number;
  topic: 'tv' | 'monitor';
}

const TV_FIRST = [
  'tv-size-buying-guide',
  'tv-size-comparison',
  'cinema-experience-fov',
  'tv-mounting-height',
  'projector-vs-tv',
  'why-8k-is-unnecessary',
];

function parse(slug: string, md: string): GuideMeta {
  const title = /^#\s+(.+)$/m.exec(md)?.[1]?.trim() ?? slug;
  const body = md.replace(/^#\s+.+$/m, '').trim();
  const firstPara = body.split(/\n\s*\n/).find((p) => p.trim() && !p.startsWith('#')) ?? '';
  const description = firstPara.replace(/[*_`>#]/g, '').replace(/\s+/g, ' ').trim();
  const words = md.split(/\s+/).length;
  const topic = /monitor|ppi|ultrawide|1440p|refresh|aspect/.test(slug) ? 'monitor' : 'tv';
  return { slug, title, description: description.length > 158 ? description.slice(0, 155).replace(/\s+\S*$/, '') + '…' : description, minutes: Math.max(2, Math.round(words / 230)), topic };
}

export function listGuides(): GuideMeta[] {
  const slugs = readdirSync(DIR)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, ''));
  const rank = (s: string) => {
    const i = TV_FIRST.indexOf(s);
    return i === -1 ? 100 : i;
  };
  return slugs
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((slug) => parse(slug, readFileSync(path.join(DIR, `${slug}.md`), 'utf8')));
}

export function getGuide(slug: string): (GuideMeta & { html: string; modified: string }) | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    const file = path.join(DIR, `${slug}.md`);
    const md = readFileSync(file, 'utf8');
    // content is our own markdown, rendered once at build time
    return {
      ...parse(slug, md),
      html: marked.parse(md, { async: false }) as string,
      modified: statSync(file).mtime.toISOString().slice(0, 10),
    };
  } catch {
    return null;
  }
}
