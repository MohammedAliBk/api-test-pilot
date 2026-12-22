import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Form } from '@/components/ui/form';
import { signInSchema, type SignInFormValues } from '../schemas/authSchemas';
import { AuthField } from './AuthField';
import { SubmitButton } from './SubmitButton';

export interface SignInFormProps {
  isLoading: boolean;
  onSubmit: (values: SignInFormValues) => Promise<void>;
}

export const SignInForm: React.FC<SignInFormProps> = ({ isLoading, onSubmit }) => {
  const form = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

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
        <SubmitButton isLoading={isLoading} label="Sign in" loadingLabel="Signing in" />
      </form>
    </Form>
  );
};
