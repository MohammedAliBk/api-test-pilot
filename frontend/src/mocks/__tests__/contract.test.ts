import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api';
import { clearSession, setSession } from '@/lib/session';
import { CASE_MS, QUEUE_MS, resetDb } from '../db';
import { server } from '../node';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  resetDb();
});
afterEach(() => {
  server.resetHandlers();
  server.events.removeAllListeners();
  clearSession();
  vi.useRealTimers();
});
afterAll(() => server.close());

const advance = (ms: number) => vi.setSystemTime(Date.now() + ms);

async function seededProject() {
  const { data: projects } = await apiClient.GET('/api/projects');
  const params = { path: { projectId: projects!.items[0].id } };
  const [suites, environments, specifications] = await Promise.all([
    apiClient.GET('/api/projects/{projectId}/test-suites', { params }),
    apiClient.GET('/api/projects/{projectId}/environments', { params }),
    apiClient.GET('/api/projects/{projectId}/specifications', { params }),
  ]);
  return {
    params,
    suite: suites.data![0],
    environment: environments.data![0],
    specification: specifications.data![0],
  };
}

async function startRun() {
  const { suite, environment } = await seededProject();
  const { data, response } = await apiClient.POST('/api/test-suites/{suiteId}/runs', {
    params: { path: { suiteId: suite.id } },
    body: { environmentId: environment.id, triggerType: 'Manual' },
  });
  expect(response.status).toBe(202);
  const run = { params: { path: { runId: data!.id } } };
  return {
    created: data!,
    run: async () => (await apiClient.GET('/api/test-runs/{runId}', run)).data!,
    cancel: () => apiClient.POST('/api/test-runs/{runId}/cancel', run),
  };
}

describe('apiClient', () => {
  it('sends the stored token as a bearer header', async () => {
    void setSession({ user: { id: '1', email: 'dev@example.com' }, token: 'test-token' });
    let header: string | null = null;
    server.events.on('request:start', ({ request }) => {
      header = request.headers.get('Authorization');
    });
    await apiClient.GET('/api/projects');
    expect(header).toBe('Bearer test-token');
  });

  it('sends no authorization header when signed out', async () => {
    let header: string | null = 'unset';
    server.events.on('request:start', ({ request }) => {
      header = request.headers.get('Authorization');
    });
    await apiClient.GET('/api/projects');
    expect(header).toBeNull();
  });
});

describe('projects', () => {
  it('creates, updates and deletes a project', async () => {
    const { data: created } = await apiClient.POST('/api/projects', {
      body: { name: '  Orders API ' },
    });
    expect(created).toMatchObject({ name: 'Orders API', description: null });

    const params = { path: { projectId: created!.id } };
    const { data: updated } = await apiClient.PUT('/api/projects/{projectId}', {
      params,
      body: { name: 'Orders API v2', description: null, isArchived: false },
    });
    expect(updated!.name).toBe('Orders API v2');

    const { response } = await apiClient.DELETE('/api/projects/{projectId}', { params });
    expect(response.status).toBe(204);
    const { error } = await apiClient.GET('/api/projects/{projectId}', { params });
    expect(error).toMatchObject({ status: 404, title: 'Project not found' });
  });

  it('hides archived projects unless asked, and pages the list', async () => {
    const { params } = await seededProject();
    await apiClient.PUT('/api/projects/{projectId}', {
      params,
      body: { name: 'Payments API', description: null, isArchived: true },
    });
    const { data: active } = await apiClient.GET('/api/projects');
    expect(active).toMatchObject({ totalCount: 1, items: [{ name: 'Shipping API' }] });

    const { data: secondPage } = await apiClient.GET('/api/projects', {
      params: { query: { includeArchived: true, page: 2, pageSize: 1 } },
    });
    expect(secondPage).toMatchObject({ totalCount: 2, items: [{ name: 'Shipping API' }] });
  });

  it('summarises the project in its detail', async () => {
    const { params, specification } = await seededProject();
    const { data } = await apiClient.GET('/api/projects/{projectId}', { params });
    expect(data).toMatchObject({
      activeSpecificationId: specification.id,
      environmentCount: 2,
      testSuiteCount: 1,
    });
  });

  it('refuses a duplicate environment name and keeps one default', async () => {
    const { params } = await seededProject();
    const path = '/api/projects/{projectId}/environments';
    const add = (name: string) =>
      apiClient.POST(path, {
        params,
        body: { name, baseUrl: 'https://api.example.com', isDefault: true },
      });
    expect((await add('Staging')).error).toMatchObject({ status: 409 });
    expect((await add('Production')).response.status).toBe(201);
    const { data } = await apiClient.GET(path, { params });
    expect(data!.filter((e) => e.isDefault).map((e) => e.name)).toEqual(['Production']);
  });

  it('returns field errors for a blank name', async () => {
    const { error } = await apiClient.POST('/api/projects', { body: { name: ' ' } });
    expect(error).toMatchObject({ status: 400, errors: { name: [expect.any(String)] } });
  });
});

