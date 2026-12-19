import { getAuth } from 'firebase-admin/auth';
import { flushDb, getAdminApp, getDb, getPrimaryAdminEmail, nowVnString } from './db.js';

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

export function sanitizeUser(user) {
  const meta = ROLE_META[user.role] || ROLE_META.sale;
  return {
    id: user.id || user.email,
    uid: user.uid || '',
    email: user.email || '',
    fullName: user.fullName || user.email || 'Nhân sự',
    role: user.role,
    roleLabel: meta.label,
    branch: user.branch || 'Toàn quốc',
    active: user.active !== false,
    permissions: meta.permissions,
    lastLoginAt: user.lastLoginAt || '',
  };
}

export async function resolveAuthorizedUser(decodedToken) {
  if (decodedToken?.email_verified !== true) {
    return { authorized: false, reason: 'Tài khoản Google chưa xác minh email.' };
  }
  const email = String(decodedToken?.email || '').trim().toLowerCase();
  if (!email) return { authorized: false, reason: 'Tài khoản Google không có email hợp lệ.' };

  const db = getDb();
  let record = (db.users || []).find((u) => String(u.email || '').toLowerCase() === email);
  const primaryAdmin = getPrimaryAdminEmail();

  if (!record && email === primaryAdmin) {
    record = {
      id: email,
      uid: decodedToken.uid,
      email,
      fullName: decodedToken.name || 'Quản trị viên hệ thống',
      role: 'admin',
      branch: 'Trụ sở chính (Toàn quốc)',
      active: true,
      createdAt: nowVnString(),
      lastLoginAt: nowVnString(),
    };
    db.users.unshift(record);
    await flushDb();
  }

  if (!record) {
    return {
      authorized: false,
      reason: `Tài khoản ${email} chưa được Giám đốc cấp quyền truy cập hệ thống.`,
    };
  }

  if (record.active === false) {
    return {
      authorized: false,
      reason: `Tài khoản ${email} đã bị tạm khóa.`,
    };
  }

  let dirty = false;
  if (!record.uid && decodedToken.uid) {
    record.uid = decodedToken.uid;
    dirty = true;
  }
  if (decodedToken.name && (!record.fullName || record.fullName === 'Quản trị viên hệ thống')) {
    record.fullName = decodedToken.name;
    dirty = true;
  }
  const nowStr = nowVnString();
  if (!record.lastLoginAt || record.lastLoginAt.slice(0, 15) !== nowStr.slice(0, 15)) {
    record.lastLoginAt = nowStr;
    dirty = true;
  }
  if (dirty) {
    await flushDb();
  }

  return { authorized: true, user: sanitizeUser(record) };
}

export async function attachAuth(req, _res, next) {
  req.user = null;
  req.authError = null;
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return next();

  const idToken = authHeader.slice(7).trim();
  if (!idToken) return next();

  try {
    const decoded = await getAuth(getAdminApp()).verifyIdToken(idToken);
    const resolved = await resolveAuthorizedUser(decoded);
    if (resolved.authorized) {
      req.user = resolved.user;
    } else {
      req.authError = resolved.reason;
    }
  } catch (err) {
    console.warn('[Auth] verifyIdToken failed:', err?.code || err?.message || 'unknown');
    req.authError = 'Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn.';
  }
  return next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    const isForbidden =
      req.authError &&
      (req.authError.includes('chưa được') ||
        req.authError.includes('tạm khóa') ||
        req.authError.includes('chưa xác minh'));
    return res.status(isForbidden ? 403 : 401).json({
      error: req.authError || 'Vui lòng đăng nhập bằng Google để truy cập hệ thống.',
    });
  }
  return next();
}

export function requirePermission(perm) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Vui lòng đăng nhập bằng Google.' });
    }
    if (!req.user.permissions.includes(perm)) {
      return res.status(403).json({
        error: `Tài khoản "${req.user.roleLabel}" không có quyền thực hiện thao tác này (${perm}).`,
      });
    }
    return next();
  };
}
