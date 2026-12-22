import React from 'react';
import { Check } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { Endpoint } from '@/lib/api';
import type { CaseDetails } from '../api/queries';
import { describeAssertion, prettyJson } from '../describe';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="grid gap-2">
    <h3 className="text-sm font-medium">{title}</h3>
    {children}
  </section>
);

export interface CaseSheetProps {
  open: boolean;
  onClose: () => void;
  /** Stays set while the panel slides out. */
  item: (CaseDetails & { endpoint: Endpoint }) | null;
}

export const CaseSheet: React.FC<CaseSheetProps> = ({ open, onClose, item }) => {
  const request = item?.testCase.request;
  const parts = [
    ['Path parameters', request?.pathParametersJson],
    ['Query parameters', request?.queryParametersJson],
    ['Headers', request?.headersJson],
    ['Body', request?.bodyJson],
  ] as const;

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="flex w-full flex-col gap-6 overflow-y-auto sm:max-w-lg">
        {item && (
          <>
            <SheetHeader className="pr-6 text-left">
              <SheetTitle>{item.testCase.name}</SheetTitle>
              <SheetDescription className="break-all font-mono text-xs">
                {item.endpoint.httpMethod} {item.endpoint.path}
              </SheetDescription>
            </SheetHeader>

            {item.testCase.description && <p className="text-sm">{item.testCase.description}</p>}

            <Section title="Checks">
              <ul className="grid gap-2 text-sm text-muted-foreground">
                {item.testCase.assertions.map((assertion) => (
                  <li key={assertion.id} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {describeAssertion(assertion)}
                  </li>
                ))}
              </ul>
            </Section>

            {parts.map(
              ([title, json]) =>
                json && (
                  <Section key={title} title={title}>
                    <pre className="overflow-x-auto rounded-md border bg-muted p-3 font-mono text-xs leading-5">
                      {prettyJson(json)}
                    </pre>
                  </Section>
                )
            )}

            {item.scenario.testCases.length > 1 && (
              <Section title="Scenario">
                <p className="text-sm text-muted-foreground">
                  Step {item.step} of {item.scenario.testCases.length} in "{item.scenario.name}". The
                  steps run in order.
                </p>
              </Section>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};
