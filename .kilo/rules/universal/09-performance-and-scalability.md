# Performance and Scalability

## Objective
Deliver responsive systems without sacrificing correctness or maintainability.

## Principles
- Measure before optimizing; identify the actual bottleneck.
- Establish realistic performance expectations for critical flows.
- Consider data volume, concurrency, network latency, and device constraints.
- Prefer simple optimizations with measurable impact.
- Avoid premature caching and unnecessary infrastructure.

## Frontend
- Avoid unnecessary renders and expensive work on every interaction.
- Paginate or virtualize large lists when appropriate.
- Lazy-load non-critical routes or assets when beneficial.
- Optimize images and static assets.
- Debounce high-frequency search input where appropriate without harming usability.
- Avoid excessive dependencies and oversized bundles.

## Backend and data
- Use bounded queries and pagination.
- Avoid blocking the event loop with CPU-heavy synchronous work.
- Add indexes based on measured query patterns.
- Use connection pooling appropriately.
- Set limits for uploads, payloads, concurrency, and expensive operations.
- Cache only when invalidation and freshness behavior are understood.

## Verification
- Compare before-and-after measurements when optimizing.
- Test that optimizations preserve permissions, data correctness, and error behavior.
- Document known bottlenecks and capacity assumptions.
