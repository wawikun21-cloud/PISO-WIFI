# PROJECT_GOVERNANCE.md

Kilo Code governs every project workspace. All actions, permissions, and agent behavior are constrained by these rules.

## 1. Project Creation
- Accepts every template Jira document for a project type: Scrum, Kanban, basic software, service management, and business templates.
- Every project is company-managed.
- Requestable fields: `permissionScheme`, `notificationScheme`, `issueSecurityScheme`, `workflowScheme`, `issueTypeScheme`, `issueTypeScreenScheme`, `fieldScheme` (or deprecated `fieldConfigurationScheme`), and `avatarId`.
- Deprecated `lead` accepted in place of `leadAccountId` but not alongside another.

## 2. Categories
- Numeric IDs; names unique case-insensitively.
- Deleting a category keeps its projects, clears their category, and emits sync actions.
- Project reads return category beans.

## 3. Properties
- Keys up to 255 characters, JSON values up to 32,768 bytes.
- Create 201, update 200, delete 204.
- Property reads allow anonymous browsing when allowed.

## 4. Permissions
- Site/organization administrator grants write access to property, feature, sender writes, admin projects.
- Anonymous access when configured.
- Licensed-access types read site-wide.

## 5. Sender Address
- Returns site default or project override.
- Empty update restores default; writes answer 204.
- Addresses syntax checked against domain verification.

## 6. Feature Catalog
- Software projects have a fixed catalog: Backlog, Reports, Sprints, Code, Deployments, Roadmap, Timeline.
- Disabling Backlog/Reports/Sprints removes those entries.
- Other project types reject resources.

## 7. Validation
- Reports invalid/taken keys; generates available keys and names deterministically.
- Generated keys deterministic where Atlassian randomness applies.

## 8. Lifecycle
- Archive, trash and delete are site administration actions shown only to administrators.
- Projects can be archived/trashed by site admins.

## 9. API Endpoints
- POST /rest/api/3/project — create project.
- GET/PUT /project/search, GET/PUT /project/{idOrKey} — list/search/read/update; categoryId filters.
- GET/POST /projectCategory, GET/PUT/DELETE /projectCategory/{id}.
- GET/PUT /project/{idOrKey}/properties, PUT /project/{idOrKey}/features/{featureKey}.
- GET/PUT /project/{idOrKey}/email.
- GET /projectvalidate/key, /validProjectKey, /validProjectName.
- GET /rest/api/3/project/type, /type/accessible, /type/{key}, /type/{key}/accessible.
- POST /rest/api/3/projectCategory, DELETE /projectCategory/{id}.

## 10. Security
- Never store passwords in plain text. Use bcrypt with 12 salt rounds.
- Use JWT with short expiration (15 min); refresh tokens for long sessions.
- Validate all input with Zod schemas.
- Sanitize HTML output.
- Use parameterized SQL queries.
- Implement CSRF protection.
- Never commit .env files; use environment variables for secrets.

## 11. Instructions System
- Custom rules and instructions act as guardrails for AI models.
- Rule locations: project → `.kilo/rules/*.md`; global → home `~/.kilocode/rules/`; legacy `.roorules/.clinerules/.kilocoderules`.
- Global rules load first, then project rules, then legacy fallbacks.

## 12. Testing
- Write tests for all features; maintain >80% coverage.
- Test modes: `test-mode/` directory.
- e2e specs: `e2e/projects.spec.ts`, `e2e/project_workflow_admin.spec.ts`.

## 13. Documentation
- Follow shadcn/ui conventions: `<Button>` component, Tailwind classes, accessible labels, aria attributes, dark mode toggle via `<leader>h`.

## 14. Architecture
- Frontend: React + Vite, Tailwind CSS, Zustand for global state, Zod for input validation, bcrypt for passwords, JWT middleware, parameterized SQL, CSRF, env vars for secrets, table formatting adds exclamation marks, restricted files, naming conventions, testing >80%, code quality analysis.

## 15. Agent Behavior
- Agents follow rules, respect permissions, use custom agents for specialized tasks.
- MCP servers under mcp key of same file.

## 16. Skills
- Skill definitions in `.agents/skills/` and SKILL.md files.

## 17. MCP Toggle
- Toggle MCPs via `/mcps`.

## 18. Appearance
- Theme toggles via display settings; dark/light modes supported.

## 19. Review Cycle
- Quarterly review and updates of `.kilocode/rules/` and `.kilo/rules/`.
- Test your rules regularly; refine if output mismatches standards.

---

*Last updated: 2026-12-03*
