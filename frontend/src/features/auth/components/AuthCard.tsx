import React, { useMemo } from 'react';
import { CircleAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { splitProblem } from '../problem';
import type { AuthMode, ProblemDetails } from '../types';
import { GoogleIcon } from './GoogleIcon';
import { LegalLinks } from './LegalLinks';
import { SignInForm } from './SignInForm';
import { SignUpForm } from './SignUpForm';

export interface AuthCardProps {
  mode: AuthMode;
  onToggleMode: () => void;
  onSubmit: (data: {
    email: string;
    password: string;
    displayName?: string;
    rememberMe?: boolean;
  }) => Promise<void>;
  onGoogleSSO?: () => void;
  isLoading?: boolean;
  problemDetails?: ProblemDetails | null;
  onClearProblem?: () => void;
}

const COPY = {
  signin: {
    title: 'Sign in to Drag API',
    description: 'Pick up your API tests where you left them.',
    question: 'New to Drag API?',
    toggle: 'Create an account',
  },
  signup: {
    title: 'Create your account',
    description: 'Import an API and get your first tests.',
    question: 'Already have an account?',
    toggle: 'Sign in',
  },
} as const;

const Problem: React.FC<{ problem: ProblemDetails }> = ({ problem }) => (
  <Alert variant="destructive">
    <CircleAlert className="size-4" />
    <AlertTitle>{problem.title}</AlertTitle>
    <AlertDescription>
      {problem.detail && <p>{problem.detail}</p>}
      {problem.errors && (
        <ul className="list-inside list-disc">
          {Object.entries(problem.errors).map(([field, messages]) => (
            <li key={field}>{messages.join(', ')}</li>
          ))}
        </ul>
      )}
    </AlertDescription>
  </Alert>
);

export const AuthCard: React.FC<AuthCardProps> = ({
  mode,
  onToggleMode,
  onSubmit,
  onGoogleSSO,
  isLoading = false,
  problemDetails,
  onClearProblem,
}) => {
  const copy = COPY[mode];
  const { fields, general } = useMemo(
    () => splitProblem(problemDetails, mode),
    [problemDetails, mode]
  );
  const alert = general && <Problem problem={general} />;

  const submit = async (data: Parameters<AuthCardProps['onSubmit']>[0]) => {
    onClearProblem?.();
    try {
      await onSubmit(data);
    } catch {
      // The auth hook turns the failure into problemDetails.
    }
  };

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{copy.title}</h1>
        <p className="text-muted-foreground">{copy.description}</p>
      </div>

      {/* Off until the team turns Google sign-in on. */}
      <Button type="button" variant="outline" size="lg" className="w-full" disabled onClick={onGoogleSSO}>
        <GoogleIcon />
        Continue with Google
      </Button>
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <Separator className="flex-1" />
        or
        <Separator className="flex-1" />
      </div>

      {mode === 'signin' ? (
        <SignInForm isLoading={isLoading} fieldErrors={fields} alert={alert} onSubmit={submit} />
      ) : (
        <SignUpForm
          isLoading={isLoading}
          fieldErrors={fields}
          alert={alert}
          onSubmit={({ email, password, displayName }) => submit({ email, password, displayName })}
        />
      )}

      <p className="text-sm text-muted-foreground">
        {copy.question}{' '}
        <Button variant="link" className="h-auto p-0 text-link" onClick={onToggleMode}>
          {copy.toggle}
        </Button>
      </p>
      {mode === 'signin' && (
        <p className="text-sm text-muted-foreground">
          By signing in you accept the <LegalLinks />.
        </p>
      )}
    </div>
  );
};
