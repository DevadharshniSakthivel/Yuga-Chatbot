const fs = require("fs");
const path = require("path");



const DATA_PATH = path.join(__dirname, "..", "data.json");

function loadData() {
  if (!fs.existsSync(DATA_PATH)) {
    return { sessions: {}, messages: [] };
  }
  try {
    const raw = fs.readFileSync(DATA_PATH, "utf-8");
    return raw.trim() ? JSON.parse(raw) : { sessions: {}, messages: [] };
  } catch (err) {
    console.error("Failed to read data.json, starting fresh:", err.message);
    return { sessions: {}, messages: [] };
  }
}

let data = loadData();
let nextMessageId = data.messages.length
  ? Math.max(...data.messages.map((m) => m.id)) + 1
  : 1;

// Simple write queue so concurrent requests don't clobber each other
// when writing the file.
let writeChain = Promise.resolve();
function persist() {
  writeChain = writeChain.then(
    () =>
      new Promise((resolve) => {
        fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2), (err) => {
          if (err) console.error("Failed to write data.json:", err.message);
          resolve();
        });
      })
  );
  return writeChain;
}

function ensureSession(sessionId, role) {
  if (!data.sessions[sessionId]) {
    data.sessions[sessionId] = {
      id: sessionId,
      role: role || "buyer",
      created_at: new Date().toISOString()
    };
    persist();
  }
  return data.sessions[sessionId];
}

function saveMessage(sessionId, sender, content) {
  data.messages.push({
    id: nextMessageId++,
    session_id: sessionId,
    sender,
    content,
    created_at: new Date().toISOString()
  });
  persist();
}

function getHistory(sessionId, limit = 20) {
  const all = data.messages.filter((m) => m.session_id === sessionId);
  return all.slice(Math.max(0, all.length - limit));
}

module.exports = { ensureSession, saveMessage, getHistory };
