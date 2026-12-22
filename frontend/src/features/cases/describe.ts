import type { TestAssertion, TestCase } from '@/lib/api';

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

const parse = (json: string): unknown => {
  try {
    return JSON.parse(json);
  } catch {
    return json;
  }
};

const asText = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value));

/** For example "Status code is 401". */
export const describeAssertion = (assertion: TestAssertion): string =>
  [
    SUBJECT[assertion.assertionType],
    assertion.target,
    OPERATOR[assertion.operator],
    assertion.expectedValueJson && asText(parse(assertion.expectedValueJson)),
  ]
    .filter(Boolean)
    .join(' ');

export function expectedStatus({ assertions }: TestCase): string | undefined {
  const json = assertions.find((a) => a.assertionType === 'StatusCode' && a.operator === 'Equal')
    ?.expectedValueJson;
  return json ? asText(parse(json)) : undefined;
}

/** Indents JSON and leaves any other text as it is. */
export function prettyJson(json: string): string {
  const value = parse(json);
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}
