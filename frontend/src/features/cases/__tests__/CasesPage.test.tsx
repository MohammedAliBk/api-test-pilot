import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import App from '@/App';
import { clearSession, setSession } from '@/lib/session';
import { db, resetDb } from '@/mocks/db';
import { server } from '@/mocks/node';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  resetDb();
  void setSession({ user: { id: '1', email: 'dev@example.com', displayName: 'Demo User' } });
});
afterEach(() => {
  server.resetHandlers();
  clearSession();
});
afterAll(() => server.close());

function openPage(search = '') {
  window.history.replaceState({}, '', `/cases${search}`);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  );
  return userEvent.setup();
}

describe('Test cases page', () => {
  it('groups the newest suite by endpoint', async () => {
    openPage();
    const login = await screen.findByRole('region', { name: 'POST /auth/login' });
    expect(within(login).getAllByRole('button')).toHaveLength(2);
    expect(screen.getByText(`${db.scenarios.flatMap((s) => s.testCases).length} tests`)).toBeInTheDocument();
    expect(screen.getByLabelText('Project')).toHaveTextContent('Payments API');
    expect(screen.getByLabelText('Suite')).toHaveTextContent('Payments regression');
  });

  it('shows the checks and the request of a test', async () => {
    const user = openPage();
    await user.click(await screen.findByRole('button', { name: /Sign in with valid credentials/ }));

    const panel = await screen.findByRole('dialog', { name: 'Sign in with valid credentials' });
    expect(within(panel).getByText('Status code is 200')).toBeInTheDocument();
    expect(within(panel).getByText('Response schema is valid')).toBeInTheDocument();
    expect(within(panel).getByText(/"email": "mona@example.com"/)).toBeInTheDocument();
    expect(within(panel).getByText(/Step 1 of 2/)).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('filters by text and clears the filters', async () => {
    const user = openPage();
    const input = await screen.findByLabelText('Search tests');
    await screen.findByRole('region', { name: 'GET /health' });

    await user.type(input, 'refund');
    expect(screen.getAllByRole('region')).toHaveLength(1);
    await user.type(input, 'zzz');
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('region', { name: 'GET /health' })).toBeInTheDocument();
  });

  it('offers an import when the linked project has no tests', async () => {
    const shipping = db.projects.find((p) => p.name === 'Shipping API')!;
    openPage(`?project=${shipping.id}`);
    expect(await screen.findByText('Shipping API has no tests yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Import an API' })).toHaveAttribute('href', '/upload');
  });

  it('explains a failure and loads again', async () => {
    server.use(
      http.get('*/api/projects', () => HttpResponse.json({ title: 'Down for maintenance.' }, { status: 503 }), {
        once: true,
      })
    );
    const user = openPage();
    expect(await screen.findByText('Down for maintenance.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('region', { name: 'GET /health' })).toBeInTheDocument();
  });
});
