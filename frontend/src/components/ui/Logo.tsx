import React from 'react';
import emblem from '@/assets/emblem.png';
import { cn } from '@/lib/utils';

/** The brand emblem in the current text colour. Pair it with the product name in text. */
export const Logo: React.FC<{ className?: string }> = ({ className }) => (
  <span
    aria-hidden="true"
    className={cn('inline-block size-5 shrink-0 bg-current', className)}
    style={{ mask: `url("${emblem}") center / contain no-repeat` }}
  />
);
