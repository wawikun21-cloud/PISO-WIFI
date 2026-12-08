# PISO WIFI — Development & Deployment Workflow

This project uses a three-stage workflow to develop, store, and deploy the Wi-Fi Coupon Portal.

- **Windows:** Development, testing, and building.
- **GitHub:** Central repository for committed and tested source code.
- **Orange Pi:** Production deployment and application hosting.

The primary goal is to make application updates safe and predictable without damaging existing production data, configuration, or network services.

---

## 1. System Workflow

```text
┌──────────────────────────────┐
│           WINDOWS            │
│                              │
│  1. Develop application      │
│  2. Test changes             │
│  3. Build frontend           │
│  4. Commit and push          │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│           GITHUB             │
│                              │
│  Stores the latest committed │
│  application source code and │
│  production frontend build   │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│          ORANGE PI           │
│                              │
│  1. Pull latest changes      │
│  2. Verify source            │
│  3. Back up production       │
│  4. Deploy application       │
│  5. Restart service          │
│  6. Verify production        │
└──────────────────────────────┘
```

## 2. Windows — Development

Windows is the primary development environment.

All application development and testing should be performed here before changes reach production.

### Development responsibilities

1. Edit frontend and backend source code.
2. Install or update development dependencies when necessary.
3. Run application tests.
4. Check for errors and verify new functionality.
5. Build the production frontend.
6. Commit and push verified changes to GitHub.

### Frontend build

From the project root:

```powershell
cd client
npm run build
cd ..
```

The production frontend is generated in:

```text
client/dist/
```

The generated production build must be included in the Git commit because the Orange Pi deployment uses this prebuilt directory.

### Commit and push

Before pushing, inspect the changes:

```powershell
git status
git diff --check
```

Then commit and push:

```powershell
git add .
git commit -m "Describe your changes"
git push origin main
```

**Important:** Never commit production secrets, database credentials, JWT secrets, or the production `.env` file.

---

## 3. GitHub — Source Code Repository

GitHub is the central storage for the latest committed application source code.

Repository:

https://github.com/wawikun21-cloud/PISO-WIFI

Main branch:

```text
main
```

### GitHub responsibilities

- Store the latest approved source code.
- Store frontend production build files in `client/dist/`.
- Store deployment scripts and project documentation.
- Maintain the commit history.
- Provide the Orange Pi with the latest committed version.

Only tested and committed changes should be deployed to production.

GitHub must not contain production environment secrets or private production data.

---

## 4. Orange Pi — Production Deployment

The Orange Pi runs the live Wi-Fi Coupon Portal.

Production application directory:

```text
/home/orangepi/vite-app
```

GitHub source directory:

```text
/home/orangepi/PISO-WIFI-source
```

The source repository and live application directory are separate.

### Deployment procedure

Connect to the Orange Pi through SSH.

#### Step 1 — Open the source repository

```bash
cd /home/orangepi/PISO-WIFI-source
```

#### Step 2 — Pull the latest GitHub changes

```bash
git pull --ff-only origin main
```

The pull must complete successfully.

#### Step 3 — Verify the source

```bash
git status --short
git log -1 --oneline
```

The source working tree must be clean before deployment.

#### Step 4 — Run the deployment script

```bash
bash deploy/update-live.sh
```

The deployment script performs the following operations:

1. Checks the Git branch and source repository.
2. Confirms that the local source matches GitHub.
3. Checks backend dependency manifests.
4. Checks JavaScript syntax.
5. Creates a production backup.
6. Synchronizes backend application files.
7. Synchronizes the frontend production build.
8. Checks deployed JavaScript syntax.
9. Restarts the production service.
10. Checks the frontend and API.
11. Attempts backup restoration if deployment verification fails.

The script is located at:

```text
deploy/update-live.sh
```

Do not manually copy the entire source repository over the production directory.

### Step 5 — Verify production

Check the service:

```bash
sudo systemctl status vite-app-portal.service --no-pager
```

Check the frontend:

```bash
curl -I http://localhost/
```

Check the API:

```bash
curl http://localhost/api/health
```

A successful deployment should show:

- The systemd service is active.
- The frontend responds with HTTP 200.
- The API reports that it is running.
- The database connection is successful.

---