describe('specifications and suites', () => {
  const importPath = '/api/projects/{projectId}/specifications/import';

  it('imports a new version, retires the previous one and refuses a repeat', async () => {
    const { params } = await seededProject();
    const body = {
      name: 'Payments API',
      sourceUrl: 'https://api.example.com/swagger.json',
      specificationJson: null,
    };
    const { data } = await apiClient.POST(importPath, { params, body });
    expect(data).toMatchObject({ versionNumber: 2, endpointsParsed: 10, isActive: true });

    const { data: all } = await apiClient.GET('/api/projects/{projectId}/specifications', {
      params,
    });
    expect(all!.map((s) => s.isActive)).toEqual([true, false]);

    const { error } = await apiClient.POST(importPath, { params, body });
    expect(error).toMatchObject({ status: 409 });
  });

  it('rejects an import with neither a document nor a URL', async () => {
    const { params } = await seededProject();
    const { error } = await apiClient.POST(importPath, {
      params,
      body: { name: 'Payments API', sourceUrl: null, specificationJson: null },
    });
    expect(error).toMatchObject({ status: 400 });
  });

  async function generate(pathFilter: string | null) {
    const { params, specification } = await seededProject();
    const { data: suite } = await apiClient.POST('/api/projects/{projectId}/test-suites', {
      params,
      body: { name: 'Security checks' },
    });
    const { data: endpoints } = await apiClient.GET(
      '/api/specifications/{specId}/endpoints',
      { params: { path: { specId: specification.id } } }
    );
    const suiteParams = { path: { suiteId: suite!.id } };
    const { data } = await apiClient.POST('/api/test-suites/{suiteId}/generate-ai', {
      params: suiteParams,
      body: {
        apiSpecificationId: specification.id,
        endpointIds: endpoints!.filter((e) => e.path === pathFilter).map((e) => e.id),
        categories: ['Security'],
      },
    });
    return { generated: data!, suiteParams };
  }

  it('generates cases only for the selected endpoints and categories', async () => {
    const { generated, suiteParams } = await generate('/users');
    expect(generated.testCases.map((c) => c.name)).toEqual([
      'Reject the user list without a token',
    ]);

    const { data: scenarios } = await apiClient.GET('/api/test-suites/{suiteId}/scenarios', {
      params: suiteParams,
    });
    expect(scenarios!.flatMap((s) => s.testCases.map((c) => c.id))).toEqual(
      generated.testCases.map((c) => c.id)
    );
  });

  it('covers every endpoint when none is selected', async () => {
    const { generated } = await generate(null);
    expect(generated.generatedCount).toBe(2);
  });
});

describe('test runs', () => {
  it('moves from queued through running to failed with matching totals', async () => {
    const live = await startRun();
    expect(live.created.status).toBe('Queued');

    advance(QUEUE_MS + CASE_MS);
    const midway = await live.run();
    expect(midway).toMatchObject({ status: 'Running', completedAt: null });
    expect(midway.passedTests + midway.failedTests).toBe(4);
    const statuses = midway.results.map((r) => r.status);
    expect(statuses.filter((s) => s === 'Running')).toHaveLength(4);
    expect(statuses.filter((s) => s === 'Pending')).toHaveLength(4);

    advance(CASE_MS * 2);
    const done = await live.run();
    expect(done).toMatchObject({
      status: 'Failed',
      totalTests: 12,
      passedTests: 9,
      failedTests: 3,
      skippedTests: 0,
    });
    expect(done.completedAt).not.toBeNull();
  });

  it('runs the steps of one scenario in order', async () => {
    const { suite } = await seededProject();
    const { data: scenarios } = await apiClient.GET('/api/test-suites/{suiteId}/scenarios', {
      params: { path: { suiteId: suite.id } },
    });
    const steps = scenarios![0].testCases;
    expect(steps).toHaveLength(2);

    const live = await startRun();
    advance(QUEUE_MS);
    const { results } = await live.run();
    expect(steps.map((c) => results.find((r) => r.testCaseId === c.id)!.status)).toEqual([
      'Running',
      'Pending',
    ]);
  });

  it('explains each failure through its assertion results', async () => {
    const live = await startRun();
    advance(60_000);
    const failed = (await live.run()).results.filter((r) => r.status === 'Failed');
    expect(failed.map((r) => r.assertionResults.map((a) => a.status))).toEqual([
      ['Passed', 'Failed'],
      ['Failed', 'Skipped'],
      ['Failed', 'Skipped'],
    ]);
  });

  it('keeps finished results and skips the rest when cancelled', async () => {
    const live = await startRun();
    advance(QUEUE_MS + CASE_MS);
    const { data } = await live.cancel();
    expect(data).toMatchObject({ status: 'Cancelled', skippedTests: 8 });

    advance(60_000);
    expect(await live.run()).toMatchObject({ status: 'Cancelled', skippedTests: 8 });
  });

  it('refuses to cancel a finished run', async () => {
    const live = await startRun();
    advance(60_000);
    const { error } = await live.cancel();
    expect(error).toMatchObject({ status: 409 });
  });

  it('never repeats a result or assertion result id, even across runs', async () => {
    const first = await startRun();
    const second = await startRun();
    advance(60_000);
    const results = [...(await first.run()).results, ...(await second.run()).results];
    const ids = results.flatMap((r) => [r.id, ...r.assertionResults.map((a) => a.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
