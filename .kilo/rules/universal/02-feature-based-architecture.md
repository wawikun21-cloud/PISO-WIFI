# Feature-Based Architecture

## Objective
Organize code around business capabilities so related behavior is easy to find, understand, test, and change.

## Core principles
- Group feature-specific UI, logic, API handling, validation, and tests together where the framework permits.
- Keep application bootstrap, configuration, and truly shared utilities separate from feature modules.
- A module should expose a deliberate public interface; avoid importing another feature's private implementation.
- Shared code must be genuinely reusable, not merely code used by two files.
- Keep dependencies flowing in a clear direction: UI/application entry points depend on feature modules; features depend on shared infrastructure through stable interfaces.

## Frontend guidance
A React application may use a structure such as:
```text
src/
  app/
  features/
    catalog/
      components/
      hooks/
      services/
      utils/
      tests/
      index.js
    accounts/
  shared/
    components/
    hooks/
    services/
    utils/
```
Adapt names to the project's actual needs. Do not create empty folders or force every feature to contain every subfolder.

## Backend guidance
A Node/Express application may use:
```text
src/
  config/
  modules/
    catalog/
      routes/
      controllers/
      services/
      repositories/
      validators/
      tests/
      index.js
  shared/
  app.js
  server.js
```
Use only layers that provide a real responsibility. A small feature may combine files where that remains clear.

## Boundaries
- Components handle presentation and local interaction; business rules belong in appropriate feature logic.
- Controllers/adapters translate transport details; services coordinate use cases; repositories isolate persistence when the project benefits from that layer.
- Do not let UI components execute raw SQL or embed server-side authorization rules.
- Avoid circular dependencies and cross-feature reach-through.
- Keep shared modules independent of feature-specific details where practical.

## Migration discipline
- Inspect the existing architecture before proposing a restructure.
- Do not reorganize the whole project as a side effect of a feature request.
- Propose large migrations separately, with risks and incremental steps.
