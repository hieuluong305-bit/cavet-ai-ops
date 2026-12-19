import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createCleanData } from './cleanState.js';
import { DEFAULT_BRANCHES, VEHICLE_VALUATION_CATALOG } from './policy.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIREBASE_CONFIG_PATH = path.resolve(__dirname, '../firebase-applet-config.json');

export function loadFirebaseConfig() {
  if (!fs.existsSync(FIREBASE_CONFIG_PATH)) {
    throw new Error('Thiếu file firebase-applet-config.json');
  }
  return JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf8'));
}

let adminApp = null;
let firestore = null;
let state = null;
let initPromise = null;
let flushChain = Promise.resolve();
let lastSnapshots = {
  settings: '',
  secrets: '',
  collections: {},
};

const COLLECTION_MAP = {
  users: 'appUsers',
  branches: 'branches',
  vehicleCatalog: 'vehicleCatalog',
  groups: 'groups',
  signalLeads: 'signalLeads',
  chatSessions: 'chatSessions',
  approvals: 'approvals',
  dossiers: 'dossiers',
  zaloGroupFeed: 'zaloGroupFeed',
  careTasks: 'careTasks',
  communityPartners: 'communityPartners',
  competitorIntel: 'competitorIntel',
  webhookLogs: 'webhookLogs',
};

const COLLECTIONS = Object.keys(COLLECTION_MAP);
const SECRET_KEYS = [
  'geminiApiKey',
  'fbPageAccessToken',
  'zaloOaAccessToken',
  'zaloGroupSecret',
  'telegramBotToken',
  'telegramWebhookSecret',
  'n8nApiKey',
  'googleServiceAccountJson',
  'socialFeedUrl',
  'apifyApiToken',
  'zaloZnsTemplateD1',
  'zaloZnsTemplateT3',
];

export function getAdminApp() {
  if (adminApp) return adminApp;
  const cfg = loadFirebaseConfig();
  if (getApps().length > 0) {
    adminApp = getApps()[0];
  } else {
    adminApp = initializeApp({
      credential: applicationDefault(),
      projectId: cfg.projectId,
    });
  }
  return adminApp;
}

export function getFirestoreDb() {
  if (firestore) return firestore;
  const cfg = loadFirebaseConfig();
  firestore = getFirestore(getAdminApp(), cfg.firestoreDatabaseId);
  return firestore;
}

function getPrimaryAdminEmail() {
  return String(process.env.ADMIN_EMAIL || 'hieuluong305@gmail.com').trim().toLowerCase();
}

function generateSecureToken(prefix = '') {
  return prefix + crypto.randomBytes(18).toString('base64url');
}

function hydrateEffectiveSecrets(storedSecrets = {}) {
  const clean = createCleanData().secrets;
  const merged = { ...clean, ...storedSecrets };
  // Biến môi trường (khi nâng cấp Secret Manager) luôn ưu tiên nếu có
  const envOverrides = {
    geminiApiKey: process.env.GEMINI_API_KEY,
    fbPageAccessToken: process.env.FB_PAGE_ACCESS_TOKEN,
    zaloOaAccessToken: process.env.ZALO_OA_ACCESS_TOKEN,
    zaloGroupSecret: process.env.ZALO_GROUP_WEBHOOK_SECRET,
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN,
    telegramWebhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET,
    n8nApiKey: process.env.N8N_API_KEY,
    googleServiceAccountJson: process.env.GOOGLE_SERVICE_ACCOUNT_JSON,
    socialFeedUrl: process.env.SOCIAL_LISTENING_FEED_URL,
    apifyApiToken: process.env.APIFY_API_TOKEN,
    zaloZnsTemplateD1: process.env.ZALO_ZNS_TEMPLATE_D1,
    zaloZnsTemplateT3: process.env.ZALO_ZNS_TEMPLATE_T3,
  };
  for (const [k, v] of Object.entries(envOverrides)) {
    if (typeof v === 'string' && v.trim()) merged[k] = v.trim();
  }
  if (!merged.n8nApiKey) merged.n8nApiKey = generateSecureToken('n8n_');
  if (!merged.telegramWebhookSecret) merged.telegramWebhookSecret = generateSecureToken('tg_');
  if (!merged.zaloGroupSecret) merged.zaloGroupSecret = generateSecureToken('zalo_');
  return merged;
}

function syncRuntimeAliases() {
  if (!state) return;
  // Cung cấp view hợp nhất trên state.settings cho các module server/connectors/aiEngine/sheetsSync
  // nhưng khi ghi xuống Firestore, SECRET_KEYS luôn được tách riêng vào systemSecrets/config!
  for (const k of SECRET_KEYS) {
    state.settings[k] = state.secrets[k] || '';
  }
}

