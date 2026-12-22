import React from 'react';
import { prettyJson } from '@/lib/prettyJson';

export const SheetSection: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <section className="grid gap-2">
    <h3 className="text-sm font-medium">{title}</h3>
    {children}
  </section>
);

/** A titled block of JSON or plain text. Renders nothing without a value. */
export const CodeSection: React.FC<{ title: string; value: string | null | undefined }> = ({
  title,
  value,
}) =>
  value ? (
    <SheetSection title={title}>
      <pre className="overflow-x-auto rounded-md border bg-muted p-3 font-mono text-xs leading-5">
        {prettyJson(value)}
      </pre>
    </SheetSection>
  ) : null;
