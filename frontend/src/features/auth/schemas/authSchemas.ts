import { z } from 'zod';

const email = z
  .string()
  .trim()
  .min(1, 'Email address is required.')
  .email('Please provide a valid email address.')
  .max(320, 'Email address must be at most 320 characters long.');

export const signInSchema = z.object({
  email,
  password: z
    .string()
    .min(1, 'Password is required.'),
  rememberMe: z.boolean().optional().default(false),
});

export type SignInFormValues = z.infer<typeof signInSchema>;

/** Follows `RegisterCommandValidator` in the backend, so a valid form is not refused there. */
export const signUpSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters long.')
    .max(100, 'Full name must be at most 100 characters long.'),
  email,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter.')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter.')
    .regex(/[0-9]/, 'Password must contain at least one number.')
    .regex(/[^a-zA-Z0-9]/, 'Password must contain at least one symbol.'),
  agreeToTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must agree to the Terms of Service and Privacy Policy to create an account.' }),
  }),
});

export type SignUpFormValues = z.infer<typeof signUpSchema>;
