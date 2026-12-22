import React, { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Play, Search } from 'lucide-react';
import { EmptyState, LoadError, LoadingRows } from '@/components/ListStates';
import { Picker } from '@/components/Picker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CATEGORIES } from '@/features/import';
import type { TestCategory } from '@/lib/api';
import { plural } from '@/lib/plural';
import { useCaseGroups, useProjects, useSuites, type CaseGroup } from '../api/queries';
import { CaseList } from './CaseList';

const ALL = 'all';

export interface CasesSearch {
  project?: string;
  suite?: string;
}

export interface CasesViewProps {
  search: CasesSearch;
  onSearch: (search: CasesSearch) => void;
}

const count = (groups: CaseGroup[]) => groups.reduce((sum, group) => sum + group.cases.length, 0);

function filterGroups(groups: CaseGroup[], query: string, category: TestCategory | typeof ALL) {
  const needle = query.trim().toLowerCase();
  return groups
    .map((group) => ({
      ...group,
      cases: group.cases.filter(
        ({ testCase }) =>
          (category === ALL || testCase.category === category) &&
          `${testCase.name} ${group.endpoint.httpMethod} ${group.endpoint.path}`
            .toLowerCase()
            .includes(needle)
      ),
    }))
    .filter((group) => group.cases.length > 0);
}

export const CasesView: React.FC<CasesViewProps> = ({ search, onSearch }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<TestCategory | typeof ALL>(ALL);

  const projects = useProjects();
  // A link may name something that no longer exists.
  const project = projects.data?.find((p) => p.id === search.project) ?? projects.data?.[0];
  const suites = useSuites(project?.id);
  const suite = suites.data?.find((s) => s.id === search.suite) ?? suites.data?.[0];
  const cases = useCaseGroups(project?.id, suite?.id);

  const groups = useMemo(
    () => filterGroups(cases.data ?? [], query, category),
    [cases.data, query, category]
  );
  const total = count(cases.data ?? []);
  const shown = count(groups);
  const failed = [projects, suites, cases].find((q) => q.isError);
  const isLoading = [projects, suites, cases].some((q) => q.isLoading);

  const renderList = () => {
    if (failed) {
      return (
        <LoadError
          title="We could not load the tests"
          error={failed.error}
          onRetry={() => void failed.refetch()}
        />
      );
    }
    if (isLoading) return <LoadingRows label="Loading tests" />;
    if (!total) {
      return (
        <EmptyState>
          <p>{project ? `${project.name} has no tests yet.` : 'You have no tests yet.'}</p>
          <Button asChild>
            <Link to="/upload">Import an API</Link>
          </Button>
        </EmptyState>
      );
    }
    if (!shown) {
      return (
        <EmptyState>
          <p>No test matches your filters.</p>
          <Button
            variant="outline"
            onClick={() => {
              setQuery('');
              setCategory(ALL);
            }}
          >
            Clear filters
          </Button>
        </EmptyState>
      );
    }
    return <CaseList groups={groups} />;
  };

  return (
    <>
      <div className="mt-8 grid shrink-0 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_1fr]">
        <Picker
          label="Project"
          value={project?.id}
          options={projects.data ?? []}
          onChange={(id) => onSearch({ project: id })}
        />
        <Picker
          label="Suite"
          value={suite?.id}
          options={suites.data ?? []}
          onChange={(id) => onSearch({ project: project?.id, suite: id })}
        />
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            aria-label="Search tests"
            placeholder="Search tests"
            className="pl-8"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <Select value={category} onValueChange={(next) => setCategory(next as typeof category)}>
          <SelectTrigger aria-label="Type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All types</SelectItem>
            {CATEGORIES.map(({ id }) => (
              <SelectItem key={id} value={id}>
                {id}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="mb-3 mt-6 flex h-9 shrink-0 items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground" role="status">
          {!isLoading && !failed && total > 0 &&
            (shown === total ? plural(total, 'test') : `${shown} of ${plural(total, 'test')}`)}
        </p>
        {!isLoading && !failed && total > 0 && (
          <Button asChild variant="outline">
            <Link to="/runs" search={{ project: project?.id, suite: suite?.id }}>
              <Play />
              Run this suite
            </Link>
          </Button>
        )}
      </div>
      {renderList()}
    </>
  );
};
