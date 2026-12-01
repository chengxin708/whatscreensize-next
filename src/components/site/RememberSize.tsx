'use client';

import { useEffect } from 'react';
import { rememberSize } from './NavLinks';

/** Remember the size being looked at, so "Best TVs" in the nav returns to it. */
export function RememberSize({ size }: { size: number }) {
  useEffect(() => {
    rememberSize(size);
  }, [size]);
  return null;
}
