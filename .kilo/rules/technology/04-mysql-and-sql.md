# MySQL and SQL Standard

## Schema design
- Use InnoDB for transactional application data unless a justified exception exists.
- Define primary keys for application tables.
- Use foreign keys to enforce relationships where appropriate.
- Add unique constraints for business rules that must be globally enforced.
- Choose data types, precision, nullability, and defaults deliberately.
- Use appropriate character sets and collations, normally `utf8mb4`.
- Store timestamps consistently and document timezone assumptions.

## Query safety
- Use prepared statements or parameterized queries for all untrusted values.
- Never build SQL by concatenating user-controlled input.
- Allowlist dynamic identifiers such as sort columns; SQL placeholders generally cannot bind identifiers.
- Select only needed columns.
- Paginate large collections.
- Inspect query plans for expensive queries.

## Transactions and concurrency
- Use transactions for multi-step operations requiring atomicity.
- Keep transactions short.
- Handle deadlocks and transient transaction failures safely.
- Use atomic updates, locking, or uniqueness constraints for concurrent resource allocation.
- Do not rely on application-only checks for uniqueness or stock availability.

## Migrations
- Use versioned migration files or the project's established migration process.
- Review destructive DDL and data transformations.
- Test migrations against representative data.
- Plan backups and rollback/forward-repair steps for risky changes.
- Do not run destructive statements against production without explicit approval.
