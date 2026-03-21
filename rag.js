import { getCollection } from "./chroma.js";
import { generateEmbedding } from "./embedder.js";
import { chunkText } from "./chunker.js";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";

export async function indexDocument(text) {
  const collection = await getCollection();
  const chunks = chunkText(text);

  for (const chunk of chunks) {
    const embedding = await generateEmbedding(chunk);

    await collection.add({
      ids: [uuidv4()],
      embeddings: [embedding],
      documents: [chunk],
    });
  }

  console.log("Document indexed.");
}

export async function askQuestion(question) {
  const collection = await getCollection();
  const queryEmbedding = await generateEmbedding(question);

  const results = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: 3,
  });

  const context = results.documents[0].join("\n");

  const response = await axios.post("http://localhost:11434/api/generate", {
    model: "phi3",
    prompt: `
You are a strict question-answering system.

You must ONLY answer using the information provided in the CONTEXT section below.

If the answer is not explicitly stated in the context, respond exactly with:
"I don't know based on the provided context."

Do NOT use your prior knowledge.
Do NOT make assumptions.
Do NOT add extra information.

CONTEXT:
${context}

QUESTION:
${question}

ANSWER:
`,
    stream: false,
  });

  return response.data.response;
}
