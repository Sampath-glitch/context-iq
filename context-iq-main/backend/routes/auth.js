// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const { getDb } = require('../db');

// POST /auth/login { phone, password }
router.post('/login', async (req, res) => {
  const { phone, password } = req.body;
  if (!phone) return res.status(400).send('need phone');

  const db = getDb();
  let user = await db.collection('users').findOne({ phone });
  
  if (!user) {
    const result = await db.collection('users').insertOne({
      phone,
      password: password || 'demo',
      name: 'Demo User'
    });
    user = { _id: result.insertedId, phone, name: 'Demo User' };
  }
  
  res.json({ ok: true, user: { id: user._id.toString(), phone: user.phone, name: user.name } });
});

module.exports = router;
