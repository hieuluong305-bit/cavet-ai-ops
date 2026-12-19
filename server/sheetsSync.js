import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { addWebhookLog, flushDb, getDb, nowVnString } from './db.js';

const execFileAsync = promisify(execFile);

function fmtNumber(n) {
  return new Intl.NumberFormat('vi-VN').format(Number(n) || 0);
}

function buildSixTabPayloads(db) {
  return [
    {
      sheetName: '1_Signal_KHM_Sang',
      range: `1_Signal_KHM_Sang!A1:L${db.signalLeads.length + 1}`,
      values: [
        ['Mã Signal', 'Ngày quét', 'Hội nhóm nguồn', 'Tên nick / KHM', 'Tỉnh/TP', 'Loại tài sản', 'Dòng xe / Đời xe', 'Nhu cầu vay (VNĐ)', 'Điểm tín hiệu', 'Trích đoạn nhu cầu', 'Tin chào AI soạn sẵn', 'Trạng thái'],
        ...db.signalLeads.map((l) => [
          l.id, l.scannedAt, l.groupName, l.customerName, l.province, l.assetType,
          l.vehicleModel, fmtNumber(l.requestedAmount), String(l.signalScore),
          l.postExcerpt, l.draftGreeting, l.status,
        ]),
      ],
    },
    {
      sheetName: '2_ChotDon_LichHen',
      range: `2_ChotDon_LichHen!A1:K${db.chatSessions.length + 1}`,
      values: [
        ['Mã phiên', 'Kênh', 'Tên khách', 'Số điện thoại', 'Loại xe / Đời xe', 'Số tiền cần vay (VNĐ)', 'Thời gian hẹn mang xe', 'Chi nhánh / Khu vực', 'Chuyển người thật?', 'Lý do chuyển / Ghi chú', 'Trạng thái'],
        ...db.chatSessions.map((s) => [
          s.id, s.channel, s.customerName, s.phone || 'Chưa cung cấp', s.vehicleModel || '',
          fmtNumber(s.requestedAmount), s.appointmentTime || '', s.branch || '',
          s.escalated ? `CÓ${s.escalationUrgency ? ' - ' + s.escalationUrgency : ''}` : 'Không',
          s.escalationReason || (s.messages?.[s.messages.length - 1]?.text || '').slice(0, 120),
          s.status,
        ]),
      ],
    },
    {
      sheetName: '3_Duyet_TuVan',
      range: `3_Duyet_TuVan!A1:K${db.approvals.length + 1}`,
      values: [
        ['Mã phiếu duyệt', 'Mã KHM', 'Tên khách', 'Kênh gửi', 'Tài sản & Định giá', 'Hạn mức đề xuất (VNĐ)', 'Kỳ hạn & Trả góp dự kiến', 'Nội dung tư vấn AI soạn', 'Cố vấn duyệt', 'Thời gian duyệt', 'Trạng thái'],
        ...db.approvals.map((a) => [
          a.id, a.leadId || '', a.customerName, a.channel, a.assetSummary,
          fmtNumber(a.proposedAmount), `${a.termMonths} tháng — ~${fmtNumber(a.estimatedMonthly)}đ/tháng`,
          a.draftMessage, a.advisorName || 'Chưa duyệt', a.approvedAt || '', a.status,
        ]),
      ],
    },
    {
      sheetName: '4_HoSo_TiepNhan_CRM',
      range: `4_HoSo_TiepNhan_CRM!A1:N${db.dossiers.length + 1}`,
      values: [
        ['Mã hồ sơ', 'Ngày tiếp nhận', 'Nguồn nhóm Zalo', 'Cố vấn gửi', 'Họ tên KHM', 'Số điện thoại', 'Tỉnh/TP', 'Loại xe', 'Dòng xe / Năm SX', 'Biển số xe', 'Tình trạng cavet', 'Số tiền vay (VNĐ)', 'Trạng thái hồ sơ', 'Ghi chú bóc tách AI'],
        ...db.dossiers.map((d) => [
          d.id, d.createdAt, d.zaloGroup, d.advisorName, d.customerName, d.phone,
          d.province, d.assetType, d.vehicleModel, d.licensePlate, d.cavetStatus,
          fmtNumber(d.loanAmount), d.status,
          d.chassisNumber ? `${d.aiNotes} | SK: ${d.chassisNumber} | SM: ${d.engineNumber || ''}` : d.aiNotes,
        ]),
      ],
    },
    {
      sheetName: '5_ChamSoc_Zalo',
      range: `5_ChamSoc_Zalo!A1:J${db.careTasks.length + 1}`,
      values: [
        ['Mã chăm sóc', 'Mã hồ sơ', 'Họ tên khách', 'SĐT / Zalo', 'Dòng xe', 'Mốc chăm sóc', 'Ngày dự kiến gửi', 'Nội dung tin nhắn Zalo', 'Phản hồi / Nhu cầu mới', 'Trạng thái'],
        ...db.careTasks.map((c) => [
          c.id, c.dossierId || '', c.customerName, c.phone, c.vehicleModel,
          c.milestone, c.scheduledDate, c.message, c.customerReply || '', c.status,
        ]),
      ],
    },
    {
      sheetName: '6_CongDong_DoiThu',
      range: `6_CongDong_DoiThu!A1:J${db.communityPartners.length + db.competitorIntel.length + 1}`,
      values: [
        ['Mã mục', 'Phân loại', 'Họ tên / Đối thủ', 'Vai trò / Thương hiệu', 'Tỉnh/TP', 'Kênh / Nhóm', 'Nội dung chi tiết / Chính sách đối thủ', 'Số khách giới thiệu', 'Mức ưu tiên', 'Trạng thái'],
        ...db.communityPartners.map((p) => [
          p.id, 'Đối tác Cộng đồng', p.name, p.role, p.province, p.channel,
          p.notes, String(p.referralsCount || 0), p.priority, p.status,
        ]),
        ...db.competitorIntel.map((i) => [
          i.id, 'Tin tình báo Đối thủ', i.competitor, i.segment, i.province, i.source,
          `${i.detail} | Phản ứng: ${i.counterStrategy}`, '0', i.priority, i.status,
        ]),
      ],
    },
  ];
}

