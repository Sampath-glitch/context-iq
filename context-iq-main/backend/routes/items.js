// backend/routes/items.js
const express = require('express');
const router = express.Router();
const { getDb, toObjectId } = require('../db');

// PUT /items/:id - Update item
router.put('/:id', async (req, res) => {
  const { text, owner, due } = req.body;
  const updates = {};
  
  if (text !== undefined) updates.text = text;
  if (owner !== undefined) updates.owner = owner;
  if (due !== undefined) updates.due = due;
  
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }
  
  const db = getDb();
  await db.collection('items').updateOne(
    { _id: toObjectId(req.params.id) },
    { $set: updates }
  );
  
  res.json({ ok: true });
});

// DELETE /items/:id
router.delete('/:id', async (req, res) => {
  const db = getDb();
  await db.collection('items').deleteOne({ _id: toObjectId(req.params.id) });
  res.json({ ok: true });
});

// POST /items/:id/confirm - Mark as confirmed
router.post('/:id/confirm', async (req, res) => {
  // For now, just return success - can add 'confirmed' field later if needed
  res.json({ ok: true, message: 'Item confirmed' });
});

module.exports = router;
