import crypto from 'node:crypto';

const SCRYPT_KEYLEN = 64;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const salt = Buffer.from(parts[1], 'hex');
  const expected = Buffer.from(parts[2], 'hex');
  let actual;
  try {
    actual = crypto.scryptSync(String(password), salt, expected.length);
  } catch {
    return false;
  }
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function signature(payload, secret) {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

export function signSession(userId, secret) {
  const payload = Buffer.from(JSON.stringify({ uid: userId }), 'utf8').toString('base64url');
  return `${payload}.${signature(payload, secret)}`;
}

export function readSession(value, secret) {
  if (typeof value !== 'string' || !value.includes('.')) return null;
  const [payload, sig] = value.split('.');
  if (!payload || !sig) return null;
  const expected = signature(payload, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed && typeof parsed.uid === 'string' ? parsed.uid : null;
  } catch {
    return null;
  }
}

export function currentUser(req, store, config) {
  const cookies = req.cookies || {};
  const uid = readSession(cookies.catraca_session, config.sessionSecret);
  if (!uid) return null;
  return store.state.users.find((u) => u.id === uid) || null;
}

export function hasRole(user, role) {
  return Boolean(user) && user.role === role;
}

export function requireRole(user, role) {
  return hasRole(user, role) ? null : 'forbidden';
}

export function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}
