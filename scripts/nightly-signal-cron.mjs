#!/usr/bin/env node
/**
 * CavetAI Ops — Agent 01 Nightly Signal Scanner (01:00 VN Cron)
 *
 * Chỉ xử lý dữ liệu THẬT (không tạo lead giả khi chưa gắn nguồn feed):
 *  1. Tải bài đăng thật từ SOCIAL_LISTENING_FEED_URL (Apify / n8n / webhook JSON).
 *  2. Đẩy thẳng sang Backend thật (CAVET_OPS_API_URL/api/webhooks/signal-ingest với header x-n8n-key).
 *  3. Nếu có GOOGLE_SHEETS_SCRIPT_URL và backend không tự sync, có thể gọi đồng bộ thêm.
 *  4. Không ghi đè file docs/live-signals.json bằng dữ liệu giả.
 */

const FEED_URL = (process.env.SOCIAL_LISTENING_FEED_URL || '').trim();
const API_BASE = (process.env.CAVET_OPS_API_URL || '').trim().replace(/\/$/, '');
const N8N_API_KEY = (process.env.N8N_API_KEY || '').trim();

async function main() {
  if (!FEED_URL) {
    console.log('[SignalCron] Chưa cấu hình SOCIAL_LISTENING_FEED_URL — bỏ qua quét để không tạo dữ liệu giả.');
    return;
  }
  if (!API_BASE || !N8N_API_KEY) {
    console.log('[SignalCron] Chưa cấu hình CAVET_OPS_API_URL hoặc N8N_API_KEY — không thể đẩy lead về server.');
    process.exitCode = 1;
    return;
  }

  console.log('[SignalCron] Đang tải bài đăng thật từ Social Listening Feed...');
  const feedRes = await fetch(FEED_URL, { headers: { Accept: 'application/json' } });
  if (!feedRes.ok) {
    throw new Error(`Feed HTTP ${feedRes.status}`);
  }
  const data = await feedRes.json();
  const posts = Array.isArray(data)
    ? data
    : Array.isArray(data.items)
    ? data.items
    : Array.isArray(data.posts)
    ? data.posts
    : [];

  if (!posts.length) {
    console.log('[SignalCron] Feed hôm nay không có bài đăng mới.');
    return;
  }

  const ingestUrl = `${API_BASE}/api/webhooks/signal-ingest`;
  const res = await fetch(ingestUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-n8n-key': N8N_API_KEY,
    },
    body: JSON.stringify({ posts: posts.slice(0, 25) }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Signal ingest lỗi HTTP ${res.status}: ${body.error || 'unknown'}`);
  }
  console.log(`[SignalCron] Đã đẩy ${posts.slice(0, 25).length} bài -> Tạo ${body.created?.length || 0} KHM thật (${body.engineMode}).`);
}

main().catch((err) => {
  console.error('[SignalCron Error]', err.message);
  process.exit(1);
});
