# JavaScript-Only Standard

## Policy
Use JavaScript throughout application source code. TypeScript is prohibited unless the project owner explicitly authorizes a scoped exception.

## Required
- Use `.js` for JavaScript modules and `.jsx` for React components containing JSX.
- Use the module system already configured by the project (ES modules or CommonJS); do not mix styles arbitrarily.
- Use modern, supported JavaScript syntax compatible with the project's runtime and build tooling.
- Prefer `const`; use `let` when reassignment is needed; avoid `var` in new code.
- Use `async`/`await` for readable asynchronous flows.
- Handle rejected promises and asynchronous errors.
- Validate external data at runtime using existing validation tools or clear manual validation.
- Use JSDoc selectively for complex public functions or APIs when it improves editor support and understanding.

## Prohibited without explicit approval
- `.ts`, `.tsx`, `.mts`, `.cts` application source files.
- TypeScript compiler and build configuration.
- TypeScript-only dependencies or type declaration packages added solely to enable TypeScript.
- Converting JavaScript files to TypeScript.
- Introducing TypeScript syntax into JavaScript source.

## Runtime safety
JavaScript's dynamic nature does not remove the need for validation. Validate API payloads, environment variables, database results, and external service responses at runtime.
