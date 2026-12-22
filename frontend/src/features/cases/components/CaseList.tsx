import React, { useState } from 'react';
import { MethodLabel } from '@/components/MethodLabel';
import { Badge } from '@/components/ui/badge';
import type { CaseGroup } from '../api/queries';
import { expectedStatus } from '../describe';
import { CaseSheet, type CaseSheetProps } from './CaseSheet';

export const CaseList: React.FC<{ groups: CaseGroup[] }> = ({ groups }) => {
  const [item, setItem] = useState<CaseSheetProps['item']>(null);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <div className="overflow-y-auto rounded-md border md:min-h-0">
        {groups.map(({ endpoint, cases }) => (
          <section key={endpoint.id} aria-label={`${endpoint.httpMethod} ${endpoint.path}`}>
            <h2 className="sticky top-0 flex items-center gap-3 border-b bg-muted px-4 py-2 text-sm">
              <MethodLabel method={endpoint.httpMethod} />
              <span className="min-w-0 break-all font-mono text-sm sm:truncate font-medium">{endpoint.path}</span>
              <span className="ml-auto shrink-0 text-xs font-normal text-muted-foreground">
                {cases.length}
              </span>
            </h2>
            <ul>
              {cases.map((details) => (
                <li key={details.testCase.id} className="border-b">
                  <button
                    type="button"
                    className="flex w-full items-center gap-4 px-4 py-2.5 text-left text-sm outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    onClick={() => {
                      setItem({ ...details, endpoint });
                      setIsOpen(true);
                    }}
                  >
                    <span className="min-w-0 flex-1 sm:truncate">{details.testCase.name}</span>
                    {!details.testCase.isEnabled && (
                      <Badge variant="outline" className="font-normal text-muted-foreground">
                        Off
                      </Badge>
                    )}
                    <span className="hidden w-24 shrink-0 text-muted-foreground sm:block">
                      {details.testCase.category}
                    </span>
                    <span className="w-24 shrink-0 text-right text-muted-foreground">
                      Expects {expectedStatus(details.testCase) ?? 'other'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <CaseSheet open={isOpen} onClose={() => setIsOpen(false)} item={item} />
    </>
  );
};
