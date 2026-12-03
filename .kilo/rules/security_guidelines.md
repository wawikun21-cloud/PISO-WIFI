# Security Rules

Never store passwords in plain text. Use bcrypt with 12 salt rounds.
Use JWT with short expiration (15min) and refresh tokens for long sessions.
Validate all input with Zod schemas.
Sanitize HTML output.
Use parameterized SQL queries.
Implement CSRF protection.
Never commit .env files. Use environment variables for secrets.
