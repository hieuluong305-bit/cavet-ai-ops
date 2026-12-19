import crypto from 'node:crypto';
import express from 'express';
import {
  agent1AnalyzeSignalPosts,
  agent2CloserReply,
  agent4OcrCavetImage,
  agent4ParseZaloIntake,
  agent5GenerateCareMessage,
} from './aiEngine.js';
import {
  downloadTelegramFileAsBase64,
  sendFacebookMessengerText,
  sendTelegramGroupMessage,
  sendZaloOaMessage,
} from './connectors.js';
import { addWebhookLog, flushDb, getDb, nextDocId, nowVnString, timeVnShort } from './db.js';
import { formatShortVnd, formatVnd } from './policy.js';

function safeEqual(a = '', b = '') {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (!bufA.length || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function createIntakeDossierFromParsed({ db, parsed, rawMessage, advisorName, groupName, sourceChannel, engineMode }) {
  const dossierId = nextDocId('dossiers', 'HS-2026-', 1);
  const dossier = {
    id: dossierId,
    createdAt: nowVnString(),
    zaloGroup: groupName,
    advisorName,
    customerName: parsed.customerName,
    phone: parsed.phone || 'Chưa bổ sung SĐT',
    province: parsed.province || 'TP.HCM',
    assetType: parsed.assetType,
    vehicleModel: parsed.vehicleModel,
    licensePlate: parsed.licensePlate || 'Chờ cập nhật biển số',
    chassisNumber: parsed.chassisNumber || '',
    engineNumber: parsed.engineNumber || '',
    color: parsed.color || '',
    cavetStatus: parsed.cavetStatus || 'Chính chủ, gốc đủ',
    loanAmount: parsed.loanAmount,
    status: parsed.status || 'Mới tiếp nhận',
    aiNotes: parsed.aiNotes || '',
    rawZaloMessage: rawMessage,
  };
  db.dossiers.unshift(dossier);

  db.zaloGroupFeed.push({
    id: nextDocId('zaloGroupFeed', 'ZG-', 1),
    time: timeVnShort(),
    sender: `${advisorName} (${sourceChannel})`,
    role: 'advisor',
    groupName,
    text: rawMessage,
  });

  const extraTech = dossier.chassisNumber
    ? `\n• Số khung: ${dossier.chassisNumber} | Số máy: ${dossier.engineNumber || '—'}`
    : '';
  const replyText = `Đã tự động nhập hồ sơ ${dossierId} vào CRM!\n• Khách: ${dossier.customerName} — ${dossier.phone} (${dossier.province})\n• Tài sản: ${dossier.vehicleModel} | Biển: ${dossier.licensePlate}${extraTech}\n• Số tiền: ${formatVnd(dossier.loanAmount)} | Trạng thái: ${dossier.status}${parsed.missingFields?.length ? `\nLưu ý bổ sung: ${parsed.missingFields.join(', ')}` : ''}`;

  db.zaloGroupFeed.push({
    id: nextDocId('zaloGroupFeed', 'ZG-', 1),
    time: timeVnShort(),
    sender: 'Agent Tiếp Nhận AI',
    role: 'agent',
    groupName,
    text: replyText,
    dossierId,
  });

  if (dossier.status === 'Đã giải ngân') {
    const careRes = await agent5GenerateCareMessage({
      dossier,
      milestone: 'D+1 Hỏi thăm sau giải ngân',
      settings: db.settings,
    });
    db.careTasks.unshift({
      id: nextDocId('careTasks', 'CS-', 501),
      dossierId: dossier.id,
      customerName: dossier.customerName,
      phone: dossier.phone,
      vehicleModel: dossier.vehicleModel,
      milestone: 'D+1 Hỏi thăm sau giải ngân',
      scheduledDate: nowVnString().slice(0, 10),
      message: careRes.message,
      customerReply: '',
      status: 'Chờ gửi hôm nay',
    });
  }

  addWebhookLog({
    channel: `${sourceChannel} Intake Webhook`,
    direction: 'INBOUND',
    status: '200 OK',
    summary: `Agent 4 (${engineMode}) tạo tự động ${dossierId} (${dossier.customerName} - ${dossier.vehicleModel})`,
  });
  await flushDb();

  return { dossier, replyText };
}

export function createWebhookRouter({ requireN8nKey }) {
  const router = express.Router();

  // 1. Facebook Fanpage Messenger — Verification Challenge (GET)
  router.get('/facebook', async (req, res) => {
    const db = getDb();
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && db.settings.fbVerifyToken && safeEqual(token, db.settings.fbVerifyToken)) {
      addWebhookLog({
        channel: 'Facebook Fanpage Webhook',
        direction: 'INBOUND',
        status: '200 VERIFIED',
        summary: 'Xác thực Meta Webhook thành công',
      });
      await flushDb();
      return res.status(200).send(challenge);
    }
    return res.status(403).json({ error: 'Verify token không khớp' });
  });

  // 2. Facebook Fanpage Messenger — Incoming Customer Message
  router.post('/facebook', async (req, res) => {
    try {
      const db = getDb();
      const body = req.body || {};
      const entry = body.entry?.[0]?.messaging?.[0];
      const senderId = entry?.sender?.id || body.senderId || '';
      const customerName = body.customerName || `Khách Fanpage #${String(senderId || Date.now()).slice(-4)}`;
      const messageText = entry?.message?.text || body.text || '';

      if (!messageText) {
        return res.status(200).json({ ok: true, ignored: true });
      }
      if (!senderId) {
        return res.status(400).json({ error: 'Thiếu senderId' });
      }

      let session = db.chatSessions.find((s) => s.externalId === senderId);
      if (!session) {
        session = {
          id: nextDocId('chatSessions', 'CHAT-', 201),
          externalId: senderId,
          channel: 'Fanpage Messenger',
          customerName,
          phone: '',
          vehicleModel: '',
          requestedAmount: 0,
          appointmentTime: '',
          branch: '',
          escalated: false,
          escalationUrgency: '',
          escalationReason: '',
          status: 'Đang tư vấn AI',
          updatedAt: nowVnString(),
          messages: [],
        };
        db.chatSessions.unshift(session);
      }

      session.messages.push({ role: 'customer', text: messageText, time: timeVnShort() });
      const aiRes = await agent2CloserReply({ session, userMessage: messageText, settings: db.settings });
      session.messages.push({ role: 'ai', text: aiRes.reply, time: timeVnShort(), isHandoff: aiRes.shouldEscalate });

      session.phone = aiRes.phone || session.phone;
      session.vehicleModel = aiRes.vehicleModel || session.vehicleModel;
      session.requestedAmount = aiRes.requestedAmount || session.requestedAmount;
      session.appointmentTime = aiRes.appointmentTime || session.appointmentTime;
      session.branch = aiRes.branch || session.branch;
      session.updatedAt = nowVnString();

      if (aiRes.shouldEscalate) {
        session.escalated = true;
        session.escalationUrgency = aiRes.escalationUrgency || 'CAO';
        session.escalationReason = aiRes.escalationReason;
        session.status = 'Chờ người thật gọi';
        if (db.settings.telegramBotToken && db.settings.telegramChatId) {
          await sendTelegramGroupMessage({
            chatId: db.settings.telegramChatId,
            botToken: db.settings.telegramBotToken,
            text: `CA KHÓ FANPAGE CẦN GỌI LẠI (${session.id})\nKhách: ${session.customerName} (${session.phone || 'chưa có SĐT'})\nXe: ${session.vehicleModel || 'Chưa rõ'} | ${formatShortVnd(session.requestedAmount)}\nLý do: ${aiRes.escalationReason}\nTin nhắn: ${messageText}`,
          }).catch(() => {});
        }
      } else if (aiRes.bookingConfirmed) {
        session.status = 'Đã chốt lịch hẹn';
      }

      const sendResult = await sendFacebookMessengerText({
        psid: senderId,
        text: aiRes.reply,
        pageAccessToken: db.settings.fbPageAccessToken,
      });

      addWebhookLog({
        channel: 'Facebook Fanpage Messenger',
        direction: aiRes.shouldEscalate ? 'ESCALATION' : 'INBOUND',
        status: sendResult.delivered ? 'LIVE SENT' : aiRes.shouldEscalate ? 'HANDOFF' : '200 OK',
        summary: `${customerName}: "${messageText.slice(0, 55)}" -> AI phản hồi (${aiRes.engineMode}${sendResult.delivered ? ' · đã gửi Meta API' : ''})`,
      });
      await flushDb();

      return res.json({
        ok: true,
        sessionId: session.id,
        reply: aiRes.reply,
        escalated: session.escalated,
        delivery: sendResult,
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  });

  // 3. Zalo OA Webhook — Incoming customer reply / care feedback or sales inquiry
  router.post('/zalo-oa', async (req, res) => {
    try {
      const db = getDb();
      const body = req.body || {};
      const senderId = body.sender?.id || body.phone || '';
      const customerName = body.customerName || `Khách Zalo #${String(senderId || Date.now()).slice(-4)}`;
      const text = body.message?.text || body.text || '';
      if (!text) return res.json({ ok: true, ignored: true });
      if (!senderId) return res.status(400).json({ error: 'Thiếu sender.id hoặc phone' });

      const careItem = db.careTasks.find((c) => (body.phone && c.phone === body.phone) || c.customerName === customerName);
      if (careItem) {
        careItem.customerReply = text;
        careItem.status = 'Khách có nhu cầu mới';
        addWebhookLog({
          channel: 'Zalo OA Care Webhook',
          direction: 'INBOUND',
          status: '200 OK',
          summary: `Phản hồi CSKH từ ${careItem.customerName}: "${text.slice(0, 70)}"`,
        });
        await flushDb();
        return res.json({ ok: true, routedTo: 'agent5_care', careTaskId: careItem.id });
      }

      let session = db.chatSessions.find((s) => s.externalId === senderId);
      if (!session) {
        session = {
          id: nextDocId('chatSessions', 'CHAT-', 201),
          externalId: senderId,
          channel: 'Zalo OA 24/7',
          customerName,
          phone: body.phone || '',
          vehicleModel: '',
          requestedAmount: 0,
          appointmentTime: '',
          branch: '',
          escalated: false,
          escalationUrgency: '',
          escalationReason: '',
          status: 'Đang tư vấn AI',
          updatedAt: nowVnString(),
          messages: [],
        };
        db.chatSessions.unshift(session);
      }

      session.messages.push({ role: 'customer', text, time: timeVnShort() });
      const aiRes = await agent2CloserReply({ session, userMessage: text, settings: db.settings });
      session.messages.push({ role: 'ai', text: aiRes.reply, time: timeVnShort(), isHandoff: aiRes.shouldEscalate });
      session.phone = aiRes.phone || session.phone;
      session.vehicleModel = aiRes.vehicleModel || session.vehicleModel;
      session.requestedAmount = aiRes.requestedAmount || session.requestedAmount;
      session.appointmentTime = aiRes.appointmentTime || session.appointmentTime;
      session.branch = aiRes.branch || session.branch;
      if (aiRes.shouldEscalate) {
        session.escalated = true;
        session.escalationReason = aiRes.escalationReason;
        session.status = 'Chờ người thật gọi';
      } else if (aiRes.bookingConfirmed) {
        session.status = 'Đã chốt lịch hẹn';
      }
      session.updatedAt = nowVnString();

      const delivery = await sendZaloOaMessage({
        userId: body.sender?.id,
        text: aiRes.reply,
        accessToken: db.settings.zaloOaAccessToken,
      });

      addWebhookLog({
        channel: 'Zalo OA Webhook',
        direction: 'INBOUND',
        status: delivery.delivered ? 'LIVE SENT' : '200 OK',
        summary: `${customerName} qua Zalo OA -> Agent 2 phản hồi tự động${delivery.delivered ? ' (đã gửi Zalo OA API)' : ''}`,
      });
      await flushDb();

      return res.json({ ok: true, routedTo: 'agent2_closer', sessionId: session.id, reply: aiRes.reply, delivery });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  });

  // 4. Zalo Group Internal Intake Webhook (bắt buộc xác thực secret hoặc user đăng nhập)
  router.post('/zalo-group', async (req, res) => {
    try {
      const db = getDb();
      const {
        secret = '',
        groupName = 'Zalo Tiếp Nhận Hồ Sơ - Webhook',
        advisorName = 'Cố vấn Zalo',
        message = '',
        imageBase64 = '',
        mimeType = 'image/jpeg',
        fileName = 'cavet-zalo.jpg',
      } = req.body || {};

      const headerSecret = req.headers['x-zalo-group-secret'] || secret;
      if (!req.user && db.settings.zaloGroupSecret && !safeEqual(headerSecret, db.settings.zaloGroupSecret)) {
        return res.status(403).json({ error: 'Zalo Group Webhook secret không hợp lệ' });
      }
      if (!message.trim() && !imageBase64) {
        return res.status(400).json({ error: 'Thiếu nội dung tin nhắn (message) hoặc ảnh cavet (imageBase64)' });
      }

      const result = imageBase64
        ? await agent4OcrCavetImage({
            imageBase64,
            mimeType,
            fileName,
            advisorNote: message,
            advisorName,
            groupName,
            settings: db.settings,
            catalog: db.vehicleCatalog,
          })
        : await agent4ParseZaloIntake({
            rawMessage: message,
            advisorName,
            groupName,
            settings: db.settings,
          });

      const { dossier, replyText } = await createIntakeDossierFromParsed({
        db,
        parsed: result.parsed,
        rawMessage: imageBase64 ? `[Ảnh Cavet: ${fileName}] ${message || '(OCR tự động)'}` : message,
        advisorName,
        groupName,
        sourceChannel: 'Zalo Group',
        engineMode: result.engineMode,
      });

      return res.json({ ok: true, dossier, zaloReplyText: replyText, engineMode: result.engineMode });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  });

  // 5. Telegram Group Bot Webhook (bắt buộc xác thực secret token hoặc user đăng nhập)
  router.post('/telegram-group', async (req, res) => {
    try {
      const db = getDb();
      const tgSecret = String(req.headers['x-telegram-bot-api-secret-token'] || '');
      if (!req.user && db.settings.telegramWebhookSecret && !safeEqual(tgSecret, db.settings.telegramWebhookSecret)) {
        return res.status(403).json({ error: 'Telegram secret token không khớp' });
      }

      const msg = req.body?.message || req.body?.channel_post || req.body || {};
      const chatId = msg.chat?.id || req.body?.chatId || '';
      const groupName = msg.chat?.title || req.body?.groupName || 'Nhóm Telegram Tiếp Nhận Hồ Sơ';
      const advisorName =
        [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' ') ||
        req.body?.advisorName ||
        'Cố vấn Telegram';
      const text = (msg.caption || msg.text || req.body?.text || '').trim();
      const photos = Array.isArray(msg.photo) ? msg.photo : [];

      let imagePayload = null;
      if (photos.length > 0 && db.settings.telegramBotToken) {
        const bestPhoto = photos[photos.length - 1];
        imagePayload = await downloadTelegramFileAsBase64({
          fileId: bestPhoto.file_id,
          botToken: db.settings.telegramBotToken,
        });
      } else if (req.body?.imageBase64) {
        imagePayload = {
          base64: req.body.imageBase64,
          mimeType: req.body.mimeType || 'image/jpeg',
          fileName: req.body.fileName || 'telegram-cavet.jpg',
        };
      }

      if (!text && !imagePayload) {
        return res.json({ ok: true, ignored: true });
      }

      const result = imagePayload
        ? await agent4OcrCavetImage({
            imageBase64: imagePayload.base64,
            mimeType: imagePayload.mimeType,
            fileName: imagePayload.fileName,
            advisorNote: text,
            advisorName,
            groupName,
            settings: db.settings,
            catalog: db.vehicleCatalog,
          })
        : await agent4ParseZaloIntake({
            rawMessage: text,
            advisorName,
            groupName,
            settings: db.settings,
          });

      const { dossier, replyText } = await createIntakeDossierFromParsed({
        db,
        parsed: result.parsed,
        rawMessage: imagePayload ? `[Ảnh Cavet Telegram: ${imagePayload.fileName}] ${text}` : text,
        advisorName,
        groupName,
        sourceChannel: 'Telegram Bot',
        engineMode: result.engineMode,
      });

      const delivery = await sendTelegramGroupMessage({
        chatId,
        text: replyText,
        botToken: db.settings.telegramBotToken,
      });

      return res.json({ ok: true, dossier, replyText, delivery, engineMode: result.engineMode });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  });

  // 6. Signal Nightly Feed Ingest & Apify Webhook (bắt buộc x-n8n-key hoặc user quản trị)
  router.post('/signal-ingest', requireN8nKey, async (req, res) => {
    try {
      const db = getDb();
      let posts = Array.isArray(req.body?.posts)
        ? req.body.posts
        : req.body?.text
        ? [req.body]
        : [];

      // Hỗ trợ webhook gốc từ Apify Actor run succeeded (resource.defaultDatasetId)
      const apifyDatasetId = String(req.body?.resource?.defaultDatasetId || '').trim();
      if (!posts.length && apifyDatasetId && /^[a-zA-Z0-9_-]+$/.test(apifyDatasetId)) {
        const headers = { Accept: 'application/json' };
        if ((db.settings.apifyApiToken || '').trim()) {
          headers.Authorization = `Bearer ${db.settings.apifyApiToken.trim()}`;
        }
        const dsRes = await fetch(`https://api.apify.com/v2/datasets/${encodeURIComponent(apifyDatasetId)}/items?limit=60`, { headers });
        if (!dsRes.ok) {
          return res.status(502).json({ error: `Không tải được Apify dataset ${apifyDatasetId} (HTTP ${dsRes.status})` });
        }
        const dsItems = await dsRes.json();
        posts = Array.isArray(dsItems) ? dsItems : [];
      }

      if (!posts.length) {
        return res.status(400).json({ error: 'Cần truyền mảng posts, trường text hoặc Apify resource.defaultDatasetId' });
      }

      const existingKeys = new Set(db.signalLeads.flatMap((l) => [l.postUrl, l.postExcerpt].filter(Boolean)));
      const freshPosts = posts.filter((p) => {
        const keyUrl = p.postUrl || p.url || p.topLevelUrl || '';
        const keyText = (p.postExcerpt || p.text || p.message || '').trim();
        return (!keyUrl || !existingKeys.has(keyUrl)) && (!keyText || !existingKeys.has(keyText));
      });

      const { leads, skippedNoise = 0, engineMode } = await agent1AnalyzeSignalPosts({
        rawPosts: freshPosts,
        groups: db.groups,
        settings: db.settings,
        strictIntentFilter: req.body?.strictIntentFilter !== false,
      });

      const baseSeq = nextDocId('signalLeads', 'SIG-', 101);
      const startNum = Number(baseSeq.replace('SIG-', '')) || 101;
      const created = leads.map((lead, idx) => ({
        id: `SIG-${String(startNum + idx).padStart(3, '0')}`,
        scannedAt: nowVnString(),
        ...lead,
        status: 'Chờ duyệt gửi',
      }));
      db.signalLeads.unshift(...created);

      addWebhookLog({
        channel: apifyDatasetId ? 'Apify Dataset Webhook' : 'Signal Feed Ingest Webhook',
        direction: 'INBOUND',
        status: '200 OK',
        summary: `Đọc ${posts.length} bài -> bỏ ${posts.length - freshPosts.length + skippedNoise} bài trùng/nhiễu -> Tạo ${created.length} KHM (${engineMode})`,
      });
      await flushDb();

      return res.json({ ok: true, created, rawCount: posts.length, skippedNoise, engineMode });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  });

  return router;
}
