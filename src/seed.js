import crypto from 'node:crypto';
import { hashPassword } from './auth.js';

function ensureUser(store, { name, email, password }, role) {
  const normalized = String(email).toLowerCase();
  const existing = store.state.users.find((u) => u.email === normalized);
  if (existing) return false;
  store.state.users.push({
    id: `usr_${crypto.randomBytes(6).toString('hex')}`,
    name,
    email: normalized,
    passwordHash: hashPassword(password),
    role,
    createdAt: new Date().toISOString(),
  });
  return true;
}

export function seed(store, config) {
  let created = 0;
  if (ensureUser(store, config.seed.organizerA, 'organizer')) created += 1;
  if (ensureUser(store, config.seed.organizerB, 'organizer')) created += 1;
  if (ensureUser(store, config.seed.participant, 'participant')) created += 1;
  if (created > 0) store.save();
  return created;
}
