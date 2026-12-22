import React from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { CasesView, type CasesViewProps } from '@/features/cases';

export const CasesPage: React.FC<CasesViewProps> = (props) => (
  <div className="mx-auto flex max-w-5xl flex-col md:h-full">
    <PageHeader title="Test cases" description="Review what each test sends and expects." />
    <CasesView {...props} />
  </div>
);
