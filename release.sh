#!/usr/bin/env bash
# release.sh: release the version in package.json, from an up-to-date master.
#
#   ./release.sh            tag v<version>, publish its GitHub release, start the npm publish
#
# package.json holds the plain version (0.2.6); the tag and the release add a v (v0.2.6).
# Publishing a release starts .github/workflows/publish.yml, which runs the tests and waits
# for your approval in the "npm" environment (Actions tab > Review deployments) before it
# publishes. When the tag already exists (release.yml tags each version bump on master by
# itself), this script starts publish.yml on master instead. Needs git, jq, npm and gh.
set -euo pipefail

VERSION="$(jq -r .version package.json)"
TAG="v${VERSION}"

if ! [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]]; then
  echo "package.json says version \"$VERSION\". npm needs a plain version such as 0.2.6, with no v in front." >&2
  exit 1
fi
if [ "$(git rev-parse --abbrev-ref HEAD)" != "master" ]; then
  echo "Release from master: you are on $(git rev-parse --abbrev-ref HEAD)." >&2
  exit 1
fi
if [ -n "$(git status --porcelain)" ]; then
  echo "Commit or stash your changes first." >&2
  exit 1
fi
git fetch --quiet origin master --tags
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/master)" ]; then
  echo "Your master differs from origin/master. Push or pull first, so the release is what's on GitHub." >&2
  exit 1
fi
if npm view "page-side-agent@${VERSION}" version >/dev/null 2>&1; then
  echo "page-side-agent@${VERSION} is already on npm. Raise the version in package.json first." >&2
  exit 1
fi

if git ls-remote --exit-code --tags origin "refs/tags/${TAG}" >/dev/null; then
  # The publish runs from master, which this script just checked is this commit.
  if [ "$(git rev-parse "${TAG}^{commit}")" != "$(git rev-parse HEAD)" ]; then
    echo "Note: ${TAG} points at $(git rev-parse --short "${TAG}^{commit}"), not at master. npm gets master's ${VERSION}."
  else
    echo "${TAG} is already tagged on GitHub."
  fi
  echo "Starting the npm publish of ${VERSION} from master."
  gh workflow run publish.yml --ref master -f dry_run=false
else
  git tag -a "${TAG}" -m "${TAG}"
  git push origin "${TAG}"
  gh release create "${TAG}" --verify-tag --title "${TAG}" --generate-notes
fi
echo "Approve the publish in GitHub: Actions > publish > Review deployments > npm."
