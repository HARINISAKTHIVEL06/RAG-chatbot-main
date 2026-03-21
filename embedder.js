import { pipeline } from '@xenova/transformers';

let embedder;

export async function loadEmbedder() {
  console.log("Loading embedding model...");

  embedder = await pipeline(
    'feature-extraction',
    'Xenova/all-MiniLM-L6-v2'  
  );

  console.log("Embedding model ready.");
}

export async function generateEmbedding(text) {
  const output = await embedder(text, {
    pooling: 'mean',
    normalize: true,
  });

  return Array.from(output.data);
}