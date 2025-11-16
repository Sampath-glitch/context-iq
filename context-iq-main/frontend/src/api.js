// frontend/src/api.js
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

/* Auth */
export async function login(phone, password) {
  try {
    const r = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ phone, password })
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } catch (err) {
    console.error("Login failed:", err);
    return { ok: false, error: err.message };
  }
}

/* Ingest single message (JSON) */
export async function ingestMessage(convTitle, sender, text, ts, source = "manual") {
  const r = await fetch(`${API_BASE}/ingest/message`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ convTitle, sender, text, ts, source })
  });
  return r.json();
}

/* Upload a file (WhatsApp export etc.) */
export async function uploadFile(file, title) {
  const fd = new FormData();
  fd.append("file", file);
  if (title) fd.append("title", title);

  const r = await fetch(`${API_BASE}/ingest/upload`, {
    method: "POST",
    body: fd
  });
  return r.json();
}

/* Conversations / messages / items */
export async function getConversations() {
  const r = await fetch(`${API_BASE}/conversations`);
  return r.json();
}

export async function getMessages(convId) {
  const r = await fetch(`${API_BASE}/conversations/${convId}/messages`);
  return r.json();
}

export async function getItems(convId) {
  const r = await fetch(`${API_BASE}/conversations/${convId}/items`);
  return r.json();
}

/* Query natural-language (simple backend handler) */
export async function query(convId, q) {
  const r = await fetch(`${API_BASE}/query`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ convId, q })
  });
  return r.json();
}

/* Item CRUD (update / delete / confirm) */
export async function updateItem(id, { text, owner, due }) {
  const r = await fetch(`${API_BASE}/items/${id}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text, owner, due })
  });
  return r.json();
}

export async function deleteItem(id) {
  const r = await fetch(`${API_BASE}/items/${id}`, {
    method: "DELETE"
  });
  return r.json();
}

export async function confirmItem(id) {
  const r = await fetch(`${API_BASE}/items/${id}/confirm`, {
    method: "POST"
  });
  return r.json();
}

/* Gmail Integration */
export async function getGmailAuthUrl(userId) {
  try {
    const r = await fetch(`${API_BASE}/auth/gmail/auth?userId=${userId}`);
    if (!r.ok) {
      const text = await r.text();
      throw new Error(`HTTP ${r.status}: ${text}`);
    }
    return await r.json();
  } catch (err) {
    console.error("Gmail auth error:", err);
    throw err;
  }
}

export async function fetchGmailMessages(userId, maxResults = 10) {
  const r = await fetch(`${API_BASE}/auth/gmail/fetch`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ userId, maxResults })
  });
  return r.json();
}

export async function getGmailStatus(userId) {
  const r = await fetch(`${API_BASE}/auth/gmail/status/${userId}`);
  return r.json();
}

/* Helper: generic safe fetch wrapper (optional) */
export async function safeFetch(promise) {
  try {
    return await promise;
  } catch (err) {
    console.error("API error:", err);
    throw err;
  }
}
export async function analyze(chatText) {
  const r = await fetch(`${API_BASE}/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chatText })
  });
  return r.json();
}
