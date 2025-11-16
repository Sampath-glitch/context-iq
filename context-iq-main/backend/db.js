// backend/db.js
const { MongoClient, ObjectId } = require('mongodb');

const url = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const dbName = process.env.MONGODB_NAME || 'contextiq';

let client;
let database;

async function init() {
  try {
    client = new MongoClient(url);
    await client.connect();
    database = client.db(dbName);
    console.log('Connected to MongoDB:', dbName);

    // Create indexes for better performance
    await database.collection('users').createIndex({ phone: 1 }, { unique: true });
    await database.collection('conversations').createIndex({ title: 1 });
    await database.collection('messages').createIndex({ conv_id: 1 });
    await database.collection('items').createIndex({ conv_id: 1 });
    
    return database;
  } catch (err) {
    console.error('MongoDB connection error:', err);
    throw err;
  }
}

function getDb() {
  if (!database) {
    throw new Error('Database not initialized. Call init() first.');
  }
  return database;
}

function toObjectId(id) {
  try {
    return new ObjectId(id);
  } catch {
    return id;
  }
}

module.exports = { init, getDb, ObjectId, toObjectId };
