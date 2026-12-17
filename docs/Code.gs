/**
 * CavetAI Ops — Google Apps Script Bridge (Đồng bộ tự động 6 tab Google Sheets 100% MIỄN PHÍ)
 *
 * HƯỚNG DẪN DÁN TRONG 60 GIÂY:
 * 1. Mở bảng Google Sheets "CavetAI CRM — Vận Hành Tìm Kiếm KHM Vay Cavet Xe" của bạn.
 * 2. Vào menu: Tiện ích mở rộng (Extensions) -> Apps Script.
 * 3. Xóa mã mặc định, dán toàn bộ file này vào -> bấm Lưu (Ctrl+S).
 * 4. Bấm "Triển khai" (Deploy) -> "Tùy chọn triển khai mới" (New deployment) -> Loại: Ứng dụng web (Web app):
 *    - Thực thi với tư cách: Tôi (Me)
 *    - Người có quyền truy cập: Bất kỳ ai (Anyone)
 * 5. Copy đường link https://script.google.com/macros/s/.../exec dán vào ô "Google Sheets Auto-Sync URL"
 *    trong trang Quản trị của CavetAI Ops -> Mọi KHM, Lịch hẹn, Hồ sơ OCR, Chăm sóc Zalo tự đồng bộ 24/7!
 */

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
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

      // Xóa các dòng thừa cũ phía dưới nếu số dòng giảm đi
      var lastRow = sheet.getLastRow();
      if (lastRow > numRows) {
        sheet.getRange(numRows + 1, 1, lastRow - numRows, numCols).clearContent();
      }
    });

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, syncedAt: new Date().toISOString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, service: 'CavetAI Ops Google Sheets Sync Bridge' }))
    .setMimeType(ContentService.MimeType.JSON);
}
