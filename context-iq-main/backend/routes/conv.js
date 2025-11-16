// backend/routes/conv.js
const express = require('express');
const router = express.Router();
const { getDb, toObjectId } = require('../db');

router.get('/', async (req, res) => {
  const db = getDb();
  const convs = await db.collection('conversations').find().sort({ _id: -1 }).toArray();
  res.json(convs.map(c => ({ ...c, id: c._id.toString() })));
});

router.get('/:id/messages', async (req, res) => {
  const db = getDb();
  // Only show manual messages, not imported ones
  const msgs = await db.collection('messages').find({ 
    conv_id: req.params.id,
    source: { $ne: 'imported' }
  }).sort({ _id: 1 }).toArray();
  res.json(msgs.map(m => ({ ...m, id: m._id.toString() })));
});

router.get('/:id/items', async (req, res) => {
  const db = getDb();
  const items = await db.collection('items').find({ conv_id: req.params.id }).sort({ _id: 1 }).toArray();
  res.json(items.map(i => ({ ...i, id: i._id.toString() })));
});

module.exports = router;
