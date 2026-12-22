import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import { USER_KEY } from './features/auth';

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe('App Root Harness (TanStack Router)', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, '', '/');
    document.documentElement.removeAttribute('data-theme');
  });

  it('guards HomePage and redirects unauthenticated user to clean /login route without #', async () => {
    renderWithProviders(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    });
    expect(
      screen.getByRole('heading', { name: /api testing (is )?faster than ever/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in to drag api/i })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Overview' })
    ).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
    expect(window.location.href.includes('#')).toBe(false);
  });

  it('renders HomePage in AppShell with logged-in user name and email in NavUser after authentication', async () => {
    localStorage.setItem(
      USER_KEY,
      JSON.stringify({
        id: 'usr-101',
        email: 'memo@example.com',
        displayName: 'Mohamed Essam',
      })
    );

    renderWithProviders(<App />);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Overview' })
      ).toBeInTheDocument();
    });
    expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();
    expect(screen.getByText('Mohamed Essam')).toBeInTheDocument();
    expect(screen.getByText('memo@example.com')).toBeInTheDocument();
    expect(screen.getByText('ME')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
    expect(window.location.href.includes('#')).toBe(false);
  });

  it('collapses and reopens the sidebar with the button beside the logo', async () => {
    localStorage.setItem(
      USER_KEY,
      JSON.stringify({ id: '1', email: 'dev@example.com', displayName: 'Demo User' })
    );
    const { container } = renderWithProviders(<App />);
    await screen.findByRole('link', { name: /Drag API/ });
    const sidebar = container.querySelector<HTMLElement>('[data-sidebar="sidebar"]')!;
    const button = within(sidebar).getByRole('button', { name: 'Toggle Sidebar' });

    fireEvent.click(button);
    expect(container.querySelector('[data-state="collapsed"]')).toBeInTheDocument();
    fireEvent.click(button);
    expect(container.querySelector('[data-state="collapsed"]')).not.toBeInTheDocument();
  });

  it('opens each app screen from the sidebar and marks it as current', async () => {
    localStorage.setItem(
      USER_KEY,
      JSON.stringify({ id: 'usr-101', email: 'dev@example.com', displayName: 'Demo User' })
    );
    renderWithProviders(<App />);

    for (const [link, heading, path] of [
      ['Upload spec', 'Upload API spec', '/upload'],
      ['Test cases', 'Test cases', '/cases'],
      ['Test runs', 'Test runs', '/runs'],
      ['Reports', 'Reports', '/reports'],
    ]) {
      fireEvent.click(await screen.findByRole('link', { name: link }));
      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
      expect(window.location.pathname).toBe(path);
      expect(screen.getByRole('link', { name: link })).toHaveAttribute('aria-current', 'page');
    }
  });

  it('sends a signed-out visitor from an app screen to /login', async () => {
    window.history.replaceState({}, '', '/runs');
    renderWithProviders(<App />);
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
  });

  it('switches between sign in and sign up modes inside the AuthCard when unauthenticated', async () => {
    window.history.replaceState({}, '', '/login');
    renderWithProviders(<App />);

    const toggleBtn = await screen.findByRole('button', { name: /sign up for free/i });
    fireEvent.click(toggleBtn);

    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
  });

  it('renders separate Terms of Service page on clean /terms route and returns to /login', async () => {
    window.history.replaceState({}, '', '/terms');
    renderWithProviders(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /^Terms of Service$/i })).toBeInTheDocument();
    });
    expect(screen.getByText(/Explicit Authorization Required/i)).toBeInTheDocument();

    const backBtn = screen.getAllByRole('button', { name: /back to sign in|return to sign in/i })[0];
    fireEvent.click(backBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    });
    expect(window.location.pathname).toBe('/login');
    expect(window.location.href.includes('#')).toBe(false);
  });

  it('renders separate Privacy Policy page on clean /privacy route and returns to /login', async () => {
    window.history.replaceState({}, '', '/privacy');
    renderWithProviders(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /^Privacy Policy$/i })).toBeInTheDocument();
    });
    expect(screen.getByText(/Zero Client Plain-Text Secrets/i)).toBeInTheDocument();

    const backBtn = screen.getAllByRole('button', { name: /back to sign in|return to sign in/i })[0];
    fireEvent.click(backBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    });
    expect(window.location.pathname).toBe('/login');
    expect(window.location.href.includes('#')).toBe(false);
  });
});
