#!/usr/bin/env bash
# Deploy the newest signed image of `main` (docs/launch/HOSTINGER-RUNBOOK.md §8.1).
# Run every 2 minutes by ovelo-auto-deploy.timer; it PULLS, so CI still holds no server access.
#
#   pause:   sudo touch /etc/ovelo/auto-deploy.off      resume: sudo rm /etc/ovelo/auto-deploy.off
#   logs:    sudo journalctl -u ovelo-auto-deploy
#   retry:   sudo rm /var/lib/ovelo-auto-deploy/attempted
#
# - Only the head of main, and only once image.yml has tested, scanned and signed it. The
#   signature must name that exact commit, so an older image cannot be replayed under its tag.
# - Each commit is tried ONCE. A failed deploy is not looped, and a rollback.sh stays in place
#   until the next push to main.
# - deploy.sh does the deploy: candidate boot, migrations, switch, automatic rollback.
set -Eeuo pipefail
umask 077

GIT_URL="${OVELO_GIT_URL:-https://github.com/labsofaroma/ovelo}"
REPO="${OVELO_IMAGE_REPO:-ghcr.io/labsofaroma/ovelo-web}"
ETC="${OVELO_ETC:-/etc/ovelo}"
STATE="${OVELO_AUTO_DEPLOY_STATE:-/var/lib/ovelo-auto-deploy}"
DEPLOY="${OVELO_DEPLOY_SCRIPT:-/opt/ovelo/deploy.sh}"
SIGNER_IDENTITY="https://github.com/labsofaroma/ovelo/.github/workflows/image.yml@refs/heads/main"
OIDC_ISSUER="https://token.actions.githubusercontent.com"

log() { printf 'auto-deploy: %s\n' "$*" >&2; }

[ ! -e "${ETC}/auto-deploy.off" ] || exit 0
mkdir -p "$STATE"
exec 9>"${STATE}/lock"
flock -n 9 || exit 0

SHA="$(timeout 30 git ls-remote "$GIT_URL" refs/heads/main | cut -f1)" || SHA=""
[[ "$SHA" =~ ^[0-9a-f]{40}$ ]] || { log "could not read main; trying again later"; exit 0; }
[ "$SHA" != "$(cat "${STATE}/attempted" 2>/dev/null || true)" ] || exit 0

# No image yet: CI is still building, or its test gate failed.
DIGEST="$(timeout 60 docker buildx imagetools inspect "${REPO}:sha-${SHA}" 2>/dev/null \
  | awk '$1 == "Digest:" { print $2; exit }')" || DIGEST=""
[[ "$DIGEST" =~ ^sha256:[0-9a-f]{64}$ ]] || exit 0
IMAGE="${REPO}@${DIGEST}"

# Pushed but not signed yet: the scan is running, or it failed.
timeout 90 cosign verify "$IMAGE" \
  --certificate-identity "$SIGNER_IDENTITY" \
  --certificate-oidc-issuer "$OIDC_ISSUER" \
  --certificate-github-workflow-sha "$SHA" >/dev/null 2>&1 || exit 0

printf '%s\n' "$SHA" > "${STATE}/attempted"
if [ "$(cat "${ETC}/current" 2>/dev/null || true)" = "$IMAGE" ]; then
  log "${SHA} is already live"
  exit 0
fi
log "deploying ${SHA} (${DIGEST})"
"$DEPLOY" "$DIGEST" 9>&- || { log "deploy of ${SHA} FAILED; it is not retried"; exit 1; }
log "${SHA} is live"
