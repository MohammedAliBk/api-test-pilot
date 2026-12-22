import React from 'react';
import { Check } from 'lucide-react';
import { CodeSection, SheetSection } from '@/components/SheetSection';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { Endpoint } from '@/lib/api';
import type { CaseDetails } from '../api/queries';
import { describeAssertion } from '../describe';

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
              <SheetDescription className="break-all font-mono text-[13px] font-medium">
                {item.endpoint.httpMethod} {item.endpoint.path}
              </SheetDescription>
            </SheetHeader>

            {item.testCase.description && <p className="text-sm">{item.testCase.description}</p>}

            <SheetSection title="Checks">
              <ul className="grid gap-2 text-sm text-muted-foreground">
                {item.testCase.assertions.map((assertion) => (
                  <li key={assertion.id} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {describeAssertion(assertion)}
                  </li>
                ))}
              </ul>
            </SheetSection>

            {parts.map(([title, json]) => (
              <CodeSection key={title} title={title} value={json} />
            ))}

            {item.scenario.testCases.length > 1 && (
              <SheetSection title="Scenario">
                <p className="text-sm text-muted-foreground">
                  Step {item.step} of {item.scenario.testCases.length} in "{item.scenario.name}". The
                  steps run in order.
                </p>
              </SheetSection>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};
