import { getCollection } from "./chroma.js";
import { generateEmbedding } from "./embedder.js";
import { chunkText } from "./chunker.js";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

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

  console.log(`Indexed ${chunks.length} chunk(s).`);
}

export async function askQuestion(question) {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not set in environment variables.");
  }

  const collection = await getCollection();
  const queryEmbedding = await generateEmbedding(question);

  const results = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: 3,
  });

  const docs = results.documents[0];
  if (!docs || docs.length === 0) {
    return "I don't know based on the provided context. (No documents indexed yet.)";
  }

  const context = docs.join("\n\n");

  const prompt = `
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
`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

  try {
    const response = await axios.post(url, {
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
    });

    const answer =
      response.data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "No response generated.";

    return answer.trim();
  } catch (err) {
    const apiMsg =
      err.response?.data?.error?.message ||
      JSON.stringify(err.response?.data) ||
      err.message;
    console.error("Gemini API error:", apiMsg);
    throw new Error(apiMsg);
  }
}
