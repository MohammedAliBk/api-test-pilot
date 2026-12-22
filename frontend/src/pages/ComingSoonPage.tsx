import React from 'react';
import { PageHeader } from '@/components/layout/PageHeader';

export interface ComingSoonPageProps {
  title: string;
  description: string;
}

/** Holds a route until its screen is built. */
export const ComingSoonPage: React.FC<ComingSoonPageProps> = ({ title, description }) => (
  <div className="mx-auto max-w-2xl">
    <PageHeader title={title} description={description} />
    <p className="mt-10 border-t pt-6 text-sm text-muted-foreground">This screen is not ready yet.</p>
  </div>
);
