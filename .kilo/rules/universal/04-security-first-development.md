# Security-First Development

## Objective
Treat security as a design requirement throughout development, testing, deployment, and maintenance.

## General principles
- Use defense in depth, least privilege, secure defaults, and fail-closed authorization.
- Treat all client input, uploaded files, external responses, imported data, and stored legacy data as potentially untrusted.
- Validate input at trust boundaries; normalize only when the expected format is well-defined.
- Enforce authorization on trusted server-side boundaries, not merely by hiding UI controls.
- Never expose secrets, tokens, password hashes, stack traces, or internal infrastructure details to unauthorized users.
- Do not disable security controls to make development or tests easier.

## Identity and access
- Store passwords using a modern adaptive password hash such as Argon2id or bcrypt with appropriate parameters.
- Never store plaintext passwords or reversible password encryption.
- Use secure session/token lifecycle practices: expiration, revocation where needed, safe storage, rotation, and logout invalidation.
- Apply role and resource-level authorization to every protected operation.
- Deny by default when identity, role, ownership, or permission cannot be established.
- Prevent privilege escalation and insecure direct object references.

## Web and API security
- Prevent SQL injection with parameterized queries.
- Prevent XSS through context-appropriate output encoding and safe rendering.
- Assess CSRF risk for cookie-authenticated state-changing requests; use appropriate SameSite, CSRF tokens, and origin checks.
- Configure CORS narrowly; CORS is not authentication.
- Apply rate limits to login, password reset, coupon/redeem, and other abuse-prone endpoints.
- Validate HTTP methods, content types, payload size, and schemas.
- Avoid mass assignment: explicitly select fields that may be changed.
- Protect against SSRF, path traversal, open redirects, and unsafe deserialization.

## File handling
- Enforce file size, type, and content constraints on the server.
- Do not trust filename extensions or browser MIME types alone.
- Generate safe storage names; prevent path traversal.
- Store uploads outside executable web roots where possible.
- Restrict access to private files and use short-lived access mechanisms when appropriate.
- Scan or safely process risky formats when the threat model requires it.

## Secrets and privacy
- Keep credentials in environment or secret-management systems.
- Commit only safe example environment files with placeholders.
- Do not log passwords, tokens, session cookies, private personal data, or full sensitive payloads.
- Collect only data required for the feature and retain it only as long as necessary.
- Restrict access to production data and use sanitized test data.

## Operational security
- Keep dependencies patched and remove unused packages.
- Use HTTPS in production.
- Set secure cookie flags where applicable: HttpOnly, Secure, and an appropriate SameSite policy.
- Apply security headers appropriate to the application.
- Back up important data and protect backups.
- Review security impact before changing authentication, permissions, uploads, payments, or data access.

## Required verification
For security-sensitive changes, test both allowed and denied cases, invalid input, boundary conditions, expired credentials, and attempts to access another user's resources. Report any security assumption that could not be verified.