function extractPersistableSettings() {
  const out = { ...state.settings };
  for (const k of SECRET_KEYS) delete out[k];
  return out;
}

function extractPersistableSecrets() {
  const out = {};
  for (const k of SECRET_KEYS) {
    const val = state.settings[k] !== undefined ? state.settings[k] : state.secrets[k];
    out[k] = typeof val === 'string' ? val : String(val || '');
    state.secrets[k] = out[k];
  }
  return out;
}

function makeDefaultAdminUser() {
  const email = getPrimaryAdminEmail();
  return {
    id: email,
    uid: '',
    email,
    fullName: 'Quản trị viên hệ thống',
    role: 'admin',
    branch: 'Trụ sở chính (Toàn quốc)',
    active: true,
    createdAt: nowVnString(),
    lastLoginAt: '',
  };
}

function snapshotCollectionMap(list) {
  const map = new Map();
  (list || []).forEach((item, idx) => {
    const id = String(item?.id || item?.email || `row-${idx + 1}`).replaceAll('/', '_');
    const record = { ...item, id, _sortOrder: idx };
    map.set(id, JSON.stringify(record));
  });
  return map;
}

function captureAllSnapshots() {
  lastSnapshots = {
    settings: JSON.stringify(extractPersistableSettings()),
    secrets: JSON.stringify(extractPersistableSecrets()),
    collections: {},
  };
  for (const col of COLLECTIONS) {
    lastSnapshots.collections[col] = snapshotCollectionMap(state[col]);
  }
}

async function commitBatches(fsDb, ops) {
  const CHUNK = 400;
  for (let i = 0; i < ops.length; i += CHUNK) {
    const batch = fsDb.batch();
    for (const op of ops.slice(i, i + CHUNK)) {
      if (op.type === 'set') batch.set(op.ref, op.data);
      else batch.delete(op.ref);
    }
    await batch.commit();
  }
}

