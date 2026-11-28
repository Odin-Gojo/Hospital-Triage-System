// backend/config/env.js
import dotenv from 'dotenv';
dotenv.config();

const requiredEnvVars = ['JWT_SECRET'];

for (const varName of requiredEnvVars) {
  if (!process.env[varName]) {
    console.error(`FATAL: Missing required environment variable: ${varName}`);
    process.exit(1);
  }
}

export const env = {
  PORT: parseInt(process.env.PORT, 10) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_hospital',
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '2h',
  CORS_ORIGIN: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim()),
  APPROACHING_TURN_THRESHOLD: parseInt(process.env.APPROACHING_TURN_THRESHOLD, 10) || 2,
  HOSPITAL_TZ: process.env.HOSPITAL_TZ || 'Asia/Kolkata',
  NO_SHOW_GRACE_MINUTES: parseInt(process.env.NO_SHOW_GRACE_MINUTES, 10) || 10
};
