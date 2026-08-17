import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize GoogleGenAI lazily
function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Health and Database Check Endpoint
app.get("/api/db/status", async (req, res) => {
  try {
    const isConfigured = Boolean(process.env.SQL_HOST && process.env.SQL_DB_NAME);
    res.json({
      status: "ok",
      cloudSqlConfigured: isConfigured,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to query database status", details: error?.message });
  }
});

// AI Librarian Assistant Endpoint
app.post("/api/ai/assistant", async (req, res) => {
  try {
    const { prompt, context, conversationHistory } = req.body;

    const ai = getGenAIClient();
    if (!ai) {
      return res.status(400).json({
        error: "Gemini API Key is missing. Please configure GEMINI_API_KEY in Secrets panel.",
      });
    }

    const systemInstruction = `You are RYSA AI, the intelligent librarian assistant for the RYSA Library Management System (RLMS).
You assist students, librarians, and administrators with:
1. Book recommendations & natural language search (e.g. "I need Chemistry books for Form Four", "Show all networking books")
2. Explaining library rules, borrowing limits, fine policies, and opening hours
3. Summarizing book concepts, topics, and authors
4. Guiding users through borrowing, returns, and reservation processes

Current Library Data Context:
${context ? JSON.stringify(context, null, 2) : "Standard library catalog mode"}

Provide concise, friendly, accurate, and beautifully formatted Markdown responses (bold headers, bullet points, numbered steps).`;

    const contents = [
      ...(conversationHistory || []).map((msg: { role: string; content: string }) => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.content }],
      })),
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ];

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    res.json({ text: response.text || "No response generated." });
  } catch (error: any) {
    console.error("AI Assistant Error:", error);
    res.status(500).json({ error: error?.message || "Failed to process request with AI Librarian." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`RLMS Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
