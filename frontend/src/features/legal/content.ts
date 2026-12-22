export type LegalPageId = 'terms' | 'privacy';

export interface LegalParagraph {
  /** Bold lead-in above the text. */
  term?: string;
  text: string;
  isListItem?: true;
}

export interface LegalSection {
  title: string;
  paragraphs: LegalParagraph[];
}

export const LEGAL_CONTENT: Record<LegalPageId, { title: string; sections: LegalSection[] }> = {
  terms: {
    title: 'Terms of Service',
    sections: [
      {
        title: 'Acceptance of Terms',
        paragraphs: [
          {
            text: 'These Terms of Service represent a binding legal contract between you and Drag API. Accessing our service, importing OpenAPI specifications, creating an account via email or Google SSO, or utilizing background execution workers establishes complete acceptance of these Terms.',
          },
        ],
      },
      {
        title: 'Permitted Use & Target Endpoint Authorization',
        paragraphs: [
          {
            text: 'Drag API issues synthetic HTTP requests and validation assertions against target URLs designated by you. Because test executions may generate load or simulate edge cases, you strictly agree to the following conditions:',
          },
          {
            term: 'Explicit Authorization Required',
            text: 'You represent and warrant that you own or have obtained formal authorization from the infrastructure owner to test every endpoint configured in your workspace.',
            isListItem: true,
          },
          {
            term: 'Restricted Ingress & Loopback Prohibition',
            text: 'Automated workers are strictly prohibited from targeting private loopback addresses, local subnet ranges (RFC 1918), internal cloud metadata IP addresses, or non-public services without specialized zero-trust agent authorization.',
            isListItem: true,
          },
          {
            term: 'No Denial-of-Service or Exploitation',
            text: 'You may not use Drag API to conduct denial-of-service (DDoS) attacks, unauthorized vulnerability fuzzing, credential stuffing, or destructive payloads intended to impair third-party services.',
            isListItem: true,
          },
        ],
      },
      {
        title: 'Deterministic Validation Proof vs. AI Heuristic Analysis',
        paragraphs: [
          {
            text: 'Drag API maintains strict technical and visual segregation between deterministic validation proof and AI-assisted analysis:',
          },
          {
            term: 'Deterministic Proof',
            text: 'Status codes, schema contract mismatches, and assertion validations reflect concrete HTTP network responses received from your target service.',
            isListItem: true,
          },
          {
            term: 'AI Diagnostic Heuristics',
            text: 'AI-generated failure explanations, recovery strategies, and test synthesis are automated advisory heuristics. You remain responsible for validating suggestions prior to production deployment.',
            isListItem: true,
          },
        ],
      },
      {
        title: 'Intellectual Property & Customer Schemas',
        paragraphs: [
          {
            text: 'You retain all right, title, and interest in and to your OpenAPI specifications, endpoint definitions, payload schemas, and test results. Drag API does not claim ownership over any customer-provided specifications. We do not sell, rent, or distribute your proprietary API schemas to third parties or use them to train public foundation models without explicit agreement.',
          },
        ],
      },
      {
        title: 'Security & Secret Credential Management',
        paragraphs: [
          {
            text: 'The platform implements zero plain-text secret retention architecture. Authentication tokens, Bearer keys, and environment variables are encrypted in transit and at rest. You are responsible for safeguarding your user account credentials and ensuring team members adhere to least-privilege API key permissions.',
          },
        ],
      },
      {
        title: 'Modifications & Inquiries',
        paragraphs: [
          {
            text: 'We may revise these Terms periodically to reflect evolving platform capabilities or regulatory requirements. Continued use of the platform after updates constitutes acceptance. For inquiries regarding enterprise licensing, custom compliance, or terms, contact us at legal@apitestpilot.com.',
          },
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      {
        title: 'Information We Collect',
        paragraphs: [
          {
            text: 'To provide autonomous API testing, deterministic validation, and failure diagnosis, we collect the following categories of information:',
          },
          {
            term: 'Authentication & Profile Data',
            text: 'Email address, user name, and authentication tokens provided when signing in via email/password or single sign-on (SSO) through Google Firebase Auth.',
            isListItem: true,
          },
          {
            term: 'OpenAPI Specifications & Schemas',
            text: 'JSON and YAML specification documents ingested to discover endpoints, schemas, headers, and parameter definitions.',
            isListItem: true,
          },
          {
            term: 'Test Execution Telemetry',
            text: 'HTTP response status codes, latency timings, assertion outputs (passed, failed, retried, uncertain), and diagnostic worker execution traces.',
            isListItem: true,
          },
        ],
      },
      {
        title: 'Handling of Sensitive Credentials & API Keys',
        paragraphs: [
          {
            text: 'Drag API incorporates an engineering-grade secret management architecture:',
          },
          {
            term: 'Zero Client Plain-Text Secrets',
            text: 'Target API keys, Bearer tokens, and Basic Auth headers are never stored in client browser localStorage, index databases, or plain-text cookies.',
            isListItem: true,
          },
          {
            term: 'Redacted Logging',
            text: 'Worker execution traces automatically mask sensitive authentication headers prior to telemetry persistence.',
            isListItem: true,
          },
          {
            term: 'Encryption in Transit',
            text: 'All communications between your browser, our background workers, and your target APIs utilize encrypted TLS 1.3 protocol.',
            isListItem: true,
          },
        ],
      },
      {
        title: 'AI Processing & Model Governance',
        paragraphs: [
          {
            text: 'When utilizing AI-assisted features (such as automated failure analysis, test payload proposals, or assertion repair):',
          },
          {
            term: 'Isolated Ephemeral Processing',
            text: 'Payload schemas and error stack traces sent to the AI service are processed in isolated runtime sessions solely to produce diagnostic recommendations. Your data is not retained by AI model vendors for public training or foundational dataset enrichment.',
          },
        ],
      },
      {
        title: 'How We Use Collected Information',
        paragraphs: [
          {
            text: 'We process your data exclusively for legitimate operational purposes:',
          },
          {
            text: 'Executing deterministic test runs against designated API targets.',
            isListItem: true,
          },
          {
            text: 'Calculating endpoint performance and response latency percentiles.',
            isListItem: true,
          },
          {
            text: 'Providing real-time worker execution logs and resilient workflow recovery.',
            isListItem: true,
          },
          {
            text: 'Authenticating authorized team members and enforcing workspace permissions.',
            isListItem: true,
          },
          {
            text: 'Preventing abuse, rate-limit violations, and malicious loopback targeting.',
            isListItem: true,
          },
        ],
      },
      {
        title: 'Data Retention, Export & Deletion Rights',
        paragraphs: [
          {
            text: 'In accordance with global data protection standards (including GDPR and CCPA principles), you possess complete authority over your stored workspace assets:',
          },
          {
            term: 'Workspace Purge',
            text: 'You may delete uploaded OpenAPI specifications and historical test run logs directly from your project settings.',
            isListItem: true,
          },
          {
            term: 'Account Deletion',
            text: 'You may request complete erasure of your account and associated team telemetry. Upon verification, all records are permanently excised from active storage within 30 days.',
            isListItem: true,
          },
          {
            term: 'Data Portability',
            text: 'Test execution matrices and assertion results may be exported in standard JSON and OpenAPI formats at any time.',
            isListItem: true,
          },
        ],
      },
      {
        title: 'Subprocessors & Infrastructure',
        paragraphs: [
          {
            text: 'We partner with enterprise-grade cloud providers for authentication (Firebase Auth), containerized worker orchestration, and database persistence. Every subprocessor undergoes rigorous security review and is bound by data processing agreements (DPAs).',
          },
        ],
      },
      {
        title: 'Contact Privacy Engineering',
        paragraphs: [
          {
            text: 'If you have inquiries regarding our data handling practices or wish to submit a formal data privacy or deletion request, please reach out directly to our privacy team at privacy@apitestpilot.com.',
          },
        ],
      },
    ],
  },
};
