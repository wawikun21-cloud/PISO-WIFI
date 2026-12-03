# Deployment and Environment Management

## Objective
Make configuration, deployment, and recovery safe and repeatable.

## Configuration
- Separate environment-specific configuration from source code.
- Validate required environment variables at startup.
- Provide a safe example environment file with placeholder values.
- Never commit production credentials or private keys.
- Use separate credentials and configuration for development, testing, and production.
- Fail clearly when critical configuration is missing.

## Deployment
- Document build and start commands.
- Verify production builds before release.
- Apply database migrations in a controlled order.
- Consider compatibility between old and new application versions during rollout.
- Use health checks and meaningful operational logs.
- Avoid exposing development servers, debug endpoints, or admin tools publicly.

## Recovery and operations
- Define backup and restore procedures for important data.
- Monitor application health and critical dependencies.
- Keep rollback or forward-repair steps available.
- Do not deploy, restart production services, or modify production infrastructure without the required authorization.
- Report deployment outcome and any manual steps still required.
