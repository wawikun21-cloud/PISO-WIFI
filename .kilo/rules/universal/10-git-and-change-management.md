# Git and Change Management

## Objective
Keep changes reviewable, traceable, and recoverable.

## Before editing
- Inspect the current branch, working tree, and recent relevant history.
- Preserve user changes, untracked files, and local configuration.
- Do not reset, clean, force-push, rebase shared work, or overwrite files without authorization.
- Identify generated files and avoid committing secrets or local artifacts.

## During work
- Keep changes focused on the requested outcome.
- Prefer small logical commits when asked to commit.
- Use meaningful commit messages that describe intent.
- Do not amend or rewrite existing commits unless requested.
- Avoid unrelated formatting or mass-renaming.

## Review
- Inspect the diff for accidental changes, secrets, debug code, and generated noise.
- Confirm migrations, lockfiles, and configuration changes are intentional.
- Explain compatibility impacts and rollback considerations.
- Do not claim code is committed, pushed, or deployed unless the action actually succeeded.
