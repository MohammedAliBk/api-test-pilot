import type {
  ApiEnvironment,
  ApiSpecification,
  Endpoint,
  Project,
  ScenarioType,
  TestCase,
  TestCategory,
  TestResult,
  TestRun,
  TestRunDetail,
  TestScenario,
  TestSuite,
} from '@/lib/api';
import { readSpec } from '@/lib/openapi';
import { casesFor } from './cases';
import { API_BASE_URL, CASES, ENDPOINTS, type CaseSeed } from './seed';

/** Timing of a simulated run, slow enough to watch in the live view. */
export const QUEUE_MS = 500;
export const CASE_MS = 1000;
export const PARALLELISM = 4;

interface StoredRun {
  run: TestRun;
  suiteId: string;
  cancelledAt: number | null;
}

interface StoredSpecification {
  specification: ApiSpecification;
  /** What was imported, compared to detect an identical import. */
  source: string;
}

interface StoredEndpoint {
  specificationId: string;
  endpoint: Endpoint;
}

interface MockDb {
  projects: Project[];
  specifications: StoredSpecification[];
  endpoints: StoredEndpoint[];
  environments: ApiEnvironment[];
  suites: TestSuite[];
  scenarios: TestScenario[];
  runs: StoredRun[];
}

export let db: MockDb = emptyDb();

const seedOf = new Map<string, CaseSeed>();

/** Cases for the endpoints of uploaded documents, by specification, method and path. */
const importedCases = new Map<string, CaseSeed[]>();
const caseKey = (specificationId: string, item: { method: string; path: string }) =>
  `${specificationId} ${item.method} ${item.path}`;

function seedsFor(endpoints: Endpoint[]): CaseSeed[] {
  const imported = endpoints.flatMap((endpoint) => {
    const owner = db.endpoints.find((e) => e.endpoint === endpoint);
    const item = { method: endpoint.httpMethod, path: endpoint.path };
    return (owner && importedCases.get(caseKey(owner.specificationId, item))) ?? [];
  });
  return imported.length ? imported : CASES;
}

const SCENARIO_TYPE: Record<TestCategory, ScenarioType> = {
  Functional: 'HappyPath',
  Validation: 'Validation',
  Negative: 'Negative',
  Boundary: 'Boundary',
  Schema: 'Validation',
  Security: 'Security',
};

let nextId = 0;

function emptyDb(): MockDb {
  return {
    projects: [],
    specifications: [],
    endpoints: [],
    environments: [],
    suites: [],
    scenarios: [],
    runs: [],
  };
}

function newId(): string {
  nextId += 1;
  return `00000000-0000-4000-8000-${String(nextId).padStart(12, '0')}`;
}

const iso = (time: number) => new Date(time).toISOString();
const json = (value: unknown) => (value === undefined ? null : JSON.stringify(value));

export function addProject(
  name: string,
  description: string | null,
  createdAt = Date.now()
): Project {
  const project: Project = {
    id: newId(),
    name,
    description,
    createdAt: iso(createdAt),
    isArchived: false,
  };
  db.projects.push(project);
  return project;
}

export function specificationsOf(projectId: string): StoredSpecification[] {
  return db.specifications.filter((s) => s.specification.projectId === projectId);
}

export function endpointsOf(specificationId: string): Endpoint[] {
  return db.endpoints
    .filter((e) => e.specificationId === specificationId)
    .map((e) => e.endpoint);
}

/** The Payments API that the sample data is built on. */
const SAMPLE_SPECIFICATION = {
  title: 'Payments API',
  version: '1.4.0',
  openApiVersion: '3.0.3',
  endpoints: ENDPOINTS.map((seed) => ({
    ...seed,
    deprecated: false,
    fields: seed.path.includes('{id}')
      ? [{ name: 'id', in: 'path', type: 'string', required: true }]
      : [],
    responses: [
      ...new Set([
        '200',
        ...CASES.filter((c) => c.path === seed.path && c.method === seed.method).map((c) =>
          String(c.expected)
        ),
      ]),
    ],
  })),
};

/** An uploaded document is parsed. A URL is not fetched and yields the sample endpoints. */
export function addSpecification(
  projectId: string,
  name: string,
  source: string,
  document?: string | null
): ApiSpecification {
  const parsed = document ? readSpec(document, name) : null;
  const spec = parsed ?? SAMPLE_SPECIFICATION;
  const previous = specificationsOf(projectId);
  previous.forEach((s) => {
    s.specification.isActive = false;
  });

  const specification: ApiSpecification = {
    id: newId(),
    projectId,
    name,
    versionNumber: previous.length + 1,
    openApiVersion: spec.openApiVersion,
    apiTitle: spec.title,
    apiVersion: spec.version,
    endpointsParsed: spec.endpoints.length,
    isActive: true,
    importedAt: iso(Date.now()),
  };
  db.specifications.unshift({ specification, source });

  for (const item of spec.endpoints) {
    const endpoint: Endpoint = {
      id: newId(),
      path: item.path,
      httpMethod: item.method,
      operationId: null,
      summary: item.summary || null,
      deprecated: item.deprecated,
      parameters: item.fields
        .filter((field) => field.in !== 'body')
        .map((field) => ({
          name: field.name,
          location: field.in,
          dataType: field.type,
          isRequired: field.required,
        })),
      responses: item.responses.map((key) => ({
        responseKey: key,
        statusCode: Number(key) || null,
        mediaType: 'application/json',
      })),
    };
    db.endpoints.push({ specificationId: specification.id, endpoint });
  }
  parsed?.endpoints.forEach((item) => importedCases.set(caseKey(specification.id, item), casesFor(item)));
  return specification;
}

