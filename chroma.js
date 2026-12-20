import { ChromaClient } from "chromadb";

const chroma = new ChromaClient({
  host: process.env.CHROMA_HOST || "localhost",
  port: Number(process.env.CHROMA_PORT) || 8000,
  ssl: process.env.CHROMA_SSL === "true",
});

export async function getCollection() {
  return await chroma.getOrCreateCollection({
    name: process.env.CHROMA_COLLECTION || "local_knowledge",
    embeddingFunction: null,
  });
}
