import React from 'react';
import { Link } from '@tanstack/react-router';
import { Upload } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';

export const HomePage: React.FC = () => (
  <div className="mx-auto max-w-2xl">
    <PageHeader
      title="Overview"
      description="Start with your API file. Your test runs will show up here."
    />
    <Button asChild className="mt-8">
      <Link to="/upload">
        <Upload />
        Add your API file
      </Link>
    </Button>
  </div>
);
