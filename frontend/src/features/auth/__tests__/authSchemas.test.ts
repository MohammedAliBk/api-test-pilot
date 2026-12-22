import { describe, expect, it } from 'vitest';
import { signUpSchema } from '../schemas/authSchemas';

const account = {
  displayName: ' Mona Adel ',
  email: ' mona@example.com ',
  password: 'P@ssword123',
  agreeToTerms: true,
};

describe('signUpSchema', () => {
  it('trims the name and the email', () => {
    expect(signUpSchema.parse(account)).toMatchObject({
      displayName: 'Mona Adel',
      email: 'mona@example.com',
    });
  });

  it.each([
    ['P@ss1', 'at least 8 characters'],
    ['P@SSWORD123', 'lowercase letter'],
    ['p@ssword123', 'uppercase letter'],
    ['P@ssword', 'one number'],
    ['Password123', 'one symbol'],
  ])('refuses %s, as the backend does', (password, reason) => {
    const { error } = signUpSchema.safeParse({ ...account, password });
    expect(error?.issues.map((i) => i.message).join()).toContain(reason);
  });
});
