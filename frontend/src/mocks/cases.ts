import type { SpecEndpoint } from '@/lib/openapi';
import type { CaseSeed } from './seed';

/** Plausible cases for an uploaded endpoint, built only from what its document says. */
export function casesFor(endpoint: SpecEndpoint): CaseSeed[] {
  const { method, path, fields, responses, secured } = endpoint;
  const target = `${method} ${path}`;
  const success = Number(responses.find((code) => code.startsWith('2'))) || 200;
  const documented = (...codes: string[]) =>
    Number(codes.find((code) => responses.includes(code)) ?? codes[0]);
  const seed = (name: string, category: CaseSeed['category'], expected: number): CaseSeed => ({
    name,
    method,
    path,
    category,
    expected,
    durationMs: 80,
  });

  const bodyField = fields.find((f) => f.in === 'body' && f.required);
  const pathField = fields.find((f) => f.in === 'path');
  const numberField = fields.find((f) => /integer|number/.test(f.type));

  const cases = [seed(`${target} answers a valid request`, 'Functional', success)];
  if (bodyField) {
    cases.push(seed(`${target} rejects a missing ${bodyField.name}`, 'Validation', documented('400', '422')));
  }
  if (pathField) {
    cases.push(seed(`${target} rejects an unknown ${pathField.name}`, 'Negative', documented('404')));
  }
  if (numberField) {
    cases.push(seed(`${target} rejects a negative ${numberField.name}`, 'Boundary', documented('400', '422')));
  }
  if (success !== 204) cases.push(seed(`${target} matches its schema`, 'Schema', success));
  if (secured) cases.push(seed(`${target} needs a token`, 'Security', documented('401', '403')));
  return cases;
}
