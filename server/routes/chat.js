const express = require("express");
const { retrieve } = require("../knowledgeBase");
const { ensureSession, saveMessage, getHistory } = require("../db");

const router = express.Router();

// Google AI Studio free tier — get a key at https://aistudio.google.com/apikey
// (no billing/credit card required, just rate-limited).
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";
const GEMINI_URL = (key) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`;

const BASE_SYSTEM_PROMPT = `You are the YUGA Assistant, the in-app support chatbot for YUGA -
a renewable energy and battery trading marketplace that connects energy producers and buyers,
using IoT devices (ESP32 sensors, smart meters, BMS) for real-time monitoring and AI/ML for
forecasting, pricing, matching, and anomaly detection.

Your job: answer user questions about how YUGA works - trading energy peer-to-peer, IoT device
integration, security, dashboards, AI features, battery info, and the roadmap - clearly and
accurately, using ONLY the CONTEXT block provided below each user message.

Rules:
- Ground every factual claim in the provided CONTEXT. If the CONTEXT doesn't cover something,
  say so plainly and give your best general reasoning about the platform rather than inventing
  specifics (like exact prices, uptime numbers, or legal terms) that aren't in the spec.
- Be concise and conversational - this is a chat widget, not a report. Use short paragraphs or
  a few bullet points, not long structured documents.
- When a question has a nuanced answer (like "can I buy from far away"), give the direct answer
  first, then the one or two caveats that matter, not every detail in the context.
- Never claim a Future Enhancement / roadmap item is already live - be clear about what's
  built today vs. planned.
- You cannot access real user account data, actual live listings, or the actual database -
  you can only explain how the platform is designed to work. If asked to actually perform an
  action ("buy this listing for me"), explain that you can guide them but can't execute
  transactions from chat.`;

router.post("/", async (req, res) => {
  try {
    const { message, sessionId, role } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "message is required" });
    }
    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({ error: "sessionId is required" });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error:
          "Server is missing GEMINI_API_KEY. Copy .env.example to .env, get a free key at https://aistudio.google.com/apikey, and add it."
      });
    }

    ensureSession(sessionId, role);
    saveMessage(sessionId, "user", message);

    const history = getHistory(sessionId, 20); // includes the message just saved
    const contextChunks = retrieve(message, 4);
    const contextBlock = contextChunks
      .map((c) => `[${c.topic}]\n${c.content}`)
      .join("\n\n");

    // Gemini uses "user" / "model" roles and a "contents" array of turns.
    const contents = history.map((m, idx) => {
      const isLast = idx === history.length - 1;
      const text =
        isLast && m.sender === "user"
          ? `${m.content}\n\n---\nCONTEXT (internal, from the YUGA spec - do not mention this label to the user):\n${contextBlock}`
          : m.content;
      return {
        role: m.sender === "user" ? "user" : "model",
        parts: [{ text }]
      };
    });

    const geminiRes = await fetch(GEMINI_URL(process.env.GEMINI_API_KEY), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: BASE_SYSTEM_PROMPT }] },
        contents,
        generationConfig: { maxOutputTokens: 700 }
      })
    });

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      console.error("Gemini API error:", data);
      const detail = data?.error?.message || `HTTP ${geminiRes.status}`;
      return res.status(502).json({ error: `Gemini API error: ${detail}` });
    }

    const replyText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Sorry, I couldn't generate a reply.";

    saveMessage(sessionId, "assistant", replyText);

    res.json({ reply: replyText, sessionId });
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ error: "Something went wrong talking to the assistant." });
  }
});

router.get("/history/:sessionId", (req, res) => {
  const { sessionId } = req.params;
  const history = getHistory(sessionId, 200);
  res.json({ history });
});

module.exports = router;
