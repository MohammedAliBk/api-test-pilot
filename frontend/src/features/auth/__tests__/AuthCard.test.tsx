import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthCard } from '../components/AuthCard';

describe('AuthCard Component', () => {
  it('renders sign in view with its fields', () => {
    const onToggleMode = vi.fn();
    const onSubmit = vi.fn();

    render(
      <AuthCard
        mode="signin"
        onToggleMode={onToggleMode}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByRole('heading', { name: 'Sign in to Drag API' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: 'Sign in' });
    expect(submitBtn).toBeInTheDocument();
  });

  it('renders sign up view with full name field and password rules', () => {
    const onToggleMode = vi.fn();
    const onSubmit = vi.fn();

    render(
      <AuthCard
        mode="signup"
        onToggleMode={onToggleMode}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/i agree to the/i)).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: 'Create account' });
    expect(submitBtn).toBeEnabled();
  });

  it('asks for consent to the terms before creating an account', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AuthCard mode="signup" onToggleMode={vi.fn()} onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Mona Adel' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'mona@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'P@ssword123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText(/you must agree to the terms/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        email: 'mona@example.com',
        password: 'P@ssword123',
        displayName: 'Mona Adel',
      })
    );
  });

  it('triggers onToggleMode when clicking switch button', () => {
    const onToggleMode = vi.fn();
    const onSubmit = vi.fn();

    render(
      <AuthCard
        mode="signin"
        onToggleMode={onToggleMode}
        onSubmit={onSubmit}
      />
    );

    const toggleBtn = screen.getByRole('button', { name: 'Create an account' });
    fireEvent.click(toggleBtn);
    expect(onToggleMode).toHaveBeenCalledTimes(1);
  });

  it('validates required fields on submission', async () => {
    const onSubmit = vi.fn();

    render(
      <AuthCard
        mode="signin"
        onToggleMode={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    const submitBtn = screen.getByRole('button', { name: 'Sign in' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Email address is required.')).toBeInTheDocument();
      expect(screen.getByText('Password is required.')).toBeInTheDocument();
    });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('toggles password visibility with eye button', () => {
    render(
      <AuthCard
        mode="signin"
        onToggleMode={vi.fn()}
        onSubmit={vi.fn()}
      />
    );

    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleEye = screen.getByRole('button', { name: /show password/i });
    fireEvent.click(toggleEye);
    expect(passwordInput).toHaveAttribute('type', 'text');

    fireEvent.click(screen.getByRole('button', { name: /hide password/i }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('shows a refused sign-in under the password', () => {
    render(
      <AuthCard
        mode="signin"
        onToggleMode={vi.fn()}
        onSubmit={vi.fn()}
        problemDetails={{ title: 'Invalid email or password.', status: 401 }}
      />
    );

    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Invalid email or password.');
    expect(screen.getByLabelText('Password')).toHaveFocus();
  });

  it('shows an email that is taken under the email', () => {
    render(
      <AuthCard
        mode="signup"
        onToggleMode={vi.fn()}
        onSubmit={vi.fn()}
        problemDetails={{ title: 'User already exists.', status: 409 }}
      />
    );

    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(/already exists/);
  });

  it('shows a problem without a field above the button', () => {
    render(
      <AuthCard
        mode="signin"
        onToggleMode={vi.fn()}
        onSubmit={vi.fn()}
        problemDetails={{ title: 'Network Error', detail: 'Failed to fetch', status: 0 }}
      />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Failed to fetch');
    expect(alert.nextElementSibling).toBe(screen.getByRole('button', { name: 'Sign in' }));
  });

  it('shows loading spinner and disables submit button when isLoading is true', () => {
    render(
      <AuthCard
        mode="signin"
        onToggleMode={vi.fn()}
        onSubmit={vi.fn()}
        isLoading={true}
      />
    );

    const submitBtn = screen.getByRole('button', { name: 'Signing in' });
    expect(submitBtn).toBeDisabled();
  });

  it('validates email format with Zod on submit', async () => {
    const onSubmit = vi.fn();

    render(
      <AuthCard
        mode="signin"
        onToggleMode={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    const emailInput = screen.getByPlaceholderText('name@example.com');
    fireEvent.change(emailInput, { target: { value: 'invalid-email-address' } });

    const submitBtn = screen.getByRole('button', { name: 'Sign in' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Please provide a valid email address.')).toBeInTheDocument();
    });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('successfully submits valid credentials through React Hook Form', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <AuthCard
        mode="signin"
        onToggleMode={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    const emailInput = screen.getByPlaceholderText('name@example.com');
    const passwordInput = screen.getByLabelText('Password');

    fireEvent.change(emailInput, { target: { value: 'tester@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'P@ssword123' } });

    const submitBtn = screen.getByRole('button', { name: 'Sign in' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledWith({
        email: 'tester@example.com',
        password: 'P@ssword123',
        rememberMe: false,
      });
    });
  });
});
