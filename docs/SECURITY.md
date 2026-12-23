# FIT ID — Security and Privacy Requirements

## Authentication and sessions

- Use Supabase Auth or another reviewed identity provider.
- Never store passwords in application tables or logs.
- Support email verification and secure password reset.
- Protect private routes server-side and handle session refresh correctly.
- Logout must end/revoke the active session as supported by the auth provider and clear private client state.
- Logout must not delete persisted user data.

## Authorization and database

- Enable RLS for every table containing user-private data.
- Derive identity from the verified auth session, never from an untrusted browser-supplied user ID.
- Test access using at least two separate users.
- Restrict merchant data by merchant ownership.
- Restrict admin capabilities to explicit roles and audit sensitive actions.

## Secrets

- Keep secrets in server-side environment variables or a managed secret store.
- Never expose Supabase service-role keys or AI provider keys to client code.
- Do not commit `.env.local`, credentials, tokens or private data.
- Keep `.env.example` limited to names and empty placeholders.
- Rotate a secret immediately if it is accidentally exposed.

## Photos and body measurements

- Treat body photographs and measurements as sensitive personal data requiring extra care.
- Do not make user photo storage public.
- Use short-lived signed URLs for private media.
- Validate uploads server-side: file size, content type, actual image format and dimensions.
- Ask for explicit, understandable permission before AI processing where required.
- Collect only what is necessary; define retention and deletion periods.
- Do not use user photographs or measurements for model training or unrelated secondary uses by default.
- Provide a user-initiated deletion path for photos and generated outputs.

## Application security

- Use HTTPS.
- Validate all input at server/API boundaries.
- Add rate limits to auth, upload, sync and AI job endpoints.
- Prevent insecure direct object references through ownership checks.
- Avoid logging personal measurements, images, passwords, tokens or secrets.
- Keep dependencies maintained and review security advisories.
- Use safe error messages and do not leak internal stack traces to users.

## Privacy and legal review

Before commercial launch, review applicable Serbian and EU privacy requirements, GDPR applicability, lawful basis, notices, consent, processor agreements, cross-border transfers, data subject rights and whether a DPIA is needed. This file is an engineering brief, not legal advice.
