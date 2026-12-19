#!/bin/sh
# Updates this clone to origin/main, builds the site into a new release folder
# and switches the `current` symlink (nginx's root) to it.
# Runs on the server, triggered over SSH by the GitHub Actions deploy workflow.
#
# Layout under the deploy root (the parent of this clone by default, or $DEPLOY_ROOT):
#   repo/                   this clone
#   releases/<date>-<sha>/  one built site per deploy, the newest $KEEP_RELEASES are kept
#   current                 symlink to the live release
#   deploy.lock             lock file, so only one deploy runs at a time
set -e

KEEP_RELEASES=5
# Below this, npm ci and the build can run the server out of memory.
MIN_AVAILABLE_KB=256000
INSTALL_TIME_LIMIT=5m
BUILD_TIME_LIMIT=10m

for command in git node npm flock timeout; do
  if ! command -v "$command" > /dev/null 2>&1; then
    echo "error: $command is not installed" >&2
    exit 1
  fi
done

# Set while a release is being built, cleared once it is live.
release_dir=""

# On failure, or when the SSH connection drops (the next write raises SIGPIPE),
# stop every process this script started, so no build is left running,
# and delete the release that was not switched to.
cleanup() {
  status=$?
  trap - EXIT
  trap '' HUP INT PIPE TERM
  if [ "$status" -ne 0 ]; then
    # The whole process group: npm, node and git, but not this script, which ignores TERM now.
    kill -TERM 0 2> /dev/null || true
    if [ -n "$release_dir" ]; then
      rm -rf "$release_dir"
    fi
  fi
  exit "$status"
}
trap cleanup EXIT
trap 'exit 1' HUP INT PIPE TERM

repo_dir=$(cd "$(dirname "$0")" && pwd)
DEPLOY_ROOT=${DEPLOY_ROOT:-$(dirname "$repo_dir")}
releases_dir="$DEPLOY_ROOT/releases"

echo "waiting for the deploy lock"
exec 9> "$DEPLOY_ROOT/deploy.lock"
flock 9

available_kb=$(awk '/^MemAvailable:/ { print $2 }' /proc/meminfo)
if [ "$available_kb" -lt "$MIN_AVAILABLE_KB" ]; then
  echo "error: only $((available_kb / 1024)) MB of memory available, $((MIN_AVAILABLE_KB / 1024)) MB needed; the live site is unchanged" >&2
  exit 1
fi

echo "fetching origin/main"
cd "$repo_dir"
git fetch -q origin main
git reset -q --hard origin/main

echo "installing packages"
# --foreground keeps npm in this script's process group, so cleanup can stop it.
timeout --foreground "$INSTALL_TIME_LIMIT" \
  npm ci --include=dev --engine-strict --no-audit --no-fund

release_name="$(date '+%Y%m%d-%H%M%S')-$(git rev-parse --short HEAD)"
release_dir="$releases_dir/$release_name"
mkdir -p "$releases_dir"

echo "building $release_name"
if ! timeout --foreground "$BUILD_TIME_LIMIT" npm run build -- --output="$release_dir"; then
  echo "error: build failed or took longer than $BUILD_TIME_LIMIT, the live site is unchanged" >&2
  exit 1
fi

# The rename is atomic: nginx serves either the old release or the new one, never a mix.
cd "$DEPLOY_ROOT"
ln -sfn "releases/$release_name" current.tmp
mv -T current.tmp current
release_dir=""
echo "deployed: $release_name"

# Release names start with the date, so they sort oldest first.
ls -1 releases | sort | head -n -"$KEEP_RELEASES" | while IFS= read -r old_release; do
  rm -rf "releases/$old_release"
  echo "removed release: $old_release"
done
