import React from 'react';
import { navigateTo } from '@/lib/navigation';

const LegalLink: React.FC<{ to: '/terms' | '/privacy'; children: string }> = ({ to, children }) => (
  <a
    href={to}
    className="text-foreground underline underline-offset-4"
    onClick={(event) => {
      event.preventDefault();
      navigateTo(to);
    }}
  >
    {children}
  </a>
);

export const LegalLinks: React.FC = () => (
  <>
    <LegalLink to="/terms">Terms of Service</LegalLink> and{' '}
    <LegalLink to="/privacy">Privacy Policy</LegalLink>
  </>
);
