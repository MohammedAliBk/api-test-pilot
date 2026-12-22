import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import App from '@/App';
import { formatDuration } from '@/lib/format';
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

function openPage(path = '/runs') {
  window.history.replaceState({}, '', path);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  );
  return userEvent.setup();
}

describe('Test runs page', () => {
  it('shows why a test failed in an earlier run', async () => {
    const user = openPage();
    const runs = await screen.findByRole('list', { name: 'Earlier runs' });
    await user.click(within(runs).getByRole('button', { name: /Payments regression/ }));

    expect(await screen.findByText(/^\d+ of 12 tests failed$/)).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Failed/ }));
    await user.click(await screen.findByRole('button', { name: /Refund the same payment twice/ }));

    const panel = await screen.findByRole('dialog');
    expect(within(panel).getByText('Status code is 409')).toBeInTheDocument();
    expect(within(panel).getByText('Expected 409, got 200.')).toBeInTheDocument();
    expect(within(panel).getByText(/"status": "refunded"/)).toBeInTheDocument();
  });

  it('starts a run from the test cases, cancels it and lists it', async () => {
    const user = openPage('/cases');
    await user.click(await screen.findByRole('link', { name: 'Run this suite' }));
    expect(await screen.findByText('https://api-staging.example.com/v1')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start run' }));

    expect(await screen.findByRole('progressbar', { name: 'Tests done' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel run' }));
    expect(await screen.findByText(/of 12 did not run$/)).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Run again' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All runs' }));
    const runs = await screen.findByRole('list', { name: 'Earlier runs' });
    expect(await within(runs).findByText('Cancelled')).toBeInTheDocument();
    expect(within(runs).getAllByRole('button')).toHaveLength(2);
  });

  it('follows a run until it ends', async () => {
    // Started so long ago that it ends about a second after the page opens.
    db.runs[0].run.createdAt = new Date(Date.now() - 2500).toISOString();
    openPage(`/runs?run=${db.runs[0].run.id}`);
    expect(await screen.findByRole('progressbar')).toBeInTheDocument();
    expect(await screen.findByText(/tests failed$/)).toBeInTheDocument();
    expect(screen.getByText('Took 3.0 s')).toBeInTheDocument();
  });

  it('explains why a run did not start', async () => {
    server.use(
      http.post('*/api/test-suites/:id/runs', () =>
        HttpResponse.json({ title: 'Too many runs at once.' }, { status: 429 })
      )
    );
    const user = openPage();
    await screen.findByRole('list', { name: 'Earlier runs' });
    await user.click(screen.getByRole('button', { name: 'Start run' }));
    expect(await screen.findByText('Too many runs at once.')).toBeInTheDocument();
  });

  it('offers a way back from a run that does not exist', async () => {
    const user = openPage('/runs?run=missing');
    expect(await screen.findByText('Test run not found')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'All runs' }));
    expect(await screen.findByRole('list', { name: 'Earlier runs' })).toBeInTheDocument();
  });

  it('offers an import when the project has no tests', async () => {
    const shipping = db.projects.find((p) => p.name === 'Shipping API')!;
    openPage(`/runs?project=${shipping.id}`);
    expect(await screen.findByText('Shipping API has no tests to run yet.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start run' })).toBeDisabled();
  });
});

describe('formatDuration', () => {
  it.each([
    [96, '96 ms'],
    [3500, '3.5 s'],
    [59_990, '1 min 0 s'],
    [72_000, '1 min 12 s'],
  ])('shows %i ms as %s', (ms, text) => expect(formatDuration(ms)).toBe(text));
});
