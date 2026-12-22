import { http, HttpResponse } from 'msw';
import type { ProblemDetails } from '@/lib/api';
import { SpecError } from '@/lib/openapi';
import type { components } from '@/lib/api/schema.gen';
import {
  addEnvironment,
  addProject,
  addRun,
  addSpecification,
  addSuite,
  casesOf,
  currentRun,
  db,
  endpointsOf,
  generateCases,
  runDetail,
  scenariosOf,
  specificationsOf,
} from './db';

type Schemas = components['schemas'];
/** Request bodies are untrusted, so every field may be missing. */
type Body<Name extends keyof Schemas> = Partial<Schemas[Name]>;
type ProjectParams = { projectId: string };
type SuiteParams = { suiteId: string };

function problem(status: number, title: string, errors?: ProblemDetails['errors']) {
  return HttpResponse.json(
    { title, status, ...(errors && { errors }) },
    { status, headers: { 'Content-Type': 'application/problem+json' } }
  );
}

const notFound = (resource: string) => problem(404, `${resource} not found`);
const required = (field: string) =>
  problem(400, 'Validation failed', { [field]: ['This field is required.'] });

const findProject = (id: unknown) => db.projects.find((p) => p.id === id);
const findSuite = (id: unknown) => db.suites.find((s) => s.id === id);
const findRun = (id: unknown) => db.runs.find((r) => r.run.id === id);

/**
 * Auth endpoints are left out on purpose: they exist in the backend, so those
 * requests pass through to it.
 */
