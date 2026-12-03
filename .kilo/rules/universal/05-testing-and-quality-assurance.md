# Testing and Quality Assurance

## Objective
Verify behavior at the smallest useful level and protect critical user journeys against regressions.

## Testing strategy
- Use unit tests for isolated functions and business rules.
- Use integration tests for interactions among modules, databases, and external boundaries.
- Use end-to-end tests for critical user workflows when the project supports them.
- Test the behavior users depend on, not implementation details that change frequently.
- Prioritize authentication, authorization, payments, inventory, transactions, imports, and other high-impact flows.

## Test requirements
- Include normal, invalid, boundary, and failure cases.
- Test permission-denied and resource-ownership cases.
- Test duplicate submissions and concurrency-sensitive behavior where relevant.
- Use deterministic fixtures and isolated test data.
- Mock external services at boundaries; do not mock the business logic under test.
- Clean up test-created data and resources.
- Never run destructive tests against production systems.

## Quality gates
Before declaring work complete, run the most relevant available checks:
- Targeted tests.
- Related integration or end-to-end tests.
- Linting or formatting checks if configured.
- Production build or equivalent validation.
- Migration validation when schemas change.

Do not claim tests passed if they were not run. State exact commands and summarize failures. If no test framework exists, recommend the smallest useful test addition rather than introducing a large testing stack without approval.

## Defect handling
- Reproduce the defect before changing code when practical.
- Identify the root cause rather than masking symptoms.
- Add a regression test for fixed defects where feasible.
- Do not weaken assertions merely to make tests pass.
