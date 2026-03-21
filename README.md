# local-rag

A minimal local Retrieval-Augmented Generation (RAG) service built with Node.js, ChromaDB, and Ollama.

This project:
- Splits uploaded text into chunks
- Generates embeddings using `Xenova/all-MiniLM-L6-v2`
- Stores vectors in ChromaDB
- Retrieves relevant chunks for a question
- Asks Ollama (`phi3`) to answer strictly from retrieved context

## Architecture

- API server: `server.js` (Express, port `3000`)
- Vector store: ChromaDB (port `8000`)
- Embedding model: `@xenova/transformers` (runs in-process)
- LLM: Ollama API (port `11434`, model `phi3`)

## Prerequisites

- Node.js `18+` (recommended: Node.js 20 LTS)
- npm
- Docker (recommended for running ChromaDB and Ollama)

## Quick Start (Local)

1. Install dependencies:

```bash
npm install
```

2. Start Docker dependencies (automated):

```bash
npm run docker:up
```

This command will:
- Start/create ChromaDB container (`chroma`)
- Start/create Ollama container (`ollama`)
- Pull Ollama model `phi3` if missing

3. Start the API server:

```bash
node server.js
```

You should see:

```text
Loading embedding model...
Embedding model ready.
Server running on http://localhost:3000
```

To stop Docker dependencies later:

```bash
npm run docker:down
```

## Manual Docker Commands (alternative)

If you prefer manual commands, use:

### ChromaDB

```bash
docker run -d \
  --name chroma \
  -p 8000:8000 \
  -v chroma_data:/chroma/chroma \
  chromadb/chroma
```

### Ollama

- If Ollama is installed locally:

```bash
ollama serve
ollama pull phi3
```

- Or run Ollama in Docker:

```bash
docker run -d \
  --name ollama \
  -p 11434:11434 \
  -v ollama_data:/root/.ollama \
  ollama/ollama

docker exec -it ollama ollama pull phi3
```

## API Usage

### 1) Index text

```bash
curl -X POST http://localhost:3000/upload \
  -H "Content-Type: application/json" \
  -d '{"text":"Paris is the capital of France. It is known for the Eiffel Tower."}'
```

Expected response:

```json
{"message":"Indexed successfully"}
```

### 2) Ask a question

```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"question":"What is the capital of France?"}'
```

Expected response shape:

```json
{"answer":"..."}
```

## Docker Notes

### Run only dependencies in Docker (recommended)

Keep `node server.js` on host, and run ChromaDB + Ollama in containers using the commands above.

### Run everything with Docker Compose (optional)

Create `docker-compose.yml`:

```yaml
services:
  chroma:
    image: chromadb/chroma
    container_name: chroma
    ports:
      - "8000:8000"
    volumes:
      - chroma_data:/chroma/chroma

  ollama:
    image: ollama/ollama
    container_name: ollama
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama

volumes:
  chroma_data:
  ollama_data:
```

Start services:

```bash
docker compose up -d
```

Pull the model:

```bash
docker exec -it ollama ollama pull phi3
```

Then run the app on host:

```bash
node server.js
```

## Optional: Containerize this app too

If you want to run the Node app in Docker, create this `Dockerfile`:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

Build and run:

```bash
docker build -t local-rag-app .
docker run --rm -p 3000:3000 --name local-rag-app local-rag-app
```

Important: with this project's current code, the app expects:
- ChromaDB at `localhost:8000`
- Ollama at `localhost:11434`

If the app runs inside Docker, `localhost` refers to the app container itself. You will need to update `chroma.js` and `rag.js` to point to container service names (for example, `chroma` and `ollama`) or use host networking where supported.

## Project Structure

- `server.js`: Express API (`/upload`, `/chat`)
- `rag.js`: indexing + retrieval + prompt to Ollama
- `embedder.js`: embedding model loading and inference
- `chunker.js`: text chunking logic
- `chroma.js`: ChromaDB client + collection setup

## Troubleshooting

- `ECONNREFUSED 127.0.0.1:8000`
  - ChromaDB is not running on port `8000`.

- `ECONNREFUSED 127.0.0.1:11434`
  - Ollama is not running on port `11434`.

- Model not found / empty LLM responses
  - Run `ollama pull phi3`.

- Slow first startup
  - First run downloads embedding and LLM model artifacts.

## Current Limitations

- No persistence config in app layer (Chroma persistence handled by Docker volume)
- No authentication
- No input validation/rate limiting
- No environment-variable based host/port config yet
