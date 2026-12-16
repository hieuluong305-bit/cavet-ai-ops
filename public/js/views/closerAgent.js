import { api, esc, fmtVnd, showToast, statusTagClass } from '../utils.js';

let selectedSessionId = null;
let sessionFilter = 'ALL';

export function renderCloserAgent(state, ctx) {
  const sessions = state.chatSessions || [];
  if (!selectedSessionId || !sessions.some((s) => s.id === selectedSessionId)) {
    selectedSessionId = sessions[0]?.id || null;
  }

  const filtered = sessions.filter((s) => {
    if (sessionFilter === 'ESCALATED') return s.escalated && s.status === 'Chờ người thật gọi';
    if (sessionFilter === 'BOOKED') return s.status === 'Đã chốt lịch hẹn';
    return true;
  });

  const active = sessions.find((s) => s.id === selectedSessionId) || filtered[0] || null;

  const html = `
    <div class="toolbar" style="justify-content:space-between">
      <div class="tabs-inline">
        <button class="tab-btn ${sessionFilter === 'ALL' ? 'active' : ''}" data-filter="ALL">Tất cả (${sessions.length})</button>
        <button class="tab-btn ${sessionFilter === 'ESCALATED' ? 'active' : ''}" data-filter="ESCALATED">Ca khó chuyển người thật (${sessions.filter((s) => s.escalated && s.status === 'Chờ người thật gọi').length})</button>
        <button class="tab-btn ${sessionFilter === 'BOOKED' ? 'active' : ''}" data-filter="BOOKED">Đã chốt lịch đưa xe (${sessions.filter((s) => s.status === 'Đã chốt lịch hẹn').length})</button>
      </div>
      <div class="toolbar">
        <a href="/widget/demo-landing.html" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Thử trên Website khách hàng ↗</a>
        <button class="btn btn-primary btn-sm" id="btnNewCloserSession">+ Tạo phiên chat thử mới</button>
      </div>
    </div>

    <div class="split-chat">
      <section class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Hộp thư 24/7 Fanpage &amp; Website</h2>
        </div>
        <div class="session-list">
          ${filtered.map((s) => `
            <div class="session-item ${active?.id === s.id ? 'active' : ''} ${s.escalated && s.status === 'Chờ người thật gọi' ? 'escalated' : ''}" data-select-session="${esc(s.id)}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong>${esc(s.customerName)}</strong>
                <span class="tag ${statusTagClass(s.status)}">${esc(s.status)}</span>
              </div>
              <div style="font-size:12px;color:var(--ink-secondary)">
                ${esc(s.channel)} · ${esc(s.vehicleModel || 'Chưa rõ dòng xe')}
              </div>
              <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--ink-muted)">
                <span class="mono">${esc(s.phone || 'Đang xin SĐT...')}</span>
                <span>${esc(s.appointmentTime || s.updatedAt.slice(11))}</span>
              </div>
            </div>
          `).join('') || '<div class="panel-body" style="color:var(--ink-muted)">Không có phiên chat nào trong bộ lọc này.</div>'}
        </div>
      </section>

      <section class="panel">
        ${active ? `
          <div class="panel-head">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <h2 class="panel-title">${esc(active.customerName)} (${esc(active.id)})</h2>
                <span class="tag tag-sky">${esc(active.channel)}</span>
                <span class="tag ${statusTagClass(active.status)}">${esc(active.status)}</span>
              </div>
              <p class="panel-desc">
                SĐT: <strong class="mono">${esc(active.phone || 'Chưa có')}</strong> ·
                Xe: <strong>${esc(active.vehicleModel || 'Đang hỏi')}</strong> ·
                Nhu cầu: <strong class="mono">${active.requestedAmount ? fmtVnd(active.requestedAmount) : 'Đang tư vấn'}</strong> ·
                Hẹn: <strong>${esc(active.appointmentTime || 'Chưa chốt giờ')}</strong> (${esc(active.branch || 'Chưa rõ khu vực')})
              </p>
            </div>
            <button class="btn btn-secondary btn-sm" id="btnConvertSessionDossier" ${active.status === 'Đã chuyển Hồ sơ' ? 'disabled' : ''}>
              ${active.status === 'Đã chuyển Hồ sơ' ? 'Đã tạo Hồ sơ CRM' : 'Chuyển sang Hồ sơ CRM →'}
            </button>
          </div>

          ${active.escalated ? `
            <div class="alert-banner alert-rose" style="border-radius:0;border-left:none;border-right:none;border-top:none">
              <div>
                <strong>CA KHÓ — ĐÃ BẬT CHUYỂN NGƯỜI THẬT GỌI LẠI (${esc(active.escalationUrgency || 'CAO')}):</strong>
                <div style="margin-top:2px">${esc(active.escalationReason)}</div>
              </div>
            </div>
          ` : ''}

          <div class="chat-box">
            <div class="chat-messages" id="closerChatMessages">
              ${active.messages.map((m) => `
                <div class="msg ${esc(m.role)} ${m.isHandoff ? 'handoff' : ''}">
                  <div class="msg-meta">
                    <span>${m.role === 'customer' ? esc(active.customerName) : m.role === 'human' ? esc(m.sender || 'Cố vấn người thật') : 'Giám đốc Chốt Đơn AI'}</span>
                    <span class="mono">${esc(m.time || '')}</span>
                  </div>
                  <div class="msg-body">${esc(m.text)}</div>
                </div>
              `).join('')}
            </div>

            <div class="chat-composer">
              <div style="font-size:11.5px;font-weight:600;color:var(--ink-muted)">Kịch bản đóng vai Khách hàng hỏi thử Giám đốc Chốt Đơn AI:</div>
              <div class="quick-prompts">
                <button class="chip-btn" data-quick-msg="Mình có xe Honda Vision 2023 chính chủ muốn vay 18 triệu bằng cavet có giữ xe không shop?">Hỏi vay Vision 2023</button>
                <button class="chip-btn" data-quick-msg="Số mình 0918776543 ở Gò Vấp, chiều nay 15h30 mình mang xe qua chi nhánh được không?">Gửi SĐT &amp; hẹn mang xe</button>
                <button class="chip-btn" data-quick-msg="Xe ô tô Toyota Vios 2021 của mình đang trả góp ngân hàng nên chỉ có cavet photo có biên nhận, vay thêm 150tr được không? SĐT 0988112233">Test câu khó: Xe thế chấp bank</button>
                <button class="chip-btn" data-quick-msg="Xe máy mình mua lại có giấy viết tay chưa sang tên chính chủ, lại dính nợ xấu CIC nhóm 3 có vay được không?">Test câu khó: Ko chính chủ + Nợ xấu</button>
              </div>

              <form id="formCustomerSim" class="composer-row">
                <input class="input" id="inpCustomerMsg" placeholder="Nhập tin nhắn đóng vai KHÁCH HÀNG để test AI trả lời 24/7..." />
                <button type="submit" class="btn btn-primary" id="btnSendCustomerMsg">Gửi vai Khách</button>
              </form>

              <form id="formHumanTakeover" class="composer-row" style="padding-top:8px;border-top:1px dashed var(--border-hairline)">
                <input class="input" id="inpHumanMsg" placeholder="Cố vấn NGƯỜI THẬT tiếp quản phản hồi / xác nhận đã gọi điện cho khách..." />
                <button type="submit" class="btn btn-warn" id="btnSendHumanMsg">Người thật tiếp quản</button>
              </form>
            </div>
          </div>
        ` : '<div class="panel-body">Chọn một phiên hội thoại hoặc tạo phiên thử mới.</div>'}
      </section>
    </div>
  `;

  return {
    html,
    bind(root) {
      const msgBox = root.querySelector('#closerChatMessages');
      if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;

      root.querySelectorAll('[data-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sessionFilter = btn.dataset.filter;
          ctx.rerender();
        });
      });

      root.querySelectorAll('[data-select-session]').forEach((item) => {
        item.addEventListener('click', () => {
          selectedSessionId = item.dataset.selectSession;
          ctx.rerender();
        });
      });

      root.querySelector('#btnNewCloserSession')?.addEventListener('click', async () => {
        try {
          const res = await api('/api/agent2/sessions', {
            method: 'POST',
            body: { channel: 'Fanpage Messenger', customerName: 'Khách Fanpage mới #' + Math.floor(100 + Math.random() * 900) },
          });
          selectedSessionId = res.session.id;
          sessionFilter = 'ALL';
          showToast(`Đã mở phiên trực 24/7 mới (${res.session.id}).`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      root.querySelectorAll('[data-quick-msg]').forEach((chip) => {
        chip.addEventListener('click', () => {
          const inp = root.querySelector('#inpCustomerMsg');
          if (inp) {
            inp.value = chip.dataset.quickMsg;
            inp.focus();
          }
        });
      });

      root.querySelector('#formCustomerSim')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!active) return;
        const inp = root.querySelector('#inpCustomerMsg');
        const text = inp.value.trim();
        if (!text) return;
        const btn = root.querySelector('#btnSendCustomerMsg');
        btn.disabled = true;
        btn.textContent = 'AI đang tư vấn...';
        try {
          const res = await api(`/api/agent2/sessions/${active.id}/message`, {
            method: 'POST',
            body: { text },
          });
          if (res.aiRes.shouldEscalate) {
            showToast('Phát hiện CÂU KHÓ — Giám đốc Chốt Đơn AI đã tự động chuyển người thật gọi lại!', 'error');
          } else if (res.aiRes.bookingConfirmed) {
            showToast(`AI đã chốt lịch hẹn đưa xe: ${res.session.appointmentTime}!`);
          }
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Gửi vai Khách';
        }
      });

      root.querySelector('#formHumanTakeover')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!active) return;
        const text = root.querySelector('#inpHumanMsg').value.trim();
        if (!text) return showToast('Vui lòng nhập nội dung cố vấn người thật phản hồi.', 'error');
        try {
          const res = await api(`/api/agent2/sessions/${active.id}/human-reply`, {
            method: 'POST',
            body: { text, advisorName: 'Cố vấn Trần Minh Khoa', newStatus: 'Đã chốt lịch hẹn' },
          });
          showToast('Cố vấn người thật đã tiếp quản & cập nhật trạng thái phiên chat!');
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      root.querySelector('#btnConvertSessionDossier')?.addEventListener('click', async () => {
        if (!active) return;
        try {
          const res = await api(`/api/agent2/sessions/${active.id}/to-dossier`, { method: 'POST' });
          showToast(`Đã tạo hồ sơ ${res.dossier.id} trong CRM Hồ Sơ Cavet!`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    },
  };
}
