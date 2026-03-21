import { ChromaClient } from "chromadb";

const chroma = new ChromaClient({
  host: "localhost",
  port: 8000,
});

export async function getCollection() {
  return await chroma.getOrCreateCollection({
    name: "local_knowledge",
    embeddingFunction: null,
  });
}