export function addEnvironment(
  projectId: string,
  name: string,
  baseUrl: string,
  isDefault: boolean,
  description: string | null = null
): ApiEnvironment {
  if (isDefault) {
    db.environments
      .filter((e) => e.projectId === projectId)
      .forEach((e) => {
        e.isDefault = false;
      });
  }
  const environment = { id: newId(), projectId, name, baseUrl, description, isDefault };
  db.environments.push(environment);
  return environment;
}

export function addSuite(
  projectId: string,
  name: string,
  description: string | null
): TestSuite {
  const suite: TestSuite = {
    id: newId(),
    projectId,
    name,
    description,
    createdAt: iso(Date.now()),
    isArchived: false,
  };
  db.suites.unshift(suite);
  return suite;
}

export function scenariosOf(suiteId: string): TestScenario[] {
  return db.scenarios.filter((s) => s.testSuiteId === suiteId);
}

export function casesOf(suiteId: string): TestCase[] {
  return scenariosOf(suiteId).flatMap((s) => s.testCases);
}

export function generateCases(
  suiteId: string,
  endpoints: Endpoint[],
  categories: TestCategory[]
): TestCase[] {
  const generated: TestCase[] = [];
  let scenario: TestScenario | undefined;

  for (const seed of seedsFor(endpoints)) {
    const endpoint = endpoints.find(
      (e) => e.path === seed.path && e.httpMethod === seed.method
    );
    if (!endpoint || !categories.includes(seed.category)) continue;

    if (!scenario || !seed.scenario || scenario.name !== seed.scenario) {
      scenario = {
        id: newId(),
        testSuiteId: suiteId,
        name: seed.scenario ?? seed.name,
        description: null,
        scenarioType: SCENARIO_TYPE[seed.category],
        sortOrder: scenariosOf(suiteId).length + 1,
        testCases: [],
      };
      db.scenarios.push(scenario);
    }

    const testCase: TestCase = {
      id: newId(),
      testScenarioId: scenario.id,
      endpointId: endpoint.id,
      name: seed.name,
      description: null,
      category: seed.category,
      source: 'Generated',
      priority: 2,
      isEnabled: true,
      sortOrder: scenario.testCases.length + 1,
      isCleanup: false,
      request: {
        pathParametersJson: null,
        queryParametersJson: null,
        headersJson: json({ Accept: 'application/json' }),
        bodyJson: json(seed.body),
        contentType: seed.body === undefined ? null : 'application/json',
        timeoutMilliseconds: 30000,
      },
      assertions: [
        {
          id: newId(),
          assertionType: 'StatusCode',
          target: null,
          operator: 'Equal',
          expectedValueJson: json(seed.expected),
          sortOrder: 1,
        },
        {
          id: newId(),
          assertionType: 'Schema',
          target: null,
          operator: 'IsValid',
          expectedValueJson: null,
          sortOrder: 2,
        },
      ],
    };
    seedOf.set(testCase.id, seed);
    scenario.testCases.push(testCase);
    generated.push(testCase);
  }
  return generated;
}

export function addRun(
  suiteId: string,
  environmentId: string,
  createdAt = Date.now()
): StoredRun {
  const stored: StoredRun = {
    run: {
      id: newId(),
      testSuiteId: suiteId,
      environmentId,
      status: 'Queued',
      triggerType: 'Manual',
      startedAt: null,
      completedAt: null,
      totalTests: casesOf(suiteId).length,
      passedTests: 0,
      failedTests: 0,
      skippedTests: 0,
      errorMessage: null,
      createdAt: iso(createdAt),
    },
    suiteId,
    cancelledAt: null,
  };
  db.runs.unshift(stored);
  return stored;
}

/** A stable id for an item inside one run, distinct from the same item in other runs. */
function scopedId(run: TestRun, item: { id: string }): string {
  return run.id.slice(-8) + item.id.slice(8);
}

/**
 * The time slot of each case. Scenarios share the parallel lanes, and the
 * cases inside one scenario run one after the other.
 */
function schedule(suiteId: string): { testCase: TestCase; slot: number }[] {
  const lanes = Array<number>(PARALLELISM).fill(0);
  return scenariosOf(suiteId).flatMap((scenario) => {
    const lane = lanes.indexOf(Math.min(...lanes));
    return scenario.testCases.map((testCase) => {
      const slot = lanes[lane];
      lanes[lane] += 1;
      return { testCase, slot };
    });
  });
}

