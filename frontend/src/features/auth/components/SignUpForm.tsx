import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type DefaultValues } from 'react-hook-form';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem } from '@/components/ui/form';
import { signUpSchema, type SignUpFormValues } from '../schemas/authSchemas';
import { useServerErrors } from '../hooks/useServerErrors';
import type { SplitProblem } from '../problem';
import { AuthField, FieldError } from './AuthField';
import { LegalLinks } from './LegalLinks';
import { SubmitButton } from './SubmitButton';

const EMPTY: DefaultValues<SignUpFormValues> = { displayName: '', email: '', password: '' };

export interface SignUpFormProps {
  isLoading: boolean;
  /** Messages of the server, by field. */
  fieldErrors: SplitProblem['fields'];
  /** A message that belongs to no field. */
  alert?: React.ReactNode;
  onSubmit: (values: SignUpFormValues) => Promise<void>;
}

export const SignUpForm: React.FC<SignUpFormProps> = ({
  isLoading,
  fieldErrors,
  alert,
  onSubmit,
}) => {
  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: EMPTY,
  });
  useServerErrors(form, fieldErrors, isLoading);

  return (
    <Form {...form}>
      <form noValidate className="grid gap-5" onSubmit={form.handleSubmit(onSubmit)}>
        <AuthField name="displayName" label="Name" autoComplete="name" disabled={isLoading} />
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
          autoComplete="new-password"
          hint="At least 8 characters, with a capital and a small letter, a number and a symbol."
          disabled={isLoading}
        />
        <FormField
          control={form.control}
          name="agreeToTerms"
          render={({ field: { value, onChange, ...field } }) => (
            <FormItem>
              <div className="flex items-start gap-3">
                <FormControl>
                  <Checkbox
                    {...field}
                    className="mt-0.5"
                    checked={!!value}
                    onCheckedChange={(checked) => onChange(checked === true)}
                    disabled={isLoading}
                    aria-label="I agree to the Terms of Service and Privacy Policy"
                  />
                </FormControl>
                <p className="text-sm text-muted-foreground">
                  I agree to the <LegalLinks />
                </p>
              </div>
              <FieldError />
            </FormItem>
          )}
        />
        {alert}
        <SubmitButton isLoading={isLoading} label="Create account" loadingLabel="Creating account" />
      </form>
    </Form>
  );
};
