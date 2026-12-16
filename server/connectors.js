// Bộ kết nối gửi tin thật ra Facebook Fanpage Messenger, Zalo OA, Zalo ZNS & Telegram Bot API
// Tự động chạy Live khi có Token thật trong Cấu hình / .env, và chạy Dry-Run an toàn khi chưa cấu hình.

function normalizeVnPhone84(phone = '') {
  const digits = String(phone).replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('84')) return digits;
  if (digits.startsWith('0')) return '84' + digits.slice(1);
  return digits;
}

export async function sendFacebookMessengerText({ psid, text, pageAccessToken }) {
  const token = (pageAccessToken || process.env.FB_PAGE_ACCESS_TOKEN || '').trim();
  if (!token || !psid) {
    return {
      delivered: false,
      dryRun: true,
      provider: 'meta-graph-v21',
      reason: !token ? 'Chưa cấu hình FB_PAGE_ACCESS_TOKEN (chế độ mô phỏng)' : 'Thiếu PSID người nhận',
    };
  }

  const url = `https://graph.facebook.com/v21.0/me/messages?access_token=${encodeURIComponent(token)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_type: 'RESPONSE',
      recipient: { id: String(psid) },
      message: { text: String(text).slice(0, 2000) },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      delivered: false,
      dryRun: false,
      provider: 'meta-graph-v21',
      error: data.error?.message || `HTTP ${res.status}`,
    };
  }
  return {
    delivered: true,
    dryRun: false,
    provider: 'meta-graph-v21',
    messageId: data.message_id || '',
  };
}

export async function sendZaloOaMessage({ userId, text, accessToken }) {
  const token = (accessToken || process.env.ZALO_OA_ACCESS_TOKEN || '').trim();
  if (!token || !userId) {
    return {
      delivered: false,
      dryRun: true,
      provider: 'zalo-oa-v3',
      reason: !token ? 'Chưa cấu hình ZALO_OA_ACCESS_TOKEN (chế độ mô phỏng)' : 'Thiếu Zalo user_id',
    };
  }

  const res = await fetch('https://openapi.zalo.me/v3.0/oa/message/cs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      access_token: token,
    },
    body: JSON.stringify({
      recipient: { user_id: String(userId) },
      message: { text: String(text).slice(0, 2000) },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || (data.error !== undefined && data.error !== 0)) {
    return {
      delivered: false,
      dryRun: false,
      provider: 'zalo-oa-v3',
      error: data.message || `Zalo error ${data.error || res.status}`,
    };
  }
  return {
    delivered: true,
    dryRun: false,
    provider: 'zalo-oa-v3',
    messageId: data.data?.message_id || '',
  };
}

export async function sendZaloZnsTemplate({ phone, templateId, templateData = {}, trackingId = '', accessToken }) {
  const token = (accessToken || process.env.ZALO_OA_ACCESS_TOKEN || '').trim();
  const formattedPhone = normalizeVnPhone84(phone);
  if (!token || !templateId || !formattedPhone) {
    return {
      delivered: false,
      dryRun: true,
      provider: 'zalo-zns',
      reason: !token
        ? 'Chưa cấu hình ZALO_OA_ACCESS_TOKEN (đã ghi nhật ký gửi mô phỏng)'
        : !templateId
        ? 'Chưa khai báo Zalo ZNS Template ID'
        : 'Số điện thoại không hợp lệ',
    };
  }

  const res = await fetch('https://business.openapi.zalo.me/message/template', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      access_token: token,
    },
    body: JSON.stringify({
      phone: formattedPhone,
      template_id: String(templateId),
      template_data: templateData,
      tracking_id: trackingId || `cavet_${Date.now()}`,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || (data.error !== undefined && data.error !== 0)) {
    return {
      delivered: false,
      dryRun: false,
      provider: 'zalo-zns',
      error: data.message || `ZNS error ${data.error || res.status}`,
    };
  }
  return {
    delivered: true,
    dryRun: false,
    provider: 'zalo-zns',
    messageId: data.data?.msg_id || '',
  };
}

export async function sendTelegramGroupMessage({ chatId, text, botToken }) {
  const token = (botToken || process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!token || !chatId) {
    return { delivered: false, dryRun: true, provider: 'telegram-bot-api' };
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: String(text).slice(0, 4000),
    }),
  });
  const data = await res.json().catch(() => ({}));
  return {
    delivered: Boolean(res.ok && data.ok),
    dryRun: false,
    provider: 'telegram-bot-api',
    messageId: data.result?.message_id || '',
    error: data.ok ? undefined : data.description,
  };
}

export async function downloadTelegramFileAsBase64({ fileId, botToken }) {
  const token = (botToken || process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!token || !fileId) return null;

  const infoRes = await fetch(`https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`);
  const info = await infoRes.json().catch(() => ({}));
  const filePath = info?.result?.file_path;
  if (!filePath) return null;

  const binRes = await fetch(`https://api.telegram.org/file/bot${token}/${filePath}`);
  if (!binRes.ok) return null;
  const buf = Buffer.from(await binRes.arrayBuffer());
  const mimeType = filePath.endsWith('.png') ? 'image/png' : 'image/jpeg';
  return {
    base64: buf.toString('base64'),
    mimeType,
    fileName: filePath.split('/').pop() || 'telegram-cavet.jpg',
  };
}
