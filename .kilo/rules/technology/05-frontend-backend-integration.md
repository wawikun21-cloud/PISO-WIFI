# Frontend and Backend Integration

## Objective
Keep the browser and server connected through explicit, secure, and stable contracts.

## API contract
- Document endpoint paths, methods, request fields, response fields, and error behavior.
- Keep frontend assumptions aligned with backend validation and response shapes.
- Centralize the frontend API base URL and shared request configuration.
- Do not duplicate business rules in the frontend as a substitute for backend enforcement.

## Authentication
- Decide deliberately between cookie-based sessions and token-based authentication.
- For cookie authentication, configure HttpOnly, Secure in production, and appropriate SameSite attributes.
- Include CSRF protection where required by the authentication model.
- Do not store sensitive long-lived credentials in localStorage.
- Handle expired sessions consistently and avoid redirect loops.
- The backend must enforce identity and permissions on every protected operation.

## CORS and origins
- Configure allowed origins explicitly for deployed environments.
- Do not use permissive wildcard origins with credentialed requests.
- Remember that CORS is a browser policy, not an access-control system.
- Validate origin/host assumptions on sensitive cookie-authenticated operations.

## Reliability and UX
- Handle network errors, timeouts, server errors, and validation errors distinctly.
- Prevent duplicate submissions where they could create duplicate records.
- Cancel or ignore stale requests when newer requests supersede them.
- Show clear loading and error states.
- Avoid leaking backend stack traces or internal error details into the UI.

## Environment and deployment
- Keep frontend public configuration separate from backend secrets.
- Ensure production frontend URLs target the intended backend.
- Configure reverse proxies and HTTPS consistently.
- Test login, logout, session expiry, CORS, and protected resource access in the deployed environment.
