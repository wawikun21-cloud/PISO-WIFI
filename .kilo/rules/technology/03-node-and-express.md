# Node.js and Express Standard

## Scope
Apply to Node.js backend services using Express. Use JavaScript `.js` source files.

## Application structure
- Separate application setup from server startup.
- Keep route definitions focused on HTTP mapping.
- Keep controllers focused on request/response translation.
- Place business rules in services or focused domain modules.
- Use repositories or data-access modules when they clarify persistence boundaries.
- Centralize configuration, middleware, and shared infrastructure.
- Do not add layers that merely forward calls without value.

## Request lifecycle
- Validate request data before business operations.
- Authenticate the caller before protected operations.
- Authorize the specific action and resource on the server.
- Use async-safe error handling and a consistent error middleware.
- Return appropriate status codes and stable response shapes.
- Set request size, timeout, and rate limits appropriate to the endpoint.

## Node runtime
- Avoid blocking synchronous I/O in request paths.
- Handle process-level shutdown and resource cleanup.
- Use environment variables for deployment-specific configuration.
- Validate required configuration at startup.
- Avoid unhandled promise rejections and uncaught exceptions as normal control flow.

## Express security
- Configure CORS narrowly.
- Use security headers appropriate to the application.
- Configure cookies securely.
- Apply CSRF protections when cookie-based authentication requires them.
- Avoid exposing stack traces and internal errors to clients.
- Do not trust proxy headers unless the trusted proxy configuration is correct.

## Database and external services
- Use parameterized queries.
- Keep database credentials out of source code.
- Use connection pooling appropriately.
- Set timeouts and bounded retries for external calls.
- Avoid retrying unsafe operations without idempotency protection.
