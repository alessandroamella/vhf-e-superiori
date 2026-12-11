#!/usr/bin/env sh
# Run a dev command with the local MongoDB container (podman, named vhf-mongo) up.
# Starts it only if this machine has it, and stops it on exit only if we started it.
# Machines without podman/vhf-mongo just run the command.
started=""
if command -v podman >/dev/null 2>&1 && podman container exists vhf-mongo 2>/dev/null; then
  if [ "$(podman inspect -f '{{.State.Running}}' vhf-mongo)" != "true" ]; then
    podman start vhf-mongo >/dev/null && started=1 && echo "[with-db] started vhf-mongo"
  fi
fi
cleanup() {
  if [ -n "$started" ]; then
    podman stop -t 5 vhf-mongo >/dev/null 2>&1 && echo "[with-db] stopped vhf-mongo"
  fi
}
trap cleanup EXIT
trap 'exit 130' INT TERM
"$@"