function resultAt(stored: StoredRun, testCase: TestCase, slot: number, now: number): TestResult {
  const { run, cancelledAt } = stored;
  const seed = seedOf.get(testCase.id)!;
  const environment = db.environments.find((e) => e.id === run.environmentId);
  const start = Date.parse(run.createdAt) + QUEUE_MS + slot * CASE_MS;
  const end = start + CASE_MS;
  const clock = Math.min(now, cancelledAt ?? now);

  const pending: TestResult = {
    id: scopedId(run, testCase),
    testCaseId: testCase.id,
    status: 'Pending',
    requestUrl: null,
    requestMethod: null,
    requestHeadersJson: null,
    requestBody: null,
    responseStatusCode: null,
    responseHeadersJson: null,
    responseBody: null,
    durationMilliseconds: null,
    startedAt: null,
    completedAt: null,
    attemptCount: 0,
    skipReason: null,
    errorMessage: null,
    assertionResults: [],
  };

  if (clock < end && cancelledAt !== null) {
    return { ...pending, status: 'Skipped', skipReason: 'The run was cancelled.' };
  }
  if (clock < start) return pending;

  const sent: TestResult = {
    ...pending,
    status: 'Running',
    attemptCount: 1,
    requestUrl: (environment?.baseUrl ?? API_BASE_URL) + seed.path,
    requestMethod: seed.method,
    requestHeadersJson: testCase.request.headersJson,
    requestBody: testCase.request.bodyJson,
    startedAt: iso(start),
  };
  if (clock < end) return sent;

  const { failure } = seed;
  const statusCode = failure?.status ?? seed.expected;
  const statusMatches = statusCode === seed.expected;
  return {
    ...sent,
    status: failure ? 'Failed' : 'Passed',
    responseStatusCode: statusCode,
    responseHeadersJson: json({ 'Content-Type': 'application/json' }),
    responseBody: json(failure ? failure.response : seed.response),
    durationMilliseconds: seed.durationMs,
    completedAt: iso(end),
    assertionResults: testCase.assertions.map((assertion) => {
      const isStatus = assertion.assertionType === 'StatusCode';
      // A wrong status code fails the first check, so the schema check never runs.
      const status = isStatus
        ? statusMatches
          ? 'Passed'
          : 'Failed'
        : !statusMatches
          ? 'Skipped'
          : failure
            ? 'Failed'
            : 'Passed';
      return {
        id: scopedId(run, assertion),
        testAssertionId: assertion.id,
        assertionType: assertion.assertionType,
        status,
        actualValueJson: isStatus ? json(statusCode) : null,
        expectedValueJson: assertion.expectedValueJson,
        failureMessage: status === 'Failed' ? failure!.message : null,
      };
    }),
  };
}

/** The run as it stands now, derived from its results so the two never disagree. */
export function runDetail(stored: StoredRun, now = Date.now()): TestRunDetail {
  const slots = schedule(stored.suiteId);
  const results = slots.map(({ testCase, slot }) => resultAt(stored, testCase, slot, now));
  const count = (status: TestResult['status']) =>
    results.filter((r) => r.status === status).length;
  const startedAt = Date.parse(stored.run.createdAt) + QUEUE_MS;
  const finishedAt =
    startedAt + Math.max(0, ...slots.map((s) => s.slot + 1)) * CASE_MS;
  const failed = count('Failed');

  let status: TestRun['status'];
  if (stored.cancelledAt !== null) status = 'Cancelled';
  else if (now < startedAt) status = 'Queued';
  else if (now < finishedAt) status = 'Running';
  else status = failed ? 'Failed' : 'Passed';

  const completedAt =
    stored.cancelledAt ?? (now >= finishedAt ? finishedAt : null);
  return {
    ...stored.run,
    status,
    startedAt: (stored.cancelledAt ?? now) >= startedAt ? iso(startedAt) : null,
    completedAt: completedAt === null ? null : iso(completedAt),
    passedTests: count('Passed'),
    failedTests: failed,
    skippedTests: count('Skipped'),
    results,
  };
}

/** The run without its results, as the list and command endpoints return it. */
export function currentRun(stored: StoredRun): TestRun {
  const { results: _results, ...run } = runDetail(stored);
  return run;
}

export function resetDb(): void {
  db = emptyDb();
  seedOf.clear();
  importedCases.clear();
  nextId = 0;

  const project = addProject(
    'Payments API',
    'Card payments, refunds and payouts for the shop'
  );
  const specification = addSpecification(
    project.id,
    'Payments API',
    'https://api-staging.example.com/openapi.json'
  );
  const staging = addEnvironment(project.id, 'Staging', API_BASE_URL, true);
  addEnvironment(project.id, 'Development', 'https://api-dev.example.com/v1', false);
  const suite = addSuite(project.id, 'Payments regression', null);
  generateCases(suite.id, endpointsOf(specification.id), [
    'Functional',
    'Validation',
    'Negative',
    'Boundary',
    'Schema',
    'Security',
  ]);
  addRun(suite.id, staging.id, Date.now() - 24 * 60 * 60 * 1000);

  const lastWeek = Date.now() - 7 * 24 * 60 * 60 * 1000;
  addProject('Shipping API', 'Delivery rates and parcel tracking', lastWeek);
}

resetDb();
