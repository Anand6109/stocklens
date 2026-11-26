import { MongoClient } from 'mongodb';
import { MONGO_URI } from '../config/env.js';

let db = null;
const mongoClient = new MongoClient(MONGO_URI);

export async function connectDb() {
  try {
    await mongoClient.connect();
    db = mongoClient.db();
    console.log('MongoDB connected');
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    return db;
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    return null;
  }
}

export function getDb() {
  return db;
}
