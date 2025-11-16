// backend/routes/ingest.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ dest: './uploads' });
const { getDb } = require('../db');
const { extractFromText } = require('../extractors');
const fs = require('fs');

// POST /ingest/message  { convTitle, sender, text, ts, source }
router.post('/message', async (req, res) => {
  const { convTitle, sender, text, ts, source } = req.body;
  if (!convTitle || !text) return res.status(400).send('missing fields');

  const db = getDb();
  let conv = await db.collection('conversations').findOne({ title: convTitle });
  
  if (!conv) {
    const result = await db.collection('conversations').insertOne({
      title: convTitle,
      source: source || 'manual',
      meta: {}
    });
    conv = { _id: result.insertedId, title: convTitle };
  }

  const convId = conv._id.toString();
  const msgResult = await db.collection('messages').insertOne({
    conv_id: convId,
    sender: sender || 'Unknown',
    text,
    ts: ts || new Date().toISOString(),
    source: source || 'manual'
  });
  
  const msgId = msgResult.insertedId.toString();
  const items = extractFromText(text);
  
  if (items.length > 0) {
    await db.collection('items').insertMany(
      items.map(it => ({
        conv_id: convId,
        type: it.type,
        text: it.text,
        owner: it.owner || null,
        due: it.due || null,
        source_msg_id: msgId,
        ts: new Date().toISOString()
      }))
    );
  }

  res.json({ ok: true, msgId, items });
});

// POST /ingest/upload  (file field name: file) + title
router.post('/upload', upload.single('file'), async (req, res) => {
  const path = req.file.path;
  const text = fs.readFileSync(path, 'utf8');

  const lines = text.split(/\r?\n/).filter(Boolean);
  const convTitle = req.body.title || 'WhatsApp Import';
  
  const db = getDb();
  let conv = await db.collection('conversations').findOne({ title: convTitle });
  
  if (!conv) {
    const result = await db.collection('conversations').insertOne({
      title: convTitle,
      source: 'whatsapp',
      meta: {}
    });
    conv = { _id: result.insertedId, title: convTitle };
  }

  const convId = conv._id.toString();
  const allMessages = [];
  const allItems = [];

  for (const line of lines) {
    const m = line.match(/^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s*([\d:APMapm]+)\s*-\s*([^:]+):\s*(.*)$/);
    let sender = 'Unknown', body = line, ts = new Date().toISOString();
    if (m) {
      sender = m[3].trim();
      body = m[4].trim();
      ts = m[1] + ' ' + m[2];
    }
    
    const msgResult = await db.collection('messages').insertOne({
      conv_id: convId,
      sender,
      text: body,
      ts,
      source: 'imported'
    });
    
    const msgId = msgResult.insertedId.toString();
    const items = extractFromText(body);
    
    items.forEach(it => {
      allItems.push({
        conv_id: convId,
        type: it.type,
        text: it.text,
        owner: it.owner || null,
        due: it.due || null,
        source_msg_id: msgId,
        ts: new Date().toISOString()
      });
    });
  }

  if (allItems.length > 0) {
    await db.collection('items').insertMany(allItems);
  }

  res.json({ ok: true, convId, imported: lines.length });
});

module.exports = router;