## 5. Production Protection Rules

The production environment contains important configuration, customer records, and network settings.

Deployment must never unintentionally overwrite or delete these resources.

### Resources that must be preserved

| Resource | Protection requirement |
|---|---|
| `.env` | Never overwrite or commit production environment variables. |
| Database records | Never reset, recreate, or delete production records during deployment. |
| Uploaded files | Preserve existing uploaded media and files. |
| `node_modules/` | Preserve installed production dependencies. |
| Database backups | Keep existing backups intact. |
| Firewall rules | Never overwrite production nftables configuration. |
| dnsmasq configuration | Preserve existing DHCP and DNS settings. |
| Network configuration | Never overwrite working Orange Pi network settings. |
| systemd service | Preserve the existing production service configuration. |
| Production database | Continue using the configured production database. |

### Protected production paths

```text
/home/orangepi/vite-app/
│
├── server/
│   ├── .env                 # PROTECTED
│   ├── .env.backup-*        # PROTECTED
│   ├── node_modules/        # PROTECTED
│   ├── data/                # PROTECTED
│   └── src/                 # DEPLOYABLE
│
└── client/
    └── dist/                # DEPLOYABLE
```

Uploaded files must remain in their configured production storage location. If that location is inside a synchronized application directory, it must be explicitly excluded from deployment and included in backup protection.

### Strict deployment rules

1. Never use `rsync --delete` for production synchronization.
2. Never overwrite the production `.env`.
3. Never delete or reset production database records.
4. Never replace production `node_modules/` during ordinary deployment.
5. Never run `deploy/setup-gateway.sh` as part of application deployment.
6. Never install a replacement systemd service during ordinary application deployment.
7. Never overwrite firewall, DHCP, DNS, or network configuration.
8. Always create a production backup before deployment.
9. Verify the application after restarting the service.
10. Stop deployment when a required safety check fails.

---

## 6. Database and Dependency Changes

Application updates and infrastructure changes must be treated separately.

### Database changes

Database migrations must be reviewed and tested before production deployment.

Never manually reset the production database to resolve an application issue.

Preserve existing coupons, coupon batches, customer sessions, administrator accounts, and other production records.

### Backend dependencies

The deployment script checks whether `package.json` and `package-lock.json` have changed.

If either file differs from the live version, deployment stops.

Review and install dependency changes separately before deploying the application.

Do not reinstall all dependencies unnecessarily on the Orange Pi.

### Frontend dependencies

Install and use frontend development dependencies on Windows.

Build the frontend on Windows and commit the resulting `client/dist/` directory to GitHub.

The Orange Pi should deploy the prebuilt frontend rather than perform a resource-intensive Vite build.

---

## 7. Backup and Recovery

Before deployment, the deployment script creates a backup under:

```text
/home/orangepi/deployment-backups/
```

Backups should be retained so that a previous application version can be restored when necessary.

If deployment verification fails, the script attempts to restore the backed-up application files and restart the service.

A successful backup restoration must still be followed by manual verification of:

- Service status.
- Frontend availability.
- API availability.
- Database connectivity.
- Existing production records.

The deployment backup is not a replacement for regular database backups or separate uploaded-file backups.

---

## 8. Standard Update Checklist

### Windows

- [ ] Application changes completed.
- [ ] Frontend and backend tested.
- [ ] Frontend production build completed.
- [ ] Git changes reviewed.
- [ ] No production secrets included.
- [ ] Changes committed.
- [ ] Changes pushed to GitHub.

### GitHub

- [ ] Latest commit exists on `main`.
- [ ] Frontend build is committed.
- [ ] Deployment script is available.

### Orange Pi

- [ ] Latest changes pulled from GitHub.
- [ ] Source repository is clean.
- [ ] Production configuration remains protected.
- [ ] Deployment backup created.
- [ ] Deployment script completed.
- [ ] Production service is active.
- [ ] Frontend responds successfully.
- [ ] API responds successfully.
- [ ] Database connection verified.

---

## 9. Golden Rule

**Windows develops. GitHub stores. Orange Pi deploys.**

Production data, uploaded files, configuration, dependencies, firewall rules, and network services must remain protected throughout every application update.

Never sacrifice a working production environment just to make a deployment faster.