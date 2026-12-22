import React from 'react';
import { CodeSection, SheetSection } from '@/components/SheetSection';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { describeAssertion, type CaseDetails } from '@/features/cases';
import type { TestResult } from '@/lib/api';
import { formatDuration } from '@/lib/format';
import { plainJson } from '@/lib/prettyJson';
import { Status } from './Status';

export interface ResultRow {
  result: TestResult;
  /** Missing when the test was deleted after the run. */
  details: CaseDetails | undefined;
  name: string;
  /** The method and the path, for example "GET /users". */
  target: string;
}

interface ResultSheetProps {
  open: boolean;
  onClose: () => void;
  /** Stays set while the panel slides out. */
  row: ResultRow | undefined;
}

export const ResultSheet: React.FC<ResultSheetProps> = ({ open, onClose, row }) => {
  const result = row?.result;
  const assertions = row?.details?.testCase.assertions;

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="flex w-full flex-col gap-6 overflow-y-auto sm:max-w-lg">
        {row && result && (
          <>
            <SheetHeader className="pr-6 text-left">
              <SheetTitle>{row.name}</SheetTitle>
              <SheetDescription className="break-all font-mono text-[13px] font-medium">
                {result.requestUrl ? `${result.requestMethod} ${result.requestUrl}` : row.target}
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <Status status={result.status} />
              {result.responseStatusCode !== null && <span>HTTP {result.responseStatusCode}</span>}
              {result.durationMilliseconds !== null && (
                <span>{formatDuration(result.durationMilliseconds)}</span>
              )}
              {result.attemptCount > 1 && <span>{result.attemptCount} attempts</span>}
            </div>

            {(result.errorMessage || result.skipReason) && (
              <p className="text-sm">{result.errorMessage || result.skipReason}</p>
            )}

            {result.assertionResults.length > 0 && (
              <SheetSection title="Checks">
                <ul className="divide-y rounded-md border text-sm">
                  {result.assertionResults.map((check) => {
                    const assertion = assertions?.find((a) => a.id === check.testAssertionId);
                    return (
                      <li key={check.id} className="grid gap-1 px-3 py-2.5">
                        <div className="flex items-start justify-between gap-4">
                          <span>{assertion ? describeAssertion(assertion) : check.assertionType}</span>
                          <Status status={check.status} />
                        </div>
                        {check.status === 'Failed' && (
                          <p className="text-muted-foreground">
                            {check.failureMessage ??
                              (check.actualValueJson && `Got ${plainJson(check.actualValueJson)}.`)}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </SheetSection>
            )}

            <CodeSection title="Response body" value={result.responseBody} />
            <CodeSection title="Response headers" value={result.responseHeadersJson} />
            <CodeSection title="Request body" value={result.requestBody} />
            <CodeSection title="Request headers" value={result.requestHeadersJson} />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};
