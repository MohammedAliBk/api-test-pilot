import React from 'react';
import { Link } from '@tanstack/react-router';
import { EmptyState, LoadError, LoadingRows } from '@/components/ListStates';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { useProjects } from '@/features/cases';
import { RunDetail, RunList, type RunsSearch } from '@/features/runs';
import type { TestRun } from '@/lib/api';

export interface RunsPageProps {
  search: RunsSearch;
  onSearch: (search: RunsSearch) => void;
}

export const RunsPage: React.FC<RunsPageProps> = ({ search, onSearch }) => {
  const projects = useProjects();
  // A link may name something that no longer exists.
  const project = projects.data?.find((p) => p.id === search.project) ?? projects.data?.[0];

  const openRun = (run: TestRun) =>
    onSearch({ project: project?.id, suite: run.testSuiteId ?? undefined, run: run.id });

  const renderContent = () => {
    if (projects.isError) {
      return (
        <LoadError
          title="We could not load your projects"
          error={projects.error}
          onRetry={() => void projects.refetch()}
        />
      );
    }
    if (projects.isLoading) return <LoadingRows label="Loading projects" />;
    return (
      <EmptyState>
        <p>You have no tests to run yet.</p>
        <Button asChild>
          <Link to="/upload">Import an API</Link>
        </Button>
      </EmptyState>
    );
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col md:h-full">
      {project && search.run ? (
        <RunDetail
          // Start with a fresh filter and no old errors after "Run again".
          key={search.run}
          projectId={project.id}
          runId={search.run}
          onBack={() => onSearch({ project: project.id, suite: search.suite })}
          onStarted={openRun}
        />
      ) : (
        <>
          <PageHeader title="Test runs" description="Run a suite and see what passed." />
          {project ? (
            <RunList
              key={project.id}
              projects={projects.data ?? []}
              project={project}
              suiteId={search.suite}
              onProject={(id) => onSearch({ project: id })}
              onSuite={(id) => onSearch({ project: project.id, suite: id })}
              onOpen={openRun}
            />
          ) : (
            <div className="mt-8">{renderContent()}</div>
          )}
        </>
      )}
    </div>
  );
};
