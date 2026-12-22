import React from 'react';
import { CircleAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export const EmptyState: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="grid justify-items-center gap-4 rounded-md border border-dashed px-6 py-16 text-center text-sm text-muted-foreground">
    {children}
  </div>
);

export const LoadingRows: React.FC<{ label: string }> = ({ label }) => (
  <div className="grid gap-2" role="status" aria-label={label}>
    {Array.from({ length: 6 }, (_, index) => (
      <Skeleton key={index} className="h-10" />
    ))}
  </div>
);

export interface LoadErrorProps {
  title: string;
  error: Error | null;
  onRetry: () => void;
}

export const LoadError: React.FC<LoadErrorProps> = ({ title, error, onRetry }) => (
  <Alert variant="destructive">
    <CircleAlert className="size-4" />
    <AlertTitle>{title}</AlertTitle>
    <AlertDescription className="grid justify-items-start gap-3">
      {error?.message}
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </AlertDescription>
  </Alert>
);
