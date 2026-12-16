import crypto from 'node:crypto';
import { getDb, nowVnString, saveDb } from './db.js';

export const ROLE_META = {
  admin: {
    label: 'Giám đốc / Admin',
    permissions: [
      'view_all', 'manage_settings', 'manage_users', 'manage_policy',
      'sync_sheets', 'approve_advisor', 'human_takeover', 'update_crm', 'run_agents',
    ],
  },
  advisor: {
    label: 'Cố vấn duyệt & Thẩm định',
    permissions: [
      'view_all', 'sync_sheets', 'approve_advisor', 'human_takeover', 'update_crm', 'run_agents',
    ],
  },
  sale: {
    label: 'Sale hiện trường',
    permissions: [
      'view_sale', 'run_agents',
    ],
  },
};

const COOKIE_NAME = 'cavet_ops_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 ngày

export function hashPassword(plain, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plain, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(plain), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function getSessionSecret() {
  const db = getDb();
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (!db.settings.sessionSecret) {
    db.settings.sessionSecret = crypto.randomBytes(32).toString('hex');
    saveDb();
  }
  return db.settings.sessionSecret;
}

export function createSessionToken(user) {
  const payload = {
    uid: user.id,
    username: user.username,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    const db = getDb();
    const user = (db.users || []).find((u) => u.id === payload.uid && u.active !== false);
    if (!user) return null;
    return sanitizeUser(user);
  } catch {
    return null;
  }
}

export function sanitizeUser(user) {
  const meta = ROLE_META[user.role] || ROLE_META.sale;
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    roleLabel: meta.label,
    branch: user.branch || 'Toàn quốc',
    active: user.active !== false,
    permissions: meta.permissions,
    lastLoginAt: user.lastLoginAt || '',
  };
}

export function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

export function setSessionCookie(res, token) {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const isProdHttps = process.env.COOKIE_SECURE === 'true';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isProdHttps ? '; Secure' : ''}`
  );
}

export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

export function attachAuth(req, _res, next) {
  const cookies = parseCookies(req.headers.cookie || '');
  const bearer = (req.headers.authorization || '').startsWith('Bearer ')
    ? req.headers.authorization.slice(7).trim()
    : '';
  const token = cookies[COOKIE_NAME] || bearer;
  req.user = verifySessionToken(token);
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để truy cập hệ thống vận hành.' });
  }
  next();
}

export function requirePermission(perm) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Vui lòng đăng nhập.' });
    }
    if (!req.user.permissions.includes(perm)) {
      return res.status(403).json({
        error: `Tài khoản "${req.user.roleLabel}" không có quyền thực hiện thao tác này (${perm}).`,
      });
    }
    next();
  };
}

export function createDefaultUsers() {
  return [
    {
      id: 'USR-01',
      username: 'admin',
      passwordHash: hashPassword('Cavet@2026'),
      fullName: 'Lương Minh Hiếu',
      role: 'admin',
      branch: 'Trụ sở chính (Toàn quốc)',
      active: true,
      lastLoginAt: nowVnString(),
    },
    {
      id: 'USR-02',
      username: 'covan',
      passwordHash: hashPassword('Covan@2026'),
      fullName: 'Trần Minh Khoa',
      role: 'advisor',
      branch: 'PGD Tân Bình, TP.HCM',
      active: true,
      lastLoginAt: '',
    },
    {
      id: 'USR-03',
      username: 'sale',
      passwordHash: hashPassword('Sale@2026'),
      fullName: 'Nguyễn Thị Hạnh',
      role: 'sale',
      branch: 'PGD Cầu Giấy, Hà Nội',
      active: true,
      lastLoginAt: '',
    },
  ];
}
