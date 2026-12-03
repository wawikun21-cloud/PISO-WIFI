# React and Vite Standard

## Scope
Apply when the frontend uses React and Vite. Follow the JavaScript-only rule: use `.js` and `.jsx`, never `.ts` or `.tsx` without explicit authorization.

## React structure
- Organize substantial applications by feature.
- Keep components focused on rendering and user interaction.
- Move reusable stateful behavior into custom hooks when that improves clarity.
- Keep API communication and business logic outside large presentation components.
- Use shared components only for genuinely shared UI behavior.
- Prefer composition over deeply configurable components.

## State and effects
- Keep state as close as practical to the components that need it.
- Avoid duplicating derived state.
- Use effects for synchronization with external systems, not as a general substitute for event handlers or derived calculations.
- Clean up subscriptions, listeners, and asynchronous work when needed.
- Prevent stale requests from overwriting newer search results.
- Avoid unnecessary global state.

## Data and forms
- Centralize API configuration and shared request behavior.
- Handle loading, empty, success, and error states.
- Validate user input for usability, while relying on the backend for authoritative validation.
- Avoid placing secrets in Vite-exposed environment variables; client-exposed variables are public.
- Keep route guards as UX controls, not the sole authorization mechanism.

## Vite
- Use the project's existing Vite configuration and scripts.
- Understand that `VITE_` variables are exposed to client bundles and must not contain secrets.
- Keep environment files out of version control when they contain real values.
- Use code splitting and asset optimization where justified.
- Verify the production build after configuration or dependency changes.

## Quality
- Use semantic HTML and accessible controls.
- Test important components and user flows.
- Avoid direct DOM manipulation unless integrating with a library or browser API that requires it.
- Do not introduce a UI library or state-management package without a clear need.
