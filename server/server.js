require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const chatRouter = require("./routes/chat");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Basic abuse protection on the chat endpoint (30 requests / 5 min / IP)
const chatLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false
});

app.use("/api/chat", chatLimiter, chatRouter);

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasApiKey: Boolean(process.env.GEMINI_API_KEY)
  });
});

// Serve the frontend — the fixed version of your card UI is the default.
app.use(express.static(path.join(__dirname, "..", "public-v2")));
// The original night-grid design from earlier is still available at /design.
app.use("/design", express.static(path.join(__dirname, "..", "public")));

app.listen(PORT, () => {
  console.log(`YUGA Assistant server running at http://localhost:${PORT}`);
  if (!process.env.GEMINI_API_KEY) {
    console.warn(
      "WARNING: GEMINI_API_KEY is not set. Copy .env.example to .env and add your free key."
    );
  }
});
