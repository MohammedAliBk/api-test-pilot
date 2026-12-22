import React from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { ImportSteps } from '@/features/import';

export const ImportPage: React.FC = () => (
  <div className="mx-auto flex max-w-2xl flex-col md:h-full">
    <PageHeader
      title="Import your API"
      description="We read the file and write tests for the endpoints you choose."
    />
    <ImportSteps />
  </div>
);
