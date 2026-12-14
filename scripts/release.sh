#!/usr/bin/env bash
# Opens a PR that bumps the version. Merging it to main publishes the release.
set -euo pipefail

bump="${1:-minor}"
case "$bump" in
  major|minor|patch) ;;
  *) echo "Usage: npm run release -- [major|minor|patch]" >&2; exit 1 ;;
esac

if [ -n "$(git status --porcelain)" ]; then
  echo "Commit or stash your changes first." >&2
  exit 1
fi

start=$(git rev-parse --abbrev-ref HEAD)
git fetch --quiet origin main
git switch --quiet --detach origin/main

version=$(npm version "$bump" --no-git-tag-version)
branch="release/$version"

git switch --quiet -c "$branch"
git commit --quiet -am "Release $version"
git push --quiet -u origin "$branch"
gh pr create --title "Release $version" --body "Merging this publishes $version to the Visual Studio Marketplace." --base main
gh pr merge --auto --squash "$branch"

git switch --quiet "$start"
