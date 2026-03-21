import express from "express";
import { loadEmbedder } from "./embedder.js";
import { indexDocument, askQuestion } from "./rag.js";

const app = express();
app.use(express.json());

await loadEmbedder();

app.post("/upload", async (req, res) => {
  await indexDocument(req.body.text);
  res.json({ message: "Indexed successfully" });
});

app.post("/chat", async (req, res) => {
  const answer = await askQuestion(req.body.question);
  res.json({ answer });
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});