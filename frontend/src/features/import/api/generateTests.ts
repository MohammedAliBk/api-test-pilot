import { apiClient, send, type Endpoint, type TestCategory } from '@/lib/api';
import type { Spec, SpecServer } from '@/lib/openapi';

export interface GenerateInput {
  spec: Spec;
  /** Ids of the chosen endpoints, as in `SpecEndpoint.id`. */
  endpointIds: Set<string>;
  categories: TestCategory[];
  suiteName: string;
  server: SpecServer;
}

/** What earlier attempts already created, so a retry continues instead of creating it again. */
export interface ImportProgress {
  projectId?: string;
  specificationId?: string;
  endpoints?: Endpoint[];
  environments: Record<string, string>;
  suites: Record<string, string>;
}

export interface GenerateResult {
  count: number;
  projectId: string;
  suiteId: string;
}

export const emptyProgress = (): ImportProgress => ({ environments: {}, suites: {} });

/**
 * Every import becomes its own project.
 * `progress` is updated after each step.
 */
export async function generateTests(
  input: GenerateInput,
  progress: ImportProgress
): Promise<GenerateResult> {
  const { spec, endpointIds, categories, suiteName, server } = input;

  progress.projectId ??= (
    await send(apiClient.POST('/api/projects', { body: { name: spec.title } }))
  ).id;
  const project = { params: { path: { projectId: progress.projectId } } };

  progress.specificationId ??= (
    await send(
      apiClient.POST('/api/projects/{projectId}/specifications/import', {
        ...project,
        body: { name: spec.fileName, sourceUrl: null, specificationJson: spec.json },
      })
    )
  ).id;

  progress.endpoints ??= await send(
    apiClient.GET('/api/specifications/{specId}/endpoints', {
      params: { path: { specId: progress.specificationId } },
    })
  );
  const chosen = progress.endpoints.filter((e) => endpointIds.has(`${e.httpMethod} ${e.path}`));
  // An empty list would mean every endpoint to the API.
  if (!chosen.length) throw new Error('The server did not find the endpoints you chose in this file.');

  progress.environments[server.url] ??= (
    await send(
      apiClient.POST('/api/projects/{projectId}/environments', {
        ...project,
        body: {
          name: server.name,
          baseUrl: server.url,
          isDefault: Object.keys(progress.environments).length === 0,
        },
      })
    )
  ).id;

  progress.suites[suiteName] ??= (
    await send(
      apiClient.POST('/api/projects/{projectId}/test-suites', { ...project, body: { name: suiteName } })
    )
  ).id;

  const { generatedCount } = await send(
    apiClient.POST('/api/test-suites/{suiteId}/generate-ai', {
      params: { path: { suiteId: progress.suites[suiteName] } },
      body: {
        apiSpecificationId: progress.specificationId,
        endpointIds: chosen.map((e) => e.id),
        categories,
      },
    })
  );
  if (!generatedCount) {
    throw new Error('No tests were written for this choice. Add more endpoints or test types.');
  }
  return {
    count: generatedCount,
    projectId: progress.projectId,
    suiteId: progress.suites[suiteName],
  };
}
