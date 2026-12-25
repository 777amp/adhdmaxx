#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
if [ -n "$(git status --porcelain --untracked-files=normal)" ]; then
  echo "Refusing to sync a dirty worktree." >&2
  exit 2
fi
if ! git symbolic-ref -q HEAD >/dev/null; then
  echo "Refusing to sync detached HEAD." >&2
  exit 2
fi
upstream="$(git rev-parse --abbrev-ref --symbolic-full-name '@{upstream}' 2>/dev/null || true)"
if [ -z "$upstream" ]; then
  echo "Refusing to sync: no tracking branch." >&2
  exit 2
fi
git fetch --prune
git merge --ff-only "$upstream"
