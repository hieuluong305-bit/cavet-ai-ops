/**
 * CavetAI Ops — Google Apps Script Bridge v2 (MIỄN PHÍ 24/7)
 * Chức năng:
 *  1. Tự động đồng bộ toàn bộ 6 tab Google Sheets từ Dashboard CavetAI Ops.
 *  2. Nhận Lead trực tiếp từ Trang Công Khai "Định Giá Cavet 15 Giây" (dinh-gia.html)
 *     kể cả khi khách lạ mở trên điện thoại từ Facebook Ads / TikTok / Link CTV Gara!
 *  3. Tự động bắn CHUÔNG BÁO NỔ ĐƠN về Telegram của Sale trong 2 giây (bảo mật token trên máy chủ Google).
 *
 * HƯỚNG DẪN CÀI TRONG 60 GIÂY:
 *  1. Mở Google Sheet "CavetAI CRM — Vận Hành Tìm Kiếm KHM Vay Cavet Xe".
 *  2. Tiện ích mở rộng (Extensions) -> Apps Script -> Dán toàn bộ file này -> Lưu (Ctrl+S).
 *  3. (Tùy chọn báo nổ đơn Telegram) Điền TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID ngay bên dưới.
 *  4. Bấm "Triển khai" (Deploy) -> "Tùy chọn triển khai mới" -> Loại: Ứng dụng web (Web app):
 *     - Thực thi với tư cách: Tôi (Me)
 *     - Người có quyền truy cập: Bất kỳ ai (Anyone)
 *  5. Copy link https://script.google.com/macros/s/.../exec dán vào:
 *     - Ô "Google Sheets Auto-Sync URL" trong Dashboard, và
 *     - File docs/public-config.js (để trang dinh-gia.html tự đẩy Lead của khách lạ về Sheet + Telegram 24/7).
 */

var TELEGRAM_BOT_TOKEN = ''; // VD: '7123456789:AAH...' (để trống nếu chưa dùng Telegram)
var TELEGRAM_CHAT_ID = '';   // VD: '-1001234567890' hoặc chat ID cá nhân của Sale

function notifyTelegramLead_(lead) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;
  try {
    var msg =
      '🔥 *NỔ ĐƠN MỚI — HẠNG ' + (lead.grade || 'A') + '*\n' +
      '👤 Khách: *' + (lead.customerName || 'Khách Định Giá') + '*\n' +
      '📞 SĐT/Zalo: `' + (lead.phone || 'Chưa nhập') + '`\n' +
      '🚗 Xe: *' + (lead.vehicleModel || '') + '* (' + (lead.cavetStatus || 'Chính chủ') + ')\n' +
      '💰 Nhu cầu: *' + (lead.amountFormatted || '') + '* (' + (lead.termMonths || 12) + ' tháng)\n' +
      '📍 Khu vực: ' + (lead.province || 'Chưa rõ') + '\n' +
      '🗓 Lịch hẹn: ' + (lead.appointmentTime || 'Gọi lại ngay trong 3 phút') + '\n' +
      '🏷 Nguồn: ' + (lead.source || 'Trang Định Giá 15s') + (lead.refCode ? ' | CTV: *' + lead.refCode + '*' : '') + '\n' +
      '⚡ _Gọi chốt ngay trong 3 phút để đạt tỷ lệ giải ngân cao nhất!_';

    UrlFetchApp.fetch('https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/sendMessage', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: msg,
        parse_mode: 'Markdown',
      }),
      muteHttpExceptions: true,
    });
  } catch (e) {
    Logger.log('Telegram error: ' + e);
  }
}

function appendPublicLead_(ss, lead) {
  var vnTime = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
  var leadId = lead.id || ('WEB-' + String(Date.now()).slice(-5));

  // 1. Ghi vào Tab 2_ChotDon_LichHen
  var s2 = ss.getSheetByName('2_ChotDon_LichHen') || ss.insertSheet('2_ChotDon_LichHen');
  s2.appendRow([
    leadId,
    (lead.source || 'Định Giá 15s') + (lead.refCode ? ' (CTV: ' + lead.refCode + ')' : ''),
    lead.customerName || 'Khách Định Giá',
    "'" + (lead.phone || ''),
    lead.vehicleModel || '',
    lead.amountFormatted || String(lead.requestedAmount || 0),
    lead.appointmentTime || 'Gọi trong 3 phút',
    lead.province || '',
    lead.escalated ? 'CÓ' : 'Không',
    'Hạng ' + (lead.grade || 'A') + ' · ' + (lead.cavetStatus || 'Chính chủ') + (lead.note ? ' · ' + lead.note : ''),
    lead.escalated ? 'Chờ người thật gọi' : 'Mới đăng ký (Gọi <3p)',
  ]);

  // 2. Nếu Hạng A hoặc có SĐT -> ghi luôn vào Tab 4_HoSo_TiepNhan_CRM để Sale không bỏ sót
  if (lead.phone) {
    var s4 = ss.getSheetByName('4_HoSo_TiepNhan_CRM') || ss.insertSheet('4_HoSo_TiepNhan_CRM');
    s4.appendRow([
      'HS-' + leadId,
      vnTime,
      lead.source || 'Trang Định Giá 15s',
      lead.refCode ? 'CTV: ' + lead.refCode : 'Tự động Web',
      lead.customerName || 'Khách Định Giá',
      "'" + (lead.phone || ''),
      lead.province || '',
      lead.assetType || 'Xe máy',
      lead.vehicleModel || '',
      'Chờ chụp tại PGD',
      lead.cavetStatus || 'Chính chủ, gốc đủ',
      lead.amountFormatted || String(lead.requestedAmount || 0),
      'Mới tiếp nhận',
      'Lead Hạng ' + (lead.grade || 'A') + ' từ Landing Page Định Giá 15s' + (lead.refCode ? ' · Hoa hồng CTV: ' + lead.refCode : ''),
    ]);
  }

  notifyTelegramLead_(lead);
  return { ok: true, mode: 'public_lead', id: leadId, receivedAt: vnTime };
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    // Chế độ A: Khách lạ điền form trên Trang Định Giá 15 Giây (dinh-gia.html)
    if (payload.type === 'public_lead' && payload.lead) {
      var resLead = appendPublicLead_(ss, payload.lead);
      return ContentService
        .createTextOutput(JSON.stringify(resLead))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Chế độ B: Đồng bộ toàn bộ 6 tab từ Dashboard CavetAI Ops
    var tabs = payload.tabs || {};
    Object.keys(tabs).forEach(function (sheetName) {
      var rows = tabs[sheetName];
      if (!Array.isArray(rows) || rows.length === 0) return;

      var sheet = ss.getSheetByName(sheetName);
      if (!sheet) {
        sheet = ss.insertSheet(sheetName);
      }

      var numRows = rows.length;
      var numCols = rows[0].length;
      sheet.getRange(1, 1, numRows, numCols).setValues(rows);

      var lastRow = sheet.getLastRow();
      if (lastRow > numRows) {
        sheet.getRange(numRows + 1, 1, lastRow - numRows, numCols).clearContent();
      }
    });

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, mode: 'full_sync', syncedAt: new Date().toISOString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, service: 'CavetAI Ops Lead Capture & 6-Tab Sheets Bridge v2' }))
    .setMimeType(ContentService.MimeType.JSON);
}
