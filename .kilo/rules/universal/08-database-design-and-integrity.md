# Database Design and Integrity

## Objective
Protect correctness, consistency, and recoverability of persisted data.

## Data modeling
- Model entities and relationships around actual business rules.
- Use primary keys, foreign keys, unique constraints, and appropriate indexes.
- Choose data types and nullability deliberately.
- Avoid storing derived values unless there is a clear consistency strategy.
- Define ownership, lifecycle, and deletion behavior for important records.
- Use timestamps and audit fields where they support real requirements.

## Integrity and transactions
- Enforce critical invariants in the database as well as application logic where possible.
- Use transactions for operations that must be atomic.
- Consider race conditions in stock, coupons, bookings, balances, and other limited resources.
- Prefer atomic conditional updates or locking strategies appropriate to the database.
- Do not assume a prior read guarantees a later write is still valid.
- Use uniqueness constraints to prevent duplicate records where required.

## Queries
- Parameterize values; never concatenate untrusted input into SQL.
- Select only needed columns.
- Avoid N+1 query patterns.
- Paginate large result sets.
- Review query plans for slow or high-volume operations.
- Index based on real query patterns and verify index trade-offs.

## Migrations and recovery
- Use versioned, repeatable migration practices.
- Review destructive changes carefully.
- Back up important data before risky migrations.
- Prefer expand-and-contract migrations for systems that must remain available.
- Define rollback or forward-repair steps.
- Never reset, truncate, or delete production data without explicit authorization.
