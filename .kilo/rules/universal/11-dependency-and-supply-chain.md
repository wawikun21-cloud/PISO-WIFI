# Dependency and Supply Chain Management

## Objective
Keep the software supply chain small, trustworthy, and maintainable.

## Selecting dependencies
- Prefer platform features and existing dependencies when sufficient.
- Add a package only when it provides meaningful value.
- Check maintenance status, release history, license, ecosystem reputation, and known vulnerabilities.
- Avoid abandoned, duplicated, or unnecessary packages.
- Do not add a dependency solely to avoid a small amount of straightforward code.

## Installation and updates
- Use the package manager and lockfile already established by the project.
- Keep lockfiles synchronized with manifest changes.
- Avoid broad dependency upgrades during unrelated feature work.
- Review breaking changes before upgrading major versions.
- Run relevant tests and builds after dependency changes.

## Security
- Do not install packages from untrusted sources or execute unknown install scripts casually.
- Investigate vulnerability reports and distinguish exploitable issues from false positives.
- Prefer supported patched versions.
- Do not suppress security findings without documenting the reason and risk.
