// backend/routes/gmail.js
console.log('Loading Gmail routes module...');
const express = require('express');
const router = express.Router();
const { google } = require('googleapis');
const { getDb } = require('../db');
console.log('Gmail routes module loaded, creating OAuth client...');

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_CALLBACK_URL
);

// Generate auth URL for OAuth flow
router.get('/auth', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: 'userId required' });

  try {
    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/gmail.readonly'],
      state: userId // Pass userId through OAuth flow
    });

    res.json({ authUrl });
  } catch (err) {
    console.error('Error generating auth URL:', err);
    res.status(500).json({ error: err.message });
  }
});

// OAuth callback - exchange code for tokens
router.get('/callback', async (req, res) => {
  const { code, state: userId } = req.query;
  
  if (!code) {
    return res.status(400).send('Authorization code missing');
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    
    // Store tokens in database
    const db = getDb();
    await db.collection('users').updateOne(
      { _id: require('../db').toObjectId(userId) },
      { 
        $set: { 
          gmail_token: tokens.access_token,
          gmail_refresh_token: tokens.refresh_token,
          gmail_connected: true
        } 
      }
    );

    // Redirect back to frontend
    res.send(`
      <html>
        <body>
          <h2>Gmail connected successfully!</h2>
          <p>You can close this window and return to the app.</p>
          <script>
            window.opener.postMessage({ type: 'GMAIL_CONNECTED' }, '*');
            setTimeout(() => window.close(), 2000);
          </script>
        </body>
      </html>
    `);
  } catch (err) {
    console.error('Error exchanging code for tokens:', err);
    res.status(500).send('Authentication failed');
  }
});

// Fetch emails from Gmail
router.post('/fetch', async (req, res) => {
  const { userId, maxResults = 10 } = req.body;
  
  if (!userId) return res.status(400).send('userId required');

  try {
    const db = getDb();
    const user = await db.collection('users').findOne({ 
      _id: require('../db').toObjectId(userId) 
    });

    if (!user || !user.gmail_token) {
      return res.status(400).json({ error: 'Gmail not connected' });
    }

    // Set credentials
    oauth2Client.setCredentials({
      access_token: user.gmail_token,
      refresh_token: user.gmail_refresh_token
    });

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

    // Get recent messages
    const response = await gmail.users.messages.list({
      userId: 'me',
      maxResults,
      q: 'in:inbox' // Only inbox messages
    });

    const messages = response.data.messages || [];
    let processedCount = 0;

    for (const msg of messages) {
      const fullMsg = await gmail.users.messages.get({
        userId: 'me',
        id: msg.id,
        format: 'full'
      });

      const headers = fullMsg.data.payload.headers;
      const subject = headers.find(h => h.name === 'Subject')?.value || 'No Subject';
      const from = headers.find(h => h.name === 'From')?.value || 'Unknown';
      const date = headers.find(h => h.name === 'Date')?.value || new Date().toISOString();

      // Extract body
      let body = '';
      if (fullMsg.data.payload.body.data) {
        body = Buffer.from(fullMsg.data.payload.body.data, 'base64').toString();
      } else if (fullMsg.data.payload.parts) {
        const textPart = fullMsg.data.payload.parts.find(p => p.mimeType === 'text/plain');
        if (textPart && textPart.body.data) {
          body = Buffer.from(textPart.body.data, 'base64').toString();
        }
      }

      // Create or find conversation
      let conv = await db.collection('conversations').findOne({ title: subject });
      if (!conv) {
        const result = await db.collection('conversations').insertOne({
          title: subject,
          source: 'gmail',
          meta: { threadId: fullMsg.data.threadId }
        });
        conv = { _id: result.insertedId, title: subject };
      }

      const convId = conv._id.toString();

      // Check if message already exists
      const existingMsg = await db.collection('messages').findOne({
        conv_id: convId,
        'meta.gmailId': msg.id
      });

      if (!existingMsg) {
        await db.collection('messages').insertOne({
          conv_id: convId,
          sender: from,
          text: body.substring(0, 1000), // Limit to 1000 chars
          ts: new Date(date).toISOString(),
          source: 'gmail',
          meta: { gmailId: msg.id, threadId: fullMsg.data.threadId }
        });

        // Extract items from body (tasks, decisions)
        const { extractFromText } = require('../extractors');
        const items = extractFromText(body);
        
        if (items.length > 0) {
          await db.collection('items').insertMany(
            items.map(it => ({
              conv_id: convId,
              type: it.type,
              text: it.text,
              owner: it.owner || null,
              due: it.due || null,
              source_msg_id: msg.id,
              ts: new Date().toISOString()
            }))
          );
        }

        processedCount++;
      }
    }

    res.json({ 
      ok: true, 
      processed: processedCount, 
      total: messages.length 
    });
  } catch (err) {
    console.error('Error fetching Gmail:', err);
    res.status(500).json({ error: err.message });
  }
});

// Check Gmail connection status
router.get('/status/:userId', async (req, res) => {
  const { userId } = req.params;
  
  try {
    const db = getDb();
    const user = await db.collection('users').findOne({ 
      _id: require('../db').toObjectId(userId) 
    });

    res.json({ 
      connected: !!user?.gmail_connected,
      email: user?.gmail_email || null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
