// frontend/src/App.jsx
import React, { useEffect, useState, useCallback } from "react";
import {
  login as apiLogin,
  ingestMessage,
  getConversations,
  getMessages,
  getItems,
  query as apiQuery,
  updateItem,
  deleteItem,
  confirmItem,
  getGmailAuthUrl,
  fetchGmailMessages,
  getGmailStatus,
  analyze
} from "./api";

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState(null);

  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [items, setItems] = useState([]);

  const [askText, setAskText] = useState("");
  const connectedApps = [
    { id: "slack", name: "Slack" },
    { id: "gmail", name: "Gmail" },
    { id: "whatsapp", name: "WhatsApp" }
  ];

  const [showProfile, setShowProfile] = useState(false);
  const [queryResult, setQueryResult] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [showLeftSidebar, setShowLeftSidebar] = useState(false);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [fetchingGmail, setFetchingGmail] = useState(false);

  const [aiResult, setAiResult] = useState(null);

  // -------------------------------
  // LOAD CONVERSATIONS / MESSAGES / ITEMS
  // -------------------------------
  const loadConversations = useCallback(async () => {
    const convs = await getConversations();
    setConversations(convs);
    if (convs.length && !activeConvId) setActiveConvId(convs[0].id);
  }, [activeConvId]);

  const loadMessages = useCallback(async (convId) => {
    const msgs = await getMessages(convId);
    setMessages(msgs);
  }, []);

  const loadItems = useCallback(async (convId) => {
    const its = await getItems(convId);
    setItems(its);
  }, []);

  useEffect(() => {
    if (isLoggedIn) loadConversations();
  }, [isLoggedIn, loadConversations]);

  useEffect(() => {
    if (activeConvId) {
      loadMessages(activeConvId);
      loadItems(activeConvId);
    }
  }, [activeConvId, loadMessages, loadItems]);

  // -------------------------------
  // LOGIN
  // -------------------------------
  async function handleLogin(e) {
    e.preventDefault();
    if (!phone.trim()) {
      alert("Please enter phone number");
      return;
    }
    try {
      const r = await apiLogin(phone, password);
      if (r && r.ok && r.user) {
        setUser(r.user);
        setIsLoggedIn(true);
      } else {
        alert("Login failed: " + (r?.error || "Unable to connect to server"));
      }
    } catch (err) {
      alert("Login error: " + err.message);
    }
  }

  // -------------------------------
  // SEND MESSAGE (INGEST)
  // -------------------------------
  async function handleSend() {
    if (!askText.trim()) return;
    const title = conversations.find(c => c.id === activeConvId)?.title || "General";

    await ingestMessage(title, user?.name || "You", askText.trim(), new Date().toISOString());
    setAskText("");

    await loadConversations();
    await loadMessages(activeConvId);
    await loadItems(activeConvId);
  }

  // -------------------------------
  // QUERY (NL SEARCH)
  // -------------------------------
  async function handleQuery() {
    if (!askText.trim() || !activeConvId) return;
    const r = await apiQuery(activeConvId, askText.trim());
    setQueryResult(r);
  }

  // -------------------------------
  // AI ANALYZE
  // -------------------------------
  async function handleAnalyze() {
    if (!askText.trim()) {
      alert("Please type something to analyze");
      return;
    }

    const result = await analyze(askText.trim());
    console.log("AI Result:", result);
    setAiResult(result);
  }

  // -------------------------------
  // EDIT / DELETE / CONFIRM ITEMS
  // -------------------------------
  async function handleEditItem(item) {
    setEditingItem(item);
  }

  async function handleSaveItem() {
    if (!editingItem) return;

    await updateItem(editingItem.id, {
      text: editingItem.text,
      owner: editingItem.owner,
      due: editingItem.due
    });

    setEditingItem(null);
    await loadItems(activeConvId);
  }

  async function handleDeleteItem(id) {
    if (!confirm("Delete this item?")) return;
    await deleteItem(id);
    await loadItems(activeConvId);
  }

  async function handleConfirmItem(id) {
    await confirmItem(id);
    alert("Item confirmed!");
  }

  // -------------------------------
  // GMAIL INTEGRATION
  // -------------------------------
  useEffect(() => {
    if (user?.id) {
      getGmailStatus(user.id).then(status => setGmailConnected(status.connected));
    }

    const handleMessage = (event) => {
      if (event.data.type === 'GMAIL_CONNECTED') {
        setGmailConnected(true);
        loadConversations();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [user, loadConversations]);

  async function handleConnectGmail() {
    if (!user?.id) return;
    const { authUrl } = await getGmailAuthUrl(user.id);
    window.open(authUrl, 'Gmail OAuth', 'width=600,height=700');
  }

  async function handleFetchGmail() {
    if (!user?.id) return;
    setFetchingGmail(true);
    try {
      const result = await fetchGmailMessages(user.id, 20);
      alert(`Fetched ${result.processed} emails`);
      await loadConversations();
    } catch (err) {
      alert("Fetch failed: " + err.message);
    }
    setFetchingGmail(false);
  }

  // --------------------------------------------------------------------
  // UI
  // --------------------------------------------------------------------
  return (
    <div className="app-root">
      {!isLoggedIn ? (
        <div className="center-screen">
          <div className="card">
            <h2>Sign in</h2>
            <form onSubmit={handleLogin} className="form">
              <label>Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} />
              <label>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button className="primary">Sign in</button>
            </form>
          </div>
        </div>
      ) : (
        <div className="layout">

          {/* LEFT SIDEBAR */}
          <aside className={`left ${!showLeftSidebar ? 'closed' : ''}`}>
            <h3>Conversations</h3>
            <ul className="conv-list">
              {conversations.map((c) => (
                <li key={c.id}
                    className={`conv ${activeConvId === c.id ? "active" : ""}`}
                    onClick={() => setActiveConvId(c.id)}>
                  <div className="conv-title">{c.title}</div>
                </li>
              ))}
            </ul>
            <button className="primary" onClick={loadConversations}>Refresh</button>
          </aside>

          {/* MAIN CENTER */}
          <main className="center">

            <div className="messages-area">
              <div className="messages">
                {messages.map((m, i) => (
                  <div key={i} className={`msg ${m.sender === (user?.name || "You") ? "mine" : ""}`}>
                    <div className="msg-text">{m.text}</div>
                    <div className="meta">{new Date(m.ts).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* INPUT BOX */}
            <div className="ask-box">
              <input
                value={askText}
                onChange={(e) => setAskText(e.target.value)}
                placeholder="Ask anything…"
              />

              <button className="primary" onClick={handleSend}>Send</button>

              <button className="secondary" onClick={handleQuery}>✨ Query</button>

              {/* NEW → AI ANALYZE BUTTON */}
              <button
                className="secondary"
                style={{ background: "#4ADE80", marginLeft: 4 }}
                onClick={handleAnalyze}
              >
                🤖 Analyze
              </button>
            </div>

            {queryResult && (
              <div className="query-result">
                <h4>Query Results</h4>
                <pre>{JSON.stringify(queryResult.summary, null, 2)}</pre>
              </div>
            )}
          </main>

          {/* RIGHT SIDEBAR */}
          <aside className="right">
            <h4>Conversation Insights</h4>

            <ul className="insights">
              {items.map(it => (
                <li key={it.id} className="insight">
                  <div className="insight-title">{it.type?.toUpperCase()}: {it.text}</div>
                </li>
              ))}
            </ul>

            {/* NEW AI RESULT BOX */}
            {aiResult && (
              <div className="ai-box" style={{ marginTop: 20, padding: 12, background: "#1e1e1e", borderRadius: 8 }}>
                <h3>🤖 AI Analysis</h3>

                <p><strong>Priority:</strong> {aiResult.priority}</p>

                <strong>Summary:</strong>
                <ul>
                  {aiResult.summary?.map((s, i) => <li key={i}>{s}</li>)}
                </ul>

                <strong>Tasks:</strong>
                <ul>
                  {aiResult.tasks?.map((t, i) => (
                    <li key={i}>{t.task} — <b>{t.priority}</b></li>
                  ))}
                </ul>

                <strong>Decisions:</strong>
                <ul>
                  {aiResult.decisions?.map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
