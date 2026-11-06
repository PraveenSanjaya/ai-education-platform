import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { User } from '../models/User.js';

/** Create the admin account from ADMIN_EMAIL / ADMIN_PASSWORD if it does not exist. */
export async function seedAdmin() {
  const email = config.adminEmail;
  const password = config.adminPassword;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.log(`Admin ${email} already exists`);
    return;
  }
  await User.create({
    name: 'Administrator',
    email,
    passwordHash: await bcrypt.hash(password, 10),
    role: 'admin',
    startLevel: 'Intermediate',
  });
  console.log(`Admin ${email} created`);
}
