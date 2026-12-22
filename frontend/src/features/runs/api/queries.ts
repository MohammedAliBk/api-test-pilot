import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, send, type TestRun, type TestRunStatus } from '@/lib/api';

const POLL_MS = 1000;

export const isActive = (status: TestRunStatus) => status === 'Queued' || status === 'Running';

export const useEnvironments = (projectId: string | undefined) =>
  useQuery({
    queryKey: ['environments', projectId],
    enabled: !!projectId,
    queryFn: () =>
      send(
        apiClient.GET('/api/projects/{projectId}/environments', {
          params: { path: { projectId: projectId! } },
        })
      ),
  });

/** Newest first. Reloads while one of them is still going. */
export const useRuns = (projectId: string | undefined) =>
  useQuery({
    queryKey: ['runs', projectId],
    enabled: !!projectId,
    staleTime: 0,
    refetchInterval: ({ state }) =>
      state.data?.some((run) => isActive(run.status)) ? POLL_MS : false,
    queryFn: async () => {
      const runs = await send(
        apiClient.GET('/api/projects/{projectId}/test-runs', {
          params: { path: { projectId: projectId! } },
        })
      );
      return [...runs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
  });

/** Follows one run until it ends. */
export const useRun = (runId: string) =>
  useQuery({
    queryKey: ['run', runId],
    staleTime: 0,
    refetchInterval: ({ state }) =>
      state.data && isActive(state.data.status) ? POLL_MS : false,
    queryFn: () =>
      send(apiClient.GET('/api/test-runs/{runId}', { params: { path: { runId } } })),
  });

export const useStartRun = (onStarted: (run: TestRun) => void) =>
  useMutation({
    mutationFn: ({ suiteId, environmentId }: { suiteId: string; environmentId: string }) =>
      send(
        apiClient.POST('/api/test-suites/{suiteId}/runs', {
          params: { path: { suiteId } },
          body: { environmentId, triggerType: 'Manual' },
        })
      ),
    onSuccess: onStarted,
  });

export function useCancelRun(runId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      send(apiClient.POST('/api/test-runs/{runId}/cancel', { params: { path: { runId } } })),
    // Also after a failure: the run may have ended before the request arrived.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['run', runId] }),
  });
}
