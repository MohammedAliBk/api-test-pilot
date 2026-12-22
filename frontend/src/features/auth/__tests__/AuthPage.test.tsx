import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthPage } from '@/pages/AuthPage';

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
    localStorage.clear();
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
    localStorage.setItem(
      'api_test_pilot_user',
      JSON.stringify({
        id: 'usr-999',
        email: 'dev@example.com',
        displayName: 'Test Pilot Lead',
      })
    );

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
});
