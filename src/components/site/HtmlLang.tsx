'use client';

import { useEffect } from 'react';

/** Keeps <html lang> right after client-side navigation between /, and /zh. */
export function HtmlLang({ lang }: { lang: string }) {
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}
