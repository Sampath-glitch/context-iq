PROJECT SUMMARY (Copy-Paste Ready for GitHub README / Copilot)
📌 Project Name: ContextIQ (AI-Driven Team Knowledge Base)
Problem

Teams communicate across many apps — WhatsApp, Gmail, Slack, meetings, documents, etc.
Important details like tasks, decisions, deadlines, and responsibilities get buried across chats.

People forget:

Who said what

What decision was taken

What tasks are pending

What the latest update was

Where something was originally discussed

This leads to miscommunication, reduced accountability, and inefficiency.

🎯 Goal

Build an AI-powered system that automatically extracts structured knowledge (tasks, decisions, deadlines) from scattered messages and allows the user to query everything with natural language.

🧠 Solution — ContextIQ

ContextIQ acts like a central knowledge dashboard for conversations.

The system:

Ingests data from WhatsApp exports, manual messages, or API sources (Slack/Gmail in future).

Extracts tasks, decisions, owners, deadlines using rules (current) or LLM (future).

Organizes everything inside an internal SQLite / Postgres database.

Provides a React frontend to browse conversations, messages, and extracted insights.

Allows natural-language query of tasks/decisions with a simple endpoint (/query).

Allows updates, editing, and corrections on extracted items.

🏗️ Architecture Overview
frontend (React + Vite)
│
│  -> API calls (login, ingest, get items, query)
│
backend (Node.js + Express)
│
│  -> Ingest routes (/ingest/message, /ingest/upload)
│  -> Conversation routes (/conversations)
│  -> Query route (/query)
│  -> Auth route (/auth/login)
│  -> Items route (update/edit/delete)
│
SQLite (better-sqlite3)
│
├── users
├── conversations
├── messages
└── items (tasks, decisions, questions extracted)


Uploads stay in:

backend/uploads/


Database file:

backend/data.sqlite

📂 Key Features Already Implemented
✅ Frontend (React + Vite)

Login screen (phone + password)

Home layout with:

Left: Conversations list

Middle: Chat thread + Ask box

Right: Extracted insights (tasks, decisions)

Profile dropdown with connected app toggles

Query button → retrieves insights (tasks/decisions)

Frontend helpers

api.js with:

login()

ingestMessage()

uploadFile()

getConversations()

getMessages()

getItems()

query()

updateItem/deleteItem/confirmItem

UI styling

Entire index.css UI stylesheet

🖥️ Backend (Node.js + Express)

Auth (demo login with phone)

Ingest single message — /ingest/message

Ingest WhatsApp file — /ingest/upload

Conversation routes

Messages + Items extraction

Simple NLP extractor (regex-based)

Query route — /query

Database initializer — creates tables:

users

conversations

messages

items

🔍 What Still Needs To Be Integrated / Next Steps
1. File upload UI (frontend)

Create a small box to upload .txt WhatsApp exports → call uploadFile().

2. Edit / confirm items UI

Enable updating tasks (owner, due date, text).
Use the item CRUD endpoints in api.js.

3. LLM-based extractor

Replace regex extractor with OpenAI/GPT to extract tasks, decisions as JSON.

4. Slack / Gmail integrators

Use OAuth + API tokens → ingest conversations automatically.

5. Embeddings + semantic search

Improve query accuracy using vector search (Pinecone / Weaviate / local embedding store).

6. Deployment

Frontend → Vercel
Backend → Render / Railway
DB → Postgres

🧩 Tech Stack
Frontend

React (Vite)

Vanilla CSS

Fetch API

Backend

Node.js

Express

multer (file upload)

better-sqlite3 (local DB)

dotenv

cors

Database

SQLite (local)

Postgres (future)