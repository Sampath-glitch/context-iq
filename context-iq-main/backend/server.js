// backend/server.js
require('dotenv').config();
const express = require('express');
const app = express();
const cors = require('cors');
const { init } = require('./db');
const fs = require('fs');

// ensure uploads folder
if (!fs.existsSync('./uploads')) fs.mkdirSync('./uploads');

// Initialize MongoDB connection
init().catch(err => {
  console.error('Failed to connect to MongoDB:', err);
  process.exit(1);
});
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/auth', require('./routes/auth'));
app.use('/ingest', require('./routes/ingest'));
app.use('/conversations', require('./routes/conv'));
app.use('/query', require('./routes/query'));
app.use('/items', require('./routes/items'));
app.use('/analyze', require('./routes/analyze'));


try {
  const gmailRouter = require('./routes/gmail');
  app.use('/auth/gmail', gmailRouter);
  console.log('Gmail routes mounted at /auth/gmail');
} catch (err) {
  console.error('Failed to load Gmail routes:', err);
}

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log('Server listening on', PORT));
