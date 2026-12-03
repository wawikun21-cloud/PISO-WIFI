# Engineering Rules Index

These rules are divided into **universal** principles and **technology-specific** implementation standards.

## How to apply them
1. Read `.kilo/PROJECT_GOVERNANCE.md` first.
2. Apply all relevant universal rules.
3. Apply technology rules matching the code being changed.
4. If a rule does not apply to the current technology or task, do not force it into the solution.
5. If two rules appear to conflict, follow the precedence in `PROJECT_GOVERNANCE.md` and raise genuine ambiguity.

## Universal rules
| File | Subject |
|---|---|
| `universal/01-code-learning-and-explanation.md` | Understandable AI-generated code and explanations |
| `universal/02-feature-based-architecture.md` | Feature organization and module boundaries |
| `universal/03-anti-spaghetti-code.md` | Simplicity, cohesion, coupling, and clean implementation |
| `universal/04-security-first-development.md` | Secure-by-default engineering |
| `universal/05-testing-and-quality-assurance.md` | Testing strategy and verification |
| `universal/06-error-handling-and-logging.md` | Predictable failures and safe logs |
| `universal/07-api-design-and-integration.md` | API contracts and integration |
| `universal/08-database-design-and-integrity.md` | Data modeling, integrity, and migrations |
| `universal/09-performance-and-scalability.md` | Measurement-led performance |
| `universal/10-git-and-change-management.md` | Safe version control and focused changes |
| `universal/11-dependency-and-supply-chain.md` | Dependency selection and maintenance |
| `universal/12-documentation-and-maintainability.md` | Useful project documentation |
| `universal/13-ui-ux-and-accessibility.md` | Usable and accessible interfaces |
| `universal/14-deployment-and-environment-management.md` | Configuration and release safety |

## Technology rules
| File | Subject |
|---|---|
| `technology/01-javascript-only.md` | JavaScript-only language policy |
| `technology/02-react-and-vite.md` | React, JSX, and Vite conventions |
| `technology/03-node-and-express.md` | Node.js and Express conventions |
| `technology/04-mysql-and-sql.md` | MySQL-specific SQL practices |
| `technology/05-frontend-backend-integration.md` | Browser-to-server integration |

## Scope
These documents are engineering standards, not agent definitions. They do not create agents, assign agent roles, or authorize autonomous high-impact actions. Agent design and workflow configuration must be a later phase.
