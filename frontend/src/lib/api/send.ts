import type { ProblemDetails } from './types';

type ApiResult<T> = { data?: T; error?: unknown; response: Response };

/** Returns the data of an API call, or throws an error whose message is ready to show. */
export async function send<T>(request: Promise<ApiResult<T>>): Promise<T> {
  let result: ApiResult<T>;
  try {
    result = await request;
  } catch {
    throw new Error('We could not reach the server. Check your connection and try again.');
  }
  if (result.data !== undefined && result.response.ok) return result.data;

  const problem = (result.error || {}) as Partial<ProblemDetails>;
  const messages = Object.values(problem.errors ?? {}).flat();
  throw new Error(
    messages.join(' ') ||
      problem.detail ||
      problem.title ||
      `The server answered with HTTP ${result.response.status}. Try again in a moment.`
  );
}