export async function initDb() {
  if (state) return state;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const fsDb = getFirestoreDb();
    const [settingsSnap, secretsSnap, ...colSnaps] = await Promise.all([
      fsDb.collection('settings').doc('app').get(),
      fsDb.collection('systemSecrets').doc('config').get(),
      ...COLLECTIONS.map((col) => fsDb.collection(COLLECTION_MAP[col]).get()),
    ]);

    const clean = createCleanData();
    const isFresh = !settingsSnap.exists;

    const loadedSettings = settingsSnap.exists
      ? { ...clean.settings, ...settingsSnap.data() }
      : clean.settings;

    const loadedSecrets = hydrateEffectiveSecrets(secretsSnap.exists ? secretsSnap.data() : {});

    state = {
      settings: loadedSettings,
      secrets: loadedSecrets,
    };

    COLLECTIONS.forEach((col, i) => {
      const snap = colSnaps[i];
      if (snap && !snap.empty) {
        const docs = snap.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          .sort((a, b) => (Number(a._sortOrder ?? 0) - Number(b._sortOrder ?? 0)))
          .map(({ _sortOrder, ...rest }) => rest);
        state[col] = docs;
      } else {
        state[col] = [];
      }
    });

    if (isFresh) {
      state.branches = structuredClone(DEFAULT_BRANCHES);
      state.vehicleCatalog = structuredClone(VEHICLE_VALUATION_CATALOG);
      state.groups = clean.groups;
      state.users = [makeDefaultAdminUser()];
    } else {
      if (!state.branches.length) state.branches = structuredClone(DEFAULT_BRANCHES);
      if (!state.vehicleCatalog.length) state.vehicleCatalog = structuredClone(VEHICLE_VALUATION_CATALOG);
      if (!state.groups.length) state.groups = clean.groups;
      // Đảm bảo email chủ sở hữu luôn có quyền admin nếu chưa tồn tại
      const adminEmail = getPrimaryAdminEmail();
      if (!state.users.some((u) => String(u.email || '').toLowerCase() === adminEmail)) {
        state.users.unshift(makeDefaultAdminUser());
      }
    }

    syncRuntimeAliases();

    // Lưu cấu hình ban đầu nếu DB mới tinh hoặc vừa tạo token webhook tự động
    if (isFresh || !secretsSnap.exists) {
      await flushDb();
    } else {
      captureAllSnapshots();
    }

    return state;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

export function getDb() {
  if (!state) {
    throw new Error('Cơ sở dữ liệu chưa được khởi tạo (initDb).');
  }
  return state;
}

export async function flushDb() {
  if (!state) return;
  const run = async () => {
    const fsDb = getFirestoreDb();
    const ops = [];

    const nextSettings = extractPersistableSettings();
    const nextSettingsJson = JSON.stringify(nextSettings);
    if (nextSettingsJson !== lastSnapshots.settings) {
      ops.push({
        type: 'set',
        ref: fsDb.collection('settings').doc('app'),
        data: { ...nextSettings, updatedAt: new Date().toISOString() },
      });
    }

    const nextSecrets = extractPersistableSecrets();
    const nextSecretsJson = JSON.stringify(nextSecrets);
    if (nextSecretsJson !== lastSnapshots.secrets) {
      ops.push({
        type: 'set',
        ref: fsDb.collection('systemSecrets').doc('config'),
        data: { ...nextSecrets, updatedAt: new Date().toISOString() },
      });
    }

    syncRuntimeAliases();

    const nextColSnapshots = {};
    for (const col of COLLECTIONS) {
      const colName = COLLECTION_MAP[col];
      const prevMap = lastSnapshots.collections[col] || new Map();
      const nextMap = snapshotCollectionMap(state[col]);
      nextColSnapshots[col] = nextMap;

      for (const [id, jsonStr] of nextMap.entries()) {
        if (prevMap.get(id) !== jsonStr) {
          ops.push({
            type: 'set',
            ref: fsDb.collection(colName).doc(id),
            data: JSON.parse(jsonStr),
          });
        }
      }
      for (const prevId of prevMap.keys()) {
        if (!nextMap.has(prevId)) {
          ops.push({
            type: 'delete',
            ref: fsDb.collection(colName).doc(prevId),
          });
        }
      }
    }

    if (ops.length > 0) {
      await commitBatches(fsDb, ops);
    }

    lastSnapshots = {
      settings: nextSettingsJson,
      secrets: nextSecretsJson,
      collections: nextColSnapshots,
    };
  };

  flushChain = flushChain.then(run, run);
  return flushChain;
}

export function saveDb() {
  // Hỗ trợ tương thích cả gọi đồng bộ và `await saveDb()`
  return flushDb().catch((err) => {
    console.error('[Firestore Sync Error]', err.message);
  });
}

export async function resetDb() {
  const prevUsers = state?.users || [makeDefaultAdminUser()];
  const prevSettings = state?.settings ? { ...state.settings } : createCleanData().settings;
  const prevSecrets = state?.secrets ? { ...state.secrets } : hydrateEffectiveSecrets();
  const prevBranches = state?.branches?.length ? state.branches : structuredClone(DEFAULT_BRANCHES);
  const prevCatalog = state?.vehicleCatalog?.length ? state.vehicleCatalog : structuredClone(VEHICLE_VALUATION_CATALOG);
  const clean = createCleanData();

  state = {
    settings: { ...prevSettings, lastSheetSyncAt: '' },
    secrets: prevSecrets,
    users: prevUsers,
    branches: prevBranches,
    vehicleCatalog: prevCatalog,
    groups: clean.groups,
    signalLeads: [],
    chatSessions: [],
    approvals: [],
    dossiers: [],
    zaloGroupFeed: [],
    careTasks: [],
    communityPartners: [],
    competitorIntel: [],
    webhookLogs: [],
  };
  syncRuntimeAliases();
  await flushDb();
  return state;
}

export function getDbStats() {
  const operationalCount = state
    ? state.signalLeads.length +
      state.chatSessions.length +
      state.approvals.length +
      state.dossiers.length +
      state.careTasks.length +
      state.communityPartners.length +
      state.competitorIntel.length
    : 0;
  return {
    engine: 'Dữ liệu trực tuyến thời gian thực',
    recordsCount: operationalCount,
    status: 'Đã đồng bộ',
  };
}

export function nextDocId(collectionName, prefix, startNum = 101) {
  const db = getDb();
  const list = Array.isArray(db[collectionName]) ? db[collectionName] : [];
  let maxNum = startNum - 1;
  const re = new RegExp(`^${prefix.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}(\\d+)$`);
  for (const item of list) {
    const m = String(item?.id || '').match(re);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  const next = maxNum + 1;
  return `${prefix}${String(next).padStart(prefix.startsWith('HS-') ? 3 : 3, '0')}`;
}

export function nowVnString() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  return fmt.format(now);
}

export function timeVnShort() {
  const now = new Date();
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
}

export function addWebhookLog({ channel, direction = 'INBOUND', status = '200 OK', summary }) {
  const db = getDb();
  const entry = {
    id: `WH-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    time: timeVnShort(),
    at: nowVnString(),
    channel,
    direction,
    status,
    summary,
  };
  db.webhookLogs.unshift(entry);
  if (db.webhookLogs.length > 80) db.webhookLogs.length = 80;
  saveDb();
  return entry;
}

export { getPrimaryAdminEmail };
