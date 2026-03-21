#!/usr/bin/env bash
set -euo pipefail

stop_if_running() {
  local name="$1"
  if docker ps --format '{{.Names}}' | grep -qx "$name"; then
    echo "Stopping $name..."
    docker stop "$name" >/dev/null
  else
    echo "$name is not running."
  fi
}

stop_if_running "chroma"
stop_if_running "ollama"

echo "Done."
