# API Design and Integration

## Objective
Create predictable interfaces that are secure, consistent, and maintainable.

## Contract design
- Use clear resource and action naming.
- Choose HTTP methods and status codes consistently with their semantics.
- Define request and response shapes, required fields, validation, and error formats.
- Keep response structures consistent across related endpoints.
- Use pagination, filtering, and sorting for potentially large collections.
- Avoid returning unnecessary fields or internal database details.
- Version APIs when incompatible changes require it.

## Validation and authorization
- Validate path parameters, query parameters, headers, and request bodies.
- Reject unknown or disallowed fields where appropriate.
- Apply authentication and authorization to every protected operation.
- Scope queries to the caller's permitted resources.
- Do not rely on frontend validation or route visibility for security.

## Reliability and compatibility
- Design state-changing endpoints to handle retries and duplicate submissions safely.
- Use idempotency keys or uniqueness constraints where duplicate execution would cause harm.
- Set request size and execution limits.
- Define timeouts and failure behavior for external integrations.
- Preserve backward compatibility where consumers may rely on an existing contract.
- Document breaking changes and migration steps.

## Integration
- Keep external provider details behind adapters or service boundaries.
- Validate and normalize external responses before using them.
- Handle provider timeouts, rate limits, and malformed responses.
- Never treat a successful HTTP response alone as proof that the returned data is valid.
