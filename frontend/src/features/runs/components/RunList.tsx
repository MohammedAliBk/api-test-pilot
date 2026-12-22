import React, { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { CircleAlert, Loader2, Play } from 'lucide-react';
import { EmptyState, LoadError, LoadingRows } from '@/components/ListStates';
import { Picker } from '@/components/Picker';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useSuites } from '@/features/cases';
import type { Project, TestRun } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useEnvironments, useRuns, useStartRun } from '../api/queries';
import { Status } from './Status';

export interface RunListProps {
  projects: Project[];
  project: Project;
  /** The suite to offer first. */
  suiteId: string | undefined;
  onProject: (projectId: string) => void;
  onSuite: (suiteId: string) => void;
  onOpen: (run: TestRun) => void;
}

export const RunList: React.FC<RunListProps> = ({
  projects,
  project,
  suiteId,
  onProject,
  onSuite,
  onOpen,
}) => {
  const [environmentId, setEnvironmentId] = useState<string>();
  const suites = useSuites(project.id);
  const environments = useEnvironments(project.id);
  const runs = useRuns(project.id);
  const start = useStartRun(onOpen);

  const suite = suites.data?.find((s) => s.id === suiteId) ?? suites.data?.[0];
  const environment =
    environments.data?.find((e) => e.id === environmentId) ??
    environments.data?.find((e) => e.isDefault) ??
    environments.data?.[0];

  const queries = [suites, environments, runs];
  const failed = queries.find((q) => q.isError && !q.data);

  const renderRuns = () => {
    if (failed) {
      return (
        <LoadError
          title="We could not load the runs"
          error={failed.error}
          onRetry={() => void failed.refetch()}
        />
      );
    }
    if (queries.some((q) => q.isLoading)) return <LoadingRows label="Loading runs" />;
    if (!suites.data?.length) {
      return (
        <EmptyState>
          <p>{project.name} has no tests to run yet.</p>
          <Button asChild>
            <Link to="/upload">Import an API</Link>
          </Button>
        </EmptyState>
      );
    }
    if (!runs.data?.length) {
      return (
        <EmptyState>
          <p>No runs yet. Start the first one above.</p>
        </EmptyState>
      );
    }
    return (
      <ul className="divide-y overflow-y-auto rounded-md border md:min-h-0" aria-label="Earlier runs">
        {runs.data.map((run) => (
          <li key={run.id}>
            <button
              type="button"
              className="flex w-full items-center gap-4 px-4 py-2.5 text-left text-sm outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              onClick={() => onOpen(run)}
            >
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="truncate">
                  {suites.data.find((s) => s.id === run.testSuiteId)?.name ?? 'Deleted suite'}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {[
                    environments.data?.find((e) => e.id === run.environmentId)?.name,
                    formatDate(run.createdAt),
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </span>
              <span className="hidden shrink-0 text-muted-foreground sm:block">
                {run.passedTests} of {run.totalTests} passed
              </span>
              <Status status={run.status} className="w-32" />
            </button>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <>
      <div className="mt-8 grid shrink-0 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
        <Picker label="Project" value={project.id} options={projects} onChange={onProject} />
        <Picker label="Suite" value={suite?.id} options={suites.data ?? []} onChange={onSuite} />
        <Picker
          label="Environment"
          value={environment?.id}
          options={environments.data ?? []}
          onChange={setEnvironmentId}
        />
        <Button
          disabled={!suite || !environment || start.isPending}
          onClick={() =>
            suite &&
            environment &&
            start.mutate({ suiteId: suite.id, environmentId: environment.id })
          }
        >
          {start.isPending ? <Loader2 className="animate-spin" /> : <Play />}
          Start run
        </Button>
      </div>
      {suite && environment && (
        <p className="mt-3 shrink-0 text-sm text-muted-foreground">
          Requests go to <span className="break-all text-foreground">{environment.baseUrl}</span>
        </p>
      )}
      {start.isError && (
        <Alert variant="destructive" className="mt-4 shrink-0">
          <CircleAlert className="size-4" />
          <AlertTitle>We could not start the run</AlertTitle>
          <AlertDescription>{start.error.message}</AlertDescription>
        </Alert>
      )}
      <h2 className="mb-3 mt-8 shrink-0 font-medium">Earlier runs</h2>
      {renderRuns()}
    </>
  );
};