// Driver 1: Google Service Account RS256 JWT -> Sheets API v4
function loadServiceAccountCreds(settings) {
  const inlineRaw = (settings?.googleServiceAccountJson || process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '').trim();
  if (inlineRaw) return JSON.parse(inlineRaw);
  const filePath = (process.env.GOOGLE_SERVICE_ACCOUNT_FILE || '').trim();
  if (filePath && fs.existsSync(filePath)) return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return null;
}

async function getGoogleServiceAccountToken(creds) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claim = Buffer.from(
    JSON.stringify({
      iss: creds.client_email,
      scope: 'https://www.googleapis.com/auth/spreadsheets',
      aud: creds.token_uri || 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  ).toString('base64url');

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const signature = signer.sign(creds.private_key, 'base64url');
  const tokenRes = await fetch(creds.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${header}.${claim}.${signature}`,
    }),
  });
  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(`Google Service Account OAuth lỗi: ${tokenData.error_description || tokenRes.status}`);
  }
  return tokenData.access_token;
}

async function syncViaServiceAccount(sheetId, payloads, creds) {
  const accessToken = await getGoogleServiceAccountToken(creds);
  // Xóa vùng cũ trước khi ghi lại để đồng bộ sạch khi hồ sơ giảm
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values:batchClear`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      ranges: payloads.map((p) => `${p.sheetName}!A1:N1000`),
    }),
  }).catch(() => {});

  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values:batchUpdate`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data: payloads.map((p) => ({
        range: p.range,
        majorDimension: 'ROWS',
        values: p.values,
      })),
    }),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error?.message || `Sheets API HTTP ${res.status}`);
  return `Google Sheets API v4 updated ${out.totalUpdatedCells || 0} cells (${creds.client_email})`;
}

// Driver 2: Google Apps Script Bridge Web App (miễn phí 24/7, không cần Service Account key)
async function syncViaAppsScript(scriptUrl, payloads) {
  const tabs = {};
  for (const p of payloads) {
    tabs[p.sheetName] = p.values;
  }
  const res = await fetch(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'follow',
    body: JSON.stringify({ type: 'full_sync', tabs }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Apps Script Bridge HTTP ${res.status}`);
  try {
    const data = JSON.parse(text);
    if (data && data.ok === false) throw new Error(data.error || 'Apps Script báo lỗi');
    return `Apps Script Bridge synced (${data.syncedAt || 'ok'})`;
  } catch (err) {
    if (err.message.includes('Apps Script báo lỗi')) throw err;
    return `Apps Script Bridge HTTP ${res.status}`;
  }
}

