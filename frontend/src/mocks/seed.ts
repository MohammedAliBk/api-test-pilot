import type { HttpMethod, TestCategory } from '@/lib/api';

export interface EndpointSeed {
  method: HttpMethod;
  path: string;
  summary: string;
}

export interface CaseSeed {
  name: string;
  /** Neighbouring cases with the same value are steps of one scenario. */
  scenario?: string;
  method: HttpMethod;
  path: string;
  expected: number;
  category: TestCategory;
  durationMs: number;
  body?: unknown;
  response?: unknown;
  /** What the API answers when this case fails. */
  failure?: { status: number; message: string; response: unknown };
}

export const API_BASE_URL = 'https://api-staging.example.com/v1';

export const ENDPOINTS: EndpointSeed[] = [
  { method: 'POST', path: '/auth/login', summary: 'Sign in and get an access token' },
  { method: 'POST', path: '/auth/refresh', summary: 'Refresh an access token' },
  { method: 'GET', path: '/users', summary: 'List users' },
  { method: 'POST', path: '/users', summary: 'Create a user' },
  { method: 'GET', path: '/users/{id}', summary: 'Get a user by id' },
  { method: 'GET', path: '/payments', summary: 'List payments' },
  { method: 'POST', path: '/payments', summary: 'Create a payment' },
  { method: 'POST', path: '/payments/{id}/refund', summary: 'Refund a payment' },
  { method: 'POST', path: '/webhooks', summary: 'Register a webhook endpoint' },
  { method: 'GET', path: '/health', summary: 'Service health check' },
];

const payment = { id: 'pay_51x0', amount: 250, currency: 'EGP', status: 'succeeded' };
const user = { id: 'usr_8f2k', name: 'Mona Adel', email: 'mona@example.com' };

export const CASES: CaseSeed[] = [
  {
    name: 'Sign in with valid credentials',
    scenario: 'Sign in and refresh the session',
    method: 'POST',
    path: '/auth/login',
    expected: 200,
    category: 'Functional',
    durationMs: 96,
    body: { email: 'mona@example.com', password: '********' },
    response: { access_token: '********', expires_in: 3600 },
  },
  {
    name: 'Refresh response matches the token schema',
    scenario: 'Sign in and refresh the session',
    method: 'POST',
    path: '/auth/refresh',
    expected: 200,
    category: 'Schema',
    durationMs: 81,
    body: { refresh_token: '********' },
    response: { access_token: '********', expires_in: 3600 },
    failure: {
      status: 200,
      message: 'The response is missing the required property access_token.',
      response: { expires_in: 3600 },
    },
  },
  {
    name: 'Reject sign in with a wrong password',
    method: 'POST',
    path: '/auth/login',
    expected: 401,
    category: 'Security',
    durationMs: 88,
    body: { email: 'mona@example.com', password: '********' },
    response: { error: { code: 'unauthorized' } },
  },
  {
    name: 'List users with paging',
    method: 'GET',
    path: '/users',
    expected: 200,
    category: 'Functional',
    durationMs: 118,
    response: { data: [user], page: 1, total: 42 },
  },
  {
    name: 'Reject the user list without a token',
    method: 'GET',
    path: '/users',
    expected: 401,
    category: 'Security',
    durationMs: 41,
    response: { error: { code: 'unauthorized' } },
  },
  {
    name: 'Reject a user with an invalid email',
    method: 'POST',
    path: '/users',
    expected: 400,
    category: 'Validation',
    durationMs: 92,
    body: { name: 'Mona Adel', email: 'not-an-email' },
    response: { error: { code: 'invalid_request' } },
  },
  {
    name: 'Unknown user id returns 404',
    method: 'GET',
    path: '/users/{id}',
    expected: 404,
    category: 'Negative',
    durationMs: 63,
    response: { error: { code: 'not_found' } },
  },
  {
    name: 'List payments filtered by status',
    method: 'GET',
    path: '/payments',
    expected: 200,
    category: 'Functional',
    durationMs: 204,
    response: { data: [payment], page: 1, total: 118 },
  },
  {
    name: 'Reject a negative amount',
    method: 'POST',
    path: '/payments',
    expected: 400,
    category: 'Boundary',
    durationMs: 97,
    body: { amount: -50, currency: 'EGP' },
    response: { error: { code: 'invalid_request' } },
  },
  {
    name: 'Refund the same payment twice',
    method: 'POST',
    path: '/payments/{id}/refund',
    expected: 409,
    category: 'Negative',
    durationMs: 312,
    body: { amount: 250 },
    response: { error: { code: 'conflict' } },
    failure: {
      status: 200,
      message: 'Expected 409, got 200.',
      response: { payment_id: payment.id, status: 'refunded' },
    },
  },
  {
    name: 'Reject a webhook with an invalid URL',
    method: 'POST',
    path: '/webhooks',
    expected: 400,
    category: 'Validation',
    durationMs: 412,
    body: { url: 'not a url' },
    response: { error: { code: 'invalid_request' } },
    failure: {
      status: 500,
      message: 'Expected 400, got 500.',
      response: { error: { code: 'internal_error' } },
    },
  },
  {
    name: 'Health check answers within 100 ms',
    method: 'GET',
    path: '/health',
    expected: 200,
    category: 'Functional',
    durationMs: 22,
    response: { status: 'ok' },
  },
];
