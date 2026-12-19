(function () {
  const scriptEl = document.currentScript;
  const apiBase = (scriptEl?.dataset?.apiBase || window.location.origin).replace(/\/$/, '');
  const brand = scriptEl?.dataset?.brand || 'CavetAI Finance';
  const primary = scriptEl?.dataset?.primary || '#0D6E52';

  const host = document.createElement('div');
  host.id = 'cavet-ai-chat-widget-host';
  document.body.appendChild(host);
  const shadow = host.attachShadow({ mode: 'open' });

  shadow.innerHTML = `
    <style>
      :host { all: initial; font-family: 'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, sans-serif; }
      * { box-sizing: border-box; }
      .launcher {
        position: fixed; right: 22px; bottom: 22px; z-index: 99999;
        background: ${primary}; color: #fff; border: none; border-radius: 999px;
        padding: 13px 18px; font-size: 13.5px; font-weight: 600; cursor: pointer;
        box-shadow: 0 10px 28px rgba(13, 110, 82, 0.32); display: flex; align-items: center; gap: 9px;
      }
      .launcher:hover { filter: brightness(0.92); }
      .dot { width: 9px; height: 9px; border-radius: 50%; background: #34d399; }
      .panel {
        position: fixed; right: 22px; bottom: 82px; z-index: 99999;
        width: 375px; max-width: calc(100vw - 28px); height: 530px; max-height: calc(100vh - 110px);
        background: #fff; border-radius: 16px; border: 1px solid rgba(15, 23, 42, 0.12);
        box-shadow: 0 20px 50px rgba(15, 23, 42, 0.18);
        display: none; flex-direction: column; overflow: hidden;
      }
      .panel.open { display: flex; }
      .head {
        background: #101d19; color: #fff; padding: 14px 16px;
        display: flex; align-items: center; justify-content: space-between;
      }
      .head-title { font-weight: 700; font-size: 14px; }
      .head-sub { font-size: 11.5px; color: #a7c4b9; margin-top: 2px; }
      .close-btn {
        background: rgba(255,255,255,0.1); color: #fff; border: none; width: 28px; height: 28px;
        border-radius: 8px; cursor: pointer; font-size: 14px;
      }
      .msgs {
        flex: 1; overflow-y: auto; padding: 14px; background: #f6f8f6;
        display: flex; flex-direction: column; gap: 10px;
      }
      .bubble {
        max-width: 85%; padding: 10px 13px; border-radius: 12px; font-size: 13px; line-height: 1.5;
        white-space: pre-wrap;
      }
      .bubble.ai { align-self: flex-start; background: #fff; color: #0f172a; border: 1px solid rgba(15,23,42,0.08); }
      .bubble.ai.handoff { background: #fff1f2; border-color: #fda4af; color: #881337; }
      .bubble.user { align-self: flex-end; background: ${primary}; color: #fff; }
      .chips { padding: 8px 12px; display: flex; gap: 6px; flex-wrap: wrap; border-top: 1px solid rgba(15,23,42,0.08); background: #fff; }
      .chip {
        border: 1px solid rgba(15,23,42,0.14); background: #f8faf8; color: #334155;
        border-radius: 999px; padding: 4px 9px; font-size: 11px; cursor: pointer;
      }
      .chip:hover { background: #e6f4ee; color: ${primary}; }
      .composer {
        display: flex; gap: 8px; padding: 10px 12px; background: #fff; border-top: 1px solid rgba(15,23,42,0.08);
      }
      .composer input {
        flex: 1; border: 1px solid rgba(15,23,42,0.18); border-radius: 8px; padding: 8px 10px;
        font-size: 13px; font-family: inherit;
      }
      .composer button {
        background: ${primary}; color: #fff; border: none; border-radius: 8px;
        padding: 8px 13px; font-weight: 600; font-size: 13px; cursor: pointer;
      }
      .composer button:disabled { opacity: 0.5; }
    </style>

    <div class="panel" id="chatPanel" role="dialog" aria-label="Tư vấn vay cavet 24/7">
      <div class="head">
        <div>
          <div class="head-title">${brand} · Cố vấn AI 24/7</div>
          <div class="head-sub">Vay cavet xe máy &amp; ô tô · Chỉ giữ cavet, không giữ xe</div>
        </div>
        <button class="close-btn" id="closeBtn" aria-label="Đóng">✕</button>
      </div>
      <div class="msgs" id="msgList"></div>
      <div class="chips">
        <button class="chip" data-q="Xe máy Honda SH 150i 2022 chính chủ vay được bao nhiêu?">Định giá SH 150i</button>
        <button class="chip" data-q="Ô tô Toyota Vios 2021 chính chủ cần vay 180 triệu có giữ xe không?">Vay cavet Vios 180tr</button>
        <button class="chip" data-q="Xe mình đang trả góp ngân hàng có cavet photo thì có vay thêm được không? SĐT 0905889911">Xe trả góp bank</button>
      </div>
      <form class="composer" id="chatForm">
        <input id="chatInput" placeholder="Nhập dòng xe, số tiền cần vay..." autocomplete="off" />
        <button type="submit" id="sendBtn">Gửi</button>
      </form>
    </div>

    <button class="launcher" id="launcherBtn">
      <span class="dot"></span>
      <span>Tư vấn Vay Cavet 24/7</span>
    </button>
  `;

  const panel = shadow.getElementById('chatPanel');
  const launcher = shadow.getElementById('launcherBtn');
  const closeBtn = shadow.getElementById('closeBtn');
  const msgList = shadow.getElementById('msgList');
  const form = shadow.getElementById('chatForm');
  const input = shadow.getElementById('chatInput');
  const sendBtn = shadow.getElementById('sendBtn');

  let sessionId = null;
  let sessionToken = null;

  function appendBubble(role, text, handoff = false) {
    const div = document.createElement('div');
    div.className = `bubble ${role}${handoff ? ' handoff' : ''}`;
    div.textContent = text;
    msgList.appendChild(div);
    msgList.scrollTop = msgList.scrollHeight;
  }

  async function ensureSession() {
    if (sessionId && sessionToken) return sessionId;
    const res = await fetch(`${apiBase}/api/agent2/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: 'Website Widget 24/7',
        customerName: 'Khách Website #' + Math.floor(100 + Math.random() * 900),
      }),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    sessionId = data.session.id;
    sessionToken = data.sessionToken || '';
    (data.session.messages || []).forEach((m) => appendBubble('ai', m.text));
    return sessionId;
  }

  async function sendMessage(text) {
    const clean = text.trim();
    if (!clean) return;
    appendBubble('user', clean);
    input.value = '';
    sendBtn.disabled = true;
    try {
      const sid = await ensureSession();
      const res = await fetch(`${apiBase}/api/agent2/sessions/${sid}/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': sessionToken || '',
        },
        body: JSON.stringify({ text: clean }),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      appendBubble('ai', data.aiRes?.reply || 'Cảm ơn anh/chị, cố vấn đang phản hồi ạ!', Boolean(data.aiRes?.shouldEscalate));
    } catch (_err) {
      appendBubble('ai', 'Kết nối tạm gián đoạn, anh/chị vui lòng gọi Hotline 1900 6886 hoặc thử gửi lại nhé!');
    } finally {
      sendBtn.disabled = false;
      input.focus();
    }
  }

  launcher.addEventListener('click', async () => {
    const isOpen = panel.classList.toggle('open');
    if (isOpen) {
      await ensureSession();
      input.focus();
    }
  });

  closeBtn.addEventListener('click', () => panel.classList.remove('open'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage(input.value);
  });
  shadow.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => sendMessage(chip.dataset.q));
  });
})();
