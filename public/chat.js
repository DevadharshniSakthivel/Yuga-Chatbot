const chatLog = document.getElementById("chatLog");
const messageInput = document.getElementById("messageInput");
const composerForm = document.getElementById("composerForm");
const sendBtn = document.getElementById("sendBtn");
const promptChips = document.getElementById("promptChips");
const roleToggle = document.getElementById("roleToggle");
const tickerTrack = document.getElementById("tickerTrack");

let currentRole = "buyer";

function getSessionId() {
  let id = sessionStorage.getItem("yuga_session_id");
  if (!id) {
    id = "sess_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem("yuga_session_id", id);
  }
  return id;
}

function scrollToBottom() {
  chatLog.scrollTop = chatLog.scrollHeight;
}

function addMessage(text, role) {
  const wrap = document.createElement("div");
  wrap.className = `msg msg-${role}`;

  const avatar = document.createElement("div");
  avatar.className = "msg-avatar";
  avatar.textContent = role === "user" ? "🙂" : "⚡";

  const bubble = document.createElement("div");
  bubble.className = "msg-bubble";
  const p = document.createElement("p");
  p.textContent = text;
  bubble.appendChild(p);

  wrap.appendChild(avatar);
  wrap.appendChild(bubble);
  chatLog.appendChild(wrap);
  scrollToBottom();
  return wrap;
}

function addTypingIndicator() {
  const wrap = document.createElement("div");
  wrap.className = "msg msg-assistant";

  const avatar = document.createElement("div");
  avatar.className = "msg-avatar";
  avatar.textContent = "⚡";

  const bubble = document.createElement("div");
  bubble.className = "msg-bubble typing";
  bubble.innerHTML = "<span></span><span></span><span></span>";

  wrap.appendChild(avatar);
  wrap.appendChild(bubble);
  chatLog.appendChild(wrap);
  scrollToBottom();
  return wrap;
}

function addErrorMessage(text) {
  const wrap = document.createElement("div");
  wrap.className = "msg msg-assistant";

  const avatar = document.createElement("div");
  avatar.className = "msg-avatar";
  avatar.textContent = "⚡";

  const bubble = document.createElement("div");
  bubble.className = "msg-bubble error";
  const p = document.createElement("p");
  p.textContent = text;
  bubble.appendChild(p);

  wrap.appendChild(avatar);
  wrap.appendChild(bubble);
  chatLog.appendChild(wrap);
  scrollToBottom();
}

async function sendMessage(text) {
  if (!text.trim()) return;

  addMessage(text, "user");
  messageInput.value = "";
  sendBtn.disabled = true;
  messageInput.disabled = true;

  const typingEl = addTypingIndicator();

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, sessionId: getSessionId(), role: currentRole })
    });

    let data;
    try {
      data = await res.json();
    } catch {
      throw new Error(`Server returned a non-JSON response (status ${res.status}).`);
    }

    typingEl.remove();

    if (!res.ok) {
      addErrorMessage(data.error || `Request failed (status ${res.status}).`);
      return;
    }

    addMessage(data.reply, "assistant");
  } catch (err) {
    typingEl.remove();
    addErrorMessage(err.message || "Network error: couldn't reach the YUGA backend.");
  } finally {
    sendBtn.disabled = false;
    messageInput.disabled = false;
    messageInput.focus();
  }
}

composerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  sendMessage(messageInput.value);
});

promptChips.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  sendMessage(chip.dataset.q);
});

roleToggle.addEventListener("click", (e) => {
  const btn = e.target.closest(".role-btn");
  if (!btn) return;
  currentRole = btn.dataset.role;
  roleToggle.querySelectorAll(".role-btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
});

// Signature element: simulated live grid ticker (client-side only, cosmetic)
function buildTicker() {
  const samples = [
    { label: "Solar Farm A", val: "+4.2 kWh", warn: false },
    { label: "Home B surplus", val: "+1.8 kWh", warn: false },
    { label: "Battery #12 SOC", val: "76%", warn: false },
    { label: "Grid match", val: "producer ↔ buyer", warn: false },
    { label: "Anomaly check", val: "clear", warn: false },
    { label: "Farm C demand spike", val: "monitoring", warn: true },
    { label: "Listing settled", val: "12.4 kWh", warn: false }
  ];
  const items = [...samples, ...samples]
    .map(
      (s) =>
        `<span class="ticker-item${s.warn ? " warn" : ""}"><span class="dot"></span>${s.label} <span class="val">${s.val}</span></span>`
    )
    .join("");
  tickerTrack.innerHTML = items;
}
buildTicker();

// Restore history for this session on load
window.addEventListener("DOMContentLoaded", async () => {
  try {
    const res = await fetch(`/api/chat/history/${getSessionId()}`);
    if (!res.ok) return;
    const { history } = await res.json();
    if (!history || !history.length) return;
    for (const m of history) {
      addMessage(m.content, m.sender === "user" ? "user" : "assistant");
    }
  } catch (err) {
    console.warn("Couldn't restore chat history:", err);
  }
});
