/**
 * Creates the first manager account from environment variables.
 * Usage: npm run seed:manager   (set MANAGER_NAME, MANAGER_EMAIL, MANAGER_PASSWORD first)
 */
require('../config/env');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

(async () => {
  const { MANAGER_NAME, MANAGER_EMAIL, MANAGER_PASSWORD } = process.env;
  if (!MANAGER_EMAIL || !MANAGER_PASSWORD || MANAGER_PASSWORD.length < 8) {
    console.error('Set MANAGER_EMAIL and a MANAGER_PASSWORD of at least 8 characters.');
    process.exit(1);
  }
  await connectDB();
  const existing = await User.findOne({ email: MANAGER_EMAIL.toLowerCase() });
  if (existing) {
    console.log(`A user with ${MANAGER_EMAIL} already exists. Nothing to do.`);
  } else {
    await User.create({ name: MANAGER_NAME || 'Manager', email: MANAGER_EMAIL, password: MANAGER_PASSWORD, role: 'manager' });
    console.log(`Manager created: ${MANAGER_EMAIL}`);
  }
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
