import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Form } from '@/components/ui/form';
import { signInSchema, type SignInFormValues } from '../schemas/authSchemas';
import { useServerErrors } from '../hooks/useServerErrors';
import type { SplitProblem } from '../problem';
import { AuthField } from './AuthField';
import { SubmitButton } from './SubmitButton';

export interface SignInFormProps {
  isLoading: boolean;
  /** Messages of the server, by field. */
  fieldErrors: SplitProblem['fields'];
  /** A message that belongs to no field. */
  alert?: React.ReactNode;
  onSubmit: (values: SignInFormValues) => Promise<void>;
}

export const SignInForm: React.FC<SignInFormProps> = ({
  isLoading,
  fieldErrors,
  alert,
  onSubmit,
}) => {
  const form = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });
  useServerErrors(form, fieldErrors, isLoading);

  return (
    <Form {...form}>
      <form noValidate className="grid gap-5" onSubmit={form.handleSubmit(onSubmit)}>
        <AuthField
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          disabled={isLoading}
        />
        <AuthField
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          disabled={isLoading}
        />
        {alert}
        <SubmitButton isLoading={isLoading} label="Sign in" loadingLabel="Signing in" />
      </form>
    </Form>
  );
};
