// backend/config/db.js
import mongoose from 'mongoose';
import { env } from './env.js';

// Disable Mongoose command buffering so operations fail immediately instead of hanging 10s if not connected
mongoose.set('bufferCommands', false);

export async function connectDB() {
  try {
    await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000
    });
    console.log('[Database] MongoDB connected successfully');
    return true;
  } catch (err) {
    console.error(`[Database Error] Could not connect to MongoDB: ${err.message}`);
    process.exit(1);
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}
