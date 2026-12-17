/**
 * CavetAI Ops — Cấu hình công khai cho Trang Định Giá 15 Giây (dinh-gia.html)
 *
 * Chỉ cần điền Link Google Apps Script Web App của bạn vào `sheetsScriptUrl` bên dưới
 * (không điền mật khẩu hay API key bí mật vào đây!). Khi khách lạ từ Facebook Ads / TikTok / CTV
 * bấm vào trang dinh-gia.html trên điện thoại của họ và để lại SĐT, hệ thống sẽ tự bắn thẳng
 * về Google Sheets 6 tab + reo chuông Telegram cho Sale gọi trong 3 phút!
 */
window.CAVET_PUBLIC_CONFIG = {
  brandName: 'CavetAI Finance',
  hotline: '1900 8868',
  zaloPhone: '0909886868',
  sheetsScriptUrl: '', // Dán link https://script.google.com/macros/s/.../exec sau khi Deploy Code.gs
  branches: [
    'PGD TP.HCM — 285 Cộng Hòa, Tân Bình & 120 Võ Văn Ngân, Thủ Đức',
    'PGD Hà Nội — 168 Cầu Giấy & 88 Quang Trung, Hà Đông',
    'PGD Bình Dương — 412 Đại Lộ Bình Dương, Thủ Dầu Một',
    'PGD Đồng Nai — 95 Phạm Văn Thuận, Biên Hòa',
    'PGD Đà Nẵng — 210 Nguyễn Văn Linh, Hải Châu',
    'PGD Cần Thơ — 118 Đường 30/4, Ninh Kiều',
  ],
};
