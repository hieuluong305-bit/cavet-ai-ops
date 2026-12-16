# CavetAI Ops — Hệ Thống AI Vận Hành 6 Agent Tìm Kiếm KHM Vay Cavet Xe Máy & Ô Tô

Nền tảng điều hành Production trọn gói cho doanh nghiệp cho vay cầm cố đăng ký (cavet) xe máy (3–50 triệu) và cavet ô tô (50 triệu – 2 tỷ), chỉ giữ cavet gốc không giữ xe.

## Tính năng cốt lõi (Production-Ready)

- **6 AI Agent khép kín**:
  1. **Agent 01 · Signal (Quét đêm)**: Theo dõi **56 hội nhóm** ô tô, xe máy & vay tiêu dùng; sáng ra sẵn danh sách KHM chấm điểm tín hiệu (0–100) kèm tin chào soạn sẵn.
  2. **Agent 02 · Giám đốc Chốt Đơn AI (24/7)**: Trực Fanpage Messenger & Website Live Chat Widget 24/7; định giá nhanh, xin SĐT, chốt lịch hẹn mang xe; **tự động chuyển người thật gọi lại** với các câu khó (xe đang trả góp ngân hàng, không chính chủ, nợ xấu CIC, vay >500 triệu).
  3. **Agent 03 · Agent Tư Vấn (Human-in-the-Loop)**: Lập bảng tính định giá & trả góp; bắt buộc Cố vấn con người kiểm tra & bấm **DUYỆT** mới gửi khách.
  4. **Agent 04 · Agent Tiếp Nhận + Gemini Vision OCR**: Nhận ghi chú từ nhóm Zalo / Telegram **hoặc ảnh chụp Cavet/CCCD** → tự đọc biển số, số khung, số máy nhập thẳng vào SQLite CRM (không ghi sổ gõ lại).
  5. **Agent 05 · Agent Chăm Sóc Zalo (ZNS/OA)**: Tự động lên lịch hỏi thăm `D+1` ngay khi hồ sơ chuyển `Đã giải ngân`, nhắc kỳ nhẹ nhàng `T-3`, xin giới thiệu & tái vay `D+30`.
  6. **Agent 06 · Agent Cộng Đồng & Tình Báo Đối Thủ**: Quản lý mạng lưới thợ sửa xe, chủ gara, người mê xe đa tỉnh; ghi nhận KHM giới thiệu & phân tích tin đối thủ kèm chiến lược phản đòn.
- **Cơ sở dữ liệu SQLite 3 WAL ACID** (`node:sqlite`, không cần biên dịch C++) kèm bảng chỉ mục phẳng `dossiers_index`.
- **Bảo mật & Phân quyền RBAC 3 vai trò** (`admin`, `advisor`, `sale`) bằng `scrypt` + `HMAC-SHA256` HttpOnly cookie.
- **Bộ kết nối gửi tin thật**: Gemini 4 Hydrogen (`@google/genai`), Meta Messenger Graph API v21, Zalo OA / ZNS API, Telegram Bot API, và Google Sheets Dual Driver (**Google Service Account REST API v4** trên VPS + `gsheets` CLI).
- **Quản trị nghiệp vụ động**: Tùy chỉnh trực tiếp **Bảng định giá 23+ dòng xe**, **Mạng lưới chi nhánh (PGD)** và **Tài khoản nhân sự** ngay trên giao diện Web App.
- **Tự động hóa & Đóng gói**: Kèm sẵn **3 file Workflow n8n JSON** (`/n8n`), `Dockerfile`, `docker-compose.yml` (chạy song song CavetAI Ops + n8n), `render.yaml` và [DEPLOY.md](./DEPLOY.md).

## Khởi chạy nhanh

```bash
cp .env.example .env
npm install
npm start
```

Xem hướng dẫn triển khai chi tiết lên VPS / Docker / Render và kết nối Meta, Zalo, Telegram, Google Sheets tại [DEPLOY.md](./DEPLOY.md).
