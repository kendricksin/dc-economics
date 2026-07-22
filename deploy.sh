#!/usr/bin/env bash
#
# Deploy to Cloud Run using the service-account key at ./key.json.
#
# Idempotent: safe to run any number of times. `gcloud run deploy --source .`
# rebuilds the image from the repo Dockerfile on every run and creates the
# service on the first run / adds a new revision on every run after. Same
# name + region + project means the same service and the same URL throughout.
#
#   ./deploy.sh                          deploy with the defaults below
#   REGION=asia-east1 ./deploy.sh
#   SERVICE=dc-economics-staging ./deploy.sh
#   KEY_FILE=/path/to/other-key.json ./deploy.sh
#
# NOTE: this deliberately does NOT enable APIs or pre-create an Artifact
# Registry repo. A deploy service account is not a project admin — enabling
# services needs roles/serviceusage.serviceUsageAdmin, which it should not
# have. Those are one-time project setup, done once by an owner (see
# DEPLOY.md); `--source` uses Cloud Build's own cloud-run-source-deploy repo,
# so there is nothing to provision per deploy.
#
# key.json is a live credential. It is gitignored, dockerignored, and
# gcloudignored; keep it that way, and rotate it in IAM if it is ever exposed.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

KEY_FILE="${KEY_FILE:-key.json}"
SERVICE="${SERVICE:-dc-economics}"
REGION="${REGION:-asia-southeast1}"
PORT="${PORT:-8080}"

# --- preflight ------------------------------------------------------------
if [[ ! -f "$KEY_FILE" ]]; then
  echo "error: $KEY_FILE not found in $SCRIPT_DIR" >&2
  echo "       Download a service-account key from the GCP console and save it there." >&2
  exit 1
fi

if ! command -v gcloud >/dev/null 2>&1; then
  echo "error: gcloud CLI not found. https://cloud.google.com/sdk/docs/install" >&2
  exit 1
fi

PROJECT_ID="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1])).get("project_id",""))' "$KEY_FILE")"
SA_EMAIL="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1])).get("client_email",""))' "$KEY_FILE")"

if [[ -z "$PROJECT_ID" ]]; then
  echo "error: no project_id in $KEY_FILE" >&2
  exit 1
fi

echo "──────────────────────────────────────────────"
echo "  service : $SERVICE"
echo "  project : $PROJECT_ID"
echo "  region  : $REGION"
echo "  as      : $SA_EMAIL"
echo "──────────────────────────────────────────────"

# --- auth -----------------------------------------------------------------
# Scoped to this shell: CLOUDSDK_CONFIG points gcloud at a throwaway config
# directory, so activating the service account cannot disturb the developer's
# own gcloud login, and the credential copy is removed on exit.
GCLOUD_TMP="$(mktemp -d)"
cleanup() { rm -rf "$GCLOUD_TMP"; }
trap cleanup EXIT INT TERM
export CLOUDSDK_CONFIG="$GCLOUD_TMP"

gc() { gcloud --project "$PROJECT_ID" --quiet "$@"; }

echo "==> authenticating"
gcloud auth activate-service-account --key-file="$KEY_FILE" --project="$PROJECT_ID" --quiet

# --- deploy ---------------------------------------------------------------
if gc run services describe "$SERVICE" --region "$REGION" >/dev/null 2>&1; then
  echo "==> service exists — rebuilding image and rolling a new revision"
else
  echo "==> service not found — creating it"
fi

gc run deploy "$SERVICE" \
  --source . \
  --region "$REGION" \
  --platform managed \
  --port "$PORT" \
  --allow-unauthenticated

URL="$(gc run services describe "$SERVICE" --region "$REGION" --format 'value(status.url)')"
REVISION="$(gc run services describe "$SERVICE" --region "$REGION" --format 'value(status.latestReadyRevisionName)')"

echo
echo "✓ deployed: $URL"
echo "  revision: $REVISION"
