import type { TestAssertion, TestCase } from '@/lib/api';
import { plainJson } from '@/lib/prettyJson';

const OPERATOR: Record<TestAssertion['operator'], string> = {
  Equal: 'is',
  NotEqual: 'is not',
  Contains: 'contains',
  NotContains: 'does not contain',
  Exists: 'exists',
  NotExists: 'does not exist',
  GreaterThan: 'is more than',
  GreaterThanOrEqual: 'is at least',
  LessThan: 'is less than',
  LessThanOrEqual: 'is at most',
  MatchesRegex: 'matches',
  IsValid: 'is valid',
};

const SUBJECT: Record<TestAssertion['assertionType'], string> = {
  StatusCode: 'Status code',
  JsonPath: 'Body field',
  Header: 'Header',
  ResponseTime: 'Response time in ms',
  ContentType: 'Content type',
  Schema: 'Response schema',
  BodyContains: 'Body',
};

/** For example "Status code is 401". */
export const describeAssertion = (assertion: TestAssertion): string =>
  [
    SUBJECT[assertion.assertionType],
    assertion.target,
    OPERATOR[assertion.operator],
    assertion.expectedValueJson && plainJson(assertion.expectedValueJson),
  ]
    .filter(Boolean)
    .join(' ');

export function expectedStatus({ assertions }: TestCase): string | undefined {
  const json = assertions.find((a) => a.assertionType === 'StatusCode' && a.operator === 'Equal')
    ?.expectedValueJson;
  return json ? plainJson(json) : undefined;
}
