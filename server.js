import express from "express";
import { loadEmbedder } from "./embedder.js";
import { indexDocument, askQuestion } from "./rag.js";

const app = express();
app.use(express.json({ limit: "2mb" }));

await loadEmbedder();

app.get("/", (_req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>RAG Chatbot</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; background: #f4f6f8; color: #1f2937; padding: 24px; }
    .container { max-width: 760px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
    h1 { margin: 0; font-size: 1.5rem; }
    .card { background: #fff; border-radius: 12px; padding: 20px; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }
    label { font-weight: 600; display: block; margin-bottom: 8px; }
    textarea, input[type="text"] {
      width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 8px;
      font-size: 0.95rem; outline: none;
    }
    textarea:focus, input[type="text"]:focus { border-color: #2563eb; }
    button {
      margin-top: 10px; padding: 10px 16px; border: none; border-radius: 8px;
      background: #2563eb; color: #fff; font-weight: 600; cursor: pointer;
    }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .status { margin-top: 8px; font-size: 0.9rem; }
    .ok { color: #059669; }
    .err { color: #dc2626; }
    .chat-box { display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; max-height: 360px; overflow-y: auto; }
    .msg { padding: 10px 14px; border-radius: 10px; max-width: 85%; white-space: pre-wrap; line-height: 1.4; }
    .user { align-self: flex-end; background: #2563eb; color: #fff; }
    .bot { align-self: flex-start; background: #e5e7eb; color: #111827; }
    .row { display: flex; gap: 8px; }
    .row input { flex: 1; }
    .row button { margin-top: 0; }
  </style>
</head>
<body>
  <div class="container">
    <h1>RAG Chatbot</h1>

    <div class="card">
      <label for="docText">1. Upload Knowledge (Text)</label>
      <textarea id="docText" rows="4" placeholder="Paste any text or notes you want the chatbot to learn..."></textarea>
      <button id="uploadBtn">Index Document</button>
      <div id="uploadStatus" class="status"></div>
    </div>

    <div class="card">
      <label for="question">2. Ask a Question</label>
      <div id="chatBox" class="chat-box"></div>
      <div class="row">
        <input id="question" type="text" placeholder="Type your question..." />
        <button id="askBtn">Send</button>
      </div>
    </div>
  </div>

  <script>
    const uploadBtn = document.getElementById("uploadBtn");
    const uploadStatus = document.getElementById("uploadStatus");
    const docText = document.getElementById("docText");
    const askBtn = document.getElementById("askBtn");
    const questionInput = document.getElementById("question");
    const chatBox = document.getElementById("chatBox");

    function addMsg(text, type) {
      const div = document.createElement("div");
      div.className = "msg " + type;
      div.textContent = text;
      chatBox.appendChild(div);
      chatBox.scrollTop = chatBox.scrollHeight;
    }

    uploadBtn.addEventListener("click", async () => {
      const text = docText.value.trim();
      if (!text) return;
      uploadBtn.disabled = true;
      uploadStatus.textContent = "Indexing...";
      uploadStatus.className = "status";
      try {
        const res = await fetch("/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        uploadStatus.textContent = "Indexed successfully!";
        uploadStatus.className = "status ok";
        docText.value = "";
      } catch (err) {
        uploadStatus.textContent = "Error: " + err.message;
        uploadStatus.className = "status err";
      } finally {
        uploadBtn.disabled = false;
      }
    });

    async function sendQuestion() {
      const question = questionInput.value.trim();
      if (!question) return;
      addMsg(question, "user");
      questionInput.value = "";
      askBtn.disabled = true;
      try {
        const res = await fetch("/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Request failed");
        addMsg(data.answer, "bot");
      } catch (err) {
        addMsg("Error: " + err.message, "bot");
      } finally {
        askBtn.disabled = false;
      }
    }

    askBtn.addEventListener("click", sendQuestion);
    questionInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") sendQuestion();
    });
  </script>
</body>
</html>`);
});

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
    res.status(500).json({ error: err.message || "Failed to index document." });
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
    res.status(500).json({ error: err.message || "Failed to generate answer." });
  }
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
