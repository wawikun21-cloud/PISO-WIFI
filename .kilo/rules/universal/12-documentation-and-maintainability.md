# Documentation and Maintainability

## Objective
Keep the project understandable for future developers and operators.

## Documentation requirements
Update documentation when a change affects:
- Installation or local setup.
- Environment variables or secrets configuration.
- API contracts or integrations.
- Database schema or migrations.
- User-visible workflows.
- Deployment, backup, recovery, or operational procedures.

## Documentation quality
- Prefer concise, accurate instructions over large generic descriptions.
- Include prerequisites, commands, expected outcomes, and common failure notes.
- Keep examples aligned with actual code.
- Use placeholders for secrets; never include real credentials.
- Explain non-obvious architectural decisions and important constraints.
- Remove or correct stale instructions when discovered.

## Maintainability
- Use consistent naming and formatting.
- Keep comments focused on why, constraints, and non-obvious behavior.
- Avoid comments that merely repeat the code.
- Keep configuration discoverable and documented.
- Make setup and verification repeatable.
