import type { TestCategory } from '@/lib/api';

export const CATEGORIES: { id: TestCategory; description: string }[] = [
  { id: 'Functional', description: 'Valid requests work as documented' },
  { id: 'Validation', description: 'Missing or wrong fields are rejected' },
  { id: 'Negative', description: 'Unknown ids and bad states fail' },
  { id: 'Boundary', description: 'Empty, zero and very long values' },
  { id: 'Schema', description: 'Response bodies match their schema' },
  { id: 'Security', description: 'Calls without a token are refused' },
];

export const DEFAULT_CATEGORIES: TestCategory[] = ['Functional', 'Validation', 'Negative', 'Security'];
