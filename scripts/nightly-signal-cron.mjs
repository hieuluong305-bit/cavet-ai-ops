#!/usr/bin/env node
/**
 * CavetAI Ops — Agent 01 Nightly Signal Scanner (01:00 VN Cron)
 * Hỗ trợ trực tiếp Apify Facebook Groups Scraper (gửi APIFY_API_TOKEN qua header Authorization: Bearer).
 */

const FEED_URL = (process.env.SOCIAL_LISTENING_FEED_URL || '').trim();
const APIFY_TOKEN = (process.env.APIFY_API_TOKEN || '').trim();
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

  const headers = { Accept: 'application/json' };
  try {
    if (new URL(FEED_URL).hostname === 'api.apify.com' && APIFY_TOKEN) {
      headers.Authorization = `Bearer ${APIFY_TOKEN}`;
    }
  } catch {}

  console.log('[SignalCron] Đang tải bài đăng thật từ Apify / Social Feed...');
  const feedRes = await fetch(FEED_URL, { headers });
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
    console.log('[SignalCron] Dataset hôm nay không có bài đăng mới.');
    return;
  }

  const ingestUrl = `${API_BASE}/api/webhooks/signal-ingest`;
  const res = await fetch(ingestUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-n8n-key': N8N_API_KEY,
    },
    body: JSON.stringify({ posts: posts.slice(0, 60), strictIntentFilter: true }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Signal ingest lỗi HTTP ${res.status}: ${body.error || 'unknown'}`);
  }
  console.log(`[SignalCron] Đọc ${posts.slice(0, 60).length} bài -> bỏ nhiễu/trùng -> thêm ${body.created?.length || 0} KHM thật (${body.engineMode}).`);
}

main().catch((err) => {
  console.error('[SignalCron Error]', err.message);
  process.exit(1);
});
