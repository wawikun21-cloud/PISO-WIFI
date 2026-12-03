# Anti-Spaghetti Code

## Objective
Keep code cohesive, loosely coupled, readable, and appropriately simple.

## Mandatory practices
- Give each function, component, module, and file a clear primary responsibility.
- Keep business rules in one authoritative place.
- Avoid giant components, controllers, services, and utility files.
- Prefer small functions with clear inputs and outputs.
- Avoid deeply nested conditionals; use guard clauses and well-named helper functions when clearer.
- Avoid duplicated business logic. Extract shared logic only when reuse is real and semantics match.
- Avoid hidden side effects and unexpected mutation.
- Keep configuration separate from business logic.
- Use explicit dependencies rather than reaching into unrelated modules.
- Handle errors at meaningful boundaries; do not silently swallow them.
- Remove dead code only when safe and within task scope.

## Avoid
- God objects or files responsible for unrelated features.
- One-line code that sacrifices readability.
- Over-generalized frameworks for a single use case.
- Premature abstraction and speculative future-proofing.
- Long chains of boolean flags that make behavior unclear.
- Magic numbers and unexplained string literals.
- Copy-pasted authorization or validation rules.
- Circular imports and global mutable state without a strong reason.

## Refactoring
- Preserve observable behavior unless a behavior change is requested.
- Make refactoring incremental.
- Add or update tests around behavior before risky changes.
- Do not combine unrelated cleanup with a bug fix.
- Explain meaningful trade-offs and why a proposed abstraction is justified.

## Review questions
Can a developer quickly identify where this behavior belongs? Can the module be tested without booting the entire application? Are dependencies and side effects obvious? Is this the simplest solution that remains maintainable?
