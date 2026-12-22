import React from 'react';

export interface PageHeaderProps {
  title: string;
  description?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description }) => (
  <div>
    <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
    {description && <p className="mt-2 text-muted-foreground">{description}</p>}
  </div>
);
