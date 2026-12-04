#!/bin/sh
# Regenerates the visual baselines (packages/ui/visual/__screenshots__) inside the Playwright
# Linux image CI runs, so fonts and rendering match. Needs Docker. Copies the working tree
# (tracked and new files, never ignored ones) into a scratch folder first; only the screenshots
# come back.
set -eu

root=$(git rev-parse --show-toplevel)
cd "$root"
version=$(node -p 'require("./packages/ui/node_modules/@playwright/test/package.json").version')
image="mcr.microsoft.com/playwright:v${version}-noble"
pnpm_version=$(node -p 'require("./package.json").packageManager.split("@")[1]')
work=$(mktemp -d "${TMPDIR:-/tmp}/kolam-visual-XXXXXX")
trap 'rm -rf "$work"' EXIT

git ls-files -z --cached --others --exclude-standard | tar --null -T - -cf - | tar -xf - -C "$work"
rm -rf "$work/packages/ui/visual/__screenshots__"

echo "Updating baselines in $image"
docker run --rm -v "$work":/repo -w /repo -e CI=1 -e PNPM_VERSION="$pnpm_version" "$image" bash -lc '
  set -e
  npm install --global --silent "pnpm@$PNPM_VERSION"
  pnpm install --frozen-lockfile --reporter=silent
  pnpm turbo run build --filter=@kolamui/tokens --output-logs=errors-only
  pnpm --filter @internal/ui exec playwright test --update-snapshots --reporter=line
'

rm -rf packages/ui/visual/__screenshots__
cp -R "$work/packages/ui/visual/__screenshots__" packages/ui/visual/__screenshots__
echo "Baselines updated: $(ls packages/ui/visual/__screenshots__ | wc -l | tr -d ' ') screenshots"
