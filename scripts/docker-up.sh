#!/usr/bin/env bash
set -euo pipefail

CHROMA_CONTAINER="chroma"
OLLAMA_CONTAINER="ollama"
CHROMA_IMAGE="chromadb/chroma"
OLLAMA_IMAGE="ollama/ollama"
CHROMA_PORT="8000"
OLLAMA_PORT="11434"
CHROMA_VOLUME="chroma_data"
OLLAMA_VOLUME="ollama_data"
OLLAMA_MODEL="${OLLAMA_MODEL:-phi3}"

container_exists() {
  docker ps -a --format '{{.Names}}' | grep -qx "$1"
}

container_running() {
  docker ps --format '{{.Names}}' | grep -qx "$1"
}

ensure_container_running() {
  local name="$1"
  local image="$2"
  shift 2
  local args=("$@")

  if container_running "$name"; then
    echo "$name is already running."
    return
  fi

  if container_exists "$name"; then
    echo "Starting existing container: $name"
    docker start "$name" >/dev/null
  else
    echo "Creating and starting container: $name"
    docker run -d --name "$name" "${args[@]}" "$image" >/dev/null
  fi
}

echo "Ensuring ChromaDB container is running..."
ensure_container_running "$CHROMA_CONTAINER" "$CHROMA_IMAGE" \
  -p "${CHROMA_PORT}:8000" \
  -v "${CHROMA_VOLUME}:/chroma/chroma"

echo "Ensuring Ollama container is running..."
ensure_container_running "$OLLAMA_CONTAINER" "$OLLAMA_IMAGE" \
  -p "${OLLAMA_PORT}:11434" \
  -v "${OLLAMA_VOLUME}:/root/.ollama"

echo "Ensuring Ollama model '${OLLAMA_MODEL}' is available..."
if ! docker exec "$OLLAMA_CONTAINER" ollama list | awk '{print $1}' | grep -qx "$OLLAMA_MODEL"; then
  docker exec "$OLLAMA_CONTAINER" ollama pull "$OLLAMA_MODEL"
else
  echo "Model '${OLLAMA_MODEL}' already available."
fi

echo
echo "Dependencies are ready:"
echo "- ChromaDB: http://localhost:${CHROMA_PORT}"
echo "- Ollama:   http://localhost:${OLLAMA_PORT}"
