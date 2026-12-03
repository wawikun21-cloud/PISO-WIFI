# Error Handling and Logging

## Objective
Make failures predictable, diagnosable, and safe without exposing internal details.

## Error handling
- Distinguish validation, authentication, authorization, not-found, conflict, rate-limit, external-service, and unexpected errors.
- Handle errors at the boundary that can make a meaningful decision.
- Propagate errors rather than silently ignoring them.
- Avoid empty catch blocks and generic success responses after failures.
- Return stable, documented error shapes from APIs.
- Give users actionable messages without exposing stack traces, SQL, secrets, or internal paths.
- Preserve useful diagnostic context internally.
- Ensure asynchronous failures are handled.

## Logging
- Use structured logs where possible, with consistent severity levels.
- Include correlation/request identifiers when available.
- Log the operation and safe context needed for diagnosis.
- Never log passwords, authentication tokens, cookies, API keys, or unnecessary sensitive personal data.
- Avoid logging entire request bodies by default.
- Do not expose internal logs to ordinary users.
- Use appropriate retention and access controls.

## Reliability
- Set timeouts for network and external service calls.
- Use bounded retries only for transient failures and safe-to-repeat operations.
- Avoid retrying non-idempotent operations unless an idempotency mechanism exists.
- Use graceful shutdown and cleanup for long-running processes.
- Make background-job failures visible and recoverable.
