#!/usr/bin/env bash
# Runs the visual regression tests in the same Linux image as CI, so the
# snapshots in tests/e2e/__screenshots__/linux match pixel for pixel.
#   npm run test:visual:linux            # compare
#   npm run test:visual:linux -- --update-snapshots
# Keep the image tag in sync with @playwright/test and .github/workflows/ci.yml.
set -euo pipefail
IMAGE="mcr.microsoft.com/playwright:v1.66.1-noble"
docker run --rm --ipc=host \
  -v "$PWD":/work -v /work/node_modules -w /work \
  -e CI=1 "$IMAGE" \
  bash -c "npm ci --no-audit --no-fund >/dev/null && npx playwright test --grep @visual $*"
