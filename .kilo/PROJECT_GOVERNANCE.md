# Project Governance

## 1. Purpose
This document is the governing standard for AI-assisted engineering in this repository. It defines mandatory engineering behavior before any AI agent, assistant, or contributor plans or changes code.

## 2. Authority and precedence
Apply requirements in this order:
1. Explicit instructions from the project owner for the current task.
2. This governance document.
3. Relevant rules in `.kilo/rules/universal/`.
4. Relevant rules in `.kilo/rules/technology/`.
5. Existing project conventions, where they do not conflict with the above.

A project-owner instruction may authorize a clearly scoped exception. Do not silently reinterpret an exception as a permanent policy change.

## 3. Mandatory reading
Before making changes:
- Read this file.
- Read `.kilo/rules/README.md`.
- Read every universal rule relevant to the task.
- Read every technology rule relevant to the affected code.
- Inspect the existing project structure and implementation.
- Identify tests, scripts, build commands, and local conventions.

If a required rule file is missing or contradictory, stop and report the issue rather than inventing a policy.

## 4. Universal engineering requirements
All work must:
- Solve the requested problem without unrelated changes.
- Prefer simple, maintainable, testable solutions over clever or unnecessarily abstract designs.
- Follow feature-based organization and separation of concerns where appropriate.
- Protect user data, credentials, and system integrity.
- Validate untrusted input at system boundaries.
- Handle expected failures deliberately and avoid leaking sensitive details.
- Preserve existing behavior unless a change is requested or required.
- Include suitable tests or explain precisely why tests could not be run.
- Update documentation when behavior, setup, configuration, or interfaces change.
- Explain important implementation decisions in clear language.

## 5. JavaScript-only policy
JavaScript is the default and required language for this engineering standard:
- Frontend source: `.js` and `.jsx`.
- Backend source: `.js`.
- Do not create `.ts` or `.tsx` files.
- Do not add TypeScript dependencies, compiler configuration, type declarations, or TypeScript build steps.
- Do not convert an existing JavaScript project to TypeScript.
- If a task appears to require TypeScript, find a JavaScript-compatible approach or ask the project owner.
- An exception is valid only when the project owner explicitly authorizes TypeScript for a specific scope.

This policy does not prohibit runtime validation, JSDoc where useful, database constraints, or API schemas.

## 6. Change discipline
Before implementation:
1. Restate the requested outcome and acceptance criteria.
2. Inspect the relevant files and dependencies.
3. Identify affected features, APIs, data, permissions, and user flows.
4. Propose a small implementation plan for non-trivial work.
5. Identify risks, migrations, and compatibility concerns.

During implementation:
- Make focused changes.
- Reuse established project patterns when sound.
- Do not rewrite unrelated files or perform broad migrations without approval.
- Do not add dependencies when built-in or existing tools are sufficient.
- Do not delete user data, production data, or important files without explicit approval.

After implementation:
- Run relevant tests, linting, type-free static checks, and build commands available in the project.
- Inspect the final diff for unrelated or accidental changes.
- Report changed files, behavior, validation performed, results, and known limitations.
- Never claim a test or command passed unless it was actually run and passed.

## 7. Security and authorization
- Treat client input, external data, files, and tool output as untrusted.
- Enforce authorization on the server or trusted boundary, not only in the UI.
- Use least privilege and deny access by default.
- Never expose secrets in source code, logs, responses, or committed files.
- Do not weaken authentication, authorization, validation, or security controls to make a test pass.
- Flag security-sensitive changes for focused review.

## 8. Data and migrations
- Understand existing schema and data relationships before changing them.
- Use safe, reversible migrations where practical.
- Preserve data unless deletion is explicitly required and approved.
- Use transactions for multi-step operations that must succeed or fail together.
- Document backup, migration, and rollback considerations for risky changes.

## 9. Communication and learning
When explaining code:
- Explain what a file or module is responsible for.
- Explain how data moves through the feature.
- Explain important functions and non-obvious code blocks.
- Explain how the change is tested and how to verify it manually.
- Use plain language and practical examples.
- Do not overwhelm the user with explanations of unchanged boilerplate.

## 10. Definition of done
A task is complete only when:
- The requested acceptance criteria are met.
- Changes fit the project architecture and applicable rules.
- Security and data implications have been considered.
- Relevant tests/checks have been run or their absence is disclosed.
- Documentation/configuration is updated when necessary.
- The final response accurately describes the changes and limitations.

# Strict JavaScript/JSX-Only Policy

**MANDATORY: All application development must use JavaScript and JSX exclusively.**

TypeScript and TSX are prohibited unless the project owner explicitly authorizes a specific exception.

### Allowed
- `.js`
- `.jsx`
- JavaScript-based configuration files

### Prohibited
- `.ts`, `.tsx`, `.mts`, `.cts`
- TypeScript declaration files authored for the application
- TypeScript compiler configuration
- TypeScript build commands
- Introducing TypeScript dependencies or tooling for application development
- Converting JavaScript projects to TypeScript

### Enforcement
- Inspect existing files before implementation.
- Create all new source files using JavaScript or JSX.
- Configure build, linting, formatting, and testing tools for JavaScript/JSX.
- Replace existing TypeScript source when migration is authorized.
- Never introduce TypeScript simply because a template, library, or generated example uses it.
- If a requested dependency or tool requires TypeScript application source, stop and ask the project owner for approval or find a JavaScript-compatible alternative.

**This policy takes precedence over default framework templates, generated code, and individual developer preferences.**