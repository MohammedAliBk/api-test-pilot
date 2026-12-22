import React, { useState } from 'react';
import { ArrowLeft, CircleAlert, Loader2, RotateCw } from 'lucide-react';
import { EmptyState, LoadError, LoadingRows } from '@/components/ListStates';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCaseGroups, useSuites } from '@/features/cases';
import type { TestResultStatus, TestRun, TestRunDetail } from '@/lib/api';
import { formatDate, formatDuration } from '@/lib/format';
import { plural } from '@/lib/plural';
import { isActive, useCancelRun, useEnvironments, useRun, useStartRun } from '../api/queries';
import { ResultSheet, type ResultRow } from './ResultSheet';
import { Status } from './Status';

type Filter = 'all' | 'failed' | 'passed' | 'skipped';

const FILTERS: { id: Filter; label: string; statuses: TestResultStatus[] | null }[] = [
  { id: 'all', label: 'All', statuses: null },
  { id: 'failed', label: 'Failed', statuses: ['Failed', 'Error'] },
  { id: 'passed', label: 'Passed', statuses: ['Passed'] },
  { id: 'skipped', label: 'Skipped', statuses: ['Skipped'] },
];

const isDone = (status: TestResultStatus) => status !== 'Pending' && status !== 'Running';

function summary(run: TestRunDetail): string {
  const total = plural(run.results.length, 'test');
  const failed = run.results.filter((r) => r.status === 'Failed' || r.status === 'Error').length;
  if (isActive(run.status)) {
    const done = run.results.filter((r) => isDone(r.status)).length;
    return `${done} of ${total} done${failed ? `, ${failed} failed` : ''}`;
  }
  if (run.status === 'Passed') return `All ${total} passed`;
  if (run.status === 'Cancelled') {
    return `${plural(run.skippedTests, 'test')} of ${run.results.length} did not run`;
  }
  return `${failed} of ${total} failed`;
}

export interface RunDetailProps {
  projectId: string;
  runId: string;
  onBack: () => void;
  onStarted: (run: TestRun) => void;
}

export const RunDetail: React.FC<RunDetailProps> = ({ projectId, runId, onBack, onStarted }) => {
  const [filter, setFilter] = useState<Filter>('all');
  const [openId, setOpenId] = useState<string>();
  const [isOpen, setIsOpen] = useState(false);

  const query = useRun(runId);
  const run = query.data;
  const suites = useSuites(projectId);
  const environments = useEnvironments(projectId);
  const cases = useCaseGroups(projectId, run?.testSuiteId ?? undefined);
  const cancel = useCancelRun(runId);
  const start = useStartRun(onStarted);

  const back = (
    <Button variant="ghost" size="sm" className="-ml-3 self-start" onClick={onBack}>
      <ArrowLeft />
      All runs
    </Button>
  );

  if (!run) {
    return (
      <div className="grid gap-4">
        {back}
        {query.isError ? (
          <LoadError
            title="We could not load this run"
            error={query.error}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <LoadingRows label="Loading run" />
        )}
      </div>
    );
  }

  const suite = suites.data?.find((s) => s.id === run.testSuiteId);
  const environment = environments.data?.find((e) => e.id === run.environmentId);
  const caseById = new Map(
    cases.data?.flatMap(({ endpoint, cases: items }) =>
      items.map((details) => [details.testCase.id, { details, endpoint }] as const)
    )
  );
  const rows: ResultRow[] = run.results.map((result) => {
    const known = caseById.get(result.testCaseId);
    const target = known
      ? `${known.endpoint.httpMethod} ${known.endpoint.path}`
      : [result.requestMethod, result.requestUrl].filter(Boolean).join(' ');
    return {
      result,
      details: known?.details,
      name: known?.details.testCase.name ?? (cases.isLoading ? 'Loading' : 'Deleted test'),
      target,
    };
  });
  const matching = (id: Filter) => {
    const { statuses } = FILTERS.find((f) => f.id === id)!;
    return statuses ? rows.filter((r) => statuses.includes(r.result.status)) : rows;
  };
  const shown = matching(filter);
  const active = isActive(run.status);
  const done = rows.filter((r) => isDone(r.result.status)).length;
  const actionError = (active && cancel.error) || start.error;

  return (
    <>
      {back}
      <div className="mt-2 flex shrink-0 flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight">
            {suite?.name ?? (suites.isLoading ? 'Test run' : 'Deleted suite')}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {environment && `${environment.name}, `}
            {formatDate(run.createdAt)}
          </p>
        </div>
        {active ? (
          <Button variant="outline" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
            {cancel.isPending ? 'Cancelling' : 'Cancel run'}
          </Button>
        ) : (
          suite &&
          environment && (
            <Button
              variant="outline"
              disabled={start.isPending}
              onClick={() => start.mutate({ suiteId: suite.id, environmentId: environment.id })}
            >
              {start.isPending ? <Loader2 className="animate-spin" /> : <RotateCw />}
              Run again
            </Button>
          )
        )}
      </div>

      <div className="mt-6 grid shrink-0 gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span role="status">
            <Status status={run.status} />
          </span>
          <span>{summary(run)}</span>
          {run.startedAt && run.completedAt && (
            <span>
              Took {formatDuration(Date.parse(run.completedAt) - Date.parse(run.startedAt))}
            </span>
          )}
        </div>
        {active && (
          <Progress value={(done / Math.max(rows.length, 1)) * 100} aria-label="Tests done" />
        )}
        {(run.errorMessage || actionError || query.isError) && (
          <Alert variant="destructive">
            <CircleAlert className="size-4" />
            <AlertTitle>
              {actionError
                ? 'That did not work'
                : query.isError
                  ? 'We lost touch with this run and keep trying'
                  : 'The run stopped early'}
            </AlertTitle>
            <AlertDescription>
              {actionError ? actionError.message : query.error?.message ?? run.errorMessage}
            </AlertDescription>
          </Alert>
        )}
        <Tabs value={filter} onValueChange={(next) => setFilter(next as Filter)}>
          <TabsList aria-label="Filter results">
            {FILTERS.map(({ id, label }) => (
              <TabsTrigger key={id} value={id}>
                {label}
                <span className="ml-1.5 tabular-nums text-muted-foreground">
                  {matching(id).length}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className="mt-3 flex flex-col md:min-h-0">
        {shown.length ? (
          <ul className="divide-y overflow-y-auto rounded-md border" aria-label="Results">
            {shown.map((row) => (
              <li key={row.result.id}>
                <button
                  type="button"
                  className="flex w-full items-center gap-4 px-4 py-2.5 text-left text-sm outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  onClick={() => {
                    setOpenId(row.result.id);
                    setIsOpen(true);
                  }}
                >
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="sm:truncate">{row.name}</span>
                    <span className="truncate font-mono text-[13px] font-medium text-muted-foreground">
                      {row.target}
                    </span>
                  </span>
                  <span className="hidden w-16 shrink-0 text-right tabular-nums text-muted-foreground sm:block">
                    {row.result.durationMilliseconds !== null &&
                      formatDuration(row.result.durationMilliseconds)}
                  </span>
                  <Status status={row.result.status} className="w-28" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>
            <p>No {filter === 'all' ? '' : `${filter} `}tests in this run.</p>
          </EmptyState>
        )}
      </div>
      <ResultSheet
        open={isOpen}
        onClose={() => setIsOpen(false)}
        row={rows.find((r) => r.result.id === openId)}
      />
    </>
  );
};
