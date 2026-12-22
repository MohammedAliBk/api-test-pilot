import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthPage } from '@/pages/AuthPage';
import { clearSession, setSession } from '@/lib/session';

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe('AuthPage Feature Integration', () => {
  beforeEach(() => {
    clearSession();
  });

  it('renders auth layout and signin form initially', () => {
    renderWithProviders(<AuthPage />);

    expect(screen.getByRole('heading', { name: 'Sign in to Drag API' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create an account' })).toBeInTheDocument();
  });

  it('toggles to registration view when clicking header toggle button', () => {
    renderWithProviders(<AuthPage />);

    const toggleBtn = screen.getByRole('button', { name: 'Create an account' });
    fireEvent.click(toggleBtn);

    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('never renders a demo sign-out card inside the authentication view', () => {
    void setSession({
      user: { id: 'usr-999', email: 'dev@example.com', displayName: 'Test Pilot Lead' },
    });

    renderWithProviders(<AuthPage />);

    expect(screen.queryByText('Authenticated Successfully')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sign out/i })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sign in to Drag API' })).toBeInTheDocument();
  });

  it('does not render manual theme toggle button on auth page', () => {
    renderWithProviders(<AuthPage />);
    expect(screen.queryByRole('button', { name: /toggle theme/i })).not.toBeInTheDocument();
  });

  it('leaves the animation out on small screens', () => {
    const { container } = renderWithProviders(<AuthPage />);
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('shows what the backend refused under its field', async () => {
    const originalFetch = global.fetch;
    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'Validation failed.',
          errors: [{ propertyName: 'Email', errorMessage: 'Email format is invalid.' }],
        }),
        { status: 400 }
      )
    );
    try {
      renderWithProviders(<AuthPage />);
      fireEvent.click(screen.getByRole('button', { name: 'Create an account' }));
      fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Mona Adel' } });
      fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'mona@example.com' } });
      fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'P@ssword123' } });
      fireEvent.click(screen.getByRole('checkbox'));
      fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

      await waitFor(() =>
        expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Email format is invalid.')
      );
      expect(screen.queryByText('Validation failed.')).not.toBeInTheDocument();
    } finally {
      global.fetch = originalFetch;
    }
  });
});