export async function pushPublicLeadToSheetsBridge(lead) {
  const db = getDb();
  const scriptUrl = (db.settings?.sheetsScriptUrl || process.env.GOOGLE_SHEETS_SCRIPT_URL || '').trim();
  if (!scriptUrl) return { delivered: false, reason: 'Chưa cấu hình Google Apps Script URL' };
  try {
    const res = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'follow',
      body: JSON.stringify({ type: 'public_lead', lead }),
    });
    return { delivered: res.ok, status: res.status };
  } catch (err) {
    return { delivered: false, error: err.message };
  }
}

// Driver 3: Local OAuth CLI fallback (chỉ khi chạy máy local có sẵn gsheets)
async function syncViaGsheetsCli(sheetId, payloads) {
  const batchOps = payloads.map((p) => ({ op: 'write', range: p.range, data: p.values }));
  const tmpFile = path.join(os.tmpdir(), `cavet-sheets-sync-${Date.now()}.json`);
  fs.writeFileSync(tmpFile, JSON.stringify(batchOps, null, 2), 'utf8');
  try {
    const { stdout } = await execFileAsync('gsheets', ['mutate', 'batch', sheetId, '-f', tmpFile], {
      timeout: 25000,
    });
    return stdout.trim();
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
}

export async function syncAllToGoogleSheets() {
  const db = getDb();
  const sheetId = (db.settings?.googleSheetId || '').trim();
  const scriptUrl = (db.settings?.sheetsScriptUrl || process.env.GOOGLE_SHEETS_SCRIPT_URL || '').trim();
  if (!sheetId && !scriptUrl) {
    throw new Error('Chưa cấu hình Google Sheet ID hoặc Apps Script Web App URL trong phần Cài đặt.');
  }

  const payloads = buildSixTabPayloads(db);
  let syncDriver = '';
  let outputMsg = '';

  const saCreds = loadServiceAccountCreds(db.settings);
  if (saCreds && saCreds.client_email && saCreds.private_key && sheetId) {
    syncDriver = 'google-service-account-v4';
    outputMsg = await syncViaServiceAccount(sheetId, payloads, saCreds);
  } else if (scriptUrl) {
    syncDriver = 'apps-script-bridge';
    outputMsg = await syncViaAppsScript(scriptUrl, payloads);
  } else {
    try {
      syncDriver = 'gsheets-cli';
      outputMsg = await syncViaGsheetsCli(sheetId, payloads);
    } catch (_err) {
      throw new Error(
        'Chưa gắn cầu nối Google Sheets! Vui lòng dán link Apps Script Web App (từ file google-apps-script/Code.gs) vào ô "Google Sheets Apps Script URL" trong Cấu hình, hoặc gắn Service Account JSON.'
      );
    }
  }

  db.settings.lastSheetSyncAt = nowVnString();
  await flushDb();
  addWebhookLog({
    channel: `Google Sheets Sync (${syncDriver})`,
    direction: 'OUTBOUND',
    status: '200 OK',
    summary: `Đồng bộ 6 tab CRM (${db.signalLeads.length} Signal, ${db.chatSessions.length} Chốt đơn, ${db.approvals.length} Duyệt, ${db.dossiers.length} Hồ sơ, ${db.careTasks.length} CSKH, ${db.communityPartners.length + db.competitorIntel.length} Cộng đồng/Đối thủ)`,
  });

  return {
    syncedAt: db.settings.lastSheetSyncAt,
    syncDriver,
    spreadsheetUrl: sheetId ? `https://docs.google.com/spreadsheets/d/${sheetId}/edit` : '',
    cliOutput: outputMsg,
  };
}
