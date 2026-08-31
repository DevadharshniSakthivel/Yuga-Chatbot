const chatBox = document.getElementById("chatBox");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const userRoleSelect = document.getElementById("userRole");

// No API key here. The browser talks to OUR server (/api/chat), and the
// server holds the real Anthropic API key server-side (see server/.env).
// This is what fixes both the "couldn't generate a response" error (the
// old Gemini key was invalid/misformatted) and the security problem of
// shipping a live API key to every visitor's browser.
const CHAT_ENDPOINT = "/api/chat";

// One id per browser tab session, so the backend can keep conversation
// history per user without you managing that here.
function getSessionId() {
  let id = sessionStorage.getItem("yuga_session_id");
  if (!id) {
    id = "sess_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem("yuga_session_id", id);
  }
  return id;
}

// Event Listeners
if (sendBtn) {
  sendBtn.addEventListener("click", handleSendMessage);
}

if (userInput) {
  userInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") handleSendMessage();
  });
}

// Quick Action Trigger (must be on window since it's called from inline onclick=)
window.triggerQuickAction = function (text) {
  if (userInput) {
    userInput.value = text;
    handleSendMessage();
  }
};

// Append message to UI
function addMessage(text, className) {
  const msgDiv = document.createElement("div");
  msgDiv.classList.add("message", ...className.split(" ").filter(Boolean));
  msgDiv.innerText = text;
  chatBox.appendChild(msgDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msgDiv;
}

// Function to handle sending messages
async function handleSendMessage() {
  const message = userInput.value.trim();
  if (!message) return;

  addMessage(message, "user-message");
  userInput.value = "";
  sendBtn.disabled = true;
  userInput.disabled = true;

  const typingDiv = addMessage("YUGA AI is thinking…", "bot-message pending");

  try {
    const reply = await fetchYugaResponse(message);
    typingDiv.remove();
    addMessage(reply, "bot-message");
  } catch (err) {
    console.error("Chat error:", err);
    typingDiv.remove();
    addMessage(
      err.message || "Network error: couldn't reach the YUGA backend.",
      "bot-message error"
    );
  } finally {
    sendBtn.disabled = false;
    userInput.disabled = false;
    userInput.focus();
  }
}

// Call OUR backend, which calls Claude with the YUGA knowledge base attached
async function fetchYugaResponse(userQuery) {
  const role = userRoleSelect ? userRoleSelect.value : "buyer";

  const response = await fetch(CHAT_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: userQuery,
      sessionId: getSessionId(),
      role
    })
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Server returned a non-JSON response (status ${response.status}).`);
  }

  if (!response.ok) {
    // Surface the server's actual error instead of a generic message,
    // e.g. "Server is missing ANTHROPIC_API_KEY."
    throw new Error(data.error || `Request failed (status ${response.status}).`);
  }

  return data.reply;
}

// Reload saved conversation for this tab session on refresh
window.onload = async function () {
  try {
    const res = await fetch(`/api/chat/history/${getSessionId()}`);
    if (!res.ok) return;
    const { history } = await res.json();
    if (!history || !history.length) return;

    // First bubble ("Hello! I am YUGA AI...") stays; replay the rest.
    for (const m of history) {
      addMessage(m.content, m.sender === "user" ? "user-message" : "bot-message");
    }
  } catch (err) {
    console.warn("Couldn't restore chat history:", err);
  }
};
