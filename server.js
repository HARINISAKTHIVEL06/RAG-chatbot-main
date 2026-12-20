import express from "express";
import { loadEmbedder } from "./embedder.js";
import { indexDocument, askQuestion } from "./rag.js";

const app = express();
app.use(express.json({ limit: "2mb" }));

await loadEmbedder();

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/upload", async (req, res) => {
  const { text } = req.body || {};
  if (!text || typeof text !== "string") {
    return res.status(400).json({ error: "Missing or invalid 'text' field." });
  }
  try {
    await indexDocument(text);
    res.json({ message: "Indexed successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to index document." });
  }
});

app.post("/chat", async (req, res) => {
  const { question } = req.body || {};
  if (!question || typeof question !== "string") {
    return res.status(400).json({ error: "Missing or invalid 'question' field." });
  }
  try {
    const answer = await askQuestion(question);
    res.json({ answer });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to generate answer." });
  }
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
