import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  agent1AnalyzeSignalPosts,
  agent2CloserReply,
  agent3DraftOrReviseProposal,
  agent4OcrCavetImage,
  agent4ParseZaloIntake,
  agent5GenerateCareMessage,
  agent6CommunityAndIntel,
} from './aiEngine.js';
import {
  attachAuth,
  requireAuth,
  requirePermission,
  sanitizeUser,
} from './auth.js';
import {
  sendFacebookMessengerText,
  sendTelegramGroupMessage,
  sendZaloOaMessage,
  sendZaloZnsTemplate,
  setTelegramWebhook,
} from './connectors.js';
import {
  addWebhookLog,
  flushDb,
  getDb,
  getDbStats,
  initDb,
  loadFirebaseConfig,
  nextDocId,
  nowVnString,
  resetDb,
  timeVnShort,
} from './db.js';
import { detectEscalationTrigger, estimateLoanOffer, formatShortVnd, formatVnd } from './policy.js';
import { pushPublicLeadToSheetsBridge, syncAllToGoogleSheets } from './sheetsSync.js';
import { createWebhookRouter } from './webhooks.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '128kb' }));
app.use(attachAuth);
app.use(express.static(PUBLIC_DIR));
app.get('/favicon.ico', (_req, res) => res.status(204).end());
app.get('/dinh-gia', (_req, res) => res.sendFile(path.join(PUBLIC_DIR, 'dinh-gia.html')));

const largeJsonParser = express.json({ limit: '12mb' });

