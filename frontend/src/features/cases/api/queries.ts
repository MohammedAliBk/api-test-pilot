import { useQuery } from '@tanstack/react-query';
import { apiClient, send, type Endpoint, type TestCase, type TestScenario } from '@/lib/api';

export interface CaseDetails {
  testCase: TestCase;
  /** The scenario it belongs to, and its position in it, starting at 1. */
  scenario: TestScenario;
  step: number;
}

export interface CaseGroup {
  endpoint: Endpoint;
  cases: CaseDetails[];
}

async function fetchCaseGroups(projectId: string, suiteId: string): Promise<CaseGroup[]> {
  const [scenarios, specifications] = await Promise.all([
    send(
      apiClient.GET('/api/test-suites/{suiteId}/scenarios', { params: { path: { suiteId } } })
    ),
    send(
      apiClient.GET('/api/projects/{projectId}/specifications', { params: { path: { projectId } } })
    ),
  ]);
  // Older tests may point at endpoints of an earlier specification.
  const endpoints = await Promise.all(
    specifications.map(({ id }) =>
      send(
        apiClient.GET('/api/specifications/{specId}/endpoints', {
          params: { path: { specId: id } },
        })
      )
    )
  );

  const details = scenarios.flatMap((scenario) =>
    scenario.testCases.map((testCase, index) => ({ testCase, scenario, step: index + 1 }))
  );
  return endpoints
    .flat()
    .map((endpoint) => ({
      endpoint,
      cases: details.filter((d) => d.testCase.endpointId === endpoint.id),
    }))
    .filter((group) => group.cases.length > 0);
}

/** Newest first. */
export const useProjects = () =>
  useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const { items } = await send(
        apiClient.GET('/api/projects', { params: { query: { pageSize: 100 } } })
      );
      return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
  });

/** Newest first. */
export const useSuites = (projectId: string | undefined) =>
  useQuery({
    queryKey: ['suites', projectId],
    enabled: !!projectId,
    queryFn: async () => {
      const suites = await send(
        apiClient.GET('/api/projects/{projectId}/test-suites', {
          params: { path: { projectId: projectId! } },
        })
      );
      return [...suites].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
  });

export const useCaseGroups = (projectId: string | undefined, suiteId: string | undefined) =>
  useQuery({
    queryKey: ['cases', projectId, suiteId],
    enabled: !!projectId && !!suiteId,
    queryFn: () => fetchCaseGroups(projectId!, suiteId!),
  });
