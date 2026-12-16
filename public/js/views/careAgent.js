import { api, esc, showToast, statusTagClass } from '../utils.js';

export function renderCareAgent(state, ctx) {
  const { careTasks, dossiers } = state;

  const html = `
    <div class="alert-banner alert-brand">
      <div>
        <strong>Agent Chăm Sóc Khách Hàng Qua Zalo (Hỏi thăm sau giải ngân · Nhắc kỳ · Tái vay &amp; Giới thiệu)</strong>
        <div style="font-size:12.5px;margin-top:2px">Tự động khởi tạo lịch nhắn Zalo ngay khi hồ sơ trong CRM chuyển sang <strong>Đã giải ngân</strong>. Giữ kết nối ấm áp để tăng tỷ lệ đóng đúng hạn và thu về nguồn khách giới thiệu mới.</div>
      </div>
      <span class="tag tag-brand mono">${careTasks.length} lịch chăm sóc</span>
    </div>

    <div class="split-2">
      <section class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Danh sách Nhắn Zalo Hỏi Thăm Khách (${careTasks.length})</h2>
            <p class="panel-desc">Sửa nhanh lời nhắn, bấm Gửi Zalo ngay hoặc ghi nhận phản hồi / nhu cầu giới thiệu của khách</p>
          </div>
        </div>
        <div class="panel-body">
          <div class="lead-list">
            ${careTasks.map((t) => `
              <article class="lead-card">
                <div class="lead-card-header">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                      <span class="mono" style="font-weight:700;color:var(--brand)">${esc(t.id)}</span>
                      <strong style="font-size:15px">${esc(t.customerName)}</strong>
                      <span class="tag tag-sky">${esc(t.milestone)}</span>
                      <span class="tag ${statusTagClass(t.status)}">${esc(t.status)}</span>
                    </div>
                    <div style="font-size:12px;color:var(--ink-muted);margin-top:3px">
                      Hồ sơ: <span class="mono">${esc(t.dossierId || '—')}</span> · SĐT Zalo: <strong class="mono">${esc(t.phone)}</strong> · Xe: ${esc(t.vehicleModel)} · Ngày dự kiến: <span class="mono">${esc(t.scheduledDate)}</span>
                    </div>
                  </div>
                </div>

                <div class="field">
                  <label for="care-msg-${esc(t.id)}">Tin nhắn Zalo AI soạn cá nhân hóa:</label>
                  <textarea class="textarea" id="care-msg-${esc(t.id)}" rows="3">${esc(t.message)}</textarea>
                </div>

                ${t.customerReply ? `
                  <div class="excerpt-box" style="border-left-color:var(--brand)">
                    <strong>Phản hồi của khách trên Zalo:</strong> ${esc(t.customerReply)}
                  </div>
                ` : ''}

                <div class="toolbar" style="justify-content:space-between">
                  <div class="toolbar">
                    <button class="btn btn-primary btn-sm" data-send-care="${esc(t.id)}">
                      ${t.status === 'Đã gửi Zalo' ? 'Gửi lại qua Zalo OA' : 'Gửi tin Zalo ngay'}
                    </button>
                    <button class="btn btn-secondary btn-sm" data-copy-care="${esc(t.id)}">Copy tin</button>
                  </div>
                  <div class="toolbar">
                    <input class="input" id="care-reply-${esc(t.id)}" placeholder="Ghi nhận phản hồi khách..." style="width:220px;padding:6px 10px" />
                    <button class="btn btn-ghost btn-sm" data-save-reply="${esc(t.id)}">Lưu phản hồi</button>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Tạo kịch bản chăm sóc Zalo mới</h2>
            <p class="panel-desc">Chọn khách hàng từ CRM và mốc chăm sóc để AI soạn lời hỏi thăm tự nhiên</p>
          </div>
        </div>
        <div class="panel-body">
          <form id="formGenCare" class="form-grid">
            <div class="field full">
              <label for="careDossierSel">Chọn hồ sơ khách hàng trong CRM</label>
              <select class="select" id="careDossierSel">
                ${dossiers.map((d) => `<option value="${esc(d.id)}">${esc(d.id)} — ${esc(d.customerName)} (${esc(d.vehicleModel)})</option>`).join('')}
              </select>
            </div>
            <div class="field full">
              <label for="careMilestoneSel">Mốc chăm sóc sau vay</label>
              <select class="select" id="careMilestoneSel">
                <option value="D+1 Hỏi thăm sau giải ngân">D+1 Hỏi thăm hài lòng sau giải ngân</option>
                <option value="D+7 Hỗ trợ giấy lưu hành &amp; trải nghiệm">D+7 Hỗ trợ giấy lưu hành &amp; trải nghiệm</option>
                <option value="T-3 Nhắc kỳ thanh toán nhẹ nhàng">T-3 Nhắc kỳ thanh toán nhẹ nhàng</option>
                <option value="D+30 Xin giới thiệu &amp; Tái vay ưu đãi">D+30 Xin giới thiệu bạn bè &amp; Nâng hạn mức</option>
              </select>
            </div>
            <div class="field full">
              <label for="careCustomGoal">Mục tiêu bổ sung (tùy chọn)</label>
              <input class="input" id="careCustomGoal" placeholder="VD: Hỏi thăm khách chạy dịch vụ dịp Tết và tặng voucher miễn phí thẩm định tái vay" />
            </div>
            <div class="field full">
              <button type="submit" class="btn btn-primary" id="btnGenCare">AI Soạn Tin Chăm Sóc Zalo</button>
            </div>
          </form>
        </div>
      </section>
    </div>
  `;

  return {
    html,
    bind(root) {
      root.querySelector('#formGenCare')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = root.querySelector('#btnGenCare');
        btn.disabled = true;
        btn.textContent = 'AI đang soạn tin Zalo...';
        try {
          const res = await api('/api/agent5/generate', {
            method: 'POST',
            body: {
              dossierId: root.querySelector('#careDossierSel').value,
              milestone: root.querySelector('#careMilestoneSel').value,
              customGoal: root.querySelector('#careCustomGoal').value,
            },
          });
          showToast(`Đã tạo lịch chăm sóc Zalo ${res.task.id} cho ${res.task.customerName}!`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'AI Soạn Tin Chăm Sóc Zalo';
        }
      });

      root.querySelectorAll('[data-send-care]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.sendCare;
          const message = root.querySelector(`#care-msg-${id}`)?.value || '';
          try {
            const res = await api(`/api/agent5/tasks/${id}/send`, {
              method: 'POST',
              body: { message },
            });
            showToast(`Đã gửi tin nhắn Zalo chăm sóc ${id} tới ${res.task.customerName}!`);
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      root.querySelectorAll('[data-copy-care]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const ta = root.querySelector(`#care-msg-${btn.dataset.copyCare}`);
          if (ta) {
            await navigator.clipboard.writeText(ta.value).catch(() => {});
            showToast('Đã copy nội dung tin nhắn Zalo!');
          }
        });
      });

      root.querySelectorAll('[data-save-reply]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.saveReply;
          const replyText = root.querySelector(`#care-reply-${id}`)?.value.trim();
          if (!replyText) return showToast('Vui lòng nhập phản hồi của khách.', 'error');
          try {
            const res = await api(`/api/agent5/tasks/${id}/reply`, {
              method: 'POST',
              body: { replyText },
            });
            showToast('Đã ghi nhận phản hồi Zalo của khách hàng!');
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    },
  };
}
