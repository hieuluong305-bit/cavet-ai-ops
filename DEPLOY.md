# Hướng Dẫn Triển Khai CavetAI Ops Lên Production (5 Phút)

## Cách 1: Triển khai 1 lệnh trên VPS Việt Nam / Singapore bằng Docker Compose (Khuyên dùng — chạy cả Web App + n8n)

```bash
# 1. Clone repo từ GitHub lên VPS Ubuntu
git clone https://github.com/hieuluong305-bit/cavet-ai-ops.git
cd cavet-ai-ops

# 2. Tạo file .env và điền các API Key thực tế của công ty bạn
cp .env.example .env
nano .env

# 3. Khởi chạy cả CavetAI Ops (cổng 3456) và n8n (cổng 5678)
docker compose up -d --build
```

Sau đó trỏ tên miền (ví dụ `ops.tencongty.vn` → cổng `3456`, `n8n.tencongty.vn` → cổng `5678`) qua **Caddy / Nginx Proxy Manager / Cloudflare Tunnel** để có SSL HTTPS tự động.

---

## Cách 2: Deploy 1-Click lên Render.com (Không cần quản trị VPS)
1. Vào [Render Dashboard](https://dashboard.render.com) → chọn **New + → Blueprint**.
2. Chọn repository `hieuluong305-bit/cavet-ai-ops` — Render tự đọc sẵn file `render.yaml` (vùng Singapore + ổ đĩa lưu SQLite bền bỉ).
3. Điền các biến bí mật (`GEMINI_API_KEY`, `GOOGLE_SERVICE_ACCOUNT_JSON`, `FB_PAGE_ACCESS_TOKEN`, `ZALO_OA_ACCESS_TOKEN`, `TELEGRAM_BOT_TOKEN`) rồi bấm **Apply**.

---

## Cấu hình 5 kết nối thực tế sau khi có HTTPS

### 1. Tài khoản đăng nhập RBAC mặc định (hãy đổi mật khẩu ngay sau khi lên VPS!)
| Vai trò | Tài khoản | Mật khẩu mặc định | Quyền hạn |
|---|---|---|---|
| **Giám đốc / Admin** | `admin` | `Cavet@2026` | Toàn quyền cấu hình, bảng định giá, chi nhánh, phân quyền, duyệt |
| **Cố vấn duyệt** | `covan` | `Covan@2026` | Duyệt Agent 3 (HITL), xử lý ca khó Agent 2, đổi trạng thái hồ sơ CRM |
| **Sale hiện trường** | `sale` | `Sale@2026` | Xem Agent 1 Signal, gửi Zalo/OCR Agent 4, cộng đồng Agent 6 (không được tự duyệt) |

### 2. Bật đồng bộ Google Sheets 24/7 trên VPS (Google Service Account)
1. Vào Google Cloud Console → bật **Google Sheets API** → tạo **Service Account** → tải file key `.json`.
2. Mở bảng **CavetAI CRM** trên Google Sheets → bấm **Chia sẻ (Share)** → dán `client_email` của Service Account với quyền **Người chỉnh sửa (Editor)**.
3. Dán toàn bộ nội dung file JSON vào `GOOGLE_SERVICE_ACCOUNT_JSON` (trong `.env` hoặc màn hình **Cấu hình → AI, Token & Webhook**). Hệ thống tự chuyển sang Google Sheets REST API v4.

### 3. Nối Facebook Fanpage Messenger (Agent 2)
- Meta for Developers → Messenger → Webhooks:
  - Callback URL: `https://ops.tencongty.vn/api/webhooks/facebook`
  - Verify Token: `cavet_ai_verify_2026`
  - Subscribe field: `messages`
- Tạo Page Access Token và điền vào `FB_PAGE_ACCESS_TOKEN`.

### 4. Nối Telegram Group Bot Đọc Ảnh Cavet OCR (Agent 4 — miễn phí 100%)
1. Nhắn `@BotFather` trên Telegram → `/newbot` → lấy `TELEGRAM_BOT_TOKEN`, tắt Group Privacy (`/setprivacy -> Disable`) rồi thêm Bot vào nhóm tiếp nhận hồ sơ nội bộ.
2. Đăng ký webhook 1 lệnh:
```bash
curl -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://ops.tencongty.vn/api/webhooks/telegram-group","secret_token":"cavet_tg_secret_2026"}'
```
Từ đó, cố vấn chỉ cần chụp ảnh cavet + gõ SĐT & số tiền vào nhóm Telegram → Gemini Vision OCR tự đọc biển số, số khung, số máy, tạo hồ sơ trong SQLite CRM và báo mã hồ sơ ngay trong nhóm!

### 5. Import 3 Workflow tự động vào n8n
Mở n8n (`http://VPS_IP:5678`) → **Workflows → Import from File** và nạp 3 file trong thư mục `/n8n/`:
- `01_signal_nightly_scan_56_groups.json`
- `02_telegram_zalo_cavet_intake_ocr.json`
- `03_zalo_zns_post_disbursement_care.json`
