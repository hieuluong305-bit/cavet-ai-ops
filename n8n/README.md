# Bộ 3 Workflow n8n Tự Động Hóa Cho CavetAI Ops

Thư mục này chứa 3 file workflow n8n chuẩn JSON sẵn sàng import trực tiếp vào n8n (`Workflows -> Import from File`):

1. **`01_signal_nightly_scan_56_groups.json`** *(Agent 1 — Quét đêm 01:00 giờ VN)*:
   - Tự động lấy danh sách 56 hội nhóm đang bật từ `GET /api/n8n/groups`
   - Đọc bài đăng mới từ nguồn Social Listening / Apify của bạn
   - Lọc nhiễu theo bộ từ khóa vay cavet xe máy / ô tô
   - Đẩy về `POST /api/webhooks/signal-ingest` để sáng ra có sẵn danh sách KHM & tin chào soạn sẵn.

2. **`02_telegram_zalo_cavet_intake_ocr.json`** *(Agent 4 — Cầu nối Nhóm Zalo / Telegram OCR)*:
   - Nhận tin nhắn văn bản hoặc ảnh chụp cavet từ cầu nối nhóm Zalo / Telegram Bot
   - Chuyển sang `POST /api/webhooks/telegram-group` hoặc `/api/webhooks/zalo-group` để Gemini Vision OCR bóc tách biển số, số khung, số máy & tạo hồ sơ SQLite CRM tự động.

3. **`03_zalo_zns_post_disbursement_care.json`** *(Agent 5 — Chăm sóc Zalo ZNS 09:00 hằng ngày)*:
   - Lấy danh sách lịch chăm sóc đến hạn (`D+1`, `T-3`, `D+30`) từ `GET /api/n8n/care-due`
   - Chuẩn hóa SĐT Việt Nam sang `84xxxxxxxxx`, gọi Zalo ZNS chính thức
   - Đánh dấu hoàn tất về `POST /api/n8n/care-done/:id`.

## Biến môi trường cần khai báo trong n8n (Settings -> Variables / docker-compose)
- `CAVET_OPS_URL`: `http://cavet-ai-ops:3456` (nếu chạy chung `docker-compose.yml`) hoặc `https://ops.tencongty.vn`
- `N8N_API_KEY`: khớp với `N8N_API_KEY` trong CavetAI Ops (mặc định `cavet_n8n_ops_2026`)
- `SOCIAL_LISTENING_FEED_URL`: URL API Apify / Social Listening của bạn
- `ZALO_OA_ACCESS_TOKEN`, `ZALO_ZNS_TEMPLATE_D1`, `ZALO_ZNS_TEMPLATE_T3`
