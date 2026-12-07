// backend/scripts/createAdmin.js
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

async function createAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = (process.env.ADMIN_NAME || 'Hospital Administrator').trim();
  const phone = (process.env.ADMIN_PHONE || '9000000000').trim();

  if (!email || !password) {
    console.error('FATAL: ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required.');
    process.exit(1);
  }

  // Enforce strong password requirements for production bootstrap (D-04)
  if (
    password.length < 12 ||
    password === 'Password123' ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    console.error(
      'FATAL: ADMIN_PASSWORD is too weak. Must be at least 12 characters with upper, lower, and numeric characters.'
    );
    process.exit(1);
  }

  await mongoose.connect(env.MONGO_URI);

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    console.log(`[Bootstrap] An admin account already exists (${existingAdmin.email}). Skipping creation.`);
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await User.hashPassword(password);
  const admin = await User.create({
    name,
    email,
    phone,
    passwordHash,
    role: 'admin',
    status: 'active',
    isWalkIn: false
  });

  console.log(`[Bootstrap] Initial admin created: ${admin.email} (id: ${admin.id})`);
  await mongoose.disconnect();
}

createAdmin().catch(async (err) => {
  console.error('[Bootstrap Error]', err.message);
  try {
    await mongoose.disconnect();
  } catch {
    // Ignore
  }
  process.exit(1);
});
