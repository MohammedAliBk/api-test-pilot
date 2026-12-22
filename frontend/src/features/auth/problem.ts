import type { AuthMode, ProblemDetails } from './types';

export type AuthFieldName = 'email' | 'password' | 'displayName';

export interface SplitProblem {
  fields: Partial<Record<AuthFieldName, string>>;
  /** What belongs to no field, such as a lost connection. */
  general: ProblemDetails | null;
}

const FIELDS: Record<AuthMode, AuthFieldName[]> = {
  signin: ['email', 'password'],
  signup: ['email', 'password', 'displayName'],
};

/** Finds the field each message belongs to. */
export function splitProblem(
  problem: ProblemDetails | null | undefined,
  mode: AuthMode
): SplitProblem {
  if (!problem) return { fields: {}, general: null };
  if (problem.status === 409 && mode === 'signup') {
    return {
      fields: { email: 'An account with this email already exists. Try signing in instead.' },
      general: null,
    };
  }
  if (problem.status === 401 && mode === 'signin') {
    // The server does not say which of the two is wrong, so it goes under the last one.
    return { fields: { password: problem.detail || problem.title }, general: null };
  }

  const fields: SplitProblem['fields'] = {};
  const rest: NonNullable<ProblemDetails['errors']> = {};
  for (const [name, messages] of Object.entries(problem.errors ?? {})) {
    const field = FIELDS[mode].find((f) => f.toLowerCase() === name.toLowerCase());
    if (field) fields[field] = messages.join(' ');
    else rest[name] = messages;
  }
  const isComplete = Object.keys(fields).length > 0 && Object.keys(rest).length === 0;
  return {
    fields,
    general: isComplete
      ? null
      : { ...problem, errors: Object.keys(rest).length ? rest : undefined },
  };
}
