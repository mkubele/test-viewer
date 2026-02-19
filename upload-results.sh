#!/usr/bin/env bash
set -euo pipefail

# ---------------------------------------------------------------------------
# upload-results.sh — Upload Allure results to Test Results Viewer
#
# Usage:
#   ./upload-results.sh <allure-results-dir> [run_name] [branch] [project_name]
#
# Examples:
#   ./upload-results.sh ./build/allure-results
#   ./upload-results.sh ./build/allure-results "v1.2.3" "main"
#   ./upload-results.sh ./build/allure-results "nightly" "develop" "my-project"
#
# Environment variables (override defaults):
#   RESULTS_VIEWER_HOST  — default: http://localhost:3000
#   RESULTS_VIEWER_USER  — default: admin
#   RESULTS_VIEWER_PASS  — default: changeme
# ---------------------------------------------------------------------------

HOST="${RESULTS_VIEWER_HOST:-http://localhost:3000}"
RV_USER="${RESULTS_VIEWER_USER:-admin}"
RV_PASS="${RESULTS_VIEWER_PASS:-changeme}"

DIR="${1:?Usage: $0 <allure-results-dir> [run_name] [branch] [project_name]}"
RUN_NAME="${2:-$(date '+%Y-%m-%d %H:%M')}"
BRANCH="${3:-$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo 'unknown')}"
PROJECT_NAME="${4:-default}"

# Resolve or create project by name
PROJECT_ID=$(curl -sf -u "${RV_USER}:${RV_PASS}" "${HOST}/api/projects?limit=100" | \
  python3 -c "
import json, sys
data = json.load(sys.stdin)
projects = data['projects']
match = next((p for p in projects if p['name'] == '${PROJECT_NAME}'), None)
print(match['id'] if match else '')
" 2>/dev/null)

if [ -z "$PROJECT_ID" ]; then
  echo "📁  Project '${PROJECT_NAME}' not found — creating it..."
  PROJECT_ID=$(curl -sf -X POST -u "${RV_USER}:${RV_PASS}" \
    -H "Content-Type: application/json" \
    -d "{\"name\": \"${PROJECT_NAME}\"}" \
    "${HOST}/api/projects" | python3 -c "import json,sys; print(json.load(sys.stdin)['id'])")
  echo "   Created project #${PROJECT_ID}"
else
  echo "📁  Using project '${PROJECT_NAME}' (#${PROJECT_ID})"
fi

# Verify the directory has allure result files
RESULT_COUNT=$(find "$DIR" -maxdepth 1 -name "*-result.json" 2>/dev/null | wc -l | tr -d ' ')
if [ "$RESULT_COUNT" -eq 0 ]; then
  echo "❌  No Allure result files (*-result.json) found in: $DIR"
  exit 1
fi

echo "📂  Found ${RESULT_COUNT} result file(s) in: $DIR"

# Create a temp ZIP of all result and attachment files
TMP_ZIP="/tmp/allure-results-$$.zip"
trap 'rm -f "$TMP_ZIP"' EXIT

echo "🗜️   Zipping results..."
(
  cd "$DIR"
  zip -q "$TMP_ZIP" *-result.json
  ATTS=$(find . -maxdepth 1 -name "*-attachment.html" | wc -l | tr -d ' ')
  if [ "$ATTS" -gt 0 ]; then
    echo "   Including ${ATTS} attachment(s)..."
    find . -maxdepth 1 -name "*-attachment.html" -print0 | xargs -0 zip -q "$TMP_ZIP"
  fi
)

echo "🚀  Uploading as run '${RUN_NAME}' (branch: ${BRANCH})"
echo ""

RESPONSE=$(curl -sf -X POST "${HOST}/api/projects/${PROJECT_ID}/runs" \
  -u "${RV_USER}:${RV_PASS}" \
  -F "files=@${TMP_ZIP};filename=allure-results.zip" \
  -F "run_name=${RUN_NAME}" \
  -F "branch=${BRANCH}")

echo "✅  Upload successful!"
echo "$RESPONSE" | python3 -c "
import json, sys
d = json.load(sys.stdin)
total, passed, failed = d['total'], d['passed'], d['failed']
skipped, duration = d['skipped'], d['duration']
mins, secs = divmod(round(duration), 60)
print(f'   Total: {total}  Passed: {passed}  Failed: {failed}  Skipped: {skipped}  Duration: {mins}m{secs:02d}s')
print(f'   View: ${HOST}/projects/${PROJECT_ID}')
" 2>/dev/null || echo "$RESPONSE"