export const handlers = [
  http.get('*/api/projects', ({ request }) => {
    const query = new URL(request.url).searchParams;
    const page = Number(query.get('page') ?? 1);
    const pageSize = Number(query.get('pageSize') ?? 20);
    const projects = db.projects.filter(
      (p) => !p.isArchived || query.get('includeArchived') === 'true'
    );
    return HttpResponse.json({
      items: projects.slice((page - 1) * pageSize, page * pageSize),
      totalCount: projects.length,
    });
  }),

  http.post<never, Body<'CreateProjectRequest'>>('*/api/projects', async ({ request }) => {
    const body = await request.json();
    const name = body.name?.trim();
    if (!name) return required('name');
    return HttpResponse.json(addProject(name, body.description ?? null), { status: 201 });
  }),

  http.get<ProjectParams>('*/api/projects/:projectId', ({ params }) => {
    const project = findProject(params.projectId);
    if (!project) return notFound('Project');
    const inProject = (item: { projectId: string }) => item.projectId === project.id;
    const active = specificationsOf(project.id).find((s) => s.specification.isActive);
    return HttpResponse.json({
      ...project,
      activeSpecificationId: active?.specification.id ?? null,
      environmentCount: db.environments.filter(inProject).length,
      testSuiteCount: db.suites.filter(inProject).length,
    });
  }),

  http.put<ProjectParams, Body<'UpdateProjectRequest'>>(
    '*/api/projects/:projectId',
    async ({ params, request }) => {
      const project = findProject(params.projectId);
      if (!project) return notFound('Project');
      const body = await request.json();
      const name = body.name?.trim();
      if (!name) return required('name');
      project.name = name;
      project.description = body.description ?? null;
      project.isArchived = body.isArchived ?? false;
      return HttpResponse.json(project);
    }
  ),

  http.delete<ProjectParams>('*/api/projects/:projectId', ({ params }) => {
    const project = findProject(params.projectId);
    if (!project) return notFound('Project');
    db.projects = db.projects.filter((p) => p !== project);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get<ProjectParams>('*/api/projects/:projectId/specifications', ({ params }) => {
    if (!findProject(params.projectId)) return notFound('Project');
    return HttpResponse.json(
      specificationsOf(params.projectId).map((s) => s.specification)
    );
  }),

  http.post<ProjectParams, Body<'ImportSpecificationRequest'>>(
    '*/api/projects/:projectId/specifications/import',
    async ({ params, request }) => {
      if (!findProject(params.projectId)) return notFound('Project');
      const { name, sourceUrl, specificationJson } = await request.json();
      if (!name?.trim()) return required('name');
      const source = specificationJson || sourceUrl;
      if (!source) return problem(400, 'Send either the specification or its URL.');
      if (specificationsOf(params.projectId).some((s) => s.source === source)) {
        return problem(409, 'This specification has already been imported.');
      }
      try {
        return HttpResponse.json(
          addSpecification(params.projectId, name.trim(), source, specificationJson),
          { status: 201 }
        );
      } catch (error) {
        if (error instanceof SpecError) return problem(400, error.message);
        throw error;
      }
    }
  ),

  http.get<{ specId: string }>('*/api/specifications/:specId/endpoints', ({ params }) => {
    if (!db.specifications.some((s) => s.specification.id === params.specId)) {
      return notFound('Specification');
    }
    return HttpResponse.json(endpointsOf(params.specId));
  }),

  http.get<ProjectParams>('*/api/projects/:projectId/environments', ({ params }) => {
    if (!findProject(params.projectId)) return notFound('Project');
    return HttpResponse.json(
      db.environments.filter((e) => e.projectId === params.projectId)
    );
  }),

  http.post<ProjectParams, Body<'CreateEnvironmentRequest'>>(
    '*/api/projects/:projectId/environments',
    async ({ params, request }) => {
      const { projectId } = params;
      if (!findProject(projectId)) return notFound('Project');
      const body = await request.json();
      const name = body.name?.trim();
      if (!name) return required('name');
      if (!body.baseUrl) return required('baseUrl');
      if (db.environments.some((e) => e.projectId === projectId && e.name === name)) {
        return problem(409, 'An environment with this name already exists.');
      }
      return HttpResponse.json(
        addEnvironment(
          projectId,
          name,
          body.baseUrl,
          body.isDefault ?? false,
          body.description ?? null
        ),
        { status: 201 }
      );
    }
  ),

  http.get<ProjectParams>('*/api/projects/:projectId/test-suites', ({ params }) => {
    if (!findProject(params.projectId)) return notFound('Project');
    return HttpResponse.json(db.suites.filter((s) => s.projectId === params.projectId));
  }),

  http.post<ProjectParams, Body<'CreateTestSuiteRequest'>>(
    '*/api/projects/:projectId/test-suites',
    async ({ params, request }) => {
      if (!findProject(params.projectId)) return notFound('Project');
      const body = await request.json();
      const name = body.name?.trim();
      if (!name) return required('name');
      return HttpResponse.json(
        addSuite(params.projectId, name, body.description ?? null),
        { status: 201 }
      );
    }
  ),

  http.post<SuiteParams, Body<'GenerateTestCasesRequest'>>(
    '*/api/test-suites/:suiteId/generate-ai',
    async ({ params, request }) => {
      const suite = findSuite(params.suiteId);
      if (!suite) return notFound('Test suite');
      const { apiSpecificationId, endpointIds = [], categories = [] } = await request.json();
      const stored = specificationsOf(suite.projectId).find(
        (s) => s.specification.id === apiSpecificationId
      );
      if (!stored) return notFound('Specification');
      if (!categories.length) return required('categories');

      const all = endpointsOf(stored.specification.id);
      const endpoints = endpointIds.length
        ? all.filter((e) => endpointIds.includes(e.id))
        : all;
      const testCases = generateCases(suite.id, endpoints, categories).map(
        ({ id, name, category, source, priority, sortOrder }) => ({
          id,
          name,
          category,
          source,
          priority,
          sortOrder,
        })
      );
      return HttpResponse.json(
        { testSuiteId: suite.id, generatedCount: testCases.length, testCases },
        { status: 201 }
      );
    }
  ),

  http.get<SuiteParams>('*/api/test-suites/:suiteId/scenarios', ({ params }) =>
    findSuite(params.suiteId)
      ? HttpResponse.json(scenariosOf(params.suiteId))
      : notFound('Test suite')
  ),

  http.post<SuiteParams, Body<'StartTestRunRequest'>>(
    '*/api/test-suites/:suiteId/runs',
    async ({ params, request }) => {
      const suite = findSuite(params.suiteId);
      if (!suite) return notFound('Test suite');
      const { environmentId } = await request.json();
      const environment = db.environments.find(
        (e) => e.id === environmentId && e.projectId === suite.projectId
      );
      if (!environment) return notFound('Environment');
      if (!casesOf(suite.id).length) {
        return problem(400, 'The test suite has no test cases.');
      }
      return HttpResponse.json(currentRun(addRun(suite.id, environment.id)), {
        status: 202,
      });
    }
  ),

  http.get<ProjectParams>('*/api/projects/:projectId/test-runs', ({ params }) => {
    if (!findProject(params.projectId)) return notFound('Project');
    return HttpResponse.json(
      db.runs
        .filter((r) => findSuite(r.suiteId)?.projectId === params.projectId)
        .map(currentRun)
    );
  }),

  http.get('*/api/test-runs/:runId', ({ params }) => {
    const stored = findRun(params.runId);
    return stored ? HttpResponse.json(runDetail(stored)) : notFound('Test run');
  }),

  http.post('*/api/test-runs/:runId/cancel', ({ params }) => {
    const stored = findRun(params.runId);
    if (!stored) return notFound('Test run');
    if (!['Queued', 'Running'].includes(currentRun(stored).status)) {
      return problem(409, 'The test run has already finished.');
    }
    stored.cancelledAt = Date.now();
    return HttpResponse.json(currentRun(stored));
  }),
];
