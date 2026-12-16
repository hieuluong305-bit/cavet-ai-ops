import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { createDefaultUsers } from './auth.js';
import { DEFAULT_BRANCHES, VEHICLE_VALUATION_CATALOG } from './policy.js';
import { createInitialData } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '../data'));
const SQLITE_PATH = path.join(DATA_DIR, 'cavet-ops.sqlite');
const LEGACY_JSON_PATH = path.join(DATA_DIR, 'cavet-db.json');

const COLLECTIONS = [
  'users',
  'branches',
  'vehicleCatalog',
  'groups',
  'signalLeads',
  'chatSessions',
  'approvals',
  'dossiers',
  'zaloGroupFeed',
  'careTasks',
  'communityPartners',
  'competitorIntel',
  'webhookLogs',
];

let sqlite = null;
let state = null;

function openSqlite() {
  if (sqlite) return sqlite;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  sqlite = new DatabaseSync(SQLITE_PATH);
  sqlite.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;

    CREATE TABLE IF NOT EXISTS settings_kv (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS records (
      collection TEXT NOT NULL,
      id TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (collection, id)
    );

    CREATE INDEX IF NOT EXISTS idx_records_collection_order
      ON records (collection, sort_order);

    CREATE TABLE IF NOT EXISTS dossiers_index (
      id TEXT PRIMARY KEY,
      customer_name TEXT,
      phone TEXT,
      province TEXT,
      asset_type TEXT,
      vehicle_model TEXT,
      license_plate TEXT,
      loan_amount REAL,
      status TEXT,
      advisor_name TEXT,
      created_at TEXT
    );
  `);
  return sqlite;
}

function enrichDefaults(data) {
  const defaults = createInitialData();
  const mergedSettings = {
    ...defaults.settings,
    ...(data.settings || {}),
    n8nApiKey: data.settings?.n8nApiKey || process.env.N8N_API_KEY || 'cavet_n8n_ops_2026',
    telegramBotToken: data.settings?.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || '',
    telegramWebhookSecret: data.settings?.telegramWebhookSecret || process.env.TELEGRAM_WEBHOOK_SECRET || 'cavet_tg_secret_2026',
    zaloZnsTemplateD1: data.settings?.zaloZnsTemplateD1 || process.env.ZALO_ZNS_TEMPLATE_D1 || '',
    zaloZnsTemplateT3: data.settings?.zaloZnsTemplateT3 || process.env.ZALO_ZNS_TEMPLATE_T3 || '',
    googleServiceAccountJson: data.settings?.googleServiceAccountJson || process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '',
  };

  return {
    settings: mergedSettings,
    users: Array.isArray(data.users) && data.users.length ? data.users : createDefaultUsers(),
    branches: Array.isArray(data.branches) && data.branches.length ? data.branches : structuredClone(DEFAULT_BRANCHES),
    vehicleCatalog: Array.isArray(data.vehicleCatalog) && data.vehicleCatalog.length ? data.vehicleCatalog : structuredClone(VEHICLE_VALUATION_CATALOG),
    groups: data.groups || defaults.groups,
    signalLeads: data.signalLeads || defaults.signalLeads,
    chatSessions: data.chatSessions || defaults.chatSessions,
    approvals: data.approvals || defaults.approvals,
    dossiers: data.dossiers || defaults.dossiers,
    zaloGroupFeed: data.zaloGroupFeed || defaults.zaloGroupFeed,
    careTasks: data.careTasks || defaults.careTasks,
    communityPartners: data.communityPartners || defaults.communityPartners,
    competitorIntel: data.competitorIntel || defaults.competitorIntel,
    webhookLogs: data.webhookLogs || defaults.webhookLogs,
  };
}

function loadFromSqlite() {
  const conn = openSqlite();
  const settingRow = conn.prepare('SELECT value_json FROM settings_kv WHERE key = ?').get('app_settings');
  if (!settingRow) return null;

  const loaded = { settings: JSON.parse(settingRow.value_json) };
  const stmt = conn.prepare('SELECT payload_json FROM records WHERE collection = ? ORDER BY sort_order ASC');
  for (const col of COLLECTIONS) {
    const rows = stmt.all(col);
    loaded[col] = rows.map((r) => JSON.parse(r.payload_json));
  }
  return enrichDefaults(loaded);
}

function ensureLoaded() {
  if (state) return state;
  const fromDb = loadFromSqlite();
  if (fromDb) {
    state = fromDb;
    return state;
  }

  // Di chuyển dữ liệu từ file JSON cũ nếu có, hoặc khởi tạo mới
  if (fs.existsSync(LEGACY_JSON_PATH)) {
    try {
      const legacy = JSON.parse(fs.readFileSync(LEGACY_JSON_PATH, 'utf8'));
      state = enrichDefaults(legacy);
      saveDb();
      return state;
    } catch (err) {
      console.warn('Không đọc được JSON cũ, khởi tạo SQLite mới:', err.message);
    }
  }

  state = enrichDefaults(createInitialData());
  saveDb();
  return state;
}

export function getDb() {
  return ensureLoaded();
}

export function saveDb() {
  if (!state) return;
  const conn = openSqlite();
  const stamp = nowVnString();

  conn.exec('BEGIN IMMEDIATE');
  try {
    conn
      .prepare('INSERT OR REPLACE INTO settings_kv (key, value_json, updated_at) VALUES (?, ?, ?)')
      .run('app_settings', JSON.stringify(state.settings), stamp);

    const delCol = conn.prepare('DELETE FROM records WHERE collection = ?');
    const insRec = conn.prepare(
      'INSERT INTO records (collection, id, sort_order, payload_json, updated_at) VALUES (?, ?, ?, ?, ?)'
    );

    for (const col of COLLECTIONS) {
      delCol.run(col);
      const list = Array.isArray(state[col]) ? state[col] : [];
      list.forEach((item, idx) => {
        const recId = String(item?.id || `${col}-${idx + 1}`);
        insRec.run(col, recId, idx, JSON.stringify(item), stamp);
      });
    }

    // Cập nhật bảng chỉ mục SQL phẳng cho dossiers (dễ truy vấn BI / Metabase / báo cáo SQL)
    conn.exec('DELETE FROM dossiers_index');
    const insDos = conn.prepare(`
      INSERT INTO dossiers_index (
        id, customer_name, phone, province, asset_type, vehicle_model,
        license_plate, loan_amount, status, advisor_name, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const d of state.dossiers || []) {
      insDos.run(
        d.id,
        d.customerName || '',
        d.phone || '',
        d.province || '',
        d.assetType || '',
        d.vehicleModel || '',
        d.licensePlate || '',
        Number(d.loanAmount) || 0,
        d.status || '',
        d.advisorName || '',
        d.createdAt || stamp
      );
    }

    conn.exec('COMMIT');
  } catch (err) {
    conn.exec('ROLLBACK');
    throw err;
  }
}

export function resetDb() {
  const prevUsers = state?.users;
  const prevSessionSecret = state?.settings?.sessionSecret;
  state = enrichDefaults(createInitialData());
  if (Array.isArray(prevUsers) && prevUsers.length) {
    state.users = prevUsers;
  }
  if (prevSessionSecret) {
    state.settings.sessionSecret = prevSessionSecret;
  }
  saveDb();
  return state;
}

export function getDbStats() {
  openSqlite();
  const sizeBytes = fs.existsSync(SQLITE_PATH) ? fs.statSync(SQLITE_PATH).size : 0;
  return {
    engine: 'SQLite 3 (WAL ACID · node:sqlite)',
    path: SQLITE_PATH,
    sizeKb: Math.round((sizeBytes / 1024) * 10) / 10,
  };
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
    id: `WH-${String(db.webhookLogs.length + 1).padStart(2, '0')}`,
    time: timeVnShort(),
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
