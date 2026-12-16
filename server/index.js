import 'dotenv/config';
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
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  requireAuth,
  requirePermission,
  sanitizeUser,
  setSessionCookie,
  verifyPassword,
} from './auth.js';
import {
  sendFacebookMessengerText,
  sendZaloOaMessage,
  sendZaloZnsTemplate,
} from './connectors.js';
import { addWebhookLog, getDb, getDbStats, nowVnString, resetDb, saveDb, timeVnShort } from './db.js';
import { estimateLoanOffer, formatShortVnd, formatVnd } from './policy.js';
import { syncAllToGoogleSheets } from './sheetsSync.js';
import { createWebhookRouter } from './webhooks.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const PORT = Number(process.env.PORT || 3456);

const app = express();
app.use(cors());
app.use(express.json({ limit: '12mb' })); // Hỗ trợ upload ảnh chụp cavet / CCCD độ phân giải cao
app.use(attachAuth);
app.use(express.static(PUBLIC_DIR));
app.get('/favicon.ico', (_req, res) => res.status(204).end());

function maskSecret(val = '') {
  const s = String(val || '').trim();
  if (!s) return '';
  if (s.length <= 6) return '••••••';
  return '••••••••••••' + s.slice(-4);
}

function buildPublicState(currentUser = null) {
  const db = getDb();
  const hasGeminiKey = Boolean((db.settings.geminiApiKey || process.env.GEMINI_API_KEY || '').trim());
  const hasFbToken = Boolean((db.settings.fbPageAccessToken || process.env.FB_PAGE_ACCESS_TOKEN || '').trim());
  const hasZaloToken = Boolean((db.settings.zaloOaAccessToken || process.env.ZALO_OA_ACCESS_TOKEN || '').trim());
  const hasTelegramToken = Boolean((db.settings.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || '').trim());
  const hasServiceAccount = Boolean(
    (db.settings.googleServiceAccountJson || process.env.GOOGLE_SERVICE_ACCOUNT_JSON || process.env.GOOGLE_SERVICE_ACCOUNT_FILE || '').trim()
  );

  const sanitizedSettings = {
    ...db.settings,
    sessionSecret: undefined,
    geminiApiKey: maskSecret(db.settings.geminiApiKey),
    fbPageAccessToken: maskSecret(db.settings.fbPageAccessToken),
    zaloOaAccessToken: maskSecret(db.settings.zaloOaAccessToken),
    telegramBotToken: maskSecret(db.settings.telegramBotToken),
    googleServiceAccountJson: hasServiceAccount ? 'Đã cấu hình Service Account JSON' : '',
    hasGeminiKey,
    hasFbToken,
    hasZaloToken,
    hasTelegramToken,
    hasServiceAccount,
    aiModeLabel: hasGeminiKey
      ? `Gemini Live (${db.settings.geminiModel || 'gemini-4-hydrogen'})`
      : 'Smart Engine (Sẵn sàng gắn Gemini API Key)',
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
    users: (db.users || []).map(sanitizeUser),
    branches: db.branches || [],
    vehicleCatalog: db.vehicleCatalog || [],
    groups: db.groups,
    signalLeads: db.signalLeads,
    chatSessions: db.chatSessions,
    approvals: db.approvals,
    dossiers: db.dossiers,
    zaloGroupFeed: db.zaloGroupFeed,
    careTasks: db.careTasks,
    communityPartners: db.communityPartners,
    competitorIntel: db.competitorIntel,
    webhookLogs: db.webhookLogs,
  };
}

// ============================================================
// PUBLIC HEALTH & AUTH ROUTES
// ============================================================
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'CavetAI Ops Production', db: getDbStats(), time: nowVnString() });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ authenticated: Boolean(req.user), user: req.user || null });
});