// Rate limiter nhẹ cho các endpoint công khai (lead capture, chat widget)
const rateBuckets = new Map();
function simpleRateLimit(maxPerMin = 20) {
  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const bucket = (rateBuckets.get(key) || []).filter((ts) => now - ts < 60_000);
    if (bucket.length >= maxPerMin) {
      return res.status(429).json({ error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.' });
    }
    bucket.push(now);
    rateBuckets.set(key, bucket);
    if (rateBuckets.size > 500) {
      for (const [k, list] of rateBuckets.entries()) {
        if (!list.some((ts) => now - ts < 60_000)) rateBuckets.delete(k);
      }
    }
    return next();
  };
}

function maskSecret(val = '') {
  const s = String(val || '').trim();
  if (!s) return '';
  if (s.length <= 6) return '••••••';
  return '••••••••••••' + s.slice(-4);
}

function safeEqual(a = '', b = '') {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (!bufA.length || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isSafeHttpsUrl(raw = '') {
  try {
    const u = new URL(String(raw).trim());
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    if (
      h === 'localhost' ||
      h === '127.0.0.1' ||
      h === '0.0.0.0' ||
      h === '::1' ||
      h.endsWith('.local') ||
      h.startsWith('10.') ||
      h.startsWith('192.168.') ||
      h.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function sanitizeChatSession(s) {
  if (!s) return s;
  const { publicSessionToken, ...rest } = s;
  return rest;
}

function buildPublicState(currentUser = null) {
  const db = getDb();
  const isAdmin = Boolean(currentUser?.permissions?.includes('manage_settings'));
  const canViewAll = Boolean(currentUser?.permissions?.includes('view_all'));
  const hasGeminiKey = Boolean((db.settings.geminiApiKey || '').trim());
  const hasFbToken = Boolean((db.settings.fbPageAccessToken || '').trim());
  const hasZaloToken = Boolean((db.settings.zaloOaAccessToken || '').trim());
  const hasTelegramToken = Boolean((db.settings.telegramBotToken || '').trim());
  const hasServiceAccount = Boolean((db.settings.googleServiceAccountJson || '').trim());
  const hasSheetsBridge = Boolean((db.settings.sheetsScriptUrl || '').trim());
  const hasSocialFeed = Boolean((db.settings.socialFeedUrl || '').trim());
  const hasApifyToken = Boolean((db.settings.apifyApiToken || '').trim());

  const sanitizedSettings = {
    brandName: db.settings.brandName,
    hotline: db.settings.hotline,
    zaloPhone: db.settings.zaloPhone,
    workingHours: db.settings.workingHours,
    motoMin: db.settings.motoMin,
    motoMax: db.settings.motoMax,
    carMin: db.settings.carMin,
    carMax: db.settings.carMax,
    maxLtvPercent: db.settings.maxLtvPercent,
    monthlyRatePercent: db.settings.monthlyRatePercent,
    monthlyFeePercent: db.settings.monthlyFeePercent,
    provinces: db.settings.provinces,
    geminiModel: db.settings.geminiModel,
    geminiFastModel: db.settings.geminiFastModel,
    googleSheetId: db.settings.googleSheetId,
    sheetsScriptUrl: isAdmin ? db.settings.sheetsScriptUrl : '',
    telegramChatId: isAdmin ? db.settings.telegramChatId : '',
    autoSyncSheets: db.settings.autoSyncSheets,
    fbVerifyToken: isAdmin ? db.settings.fbVerifyToken : '',
    nightlyScanWindow: db.settings.nightlyScanWindow,
    lastSheetSyncAt: db.settings.lastSheetSyncAt,
    geminiApiKey: isAdmin ? maskSecret(db.settings.geminiApiKey) : '',
    fbPageAccessToken: isAdmin ? maskSecret(db.settings.fbPageAccessToken) : '',
    zaloOaAccessToken: isAdmin ? maskSecret(db.settings.zaloOaAccessToken) : '',
    telegramBotToken: isAdmin ? maskSecret(db.settings.telegramBotToken) : '',
    telegramWebhookSecret: isAdmin ? maskSecret(db.settings.telegramWebhookSecret) : '',
    zaloGroupSecret: isAdmin ? maskSecret(db.settings.zaloGroupSecret) : '',
    n8nApiKey: isAdmin ? maskSecret(db.settings.n8nApiKey) : '',
    googleServiceAccountJson: isAdmin && hasServiceAccount ? 'Đã cấu hình Service Account JSON' : '',
    socialFeedUrl: isAdmin && hasSocialFeed ? maskSecret(db.settings.socialFeedUrl) : '',
    apifyApiToken: isAdmin && hasApifyToken ? maskSecret(db.settings.apifyApiToken) : '',
    zaloZnsTemplateD1: isAdmin ? db.settings.zaloZnsTemplateD1 || '' : '',
    zaloZnsTemplateT3: isAdmin ? db.settings.zaloZnsTemplateT3 || '' : '',
    hasGeminiKey,
    hasFbToken,
    hasZaloToken,
    hasTelegramToken,
    hasTelegramChatId: Boolean((db.settings.telegramChatId || '').trim()),
    hasServiceAccount,
    hasSheetsBridge,
    hasSocialFeed,
    hasApifyToken,
    aiModeLabel: hasGeminiKey
      ? `AI Live (${db.settings.geminiModel || 'gemini-4-hydrogen'})`
      : 'Chưa gắn API Key AI',
  };

  const totalDisbursedValue = db.dossiers
    .filter((d) => d.status === 'Đã giải ngân')
    .reduce((sum, d) => sum + (Number(d.loanAmount) || 0), 0);

  const totalPipelineValue = db.dossiers
    .filter((d) => d.status !== 'Từ chối')
    .reduce((sum, d) => sum + (Number(d.loanAmount) || 0), 0);

  const kpis = {
    activeGroups: db.groups.filter((g) => g.active).length,
    totalGroups: db.groups.length,
    morningSignalLeads: db.signalLeads.length,
    hotSignalLeads: db.signalLeads.filter((l) => l.signalScore >= 85).length,
    bookedAppointments: db.chatSessions.filter((s) => s.status === 'Đã chốt lịch hẹn').length,
    pendingEscalations: db.chatSessions.filter((s) => s.escalated && s.status === 'Chờ người thật gọi').length,
    pendingApprovals: db.approvals.filter((a) => a.status === 'Chờ cố vấn duyệt').length,
    approvedSent: db.approvals.filter((a) => a.status === 'Đã duyệt & Đã gửi').length,
    totalDossiers: db.dossiers.length,
    disbursedCount: db.dossiers.filter((d) => d.status === 'Đã giải ngân').length,
    totalDisbursedValue,
    totalPipelineValue,
    pendingCareTasks: db.careTasks.filter((c) => c.status === 'Chờ gửi hôm nay' || c.status === 'Lên lịch tự động').length,
    communityPartnersCount: db.communityPartners.length,
    totalCommunityReferrals: db.communityPartners.reduce((s, p) => s + (Number(p.referralsCount) || 0), 0),
    urgentCompetitorIntel: db.competitorIntel.filter((i) => i.status === 'Cần phản ứng ngay').length,
  };

  return {
    currentUser,
    dbStats: getDbStats(),
    settings: sanitizedSettings,
    kpis,
    users: isAdmin ? (db.users || []).map(sanitizeUser) : [],
    branches: db.branches || [],
    vehicleCatalog: db.vehicleCatalog || [],
    groups: db.groups,
    signalLeads: db.signalLeads,
    chatSessions: db.chatSessions.map(sanitizeChatSession),
    approvals: db.approvals,
    dossiers: canViewAll ? db.dossiers : db.dossiers.filter((d) => d.advisorName === currentUser?.fullName || d.advisorName === 'Tự động Web'),
    zaloGroupFeed: db.zaloGroupFeed,
    careTasks: canViewAll ? db.careTasks : [],
    communityPartners: db.communityPartners,
    competitorIntel: db.competitorIntel,
    webhookLogs: isAdmin ? db.webhookLogs : [],
  };
}

// Middleware bảo vệ API n8n / Cron bằng header x-n8n-key hoặc quyền quản trị
function requireN8nKey(req, res, next) {
  const db = getDb();
  const key = String(req.headers['x-n8n-key'] || '');
  if (
    req.user?.permissions?.includes('manage_settings') ||
    (key && db.settings.n8nApiKey && safeEqual(key, db.settings.n8nApiKey))
  ) {
    return next();
  }
  return res.status(403).json({ error: 'Thiếu hoặc sai khóa x-n8n-key' });
}

// ============================================================
// PUBLIC HEALTH, CONFIG & CUSTOMER LEAD CAPTURE
// ============================================================
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'CavetAI Ops Live', db: getDbStats(), time: nowVnString() });
});

app.get('/api/public/firebase-config', (_req, res) => {
  const cfg = loadFirebaseConfig();
  res.json({
    apiKey: cfg.apiKey,
    authDomain: cfg.authDomain,
    projectId: cfg.projectId,
    storageBucket: cfg.storageBucket,
    messagingSenderId: cfg.messagingSenderId,
    appId: cfg.appId,
  });
});

app.get('/api/public/config', (_req, res) => {
  const db = getDb();
  res.json({
    brandName: db.settings.brandName,
    hotline: db.settings.hotline,
    zaloPhone: db.settings.zaloPhone || '0909886868',
    workingHours: db.settings.workingHours,
    motoMin: db.settings.motoMin,
    motoMax: db.settings.motoMax,
    carMin: db.settings.carMin,
    carMax: db.settings.carMax,
    maxLtvPercent: db.settings.maxLtvPercent,
    monthlyRatePercent: db.settings.monthlyRatePercent,
    monthlyFeePercent: db.settings.monthlyFeePercent,
    branches: db.branches.filter((b) => b.active !== false).map((b) => `${b.name} — ${b.address}`),
    vehicleCatalog: db.vehicleCatalog,
  });
});

app.post('/api/public/leads', simpleRateLimit(15), async (req, res) => {
  try {
    const db = getDb();
    const raw = req.body || {};
    const customerName = String(raw.customerName || '').trim().slice(0, 120);
    const phone = String(raw.phone || '').replace(/[^\d+]/g, '').slice(0, 20);
    const vehicleModel = String(raw.vehicleModel || '').trim().slice(0, 150);
    const province = String(raw.province || 'TP.HCM').trim().slice(0, 80);
    const cavetStatus = String(raw.cavetStatus || 'Chính chủ, gốc đủ').trim().slice(0, 120);
    const rawAmt = Number(raw.requestedAmount);
    const requestedAmount = Number.isFinite(rawAmt) ? Math.min(db.settings.carMax || 2_000_000_000, Math.max(0, rawAmt)) : 0;
    const termMonths = Math.min(36, Math.max(3, Number(raw.termMonths) || 12));
    const appointmentTime = String(raw.appointmentTime || 'Gọi lại trong 3 phút').trim().slice(0, 120);
    const refCode = String(raw.refCode || '').trim().slice(0, 60);
    const source = String(raw.source || 'Trang Định Giá 15s').trim().slice(0, 120);
    const note = String(raw.note || '').trim().slice(0, 500);

    if (!customerName || phone.length < 9) {
      return res.status(400).json({ error: 'Vui lòng nhập đầy đủ họ tên và số điện thoại hợp lệ.' });
    }

    const escCheck = detectEscalationTrigger(`${cavetStatus} ${note} ${requestedAmount >= 500_000_000 ? '500 triệu' : ''}`);
    const escalated = Boolean(escCheck.shouldEscalate);
    const isCar = requestedAmount > 55_000_000 || raw.assetType === 'Ô tô' || raw.assetType === 'Cavet Ô tô';
    const grade = escalated ? 'B' : requestedAmount >= 100_000_000 ? 'A+' : 'A';
    const amountFormatted = formatVnd(requestedAmount);
    const leadId = nextDocId('chatSessions', 'WEB-', 101);

    const session = {
      id: leadId,
      channel: source + (refCode ? ` (CTV: ${refCode})` : ''),
      customerName,
      phone,
      vehicleModel: vehicleModel || (isCar ? 'Ô tô cá nhân' : 'Xe máy chính chủ'),
      requestedAmount,
      appointmentTime,
      branch: province,
      escalated,
      escalationUrgency: escalated ? escCheck.urgency || 'CAO' : '',
      escalationReason: escalated ? escCheck.reason || 'Hồ sơ cần cố vấn xác minh trực tiếp' : '',
      status: escalated ? 'Chờ người thật gọi' : 'Đã chốt lịch hẹn',
      updatedAt: nowVnString(),
      messages: [
        {
          role: 'customer',
          text: `Đăng ký từ ${source}: ${vehicleModel} · ${amountFormatted} (${termMonths} tháng) · ${cavetStatus}${note ? ' · ' + note : ''}`,
          time: timeVnShort(),
        },
      ],
    };
    db.chatSessions.unshift(session);

    const dossierId = nextDocId('dossiers', 'HS-2026-', 1);
    const dossier = {
      id: dossierId,
      createdAt: nowVnString(),
      zaloGroup: source,
      advisorName: refCode ? `CTV: ${refCode}` : 'Tự động Web',
      customerName,
      phone,
      province,
      assetType: isCar ? 'Ô tô' : 'Xe máy',
      vehicleModel: session.vehicleModel,
      licensePlate: 'Chờ chụp tại PGD',
      cavetStatus,
      loanAmount: requestedAmount,
      status: 'Mới tiếp nhận',
      aiNotes: `Lead Hạng ${grade} từ ${source}${refCode ? ` · Mã CTV: ${refCode}` : ''}${note ? ` · ${note}` : ''}`,
      rawZaloMessage: `Web Lead ${leadId} (${phone})`,
    };
    db.dossiers.unshift(dossier);

    const tgResult = await sendTelegramGroupMessage({
      chatId: db.settings.telegramChatId,
      botToken: db.settings.telegramBotToken,
      text:
        `NỔ ĐƠN MỚI — HẠNG ${grade}\n` +
        `Mã: ${leadId} / ${dossierId}\n` +
        `Khách: ${customerName} | SĐT: ${phone}\n` +
        `Xe: ${session.vehicleModel} (${cavetStatus})\n` +
        `Số tiền: ${amountFormatted} (${termMonths} tháng)\n` +
        `Khu vực: ${province} | Hẹn: ${appointmentTime}\n` +
        `Nguồn: ${source}${refCode ? ` · CTV: ${refCode}` : ''}`,
    });

    const sheetResult = await pushPublicLeadToSheetsBridge({
      id: leadId,
      customerName,
      phone,
      vehicleModel: session.vehicleModel,
      assetType: dossier.assetType,
      cavetStatus,
      requestedAmount,
      amountFormatted,
      termMonths,
      province,
      appointmentTime,
      refCode,
      source,
      grade,
      escalated,
      note,
    });

    addWebhookLog({
      channel: 'Trang Định Giá 15s (Live)',
      direction: escalated ? 'ESCALATION' : 'INBOUND',
      status: 'NEW LEAD',
      summary: `Nổ đơn ${leadId} -> ${dossierId}: ${customerName} (${phone}) · ${formatShortVnd(requestedAmount)}${tgResult.delivered ? ' · Tele ✓' : ''}${sheetResult.delivered ? ' · Sheets ✓' : ''}`,
    });
    await flushDb();

    return res.json({
      ok: true,
      id: leadId,
      dossierId,
      grade,
      telegramSent: tgResult.delivered,
      sheetsSynced: sheetResult.delivered,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ============================================================
// AUTH & STATE (Firebase Auth Google Sign-In)
// ============================================================
app.get('/api/auth/me', (req, res) => {
  res.json({
    authenticated: Boolean(req.user),
    user: req.user || null,
    error: req.authError || null,
  });
});

app.get('/api/state', requireAuth, (req, res) => {
  res.json(buildPublicState(req.user));
});

// ============================================================
// USER MANAGEMENT (Admin RBAC — Google Email Allowlist)
// ============================================================
app.post('/api/users', requirePermission('manage_users'), async (req, res) => {
  const db = getDb();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const fullName = String(req.body?.fullName || '').trim();
  const role = String(req.body?.role || 'sale');
  const branch = String(req.body?.branch || 'Toàn quốc').trim();

  if (!email || email.length > 200 || !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email) || email.includes('/') || !fullName || fullName.length > 150) {
    return res.status(400).json({ error: 'Cần nhập đầy đủ email Google hợp lệ và họ tên nhân sự.' });
  }
  if ((db.users || []).some((u) => String(u.email || '').toLowerCase() === email)) {
    return res.status(409).json({ error: 'Email này đã có trong danh sách phân quyền.' });
  }
  if (!['admin', 'advisor', 'sale'].includes(role)) {
    return res.status(400).json({ error: 'Vai trò không hợp lệ (admin | advisor | sale).' });
  }

  const newUser = {
    id: email,
    uid: '',
    email,
    fullName,
    role,
    branch: branch || 'Toàn quốc',
    active: true,
    createdAt: nowVnString(),
    lastLoginAt: '',
  };
  db.users.push(newUser);
  await flushDb();
  res.json({ ok: true, user: sanitizeUser(newUser), state: buildPublicState(req.user) });
});

app.patch('/api/users/:id', requirePermission('manage_users'), async (req, res) => {
  const db = getDb();
  const targetId = decodeURIComponent(req.params.id);
  const target = (db.users || []).find((u) => u.id === targetId || u.email === targetId);
  if (!target) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
  if (typeof req.body?.active === 'boolean') {
    if (target.email === req.user.email && !req.body.active) {
      return res.status(400).json({ error: 'Không thể tự khóa tài khoản đang đăng nhập.' });
    }
    target.active = req.body.active;
  }
  if (req.body?.role && ['admin', 'advisor', 'sale'].includes(req.body.role)) {
    target.role = req.body.role;
  }
  if (req.body?.branch) target.branch = String(req.body.branch).trim();
  if (req.body?.fullName) target.fullName = String(req.body.fullName).trim();
  await flushDb();
  res.json({ ok: true, user: sanitizeUser(target), state: buildPublicState(req.user) });
});

// ============================================================
// DYNAMIC POLICY: VEHICLE VALUATION CATALOG & BRANCHES
// ============================================================
app.post('/api/policy/vehicles', requirePermission('manage_policy'), async (req, res) => {
  const db = getDb();
  const { label = '', type = 'Ô tô', basePrice = 300_000_000, keywords = '' } = req.body || {};
  if (!label.trim()) return res.status(400).json({ error: 'Cần nhập tên dòng xe.' });
  const kwList = String(keywords || label)
    .split(',')
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  const entry = {
    id: nextDocId('vehicleCatalog', 'VEH-', 1),
    label: label.trim(),
    type: type === 'Xe máy' ? 'Xe máy' : 'Ô tô',
    basePrice: Number(basePrice) || 300_000_000,
    keywords: kwList,
  };
  db.vehicleCatalog.unshift(entry);
  await flushDb();
  res.json({ ok: true, entry, state: buildPublicState(req.user) });
});

app.patch('/api/policy/vehicles/:id', requirePermission('manage_policy'), async (req, res) => {
  const db = getDb();
  const item = (db.vehicleCatalog || []).find((v) => v.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Không tìm thấy dòng xe.' });
  if (req.body?.basePrice !== undefined) item.basePrice = Number(req.body.basePrice) || item.basePrice;
  if (req.body?.label) item.label = String(req.body.label).trim();
  await flushDb();
  res.json({ ok: true, item, state: buildPublicState(req.user) });
});

app.delete('/api/policy/vehicles/:id', requirePermission('manage_policy'), async (req, res) => {
  const db = getDb();
  db.vehicleCatalog = (db.vehicleCatalog || []).filter((v) => v.id !== req.params.id);
  await flushDb();
  res.json({ ok: true, state: buildPublicState(req.user) });
});

app.post('/api/policy/branches', requirePermission('manage_policy'), async (req, res) => {
  const db = getDb();
  const { name = '', province = '', address = '', manager = '', hotline = '' } = req.body || {};
  if (!name.trim() || !province.trim()) {
    return res.status(400).json({ error: 'Cần nhập tên phòng giao dịch và tỉnh/thành.' });
  }
  const branch = {
    id: nextDocId('branches', 'BR-', 1),
    name: name.trim(),
    province: province.trim(),
    address: address.trim(),
    manager: manager.trim(),
    hotline: hotline.trim(),
    active: true,
  };
  db.branches.push(branch);
  if (!db.settings.provinces.includes(branch.province)) {
    db.settings.provinces.push(branch.province);
  }
  await flushDb();
  res.json({ ok: true, branch, state: buildPublicState(req.user) });
});

app.delete('/api/policy/branches/:id', requirePermission('manage_policy'), async (req, res) => {
  const db = getDb();
  db.branches = (db.branches || []).filter((b) => b.id !== req.params.id);
  await flushDb();
  res.json({ ok: true, state: buildPublicState(req.user) });
});

// ============================================================
// AGENT 1: SIGNAL (chỉ phân tích bài thật từ Feed URL hoặc bài nhập trực tiếp)
// ============================================================
app.post('/api/agent1/scan', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const { customPostText = '', customGroupName = '', customAuthor = '', customProvince = '' } = req.body || {};

    let rawPosts = [];
    if (customPostText.trim()) {
      rawPosts = [{
        groupName: customGroupName.trim() || 'Hội Nhóm Ô Tô & Vay Tiêu Dùng',
        customerName: customAuthor.trim() || '',
        province: customProvince.trim() || '',
        postExcerpt: customPostText.trim(),
      }];
    } else if ((db.settings.socialFeedUrl || '').trim()) {
      if (!isSafeHttpsUrl(db.settings.socialFeedUrl)) {
        return res.status(400).json({ error: 'Social Listening Feed URL phải dùng giao thức HTTPS công khai hợp lệ.' });
      }
      const feedUrl = db.settings.socialFeedUrl.trim();
      const feedHeaders = { Accept: 'application/json' };
      try {
        if (new URL(feedUrl).hostname === 'api.apify.com' && (db.settings.apifyApiToken || '').trim()) {
          feedHeaders.Authorization = `Bearer ${db.settings.apifyApiToken.trim()}`;
        }
      } catch {}
      const feedRes = await fetch(feedUrl, { headers: feedHeaders });
      if (!feedRes.ok) {
        return res.status(502).json({ error: `Không tải được nguồn Apify/Feed (HTTP ${feedRes.status}). Kiểm tra URL & Apify API Token.` });
      }
      const data = await feedRes.json();
      const list = Array.isArray(data) ? data : Array.isArray(data.items) ? data.items : Array.isArray(data.posts) ? data.posts : [];
      rawPosts = list.slice(0, 60);
      if (!rawPosts.length) {
        return res.json({ ok: true, created: [], rawCount: 0, skippedNoise: 0, scannedGroupsCount: db.groups.filter((g) => g.active).length, engineMode: 'live-feed-empty', state: buildPublicState(req.user) });
      }
    } else {
      return res.status(400).json({
        error: 'Chưa gắn nguồn Social Listening Feed URL (Apify/n8n). Hãy dán trực tiếp bài đăng hội nhóm ở ô phân tích hoặc gắn Feed URL trong mục Cấu hình để quét tự động.',
      });
    }

    const existingKeys = new Set(db.signalLeads.flatMap((l) => [l.postUrl, l.postExcerpt].filter(Boolean)));
    const isFeedScan = !customPostText.trim();
    const dedupedPosts = isFeedScan
      ? rawPosts.filter((p) => {
          const keyUrl = p.postUrl || p.url || p.topLevelUrl || '';
          const keyText = (p.postExcerpt || p.text || p.message || '').trim();
          return (!keyUrl || !existingKeys.has(keyUrl)) && (!keyText || !existingKeys.has(keyText));
        })
      : rawPosts;
    const duplicateCount = rawPosts.length - dedupedPosts.length;
    const { leads, scannedGroupsCount, skippedNoise = 0, engineMode } = await agent1AnalyzeSignalPosts({
      rawPosts: dedupedPosts,
      groups: db.groups,
      settings: db.settings,
      strictIntentFilter: isFeedScan,
    });

    const baseSeq = Number(nextDocId('signalLeads', 'SIG-', 101).replace('SIG-', '')) || 101;
    const created = leads.map((lead, idx) => ({
      id: `SIG-${String(baseSeq + idx).padStart(3, '0')}`,
      scannedAt: nowVnString(),
      ...lead,
      status: 'Chờ duyệt gửi',
    }));

    db.signalLeads.unshift(...created);
    const scanStamp = nowVnString();
    db.groups.forEach((g) => {
      if (g.active && !customPostText.trim()) {
        g.lastScanAt = scanStamp;
      }
    });

    addWebhookLog({
      channel: 'Agent 1 Signal Scanner',
      direction: 'INBOUND',
      status: '200 OK',
      summary: `Phân tích ${rawPosts.length} bài đăng thật -> Phát hiện ${created.length} KHM tiềm năng (${engineMode})`,
    });
    await flushDb();

    res.json({ ok: true, created, rawCount: rawPosts.length, skippedNoise: skippedNoise + duplicateCount, scannedGroupsCount, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/agent1/groups/:id', requireAuth, async (req, res) => {
  const db = getDb();
  const group = db.groups.find((g) => g.id === req.params.id);
  if (!group) return res.status(404).json({ error: 'Không tìm thấy hội nhóm' });
  if (typeof req.body?.active === 'boolean') group.active = req.body.active;
  await flushDb();
  res.json({ ok: true, group });
});

app.patch('/api/agent1/leads/:id', requireAuth, async (req, res) => {
  const db = getDb();
  const lead = db.signalLeads.find((l) => l.id === req.params.id);
  if (!lead) return res.status(404).json({ error: 'Không tìm thấy KHM Signal' });
  if (typeof req.body?.status === 'string') lead.status = req.body.status;
  if (typeof req.body?.draftGreeting === 'string') lead.draftGreeting = req.body.draftGreeting;
  await flushDb();
  res.json({ ok: true, lead, state: buildPublicState(req.user) });
});

app.post('/api/agent1/leads/:id/to-advisor', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const lead = db.signalLeads.find((l) => l.id === req.params.id);
    if (!lead) return res.status(404).json({ error: 'Không tìm thấy KHM Signal' });

    const { offer, draftMessage, engineMode } = await agent3DraftOrReviseProposal({
      lead,
      termMonths: 12,
      settings: db.settings,
    });

    const approval = {
      id: nextDocId('approvals', 'APR-', 301),
      leadId: lead.id,
      customerName: lead.customerName,
      phone: lead.phone || 'Chờ khách gửi SĐT qua Messenger/Zalo',
      channel: 'Zalo / Messenger',
      assetSummary: `${offer.vehicleLabel} (Định giá ~${formatShortVnd(offer.marketValuation)})`,
      proposedAmount: offer.recommendedAmount,
      termMonths: offer.termMonths,
      estimatedMonthly: offer.estimatedMonthly,
      draftMessage,
      advisorName: '',
      approvedAt: '',
      revisionNote: '',
      status: 'Chờ cố vấn duyệt',
    };

    db.approvals.unshift(approval);
    lead.status = 'Đã chuyển Tư vấn';

    addWebhookLog({
      channel: 'Agent 1 -> Agent 3 Pipeline',
      direction: 'INTERNAL',
      status: '200 OK',
      summary: `${req.user.fullName} chuyển ${lead.id} (${lead.customerName}) sang hàng đợi Cố vấn duyệt ${approval.id}`,
    });
    await flushDb();

    res.json({ ok: true, approval, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// AGENT 2: GIÁM ĐỐC CHỐT ĐƠN AI (Public cho Website Widget 24/7 + Dashboard)
// ============================================================
app.post('/api/agent2/sessions', simpleRateLimit(20), async (req, res) => {
  const db = getDb();
  const { channel = 'Website Widget 24/7', customerName = 'Khách vãng lai mới', initialGreeting = true } = req.body || {};
  const publicSessionToken = crypto.randomBytes(24).toString('base64url');
  const session = {
    id: nextDocId('chatSessions', 'CHAT-', 201),
    publicSessionToken,
    channel: String(channel).slice(0, 80),
    customerName: String(customerName).slice(0, 120),
    phone: '',
    vehicleModel: '',
    requestedAmount: 0,
    appointmentTime: '',
    branch: '',
    escalated: false,
    escalationUrgency: '',
    escalationReason: '',
    status: 'Đang tư vấn AI',
    updatedAt: nowVnString(),
    messages: initialGreeting
      ? [{
          role: 'ai',
          text: `Xin chào anh/chị! Em là Giám đốc Chốt Đơn AI của ${db.settings.brandName}, trực tư vấn vay bằng cavet xe máy (3–50tr) & cavet ô tô (50tr–2 tỷ) 24/7 — chỉ giữ cavet, không giữ xe. Anh/chị đang đi dòng xe gì, đời nào và dự kiến xoay khoảng bao nhiêu ạ?`,
          time: timeVnShort(),
        }]
      : [],
  };
  db.chatSessions.unshift(session);
  await flushDb();
  res.json({ ok: true, session: sanitizeChatSession(session), sessionToken: publicSessionToken, state: req.user ? buildPublicState(req.user) : undefined });
});

app.post('/api/agent2/sessions/:id/message', simpleRateLimit(30), async (req, res) => {
  try {
    const db = getDb();
    const session = db.chatSessions.find((s) => s.id === req.params.id);
    if (!session) return res.status(404).json({ error: 'Không tìm thấy phiên hội thoại' });
    if (!req.user) {
      const providedToken = String(req.headers['x-session-token'] || '');
      if (session.id.startsWith('WEB-') || !session.publicSessionToken || !safeEqual(providedToken, session.publicSessionToken)) {
        return res.status(403).json({ error: 'Phiên trò chuyện không hợp lệ hoặc thiếu mã xác thực phiên.' });
      }
    }

    const text = String(req.body?.text || '').trim().slice(0, 2000);
    if (!text) return res.status(400).json({ error: 'Tin nhắn trống' });

    if (req.body?.customerName && session.customerName === 'Khách vãng lai mới') {
      session.customerName = String(req.body.customerName).slice(0, 120);
    }

    session.messages.push({ role: 'customer', text, time: timeVnShort() });
    const aiRes = await agent2CloserReply({ session, userMessage: text, settings: db.settings });
    session.messages.push({
      role: 'ai',
      text: aiRes.reply,
      time: timeVnShort(),
      isHandoff: aiRes.shouldEscalate,
      engineMode: aiRes.engineMode,
    });

    session.phone = aiRes.phone || session.phone;
    session.vehicleModel = aiRes.vehicleModel || session.vehicleModel;
    session.requestedAmount = aiRes.requestedAmount || session.requestedAmount;
    session.appointmentTime = aiRes.appointmentTime || session.appointmentTime;
    session.branch = aiRes.branch || session.branch;
    session.updatedAt = nowVnString();

    if (aiRes.shouldEscalate) {
      session.escalated = true;
      session.escalationUrgency = aiRes.escalationUrgency || 'CAO';
      session.escalationReason = aiRes.escalationReason;
      session.status = 'Chờ người thật gọi';
      addWebhookLog({
        channel: session.channel,
        direction: 'ESCALATION',
        status: 'HANDOFF',
        summary: `Câu khó từ ${session.customerName} (${session.id}) -> Chuyển người thật gọi lại: ${aiRes.escalationReason.slice(0, 75)}`,
      });
      await sendTelegramGroupMessage({
        chatId: db.settings.telegramChatId,
        botToken: db.settings.telegramBotToken,
        text: `CA KHÓ CẦN GỌI LẠI (${session.id})\nKhách: ${session.customerName} | SĐT: ${session.phone || 'chưa có'}\nXe: ${session.vehicleModel || 'chưa rõ'}\nLý do: ${aiRes.escalationReason}\nKhách nhắn: ${text}`,
      }).catch(() => {});
    } else if (aiRes.bookingConfirmed) {
      session.status = 'Đã chốt lịch hẹn';
      addWebhookLog({
        channel: session.channel,
        direction: 'INBOUND',
        status: 'BOOKED',
        summary: `Chốt lịch ${session.appointmentTime} — ${session.customerName} (${session.phone})`,
      });
      await sendTelegramGroupMessage({
        chatId: db.settings.telegramChatId,
        botToken: db.settings.telegramBotToken,
        text: `CHỐT LỊCH HẸN MỚI (${session.id})\nKhách: ${session.customerName} | SĐT: ${session.phone}\nXe: ${session.vehicleModel} | Hẹn: ${session.appointmentTime}`,
      }).catch(() => {});
    }
    await flushDb();

    const safeSession = req.user
      ? sanitizeChatSession(session)
      : { id: session.id, messages: session.messages, status: session.status };
    res.json({ ok: true, session: safeSession, aiRes, state: req.user ? buildPublicState(req.user) : undefined });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/agent2/sessions/:id/human-reply', requirePermission('human_takeover'), async (req, res) => {
  const db = getDb();
  const session = db.chatSessions.find((s) => s.id === req.params.id);
  if (!session) return res.status(404).json({ error: 'Không tìm thấy phiên hội thoại' });
  const { text = '', newStatus = 'Đã chốt lịch hẹn', appointmentTime = '' } = req.body || {};
  const advisorName = req.user.role === 'admin' && req.body?.advisorName ? String(req.body.advisorName).trim() : req.user.fullName;

  let delivery = null;
  if (text.trim()) {
    session.messages.push({ role: 'human', sender: advisorName, text: text.trim(), time: timeVnShort() });
    if (session.externalId && session.channel.includes('Fanpage')) {
      delivery = await sendFacebookMessengerText({
        psid: session.externalId,
        text: text.trim(),
        pageAccessToken: db.settings.fbPageAccessToken,
      });
    } else if (session.externalId && session.channel.includes('Zalo')) {
      delivery = await sendZaloOaMessage({
        userId: session.externalId,
        text: text.trim(),
        accessToken: db.settings.zaloOaAccessToken,
      });
    }
  }
  if (appointmentTime) session.appointmentTime = appointmentTime;
  session.status = newStatus;
  session.updatedAt = nowVnString();

  addWebhookLog({
    channel: 'Human Escalation Desk',
    direction: 'OUTBOUND',
    status: delivery?.delivered ? 'LIVE SENT' : 'RESOLVED',
    summary: `${advisorName} đã tiếp nhận & xử lý ca khó ${session.id} (${session.customerName})`,
  });
  await flushDb();
  res.json({ ok: true, session, delivery, state: buildPublicState(req.user) });
});

app.post('/api/agent2/sessions/:id/to-dossier', requireAuth, async (req, res) => {
  const db = getDb();
  const session = db.chatSessions.find((s) => s.id === req.params.id);
  if (!session) return res.status(404).json({ error: 'Không tìm thấy phiên hội thoại' });
  const dossierId = nextDocId('dossiers', 'HS-2026-', 1);
  const isCar = Number(session.requestedAmount) > 50_000_000 || /vios|accent|mazda|xpander|ranger|fortuner|seltos|innova|city|morning|vf/i.test(session.vehicleModel || '');
  const dossier = {
    id: dossierId,
    createdAt: nowVnString(),
    zaloGroup: `Chuyển từ ${session.channel}`,
    advisorName: req.user.fullName,
    customerName: session.customerName,
    phone: session.phone || 'Chưa cập nhật',
    province: session.branch || 'TP.HCM',
    assetType: isCar ? 'Ô tô' : 'Xe máy',
    vehicleModel: session.vehicleModel || (isCar ? 'Ô tô cá nhân' : 'Xe máy chính chủ'),
    licensePlate: 'Chờ chụp tại chi nhánh',
    cavetStatus: session.escalated ? 'Cần thẩm định chuyên sâu' : 'Chính chủ, gốc đủ',
    loanAmount: session.requestedAmount || (isCar ? 150_000_000 : 20_000_000),
    status: 'Đang thẩm định',
    aiNotes: `Chuyển tự động từ phiên chốt lịch ${session.id} (Hẹn: ${session.appointmentTime || 'Sớm nhất'}).`,
    rawZaloMessage: `Từ ${session.channel} — ${session.customerName} (${session.phone})`,
  };
  db.dossiers.unshift(dossier);
  session.status = 'Đã chuyển Hồ sơ';
  await flushDb();
  res.json({ ok: true, dossier, state: buildPublicState(req.user) });
});

// ============================================================
// AGENT 3: AGENT TƯ VẤN (HITL)
// ============================================================
app.post('/api/agent3/approvals', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const {
      customerName = 'Khách hàng mới',
      phone = '',
      channel = 'Zalo',
      vehicleModel = 'Honda SH 150i 2023',
      vehicleYear = 2023,
      proposedAmount = 35_000_000,
      termMonths = 12,
      province = 'TP.HCM',
    } = req.body || {};

    const { offer, draftMessage, engineMode } = await agent3DraftOrReviseProposal({
      lead: { customerName, vehicleModel, vehicleYear, proposedAmount, province },
      termMonths: Number(termMonths) || 12,
      settings: db.settings,
    });

    const approval = {
      id: nextDocId('approvals', 'APR-', 301),
      leadId: 'MANUAL',
      customerName,
      phone: phone || 'Gửi Zalo/Messenger',
      channel,
      assetSummary: `${offer.vehicleLabel} (Định giá ~${formatShortVnd(offer.marketValuation)})`,
      proposedAmount: offer.recommendedAmount,
      termMonths: offer.termMonths,
      estimatedMonthly: offer.estimatedMonthly,
      draftMessage,
      advisorName: '',
      approvedAt: '',
      revisionNote: '',
      status: 'Chờ cố vấn duyệt',
    };
    db.approvals.unshift(approval);
    await flushDb();
    res.json({ ok: true, approval, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/agent3/approvals/:id/revise', requirePermission('approve_advisor'), async (req, res) => {
  try {
    const db = getDb();
    const item = db.approvals.find((a) => a.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Không tìm thấy phiếu duyệt' });

    const { revisionNote = '', proposedAmount, termMonths } = req.body || {};
    if (proposedAmount) item.proposedAmount = Number(proposedAmount);
    if (termMonths) item.termMonths = Number(termMonths);

    const { offer, draftMessage, engineMode } = await agent3DraftOrReviseProposal({
      lead: {
        customerName: item.customerName,
        vehicleModel: item.assetSummary,
        proposedAmount: item.proposedAmount,
      },
      revisionNote,
      currentDraft: item.draftMessage,
      termMonths: item.termMonths,
      settings: db.settings,
    });

    item.estimatedMonthly = offer.estimatedMonthly;
    item.draftMessage = draftMessage;
    item.revisionNote = revisionNote;
    item.status = 'Chờ cố vấn duyệt';
    await flushDb();
    res.json({ ok: true, approval: item, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/agent3/approvals/:id/approve', requirePermission('approve_advisor'), async (req, res) => {
  const db = getDb();
  const item = db.approvals.find((a) => a.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Không tìm thấy phiếu duyệt' });

  const { draftMessage, proposedAmount, termMonths } = req.body || {};
  const advisorName = req.user.role === 'admin' && req.body?.advisorName ? String(req.body.advisorName).trim() : req.user.fullName;

  if (typeof draftMessage === 'string' && draftMessage.trim()) item.draftMessage = draftMessage.trim();
  if (proposedAmount) {
    item.proposedAmount = Number(proposedAmount);
    const offer = estimateLoanOffer({
      vehicleName: item.assetSummary,
      requestedAmount: item.proposedAmount,
      termMonths: Number(termMonths) || item.termMonths,
      policy: db.settings,
      catalog: db.vehicleCatalog,
    });
    item.estimatedMonthly = offer.estimatedMonthly;
  }
  if (termMonths) item.termMonths = Number(termMonths);

  item.advisorName = advisorName;
  item.approvedAt = nowVnString();
  item.status = 'Đã duyệt & Đã gửi';

  if (item.leadId) {
    const linkedLead = db.signalLeads.find((l) => l.id === item.leadId);
    if (linkedLead) linkedLead.status = 'Đã gửi tin chào';
  }

  let delivery = { delivered: false, dryRun: true, provider: 'internal-dispatch' };
  if (item.channel.includes('Zalo') && db.settings.zaloOaAccessToken && item.externalUserId) {
    delivery = await sendZaloOaMessage({
      userId: item.externalUserId,
      text: item.draftMessage,
      accessToken: db.settings.zaloOaAccessToken,
    });
  } else if (item.channel.includes('Messenger') && db.settings.fbPageAccessToken && item.externalUserId) {
    delivery = await sendFacebookMessengerText({
      psid: item.externalUserId,
      text: item.draftMessage,
      pageAccessToken: db.settings.fbPageAccessToken,
    });
  }

  addWebhookLog({
    channel: `Agent 3 HITL -> ${item.channel}`,
    direction: 'OUTBOUND',
    status: delivery.delivered ? 'LIVE SENT' : 'APPROVED & SENT',
    summary: `Cố vấn ${advisorName} đã DUYỆT & GỬI phương án ${item.id} (${formatShortVnd(item.proposedAmount)}) tới ${item.customerName}`,
  });
  await flushDb();

  res.json({ ok: true, approval: item, delivery, state: buildPublicState(req.user) });
});

app.post('/api/agent3/approvals/:id/reject', requirePermission('approve_advisor'), async (req, res) => {
  const db = getDb();
  const item = db.approvals.find((a) => a.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Không tìm thấy phiếu duyệt' });
  item.status = 'Hủy';
  item.revisionNote = req.body?.reason || `Hủy bởi ${req.user.fullName}`;
  await flushDb();
  res.json({ ok: true, approval: item, state: buildPublicState(req.user) });
});

// ============================================================
// AGENT 4: AGENT TIẾP NHẬN NHÓM ZALO + VISION OCR
// ============================================================
app.post('/api/agent4/intake', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const {
      rawMessage = '',
      advisorName: rawAdvisorName = '',
      groupName = 'Zalo Tiếp Nhận Hồ Sơ - KV Miền Nam',
    } = req.body || {};

    const advisorName = req.user.role === 'admin' && rawAdvisorName ? String(rawAdvisorName).trim() : req.user.fullName;
    if (!rawMessage.trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập tin nhắn cố vấn gửi vào nhóm Zalo' });
    }

    const { parsed, engineMode } = await agent4ParseZaloIntake({
      rawMessage: rawMessage.trim(),
      advisorName,
      groupName,
      settings: db.settings,
    });

    const dossierId = nextDocId('dossiers', 'HS-2026-', 1);
    const dossier = {
      id: dossierId,
      createdAt: nowVnString(),
      zaloGroup: groupName,
      advisorName,
      customerName: parsed.customerName,
      phone: parsed.phone,
      province: parsed.province,
      assetType: parsed.assetType,
      vehicleModel: parsed.vehicleModel,
      licensePlate: parsed.licensePlate,
      chassisNumber: '',
      engineNumber: '',
      cavetStatus: parsed.cavetStatus,
      loanAmount: parsed.loanAmount,
      status: parsed.status,
      aiNotes: parsed.aiNotes,
      rawZaloMessage: rawMessage.trim(),
    };
    db.dossiers.unshift(dossier);

    db.zaloGroupFeed.push({
      id: nextDocId('zaloGroupFeed', 'ZG-', 1),
      time: timeVnShort(),
      sender: `${advisorName} (Cố vấn)`,
      role: 'advisor',
      groupName,
      text: rawMessage.trim(),
    });

    const replyText = `Đã tự động nhập hồ sơ ${dossierId} vào CRM!\n• Khách: ${dossier.customerName} — ${dossier.phone} (${dossier.province})\n• Tài sản: ${dossier.vehicleModel} (${dossier.assetType}) | Biển: ${dossier.licensePlate}\n• Cavet: ${dossier.cavetStatus} | Số tiền: ${formatVnd(dossier.loanAmount)}\n• Trạng thái: ${dossier.status}${parsed.missingFields?.length ? `\nCần bổ sung: ${parsed.missingFields.join(', ')}` : ''}`;

    db.zaloGroupFeed.push({
      id: nextDocId('zaloGroupFeed', 'ZG-', 1),
      time: timeVnShort(),
      sender: 'Agent Tiếp Nhận AI',
      role: 'agent',
      groupName,
      text: replyText,
      dossierId,
    });

    if (dossier.status === 'Đã giải ngân') {
      const careRes = await agent5GenerateCareMessage({
        dossier,
        milestone: 'D+1 Hỏi thăm sau giải ngân',
        settings: db.settings,
      });
      db.careTasks.unshift({
        id: nextDocId('careTasks', 'CS-', 501),
        dossierId: dossier.id,
        customerName: dossier.customerName,
        phone: dossier.phone,
        vehicleModel: dossier.vehicleModel,
        milestone: 'D+1 Hỏi thăm sau giải ngân',
        scheduledDate: nowVnString().slice(0, 10),
        message: careRes.message,
        customerReply: '',
        status: 'Chờ gửi hôm nay',
      });
    }

    addWebhookLog({
      channel: 'Agent 4 Zalo Group Intake',
      direction: 'INBOUND',
      status: 'AUTO-PARSED',
      summary: `Tự nhập ${dossierId}: ${dossier.customerName} | ${dossier.vehicleModel} | ${formatShortVnd(dossier.loanAmount)} (${engineMode})`,
    });
    await flushDb();

    res.json({ ok: true, dossier, parsed, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/agent4/intake-ocr', largeJsonParser, requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const {
      imageBase64 = '',
      mimeType = 'image/jpeg',
      fileName = 'cavet-xe.jpg',
      advisorNote = '',
      advisorName: rawAdvisorName = '',
      groupName = 'Zalo / Telegram OCR Ảnh Cavet',
    } = req.body || {};

    const advisorName = req.user.role === 'admin' && rawAdvisorName ? String(rawAdvisorName).trim() : req.user.fullName;
    if (!imageBase64 && !advisorNote.trim()) {
      return res.status(400).json({ error: 'Vui lòng tải ảnh chụp Cavet/CCCD hoặc ghi chú kèm theo.' });
    }

    const { parsed, engineMode } = await agent4OcrCavetImage({
      imageBase64,
      mimeType,
      fileName,
      advisorNote,
      advisorName,
      groupName,
      settings: db.settings,
      catalog: db.vehicleCatalog,
    });

    const dossierId = nextDocId('dossiers', 'HS-2026-', 1);
    const dossier = {
      id: dossierId,
      createdAt: nowVnString(),
      zaloGroup: groupName,
      advisorName,
      customerName: parsed.customerName,
      phone: parsed.phone || 'Chưa bổ sung SĐT',
      province: parsed.province || 'TP.HCM',
      assetType: parsed.assetType,
      vehicleModel: parsed.vehicleModel,
      licensePlate: parsed.licensePlate,
      chassisNumber: parsed.chassisNumber || '',
      engineNumber: parsed.engineNumber || '',
      color: parsed.color || '',
      cavetStatus: parsed.cavetStatus,
      loanAmount: parsed.loanAmount,
      status: parsed.status || 'Đang thẩm định',
      aiNotes: parsed.aiNotes,
      rawZaloMessage: `[Ảnh Cavet OCR: ${fileName}] ${advisorNote}`.trim(),
    };
    db.dossiers.unshift(dossier);

    db.zaloGroupFeed.push({
      id: nextDocId('zaloGroupFeed', 'ZG-', 1),
      time: timeVnShort(),
      sender: `${advisorName} (Ảnh Cavet)`,
      role: 'advisor',
      groupName,
      text: `Đã gửi ảnh "${fileName}"${advisorNote ? `\nGhi chú: ${advisorNote}` : ''}`,
    });

    const replyText = `Vision OCR hoàn tất -> Tự động nhập hồ sơ ${dossierId} (${engineMode})!\n• Chủ xe: ${dossier.customerName} — ${dossier.phone} (${dossier.province})\n• Xe: ${dossier.vehicleModel} (${dossier.color || 'Chuẩn'}) | Biển số: ${dossier.licensePlate}\n• Số khung: ${dossier.chassisNumber || '—'} | Số máy: ${dossier.engineNumber || '—'}\n• Đề xuất vay: ${formatVnd(dossier.loanAmount)} | Trạng thái: ${dossier.status}${parsed.missingFields?.length ? `\nCần bổ sung: ${parsed.missingFields.join(', ')}` : ''}`;

    db.zaloGroupFeed.push({
      id: nextDocId('zaloGroupFeed', 'ZG-', 1),
      time: timeVnShort(),
      sender: 'Agent Tiếp Nhận Vision OCR',
      role: 'agent',
      groupName,
      text: replyText,
      dossierId,
    });

    addWebhookLog({
      channel: 'Agent 4 Vision OCR',
      direction: 'INBOUND',
      status: 'OCR PARSED',
      summary: `Đọc ảnh "${fileName}" -> Tạo ${dossierId} (${dossier.licensePlate} · SK: ${dossier.chassisNumber || 'N/A'}) [${engineMode}]`,
    });
    await flushDb();

    res.json({ ok: true, dossier, parsed, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/crm/dossiers/:id', requirePermission('update_crm'), async (req, res) => {
  try {
    const db = getDb();
    const dossier = db.dossiers.find((d) => d.id === req.params.id);
    if (!dossier) return res.status(404).json({ error: 'Không tìm thấy hồ sơ CRM' });

    const prevStatus = dossier.status;
    if (typeof req.body?.status === 'string') dossier.status = req.body.status;
    if (typeof req.body?.licensePlate === 'string') dossier.licensePlate = req.body.licensePlate;
    if (typeof req.body?.loanAmount === 'number') dossier.loanAmount = req.body.loanAmount;

    let autoCareCreated = null;
    if (prevStatus !== 'Đã giải ngân' && dossier.status === 'Đã giải ngân') {
      const exists = db.careTasks.some((c) => c.dossierId === dossier.id && c.milestone.includes('D+1'));
      if (!exists) {
        const careRes = await agent5GenerateCareMessage({
          dossier,
          milestone: 'D+1 Hỏi thăm sau giải ngân',
          settings: db.settings,
        });
        autoCareCreated = {
          id: nextDocId('careTasks', 'CS-', 501),
          dossierId: dossier.id,
          customerName: dossier.customerName,
          phone: dossier.phone,
          vehicleModel: dossier.vehicleModel,
          milestone: 'D+1 Hỏi thăm sau giải ngân',
          scheduledDate: nowVnString().slice(0, 10),
          message: careRes.message,
          customerReply: '',
          status: 'Chờ gửi hôm nay',
        };
        db.careTasks.unshift(autoCareCreated);
        addWebhookLog({
          channel: 'CRM -> Agent 5 Care Trigger',
          direction: 'INTERNAL',
          status: 'SCHEDULED',
          summary: `Hồ sơ ${dossier.id} giải ngân -> Tự động tạo lịch nhắn Zalo hỏi thăm D+1 (${autoCareCreated.id})`,
        });
      }
    }

    await flushDb();
    res.json({ ok: true, dossier, autoCareCreated, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// AGENT 5: AGENT CHĂM SÓC KHÁCH QUA ZALO (ZNS / OA)
// ============================================================
app.post('/api/agent5/generate', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const { dossierId, milestone = 'D+1 Hỏi thăm sau giải ngân', customGoal = '' } = req.body || {};
    const dossier = db.dossiers.find((d) => d.id === dossierId) || db.dossiers[0];
    if (!dossier) return res.status(404).json({ error: 'Chưa có hồ sơ CRM nào để tạo lịch chăm sóc' });

    const { message, engineMode } = await agent5GenerateCareMessage({
      dossier,
      milestone,
      customGoal,
      settings: db.settings,
    });

    const task = {
      id: nextDocId('careTasks', 'CS-', 501),
      dossierId: dossier.id,
      customerName: dossier.customerName,
      phone: dossier.phone,
      vehicleModel: dossier.vehicleModel,
      milestone,
      scheduledDate: nowVnString().slice(0, 10),
      message,
      customerReply: '',
      status: 'Chờ gửi hôm nay',
    };
    db.careTasks.unshift(task);
    await flushDb();
    res.json({ ok: true, task, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/agent5/tasks/:id/send', requireAuth, async (req, res) => {
  const db = getDb();
  const task = db.careTasks.find((c) => c.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Không tìm thấy lịch chăm sóc' });
  if (typeof req.body?.message === 'string' && req.body.message.trim()) {
    task.message = req.body.message.trim();
  }

  const templateId = task.milestone.includes('T-3')
    ? db.settings.zaloZnsTemplateT3
    : db.settings.zaloZnsTemplateD1;

  const delivery = await sendZaloZnsTemplate({
    phone: task.phone,
    templateId,
    templateData: {
      customer_name: task.customerName,
      vehicle_model: task.vehicleModel,
      dossier_id: task.dossierId || task.id,
      note: task.message.slice(0, 160),
    },
    trackingId: task.id,
    accessToken: db.settings.zaloOaAccessToken,
  });

  task.status = delivery.delivered ? 'Đã gửi Zalo' : 'Đã ghi nhận gửi';
  addWebhookLog({
    channel: 'Agent 5 Zalo ZNS/OA Care',
    direction: 'OUTBOUND',
    status: delivery.delivered ? 'LIVE ZNS SENT' : 'PENDING TOKEN',
    summary: `Chăm sóc Zalo (${task.milestone}) tới ${task.customerName} — ${task.phone}${delivery.delivered ? ' (Zalo ZNS Live)' : ' (' + (delivery.reason || delivery.error) + ')'}`,
  });
  await flushDb();
  res.json({ ok: true, task, delivery, state: buildPublicState(req.user) });
});

app.post('/api/agent5/tasks/:id/reply', requireAuth, async (req, res) => {
  const db = getDb();
  const task = db.careTasks.find((c) => c.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Không tìm thấy lịch chăm sóc' });
  const replyText = String(req.body?.replyText || '').trim();
  task.customerReply = replyText;
  if (/giới thiệu|bạn|em trai|người quen|vay thêm|nâng hạn mức/i.test(replyText)) {
    task.status = 'Khách có nhu cầu mới';
  }
  await flushDb();
  res.json({ ok: true, task, state: buildPublicState(req.user) });
});

// ============================================================
// AGENT 6: AGENT CỘNG ĐỒNG & TÌNH BÁO ĐỐI THỦ
// ============================================================
app.post('/api/agent6/partners', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const {
      name = '',
      role = 'Thợ sửa xe / Chủ gara',
      province = 'Bình Dương',
      channel = 'Nhóm Zalo Vay Tiền & Chủ Xe Toàn Quốc',
      phone = '',
      notes = '',
    } = req.body || {};

    if (!name.trim()) return res.status(400).json({ error: 'Vui lòng nhập tên đối tác / thợ xe / người mê xe' });

    const { inviteScript, engineMode } = await agent6CommunityAndIntel({
      mode: 'outreach',
      payload: { name, role, province, channel },
      settings: db.settings,
    });

    const partner = {
      id: nextDocId('communityPartners', 'COM-', 601),
      name: name.trim(),
      role: role.trim(),
      province,
      channel,
      phone,
      notes: notes || `Kết nối mới tại ${province} — sẵn sàng mời vào nhóm cộng đồng`,
      inviteScript,
      referralsCount: 0,
      priority: 'Cao',
      status: 'Chờ duyệt kết bạn',
    };
    db.communityPartners.unshift(partner);
    addWebhookLog({
      channel: 'Agent 6 Community Builder',
      direction: 'OUTBOUND',
      status: 'DRAFTED',
      summary: `Tạo hồ sơ kết nối ${partner.name} (${partner.role} - ${partner.province})`,
    });
    await flushDb();
    res.json({ ok: true, partner, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/agent6/partners/:id/action', requireAuth, async (req, res) => {
  const db = getDb();
  const partner = db.communityPartners.find((p) => p.id === req.params.id);
  if (!partner) return res.status(404).json({ error: 'Không tìm thấy đối tác cộng đồng' });
  const { action } = req.body || {};

  if (action === 'join_group') {
    partner.status = 'Đã vào nhóm';
    addWebhookLog({
      channel: 'Agent 6 Community Group',
      direction: 'INBOUND',
      status: 'JOINED',
      summary: `${partner.name} (${partner.province}) đã tham gia ${partner.channel}`,
    });
  } else if (action === 'add_referral') {
    partner.referralsCount = (Number(partner.referralsCount) || 0) + 1;
    partner.status = 'Đang mang về KHM';
    const refName = req.body?.referralCustomerName || `KHM do ${partner.name} giới thiệu #${partner.referralsCount}`;
    const refVehicle = req.body?.referralVehicle || 'Toyota Vios 2021';
    const refAmount = Number(req.body?.referralAmount) || 120_000_000;

    const offer = estimateLoanOffer({
      vehicleName: refVehicle,
      requestedAmount: refAmount,
      policy: db.settings,
      catalog: db.vehicleCatalog,
    });
    db.approvals.unshift({
      id: nextDocId('approvals', 'APR-', 301),
      leadId: partner.id,
      customerName: refName,
      phone: req.body?.referralPhone || 'Qua giới thiệu đối tác ' + partner.name,
      channel: 'Zalo (Giới thiệu Cộng đồng)',
      assetSummary: `${offer.vehicleLabel} (Định giá ~${formatShortVnd(offer.marketValuation)})`,
      proposedAmount: offer.recommendedAmount,
      termMonths: 12,
      estimatedMonthly: offer.estimatedMonthly,
      draftMessage: `Chào anh/chị, em bên ${db.settings.brandName} được anh/chị ${partner.name} (${partner.province}) giới thiệu hỗ trợ gói vay cavet ${offer.vehicleLabel} khoảng ${formatShortVnd(offer.recommendedAmount)} (chỉ giữ cavet, không giữ xe). Anh/chị tiện lúc nào em hỗ trợ ngay nhé!`,
      advisorName: '',
      approvedAt: '',
      revisionNote: '',
      status: 'Chờ cố vấn duyệt',
    });

    addWebhookLog({
      channel: 'Agent 6 -> Agent 3 Referral',
      direction: 'INBOUND',
      status: 'NEW KHM',
      summary: `Đối tác ${partner.name} giới thiệu KHM mới (${refName}) -> Đã đẩy sang Agent 3 duyệt`,
    });
  }
  await flushDb();
  res.json({ ok: true, partner, state: buildPublicState(req.user) });
});

app.post('/api/agent6/intel/analyze', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const { rawReport = '', competitor = '', province = '', source = 'Nhóm cộng đồng thợ xe & chủ xe' } = req.body || {};
    if (!rawReport.trim()) return res.status(400).json({ error: 'Vui lòng nhập nội dung tin đối thủ ghi nhận được' });

    const { result, engineMode } = await agent6CommunityAndIntel({
      mode: 'intel',
      payload: { rawReport, competitor, province },
      settings: db.settings,
    });

    const item = {
      id: nextDocId('competitorIntel', 'INT-', 604),
      competitor: competitor.trim() || result.competitor,
      segment: result.segment || 'Đối thủ cho vay cavet',
      province: province.trim() || result.province,
      source,
      detail: result.detail || rawReport.trim(),
      counterStrategy: result.counterStrategy,
      priority: result.priority || 'Cao',
      status: 'Cần phản ứng ngay',
      reportedAt: nowVnString(),
    };
    db.competitorIntel.unshift(item);

    addWebhookLog({
      channel: 'Agent 6 Competitor Intel',
      direction: 'INBOUND',
      status: 'ANALYZED',
      summary: `Tin đối thủ mới: ${item.competitor} (${item.province}) -> AI đề xuất phương án phản ứng (${engineMode})`,
    });
    await flushDb();
    res.json({ ok: true, item, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/agent6/intel/:id', requireAuth, async (req, res) => {
  const db = getDb();
  const item = db.competitorIntel.find((i) => i.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Không tìm thấy tin tình báo' });
  if (typeof req.body?.status === 'string') item.status = req.body.status;
  await flushDb();
  res.json({ ok: true, item, state: buildPublicState(req.user) });
});

// ============================================================
// N8N AUTOMATION ENDPOINTS
// ============================================================
app.get('/api/n8n/groups', requireN8nKey, (_req, res) => {
  const db = getDb();
  const activeGroups = db.groups.filter((g) => g.active);
  res.json({ ok: true, count: activeGroups.length, groups: activeGroups });
});

app.get('/api/n8n/care-due', requireN8nKey, (_req, res) => {
  const db = getDb();
  const due = db.careTasks.filter((c) => c.status === 'Chờ gửi hôm nay' || c.status === 'Lên lịch tự động');
  res.json({ ok: true, count: due.length, tasks: due });
});

app.post('/api/n8n/care-done/:id', requireN8nKey, async (req, res) => {
  const db = getDb();
  const task = db.careTasks.find((c) => c.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Không tìm thấy lịch chăm sóc' });
  task.status = 'Đã gửi Zalo';
  addWebhookLog({
    channel: 'n8n Zalo ZNS Scheduler',
    direction: 'OUTBOUND',
    status: '200 OK',
    summary: `n8n hoàn tất gửi lịch chăm sóc ${task.id} (${task.customerName})`,
  });
  await flushDb();
  res.json({ ok: true, task });
});

// ============================================================
// INTEGRATIONS TEST & TELEGRAM WEBHOOK ONE-CLICK SETUP
// ============================================================
app.post('/api/integrations/telegram/test', requirePermission('manage_settings'), async (_req, res) => {
  const db = getDb();
  if (!db.settings.telegramBotToken || !db.settings.telegramChatId) {
    return res.status(400).json({ error: 'Vui lòng lưu Telegram Bot Token và Telegram Chat ID trước.' });
  }
  const result = await sendTelegramGroupMessage({
    chatId: db.settings.telegramChatId,
    botToken: db.settings.telegramBotToken,
    text: `Kiểm tra kết nối thành công từ ${db.settings.brandName} (${nowVnString()}). Chuông báo nổ đơn đã sẵn sàng!`,
  });
  if (!result.delivered) {
    return res.status(502).json({ error: result.error || 'Không gửi được tin Telegram.' });
  }
  res.json({ ok: true, result });
});

app.post('/api/integrations/telegram/set-webhook', requirePermission('manage_settings'), async (req, res) => {
  try {
    const db = getDb();
    if (!db.settings.telegramBotToken) {
      return res.status(400).json({ error: 'Vui lòng lưu Telegram Bot Token trước.' });
    }
    const baseUrl = String(req.body?.baseUrl || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    if (!isSafeHttpsUrl(baseUrl)) {
      return res.status(400).json({ error: 'Webhook baseUrl phải là HTTPS công khai hợp lệ.' });
    }
    const webhookUrl = `${baseUrl}/api/webhooks/telegram-group`;
    const result = await setTelegramWebhook({
      botToken: db.settings.telegramBotToken,
      webhookUrl,
      secretToken: db.settings.telegramWebhookSecret,
    });
    addWebhookLog({
      channel: 'Telegram Bot Setup',
      direction: 'OUTBOUND',
      status: 'WEBHOOK SET',
      summary: `Đã đăng ký webhook Telegram -> ${webhookUrl}`,
    });
    await flushDb();
    res.json({ ok: true, webhookUrl, result });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// ============================================================
// GOOGLE SHEETS SYNC, SETTINGS & CLEAN RESET
// ============================================================
app.get('/api/integrations/sheets/code-gs', requirePermission('manage_settings'), (_req, res) => {
  const codePath = path.resolve(__dirname, '../google-apps-script/Code.gs');
  if (!fs.existsSync(codePath)) {
    return res.status(404).json({ error: 'Không tìm thấy file Code.gs' });
  }
  res.json({ ok: true, code: fs.readFileSync(codePath, 'utf8') });
});

app.post('/api/sheets/sync', requirePermission('sync_sheets'), async (req, res) => {
  try {
    const result = await syncAllToGoogleSheets();
    res.json({ ok: true, ...result, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/settings', requirePermission('manage_settings'), async (req, res) => {
  const db = getDb();
  const allowed = [
    'brandName', 'hotline', 'zaloPhone', 'workingHours', 'motoMin', 'motoMax', 'carMin', 'carMax',
    'maxLtvPercent', 'monthlyRatePercent', 'monthlyFeePercent', 'geminiModel',
    'geminiFastModel', 'googleSheetId', 'sheetsScriptUrl', 'telegramChatId',
    'autoSyncSheets', 'fbVerifyToken', 'nightlyScanWindow',
  ];
  for (const key of allowed) {
    if (req.body?.[key] !== undefined) {
      if (key === 'sheetsScriptUrl' && String(req.body[key]).trim() && !isSafeHttpsUrl(req.body[key])) {
        return res.status(400).json({ error: 'Google Sheets Apps Script URL phải là HTTPS công khai hợp lệ.' });
      }
      db.settings[key] = req.body[key];
    }
  }
  const secretFields = [
    'geminiApiKey', 'fbPageAccessToken', 'zaloOaAccessToken', 'zaloGroupSecret',
    'telegramBotToken', 'telegramWebhookSecret', 'n8nApiKey', 'googleServiceAccountJson',
    'socialFeedUrl', 'apifyApiToken', 'zaloZnsTemplateD1', 'zaloZnsTemplateT3',
  ];
  for (const key of secretFields) {
    if (typeof req.body?.[key] === 'string' && !req.body[key].includes('••••') && req.body[key] !== 'Đã cấu hình Service Account JSON') {
      const trimmed = req.body[key].trim();
      if (key === 'socialFeedUrl' && trimmed && !isSafeHttpsUrl(trimmed)) {
        return res.status(400).json({ error: 'Social Listening Feed URL phải dùng HTTPS công khai hợp lệ.' });
      }
      db.settings[key] = trimmed;
    }
  }
  addWebhookLog({
    channel: 'System Settings',
    direction: 'INTERNAL',
    status: 'UPDATED',
    summary: `${req.user.fullName} cập nhật cấu hình vận hành (${db.settings.brandName})`,
  });
  await flushDb();
  res.json({ ok: true, state: buildPublicState(req.user) });
});

app.post('/api/reset', requirePermission('manage_settings'), async (req, res) => {
  await resetDb();
  res.json({ ok: true, state: buildPublicState(req.user) });
});

// Mount External Webhooks
app.use('/api/webhooks', largeJsonParser, createWebhookRouter({ requireN8nKey }));

// Khởi tạo Firestore trước khi mở cổng HTTP
await initDb();
app.listen(PORT, HOST, () => {
  console.log(`CavetAI Ops Live Server đang chạy tại http://localhost:${PORT}`);
});
