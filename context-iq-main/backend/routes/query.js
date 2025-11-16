// backend/routes/query.js
const express = require('express');
const router = express.Router();
const { getDb } = require('../db');

// POST /query { convId, q }
router.post('/', async (req, res) => {
  const { convId, q } = req.body;
  if (!q) return res.status(400).send('no query');

  const db = getDb();
  const ql = q.toLowerCase();
  let rows = [];

  if (ql.includes('task') || ql.includes('todo') || ql.includes('pending')) {
    rows = await db.collection('items').find({ conv_id: convId, type: 'task' }).toArray();
  } else if (ql.includes('decision')) {
    rows = await db.collection('items').find({ conv_id: convId, type: 'decision' }).toArray();
  } else if (ql.includes('all') || ql.includes('items')) {
    rows = await db.collection('items').find({ conv_id: convId }).toArray();
  } else {
    rows = await db.collection('messages').find({ 
      conv_id: convId, 
      text: { $regex: q, $options: 'i' } 
    }).toArray();
  }

  const summary = rows.map(r => ({ 
    id: r._id.toString(), 
    type: r.type || 'msg', 
    text: r.text || r.sender, 
    owner: r.owner 
  })).slice(0, 50);
  
  res.json({ ok: true, summary, raw: rows });
});

module.exports = router;
