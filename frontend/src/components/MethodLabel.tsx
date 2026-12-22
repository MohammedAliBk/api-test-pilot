import React from 'react';
import type { HttpMethod } from '@/lib/api';
import { cn } from '@/lib/utils';

const COLOR: Partial<Record<HttpMethod, string>> = {
  DELETE: 'text-destructive',
  GET: 'text-muted-foreground',
};

export const MethodLabel: React.FC<{ method: HttpMethod }> = ({ method }) => (
  <span className={cn('w-16 shrink-0 font-mono text-[13px] font-semibold', COLOR[method] ?? 'text-primary')}>
    {method}
  </span>
);
