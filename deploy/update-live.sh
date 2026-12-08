
#!/usr/bin/env bash
set -Eeuo pipefail

# ============================================================
# PISO WIFI - SAFE LIVE DEPLOYMENT
# Source: GitHub repository
# Target: /home/orangepi/vite-app
# ============================================================

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LIVE_DIR="/home/orangepi/vite-app"
BACKUP_DIR="/home/orangepi/deployment-backups"
SERVICE="vite-app-portal.service"
BRANCH="main"

LOCK_DIR="/tmp/pisowifi-deployment.lock"
BACKUP_FILE=""

log() {
  printf '\n[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1"
}

fail() {
  log "ERROR: $1"
  exit 1
}

cleanup() {
  rmdir "$LOCK_DIR" 2>/dev/null || true
}

rollback() {
  log "Deployment verification failed. Attempting backup restoration..."

  if [[ -n "$BACKUP_FILE" && -f "$BACKUP_FILE" ]]; then
    tar -xzf "$BACKUP_FILE" -C "$LIVE_DIR" || {
      log "CRITICAL: Backup restoration failed. Manual recovery is required."
      return 1
    }

    sudo systemctl restart "$SERVICE" || true
    log "Backup restoration attempted."
  else
    log "No usable backup was found."
  fi
}

trap cleanup EXIT

# ------------------------------------------------------------
# 1. Validate environment
# ------------------------------------------------------------

log "Checking deployment environment..."

[[ -d "$REPO_DIR/.git" ]] || fail "Git repository not found."
[[ -d "$LIVE_DIR/server" ]] || fail "Live server directory not found."
[[ -d "$LIVE_DIR/client/dist" ]] || fail "Live frontend build not found."
[[ -f "$LIVE_DIR/server/.env" ]] || fail "Production .env is missing."

command -v git >/dev/null || fail "Git is not installed."
command -v rsync >/dev/null || fail "rsync is not installed."
command -v node >/dev/null || fail "Node.js is not installed."
command -v npm >/dev/null || fail "npm is not installed."
command -v curl >/dev/null || fail "curl is not installed."
command -v tar >/dev/null || fail "tar is not installed."

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

if ! mkdir "$LOCK_DIR" 2>/dev/null; then
  fail "Another deployment may already be running."
fi


# ------------------------------------------------------------
# 2. Validate and update GitHub source
# ------------------------------------------------------------

log "Checking Git branch and working tree..."

CURRENT_BRANCH="$(git -C "$REPO_DIR" branch --show-current)"

[[ "$CURRENT_BRANCH" == "$BRANCH" ]] ||
  fail "Expected branch '$BRANCH', found '$CURRENT_BRANCH'."

[[ -z "$(git -C "$REPO_DIR" status --porcelain)" ]] ||
  fail "Source repository has uncommitted or untracked changes. Commit or resolve them first."

log "Pulling latest changes from GitHub..."

git -C "$REPO_DIR" pull --ff-only origin "$BRANCH" ||
  fail "GitHub pull failed. Check for branch conflicts or connection problems."

LOCAL_COMMIT="$(git -C "$REPO_DIR" rev-parse HEAD)"
REMOTE_COMMIT="$(git -C "$REPO_DIR" rev-parse "origin/$BRANCH")"

[[ "$LOCAL_COMMIT" == "$REMOTE_COMMIT" ]] ||
  fail "Local source does not match origin/$BRANCH."

[[ -z "$(git -C "$REPO_DIR" status --porcelain)" ]] ||
  fail "Source repository is not clean after GitHub synchronization."

log "GitHub source synchronized successfully: $LOCAL_COMMIT"


# ------------------------------------------------------------
# 3. Prevent accidental dependency mismatch
# ------------------------------------------------------------

log "Checking backend dependency manifests..."

for FILE in package.json package-lock.json; do
  cmp -s "$REPO_DIR/server/$FILE" "$LIVE_DIR/server/$FILE" ||
    fail "$FILE has changed. Review and install backend dependencies separately before deployment."
done

# ------------------------------------------------------------
# 4. Check source JavaScript syntax
# ------------------------------------------------------------

log "Checking source JavaScript syntax..."

while IFS= read -r -d '' FILE; do
  node --check "$FILE" ||
    fail "JavaScript syntax check failed: $FILE"
done < <(
  find "$REPO_DIR/server" \
    \( -name node_modules -o -name data \) -prune \
    -o -type f -name '*.js' -print0
)

# ------------------------------------------------------------
# 5. Back up current live application
# ------------------------------------------------------------

log "Creating production backup..."

BACKUP_FILE="$BACKUP_DIR/pisowifi-$(date '+%Y%m%d-%H%M%S').tar.gz"

tar -czf "$BACKUP_FILE" \
  --exclude='server/node_modules' \
  --exclude='server/data' \
  --exclude='server/.env' \
  --exclude='server/.env.backup*' \
  -C "$LIVE_DIR" \
  server client/dist

chmod 600 "$BACKUP_FILE"

log "Backup created: $BACKUP_FILE"

# ------------------------------------------------------------
# 6. Deploy backend
# ------------------------------------------------------------

log "Synchronizing backend files..."

rsync -a \
  --exclude='.env' \
  --exclude='.env.backup*' \
  --exclude='node_modules/' \
  --exclude='data/' \
  "$REPO_DIR/server/" "$LIVE_DIR/server/" ||
  {
    rollback
    fail "Backend synchronization failed."
  }

# ------------------------------------------------------------
# 7. Deploy frontend production build
# ------------------------------------------------------------

log "Synchronizing frontend production build..."

rsync -a \
  "$REPO_DIR/client/dist/" "$LIVE_DIR/client/dist/" ||
  {
    rollback
    fail "Frontend synchronization failed."
  }

# ------------------------------------------------------------
# 8. Check deployed JavaScript syntax
# ------------------------------------------------------------

log "Checking deployed JavaScript syntax..."

while IFS= read -r -d '' FILE; do
  node --check "$FILE" || {
    rollback
    fail "Deployed JavaScript syntax check failed: $FILE"
  }
done < <(
  find "$LIVE_DIR/server" \
    \( -name node_modules -o -name data \) -prune \
    -o -type f -name '*.js' -print0
)

# ------------------------------------------------------------
# 9. Restart application
# ------------------------------------------------------------

log "Restarting production service..."

if ! sudo systemctl restart "$SERVICE"; then
  rollback
  fail "Service restart failed."
fi

# ------------------------------------------------------------
# 10. Verify application health
# ------------------------------------------------------------

log "Waiting for application health checks..."

HEALTH_OK=false

for ATTEMPT in $(seq 1 15); do
  if systemctl is-active --quiet "$SERVICE" &&
     curl -fsS --max-time 5 http://127.0.0.1/ >/dev/null &&
     curl -fsS --max-time 5 http://127.0.0.1/api/health >/dev/null; then
    HEALTH_OK=true
    break
  fi

  sleep 2
done

if [[ "$HEALTH_OK" != "true" ]]; then
  rollback
  fail "Production health checks failed. Check the service logs."
fi

# ------------------------------------------------------------
# 11. Deployment complete
# ------------------------------------------------------------

log "Deployment completed successfully."

echo ""
echo "===== DEPLOYMENT SUMMARY ====="
echo "Source commit: $LOCAL_COMMIT"
echo "Live directory: $LIVE_DIR"
echo "Service: $SERVICE"
echo "Service status: $(systemctl is-active "$SERVICE")"
echo "Frontend: HTTP OK"
echo "API: HTTP OK"
echo "Backup: $BACKUP_FILE"
echo ""