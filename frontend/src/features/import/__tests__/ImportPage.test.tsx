import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import App from '@/App';
import { db, resetDb } from '@/mocks/db';
import { server } from '@/mocks/node';
import { clearSession, setSession } from '@/lib/session';

const SPEC = {
  openapi: '3.0.3',
  info: { title: 'Clinic API', version: '1.0.0' },
  servers: [{ url: 'https://api.example.com', description: 'Staging' }],
  paths: {
    '/visits': {
      get: { tags: ['Visits'], responses: { 200: { description: 'OK' } } },
      post: { tags: ['Visits'], responses: { 201: { description: 'Created' } } },
    },
    '/old': { get: { tags: ['Legacy'], deprecated: true, responses: { 200: { description: 'OK' } } } },
  },
};

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  resetDb();
  void setSession({ user: { id: '1', email: 'dev@example.com', displayName: 'Demo User' } });
  window.history.replaceState({}, '', '/upload');
});
afterEach(() => {
  server.resetHandlers();
  clearSession();
});
afterAll(() => server.close());

async function openPage() {
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  );
  await screen.findByRole('heading', { name: 'Import your API' });
  return userEvent.setup();
}

const file = (content: string, name = 'clinic.json') =>
  Object.assign(new File([content], name), { text: async () => content });

async function openSettings(spec: object = SPEC) {
  const user = await openPage();
  await user.upload(screen.getByLabelText('API file'), file(JSON.stringify(spec)));
  await user.click(await screen.findByRole('button', { name: 'Continue' }));
  return user;
}

describe('Import page', () => {
  it('imports a file and generates tests for the chosen endpoints', async () => {
    const user = await openPage();
    await user.upload(screen.getByLabelText('API file'), file(JSON.stringify(SPEC)));

    expect(await screen.findByText('2 of 3 selected')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'GET /old' })).not.toBeChecked();
    await user.click(screen.getByRole('checkbox', { name: 'POST /visits' }));
    expect(screen.getByRole('checkbox', { name: 'All Visits' })).toHaveAttribute('data-state', 'indeterminate');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(screen.getByLabelText('Suite name')).toHaveValue('Clinic API tests');
    await user.click(screen.getByRole('button', { name: 'Generate tests for 1 endpoint' }));
    expect(await screen.findByText('Your tests are ready')).toBeInTheDocument();

    const project = db.projects.at(-1)!;
    expect(project.name).toBe('Clinic API');
    expect(db.environments.at(-1)).toMatchObject({
      projectId: project.id,
      name: 'Staging',
      baseUrl: 'https://api.example.com',
      isDefault: true,
    });
    const suite = db.suites.find((s) => s.projectId === project.id)!;
    const names = db.scenarios.filter((s) => s.testSuiteId === suite.id).map((s) => s.name);
    expect(names).toEqual(['Answers a valid request']);

    await user.click(screen.getByRole('link', { name: 'Review tests' }));
    expect(await screen.findByRole('button', { name: /Answers a valid request/ })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/cases');
    expect(screen.getByLabelText('Project')).toHaveTextContent('Clinic API');
  });

  it('explains a file it cannot read and accepts the next one', async () => {
    const user = await openPage();
    await user.upload(screen.getByLabelText('API file'), file('{ "name": "x" }'));
    expect(await screen.findByRole('alert')).toHaveTextContent('not an OpenAPI or Swagger file');

    await user.upload(screen.getByLabelText('API file'), file(JSON.stringify(SPEC)));
    expect(await screen.findByText('2 of 3 selected')).toBeInTheDocument();
  });

  it('filters endpoints and folds finished steps', async () => {
    const user = await openPage();
    await user.click(screen.getByRole('button', { name: 'Use a sample API' }));
    await user.type(await screen.findByLabelText('Search endpoints'), 'zzz');
    expect(screen.getByText('No endpoint matches "zzz".')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Change: Add file' }));
    expect(screen.getByRole('button', { name: 'Choose file' })).toBeInTheDocument();
  });

  it('imports from a link and says when the link cannot be opened', async () => {
    server.use(
      http.get('https://docs.example.com/openapi.json', () => HttpResponse.json(SPEC)),
      http.get('https://docs.example.com/blocked.json', () => HttpResponse.error())
    );
    const user = await openPage();
    await user.click(screen.getByRole('tab', { name: 'From a link' }));
    const input = screen.getByLabelText('Link to the file');

    await user.type(input, 'docs.example.com{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('starts with https://');
    await user.clear(input);
    await user.type(input, 'https://docs.example.com/blocked.json{Enter}');
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('could not open this link'));
    await user.clear(input);
    await user.type(input, 'https://docs.example.com/openapi.json{Enter}');
    expect(await screen.findByText('2 of 3 selected')).toBeInTheDocument();
  });

  it('asks for an address when the file names no server', async () => {
    const user = await openSettings({ ...SPEC, servers: [] });
    const button = screen.getByRole('button', { name: /generate tests/i });
    expect(button).toBeDisabled();
    await user.type(screen.getByLabelText('Run against'), 'https://staging.example.com');
    expect(button).toBeEnabled();
  });

  it('continues a failed generation without creating the project twice', async () => {
    const before = db.projects.length;
    server.use(
      http.post(
        '*/api/test-suites/:suiteId/generate-ai',
        () => HttpResponse.json({ title: 'The AI service is busy.', status: 503 }, { status: 503 }),
        { once: true }
      )
    );
    const user = await openSettings();
    await user.click(screen.getByRole('button', { name: /generate tests/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The AI service is busy.');

    await user.click(screen.getByRole('button', { name: /generate tests/i }));
    expect(await screen.findByText('Your tests are ready')).toBeInTheDocument();
    expect(db.projects).toHaveLength(before + 1);
  });
});
