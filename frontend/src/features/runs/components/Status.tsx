import React from 'react';
import {
  Ban,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleSlash,
  CircleX,
  Loader2,
  type LucideIcon,
} from 'lucide-react';
import type { TestResultStatus, TestRunStatus } from '@/lib/api';
import { cn } from '@/lib/utils';

type AnyStatus = TestRunStatus | TestResultStatus;

const STATUS: Record<AnyStatus, { icon: LucideIcon; label: string; className: string }> = {
  Queued: { icon: CircleDashed, label: 'Waiting to start', className: 'text-muted-foreground' },
  Pending: { icon: CircleDashed, label: 'Waiting', className: 'text-muted-foreground' },
  Running: { icon: Loader2, label: 'Running', className: 'text-primary' },
  Passed: { icon: CircleCheck, label: 'Passed', className: 'text-semantic-success' },
  Failed: { icon: CircleX, label: 'Failed', className: 'text-destructive' },
  Error: { icon: CircleAlert, label: 'Could not run', className: 'text-destructive' },
  Skipped: { icon: CircleSlash, label: 'Skipped', className: 'text-muted-foreground' },
  Cancelled: { icon: Ban, label: 'Cancelled', className: 'text-muted-foreground' },
};

/** An icon with its label, so the meaning never rests on colour alone. */
export const Status: React.FC<{ status: AnyStatus; className?: string }> = ({
  status,
  className,
}) => {
  const { icon: Icon, label, className: color } = STATUS[status];
  return (
    <span className={cn('flex shrink-0 items-center gap-2 text-sm', color, className)}>
      <Icon
        className={cn('size-4 shrink-0', status === 'Running' && 'animate-spin motion-reduce:animate-none')}
        aria-hidden="true"
      />
      {label}
    </span>
  );
};
