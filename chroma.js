// Simple in-memory vector store (drop-in replacement for ChromaDB)
const store = {
  ids: [],
  embeddings: [],
  documents: [],
};

function cosineSimilarity(a, b) {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export async function getCollection() {
  return {
    async add({ ids, embeddings, documents }) {
      for (let i = 0; i < ids.length; i++) {
        store.ids.push(ids[i]);
        store.embeddings.push(embeddings[i]);
        store.documents.push(documents[i]);
      }
    },

    async query({ queryEmbeddings, nResults = 3 }) {
      const q = queryEmbeddings[0];
      if (!store.documents.length) {
        return { documents: [[]] };
      }

      const scored = store.documents.map((doc, idx) => ({
        doc,
        score: cosineSimilarity(q, store.embeddings[idx]),
      }));

      scored.sort((a, b) => b.score - a.score);

      return {
        documents: [scored.slice(0, nResults).map((item) => item.doc)],
      };
    },
  };
}