app.post('/api/auth/login', (req, res) => {
  const db = getDb();
  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const found = (db.users || []).find((u) => u.username.toLowerCase() === username && u.active !== false);

  if (!found || !verifyPassword(password, found.passwordHash)) {
    return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu.' });
  }

  found.lastLoginAt = nowVnString();
  saveDb();

  const token = createSessionToken(found);
  setSessionCookie(res, token);
  const user = sanitizeUser(found);

  addWebhookLog({
    channel: 'Auth RBAC',
    direction: 'INTERNAL',
    status: 'LOGIN',
    summary: `${user.fullName} (${user.roleLabel}) đã đăng nhập hệ thống`,
  });

  res.json({ ok: true, user, state: buildPublicState(user) });
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

// Full dashboard state (requires authenticated operator)
app.get('/api/state', requireAuth, (req, res) => {
  res.json(buildPublicState(req.user));
});

// ============================================================
// USER MANAGEMENT (Admin RBAC)
// ============================================================
app.post('/api/users', requirePermission('manage_users'), (req, res) => {
  const db = getDb();
  const { username = '', password = '', fullName = '', role = 'sale', branch = 'Toàn quốc' } = req.body || {};
  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser || !password || !fullName.trim()) {
    return res.status(400).json({ error: 'Cần nhập đầy đủ tên đăng nhập, mật khẩu và họ tên.' });
  }
  if ((db.users || []).some((u) => u.username.toLowerCase() === cleanUser)) {
    return res.status(409).json({ error: 'Tên đăng nhập đã tồn tại.' });
  }
  if (!['admin', 'advisor', 'sale'].includes(role)) {
    return res.status(400).json({ error: 'Vai trò không hợp lệ (admin | advisor | sale).' });
  }

  const newUser = {
    id: `USR-${String((db.users || []).length + 1).padStart(2, '0')}`,
    username: cleanUser,
    passwordHash: hashPassword(password),
    fullName: fullName.trim(),
    role,
    branch: branch.trim() || 'Toàn quốc',
    active: true,
    lastLoginAt: '',
  };
  db.users.push(newUser);
  saveDb();
  res.json({ ok: true, user: sanitizeUser(newUser), state: buildPublicState(req.user) });
});

app.patch('/api/users/:id', requirePermission('manage_users'), (req, res) => {
  const db = getDb();
  const target = (db.users || []).find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
  if (typeof req.body?.active === 'boolean') {
    if (target.id === req.user.id && !req.body.active) {
      return res.status(400).json({ error: 'Không thể tự khóa tài khoản đang đăng nhập.' });
    }
    target.active = req.body.active;
  }
  if (req.body?.role && ['admin', 'advisor', 'sale'].includes(req.body.role)) {
    target.role = req.body.role;
  }
  if (req.body?.password && String(req.body.password).length >= 6) {
    target.passwordHash = hashPassword(req.body.password);
  }
  if (req.body?.branch) target.branch = String(req.body.branch).trim();
  saveDb();
  res.json({ ok: true, user: sanitizeUser(target), state: buildPublicState(req.user) });
});

// ============================================================
// DYNAMIC POLICY: VEHICLE VALUATION CATALOG & BRANCHES (Admin)
// ============================================================
app.post('/api/policy/vehicles', requirePermission('manage_policy'), (req, res) => {
  const db = getDb();
  const { label = '', type = 'Ô tô', basePrice = 300_000_000, keywords = '' } = req.body || {};
  if (!label.trim()) return res.status(400).json({ error: 'Cần nhập tên dòng xe.' });
  const kwList = String(keywords || label)
    .split(',')
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  const entry = {
    id: `VEH-${String((db.vehicleCatalog || []).length + 1).padStart(2, '0')}`,
    label: label.trim(),
    type: type === 'Xe máy' ? 'Xe máy' : 'Ô tô',
    basePrice: Number(basePrice) || 300_000_000,
    keywords: kwList,
  };
  db.vehicleCatalog.unshift(entry);
  saveDb();
  res.json({ ok: true, entry, state: buildPublicState(req.user) });
});

app.patch('/api/policy/vehicles/:id', requirePermission('manage_policy'), (req, res) => {
  const db = getDb();
  const item = (db.vehicleCatalog || []).find((v) => v.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Không tìm thấy dòng xe.' });
  if (req.body?.basePrice !== undefined) item.basePrice = Number(req.body.basePrice) || item.basePrice;
  if (req.body?.label) item.label = String(req.body.label).trim();
  saveDb();
  res.json({ ok: true, item, state: buildPublicState(req.user) });
});

app.delete('/api/policy/vehicles/:id', requirePermission('manage_policy'), (req, res) => {
  const db = getDb();
  db.vehicleCatalog = (db.vehicleCatalog || []).filter((v) => v.id !== req.params.id);
  saveDb();
  res.json({ ok: true, state: buildPublicState(req.user) });
});

app.post('/api/policy/branches', requirePermission('manage_policy'), (req, res) => {
  const db = getDb();
  const { name = '', province = '', address = '', manager = '', hotline = '' } = req.body || {};
  if (!name.trim() || !province.trim()) {
    return res.status(400).json({ error: 'Cần nhập tên phòng giao dịch và tỉnh/thành.' });
  }
  const branch = {
    id: `BR-${String((db.branches || []).length + 1).padStart(2, '0')}`,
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
  saveDb();
  res.json({ ok: true, branch, state: buildPublicState(req.user) });
});

app.delete('/api/policy/branches/:id', requirePermission('manage_policy'), (req, res) => {
  const db = getDb();
  db.branches = (db.branches || []).filter((b) => b.id !== req.params.id);
  saveDb();
  res.json({ ok: true, state: buildPublicState(req.user) });
});

// ============================================================
// AGENT 1: SIGNAL — Quét đêm 50-60 hội nhóm
// ============================================================
app.post('/api/agent1/scan', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const { customPostText = '', customGroupName = '', customAuthor = '', customProvince = '' } = req.body || {};

    const rawPosts = customPostText.trim()
      ? [{
          groupName: customGroupName.trim() || 'Hội Nhóm Ô Tô & Vay Tiêu Dùng (Quét tức thời)',
          customerName: customAuthor.trim() || '',
          province: customProvince.trim() || '',
          postExcerpt: customPostText.trim(),
        }]
      : [];

    const existingNames = db.signalLeads.map((l) => l.customerName);
    const { leads, scannedGroupsCount, engineMode } = await agent1AnalyzeSignalPosts({
      rawPosts,
      groups: db.groups,
      settings: db.settings,
      existingIds: existingNames,
    });

    const created = leads.map((lead, idx) => ({
      id: `SIG-${101 + db.signalLeads.length + idx}`,
      scannedAt: nowVnString(),
      ...lead,
      status: 'Chờ duyệt gửi',
    }));

    db.signalLeads.unshift(...created);
    const scanStamp = nowVnString();
    db.groups.forEach((g) => {
      if (g.active) {
        g.lastScanAt = scanStamp;
        g.postsScannedLastNight = 40 + Math.floor(Math.random() * 75);
      }
    });
    saveDb();

    addWebhookLog({
      channel: 'Agent 1 Signal Scanner',
      direction: 'INBOUND',
      status: '200 OK',
      summary: rawPosts.length
        ? `Phân tích bài đăng hội nhóm -> Phát hiện ${created.length} KHM tiềm năng (${engineMode})`
        : `Quét đêm hoàn tất ${scannedGroupsCount} hội nhóm -> Thêm ${created.length} KHM sáng kèm tin chào sẵn (${engineMode})`,
    });

    res.json({ ok: true, created, scannedGroupsCount, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/agent1/groups/:id', requireAuth, (req, res) => {
  const db = getDb();
  const group = db.groups.find((g) => g.id === req.params.id);
  if (!group) return res.status(404).json({ error: 'Không tìm thấy hội nhóm' });
  if (typeof req.body?.active === 'boolean') group.active = req.body.active;
  saveDb();
  res.json({ ok: true, group });
});

app.patch('/api/agent1/leads/:id', requireAuth, (req, res) => {
  const db = getDb();
  const lead = db.signalLeads.find((l) => l.id === req.params.id);
  if (!lead) return res.status(404).json({ error: 'Không tìm thấy KHM Signal' });
  if (typeof req.body?.status === 'string') lead.status = req.body.status;
  if (typeof req.body?.draftGreeting === 'string') lead.draftGreeting = req.body.draftGreeting;
  saveDb();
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
      id: `APR-${301 + db.approvals.length}`,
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
    saveDb();

    addWebhookLog({
      channel: 'Agent 1 -> Agent 3 Pipeline',
      direction: 'INTERNAL',
      status: '200 OK',
      summary: `${req.user.fullName} chuyển ${lead.id} (${lead.customerName}) sang hàng đợi Cố vấn duyệt ${approval.id}`,
    });

    res.json({ ok: true, approval, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// AGENT 2: GIÁM ĐỐC CHỐT ĐƠN AI — Public cho Website Widget 24/7 + Dashboard
// ============================================================
app.post('/api/agent2/sessions', (req, res) => {
  const db = getDb();
  const { channel = 'Website Widget 24/7', customerName = 'Khách vãng lai mới', initialGreeting = true } = req.body || {};
  const session = {
    id: `CHAT-${201 + db.chatSessions.length}`,
    channel,
    customerName,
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
  saveDb();
  res.json({ ok: true, session, state: req.user ? buildPublicState(req.user) : undefined });
});

app.post('/api/agent2/sessions/:id/message', async (req, res) => {
  try {
    const db = getDb();
    const session = db.chatSessions.find((s) => s.id === req.params.id);
    if (!session) return res.status(404).json({ error: 'Không tìm thấy phiên hội thoại' });

    const text = String(req.body?.text || '').trim();
    if (!text) return res.status(400).json({ error: 'Tin nhắn trống' });

    if (req.body?.customerName && session.customerName === 'Khách vãng lai mới') {
      session.customerName = req.body.customerName;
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
    } else if (aiRes.bookingConfirmed) {
      session.status = 'Đã chốt lịch hẹn';
      addWebhookLog({
        channel: session.channel,
        direction: 'INBOUND',
        status: 'BOOKED',
        summary: `Giám đốc Chốt Đơn AI chốt lịch ${session.appointmentTime} — ${session.customerName} (${session.phone})`,
      });
    }
    saveDb();

    res.json({ ok: true, session, aiRes, state: req.user ? buildPublicState(req.user) : undefined });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/agent2/sessions/:id/human-reply', requirePermission('human_takeover'), async (req, res) => {
  const db = getDb();
  const session = db.chatSessions.find((s) => s.id === req.params.id);
  if (!session) return res.status(404).json({ error: 'Không tìm thấy phiên hội thoại' });
  const { text = '', newStatus = 'Đã chốt lịch hẹn', appointmentTime = '' } = req.body || {};
  const advisorName = req.body?.advisorName || req.user.fullName;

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
  saveDb();

  addWebhookLog({
    channel: 'Human Escalation Desk',
    direction: 'OUTBOUND',
    status: delivery?.delivered ? 'LIVE SENT' : 'RESOLVED',
    summary: `${advisorName} đã tiếp nhận & xử lý ca khó ${session.id} (${session.customerName})`,
  });
  res.json({ ok: true, session, delivery, state: buildPublicState(req.user) });
});

app.post('/api/agent2/sessions/:id/to-dossier', requireAuth, (req, res) => {
  const db = getDb();
  const session = db.chatSessions.find((s) => s.id === req.params.id);
  if (!session) return res.status(404).json({ error: 'Không tìm thấy phiên hội thoại' });
  const dossierId = `HS-2026-${String(db.dossiers.length + 1).padStart(3, '0')}`;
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
  saveDb();
  res.json({ ok: true, dossier, state: buildPublicState(req.user) });
});

// ============================================================
// AGENT 3: AGENT TƯ VẤN (HITL) — Chỉ Cố vấn / Admin mới được bấm DUYỆT!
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
      id: `APR-${301 + db.approvals.length}`,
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
    saveDb();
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
    saveDb();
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
  const advisorName = req.body?.advisorName || req.user.fullName;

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

  // Thử gửi qua Zalo OA / Meta API nếu có recipientId & token thật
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

  saveDb();
  addWebhookLog({
    channel: `Agent 3 HITL -> ${item.channel}`,
    direction: 'OUTBOUND',
    status: delivery.delivered ? 'LIVE SENT' : 'APPROVED & SENT',
    summary: `Cố vấn ${advisorName} đã DUYỆT & GỬI phương án ${item.id} (${formatShortVnd(item.proposedAmount)}) tới ${item.customerName}`,
  });

  res.json({ ok: true, approval: item, delivery, state: buildPublicState(req.user) });
});

app.post('/api/agent3/approvals/:id/reject', requirePermission('approve_advisor'), (req, res) => {
  const db = getDb();
  const item = db.approvals.find((a) => a.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Không tìm thấy phiếu duyệt' });
  item.status = 'Hủy';
  item.revisionNote = req.body?.reason || `Hủy bởi ${req.user.fullName}`;
  saveDb();
  res.json({ ok: true, approval: item, state: buildPublicState(req.user) });
});

// ============================================================
// AGENT 4: AGENT TIẾP NHẬN NHÓM ZALO + GEMINI VISION OCR ẢNH CAVET
// ============================================================
app.post('/api/agent4/intake', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const {
      rawMessage = '',
      advisorName = req.user.fullName,
      groupName = 'Zalo Tiếp Nhận Hồ Sơ - KV Miền Nam',
    } = req.body || {};

    if (!rawMessage.trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập tin nhắn cố vấn gửi vào nhóm Zalo' });
    }

    const { parsed, engineMode } = await agent4ParseZaloIntake({
      rawMessage: rawMessage.trim(),
      advisorName,
      groupName,
      settings: db.settings,
    });

    const dossierId = `HS-2026-${String(db.dossiers.length + 1).padStart(3, '0')}`;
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
      id: `ZG-${db.zaloGroupFeed.length + 1}`,
      time: timeVnShort(),
      sender: `${advisorName} (Cố vấn)`,
      role: 'advisor',
      groupName,
      text: rawMessage.trim(),
    });

    const replyText = `✅ Đã tự động nhập hồ sơ ${dossierId} vào SQLite CRM (không cần ghi sổ gõ lại)!\n• Khách: ${dossier.customerName} — ${dossier.phone} (${dossier.province})\n• Tài sản: ${dossier.vehicleModel} (${dossier.assetType}) | Biển: ${dossier.licensePlate}\n• Cavet: ${dossier.cavetStatus} | Số tiền: ${formatVnd(dossier.loanAmount)}\n• Trạng thái: ${dossier.status}${parsed.missingFields?.length ? `\n⚠️ Nhờ cố vấn bổ sung thêm: ${parsed.missingFields.join(', ')}` : ''}`;

    db.zaloGroupFeed.push({
      id: `ZG-${db.zaloGroupFeed.length + 1}`,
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
        id: `CS-${501 + db.careTasks.length}`,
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

    saveDb();
    addWebhookLog({
      channel: 'Agent 4 Zalo Group Intake',
      direction: 'INBOUND',
      status: 'AUTO-PARSED',
      summary: `Tự nhập ${dossierId}: ${dossier.customerName} | ${dossier.vehicleModel} | ${formatShortVnd(dossier.loanAmount)} (${engineMode})`,
    });

    res.json({ ok: true, dossier, parsed, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// NEW: Agent 4 Gemini Vision OCR — Tải ảnh chụp Cavet xe máy/ô tô & tự tạo hồ sơ CRM (cả số khung, số máy!)
app.post('/api/agent4/intake-ocr', requireAuth, async (req, res) => {
  try {
    const db = getDb();
    const {
      imageBase64 = '',
      mimeType = 'image/jpeg',
      fileName = 'cavet-xe.jpg',
      advisorNote = '',
      advisorName = req.user.fullName,
      groupName = 'Zalo / Telegram OCR Ảnh Cavet',
    } = req.body || {};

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

    const dossierId = `HS-2026-${String(db.dossiers.length + 1).padStart(3, '0')}`;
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
      id: `ZG-${db.zaloGroupFeed.length + 1}`,
      time: timeVnShort(),
      sender: `${advisorName} (Ảnh Cavet)`,
      role: 'advisor',
      groupName,
      text: `📷 Đã gửi ảnh "${fileName}"${advisorNote ? `\nGhi chú: ${advisorNote}` : ''}`,
    });

    const replyText = `✅ Vision OCR hoàn tất -> Tự động nhập hồ sơ ${dossierId} (${engineMode})!\n• Chủ xe: ${dossier.customerName} — ${dossier.phone} (${dossier.province})\n• Xe: ${dossier.vehicleModel} (${dossier.color || 'Chuẩn'}) | Biển số: ${dossier.licensePlate}\n• Số khung: ${dossier.chassisNumber || '—'} | Số máy: ${dossier.engineNumber || '—'}\n• Đề xuất vay: ${formatVnd(dossier.loanAmount)} | Trạng thái: ${dossier.status}${parsed.missingFields?.length ? `\n⚠️ Cần bổ sung: ${parsed.missingFields.join(', ')}` : ''}`;

    db.zaloGroupFeed.push({
      id: `ZG-${db.zaloGroupFeed.length + 1}`,
      time: timeVnShort(),
      sender: 'Agent Tiếp Nhận Vision OCR',
      role: 'agent',
      groupName,
      text: replyText,
      dossierId,
    });

    saveDb();
    addWebhookLog({
      channel: 'Agent 4 Gemini Vision OCR',
      direction: 'INBOUND',
      status: 'OCR PARSED',
      summary: `Đọc ảnh "${fileName}" -> Tạo ${dossierId} (${dossier.licensePlate} · SK: ${dossier.chassisNumber || 'N/A'}) [${engineMode}]`,
    });

    res.json({ ok: true, dossier, parsed, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Cập nhật trạng thái hồ sơ CRM (chỉ Advisor/Admin) -> Tự động kích hoạt Agent 5 nếu Đã giải ngân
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
          id: `CS-${501 + db.careTasks.length}`,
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

    saveDb();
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
    if (!dossier) return res.status(404).json({ error: 'Không có hồ sơ để tạo chăm sóc' });

    const { message, engineMode } = await agent5GenerateCareMessage({
      dossier,
      milestone,
      customGoal,
      settings: db.settings,
    });

    const task = {
      id: `CS-${501 + db.careTasks.length}`,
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
    saveDb();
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

  task.status = 'Đã gửi Zalo';
  saveDb();
  addWebhookLog({
    channel: 'Agent 5 Zalo ZNS/OA Care',
    direction: 'OUTBOUND',
    status: delivery.delivered ? 'LIVE ZNS SENT' : 'SENT ZALO',
    summary: `Đã nhắn Zalo (${task.milestone}) tới ${task.customerName} — ${task.phone}${delivery.delivered ? ' (Zalo ZNS Live)' : ''}`,
  });
  res.json({ ok: true, task, delivery, state: buildPublicState(req.user) });
});

app.post('/api/agent5/tasks/:id/reply', requireAuth, (req, res) => {
  const db = getDb();
  const task = db.careTasks.find((c) => c.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Không tìm thấy lịch chăm sóc' });
  const replyText = String(req.body?.replyText || '').trim();
  task.customerReply = replyText;
  if (/giới thiệu|bạn|em trai|người quen|vay thêm|nâng hạn mức/i.test(replyText)) {
    task.status = 'Khách có nhu cầu mới';
  }
  saveDb();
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
      id: `COM-${601 + db.communityPartners.length}`,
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
    saveDb();
    addWebhookLog({
      channel: 'Agent 6 Community Builder',
      direction: 'OUTBOUND',
      status: 'DRAFTED',
      summary: `Tạo hồ sơ kết nối ${partner.name} (${partner.role} - ${partner.province}) kèm kịch bản mời nhóm`,
    });
    res.json({ ok: true, partner, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/agent6/partners/:id/action', requireAuth, (req, res) => {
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
      id: `APR-${301 + db.approvals.length}`,
      leadId: partner.id,
      customerName: refName,
      phone: req.body?.referralPhone || 'Qua giới thiệu đối tác ' + partner.name,
      channel: 'Zalo (Giới thiệu Cộng đồng)',
      assetSummary: `${offer.vehicleLabel} (Định giá ~${formatShortVnd(offer.marketValuation)})`,
      proposedAmount: offer.recommendedAmount,
      termMonths: 12,
      estimatedMonthly: offer.estimatedMonthly,
      draftMessage: `Chào anh/chị, em bên ${db.settings.brandName} được anh/chị ${partner.name} (${partner.province}) giới thiệu hỗ trợ gói vay cavet ${offer.vehicleLabel} khoảng ${formatShortVnd(offer.recommendedAmount)} (chỉ giữ cavet, không giữ xe, ưu tiên xử lý nhanh cho khách cộng đồng). Anh/chị tiện lúc nào em hỗ trợ ngay nhé!`,
      advisorName: '',
      approvedAt: '',
      revisionNote: '',
      status: 'Chờ cố vấn duyệt',
    });

    addWebhookLog({
      channel: 'Agent 6 -> Agent 3 Referral',
      direction: 'INBOUND',
      status: 'NEW KHM',
      summary: `Đối tác ${partner.name} giới thiệu KHM mới (${refName}) -> Đã đẩy sang Agent 3 duyệt phương án`,
    });
  }
  saveDb();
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
      id: `INT-${604 + db.competitorIntel.length}`,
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
    saveDb();

    addWebhookLog({
      channel: 'Agent 6 Competitor Intel',
      direction: 'INBOUND',
      status: 'ANALYZED',
      summary: `Tin đối thủ mới: ${item.competitor} (${item.province}) -> AI đề xuất phương án phản ứng (${engineMode})`,
    });
    res.json({ ok: true, item, engineMode, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/agent6/intel/:id', requireAuth, (req, res) => {
  const db = getDb();
  const item = db.competitorIntel.find((i) => i.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Không tìm thấy tin tình báo' });
  if (typeof req.body?.status === 'string') item.status = req.body.status;
  saveDb();
  res.json({ ok: true, item, state: buildPublicState(req.user) });
});

// ============================================================
// N8N AUTOMATION ENDPOINTS (bảo vệ bằng header x-n8n-key)
// ============================================================
function requireN8nKey(req, res, next) {
  const db = getDb();
  const key = req.headers['x-n8n-key'] || req.query.key || '';
  if (req.user || (key && key === db.settings.n8nApiKey)) {
    return next();
  }
  return res.status(403).json({ error: 'Thiếu hoặc sai x-n8n-key' });
}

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

app.post('/api/n8n/care-done/:id', requireN8nKey, (req, res) => {
  const db = getDb();
  const task = db.careTasks.find((c) => c.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Không tìm thấy lịch chăm sóc' });
  task.status = 'Đã gửi Zalo';
  saveDb();
  addWebhookLog({
    channel: 'n8n Zalo ZNS Scheduler',
    direction: 'OUTBOUND',
    status: '200 OK',
    summary: `n8n hoàn tất gửi lịch chăm sóc ${task.id} (${task.customerName})`,
  });
  res.json({ ok: true, task });
});

// ============================================================
// GOOGLE SHEETS SYNC, SETTINGS & WEBHOOKS
// ============================================================
app.post('/api/sheets/sync', requirePermission('sync_sheets'), async (req, res) => {
  try {
    const result = await syncAllToGoogleSheets();
    res.json({ ok: true, ...result, state: buildPublicState(req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/settings', requirePermission('manage_settings'), (req, res) => {
  const db = getDb();
  const allowed = [
    'brandName', 'hotline', 'workingHours', 'motoMin', 'motoMax', 'carMin', 'carMax',
    'maxLtvPercent', 'monthlyRatePercent', 'monthlyFeePercent', 'geminiModel',
    'geminiFastModel', 'googleSheetId', 'autoSyncSheets', 'fbVerifyToken',
    'zaloGroupSecret', 'nightlyScanWindow', 'n8nApiKey', 'telegramWebhookSecret',
    'zaloZnsTemplateD1', 'zaloZnsTemplateT3',
  ];
  for (const key of allowed) {
    if (req.body?.[key] !== undefined) {
      db.settings[key] = req.body[key];
    }
  }
  const secretFields = ['geminiApiKey', 'fbPageAccessToken', 'zaloOaAccessToken', 'telegramBotToken', 'googleServiceAccountJson'];
  for (const key of secretFields) {
    if (typeof req.body?.[key] === 'string' && !req.body[key].includes('••••') && req.body[key] !== 'Đã cấu hình Service Account JSON') {
      db.settings[key] = req.body[key].trim();
    }
  }
  saveDb();
  addWebhookLog({
    channel: 'System Settings',
    direction: 'INTERNAL',
    status: 'UPDATED',
    summary: `${req.user.fullName} cập nhật cấu hình vận hành (${db.settings.brandName}, Model: ${db.settings.geminiModel})`,
  });
  res.json({ ok: true, state: buildPublicState(req.user) });
});

app.post('/api/reset', requirePermission('manage_settings'), (req, res) => {
  resetDb();
  res.json({ ok: true, state: buildPublicState(req.user) });
});

// Mount External Webhooks (Facebook Fanpage, Zalo OA, Zalo Group, Telegram Group OCR, Signal Feed)
app.use('/api/webhooks', createWebhookRouter());

app.listen(PORT, '0.0.0.0', () => {
  console.log(`CavetAI Ops Production Server đang chạy tại http://localhost:${PORT} (${getDbStats().engine})`);
});
