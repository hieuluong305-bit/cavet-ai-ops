import { api, esc, fmtVnd, showToast, statusTagClass } from '../utils.js';

export function renderAdvisorAgent(state, ctx) {
  const approvals = state.approvals || [];
  const pending = approvals.filter((a) => a.status === 'Chờ cố vấn duyệt');
  const history = approvals.filter((a) => a.status !== 'Chờ cố vấn duyệt');

  const html = `
    <div class="alert-banner alert-brand">
      <div>
        <strong>Agent Tư Vấn (Cơ chế Human-in-the-Loop — Cố vấn xem &amp; bấm DUYỆT mới gửi khách)</strong>
        <div style="font-size:12.5px;margin-top:2px">AI soạn sẵn bảng tính định giá, kỳ hạn, trả góp dự kiến và lời tư vấn. Không một tin nhắn tư vấn nào được gửi ra ngoài nếu Cố vấn chưa kiểm tra và bấm <strong>Duyệt &amp; Gửi Khách</strong>.</div>
      </div>
      <span class="tag tag-warn mono">${pending.length} phiếu đang chờ duyệt</span>
    </div>

    <div class="split-2">
      <section class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Hàng đợi Chờ Cố Vấn Duyệt (${pending.length})</h2>
            <p class="panel-desc">Kiểm tra thông số gói vay, sửa nội dung trực tiếp hoặc yêu cầu AI viết lại trước khi gửi khách</p>
          </div>
        </div>
        <div class="panel-body">
          <div class="lead-list">
            ${pending.map((item) => `
              <article class="lead-card">
                <div class="lead-card-header">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                      <span class="mono" style="font-weight:700;color:var(--brand)">${esc(item.id)}</span>
                      <strong style="font-size:15px">${esc(item.customerName)}</strong>
                      <span class="tag tag-sky">${esc(item.channel)}</span>
                      <span class="tag tag-warn">${esc(item.status)}</span>
                    </div>
                    <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:4px">
                      Tài sản: <strong>${esc(item.assetSummary)}</strong> · Liên hệ: <span class="mono">${esc(item.phone)}</span>
                    </div>
                  </div>
                  <div class="lead-card-right">
                    <div class="mono" style="font-size:16px;font-weight:700;color:var(--brand)">${fmtVnd(item.proposedAmount)}</div>
                    <div style="font-size:12px;color:var(--ink-muted)">${item.termMonths} tháng · ~${fmtVnd(item.estimatedMonthly)}/tháng</div>
                  </div>
                </div>

                <div class="form-grid">
                  <div class="field">
                    <label for="adv-name-${esc(item.id)}">Cố vấn chịu trách nhiệm duyệt</label>
                    <input class="input" id="adv-name-${esc(item.id)}" value="${esc(state.currentUser?.fullName || 'Trần Minh Khoa')}" />
                  </div>
                  <div class="field">
                    <label for="adv-term-${esc(item.id)}">Điều chỉnh kỳ hạn (tháng)</label>
                    <select class="select" id="adv-term-${esc(item.id)}">
                      ${[6, 12, 18, 24].map((m) => `<option value="${m}" ${Number(item.termMonths) === m ? 'selected' : ''}>${m} tháng</option>`).join('')}
                    </select>
                  </div>
                  <div class="field full">
                    <label for="adv-msg-${esc(item.id)}">Nội dung tư vấn AI soạn (Cố vấn sửa trực tiếp nếu muốn):</label>
                    <textarea class="textarea" id="adv-msg-${esc(item.id)}" rows="4">${esc(item.draftMessage)}</textarea>
                  </div>
                  <div class="field full">
                    <label for="adv-rev-${esc(item.id)}">Ghi chú yêu cầu AI viết lại (tùy chọn):</label>
                    <div class="composer-row">
                      <input class="input" id="adv-rev-${esc(item.id)}" placeholder="VD: Đổi sang kỳ hạn 18 tháng cho nhẹ gốc, thêm ưu đãi thẩm định tận nơi miễn phí..." />
                      <button type="button" class="btn btn-secondary btn-sm" data-revise="${esc(item.id)}" ${ctx.hasPerm('approve_advisor') ? '' : 'disabled'}>AI viết lại</button>
                    </div>
                  </div>
                </div>

                <div class="toolbar" style="justify-content:space-between;padding-top:6px;border-top:1px solid var(--border-hairline)">
                  ${ctx.hasPerm('approve_advisor')
                    ? `<button class="btn btn-primary" data-approve="${esc(item.id)}">✓ Bấm DUYỆT &amp; Gửi Khách Ngay</button>
                       <button class="btn btn-danger btn-sm" data-reject="${esc(item.id)}">Hủy phiếu</button>`
                    : `<span class="tag tag-warn">Chỉ tài khoản Cố vấn duyệt hoặc Giám đốc mới có quyền bấm DUYỆT gửi khách</span>`
                  }
                </div>
              </article>
            `).join('') || '<div style="padding:20px;text-align:center;color:var(--ink-muted)">Tất cả phiếu tư vấn đã được cố vấn duyệt xong! Bạn có thể tạo đề xuất mới ở khung bên phải hoặc đẩy thêm KHM từ Agent Signal.</div>'}
          </div>
        </div>
      </section>

      <div style="display:flex;flex-direction:column;gap:18px">
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Soạn nhanh đề xuất tư vấn mới</h2>
              <p class="panel-desc">AI tự động định giá xe &amp; tính lịch trả góp theo khung chuẩn VN để chờ cố vấn duyệt</p>
            </div>
          </div>
          <div class="panel-body">
            <form id="formNewApproval" class="form-grid">
              <div class="field">
                <label for="newAdvName">Tên khách hàng</label>
                <input class="input" id="newAdvName" required placeholder="VD: Phan Quốc Việt" />
              </div>
              <div class="field">
                <label for="newAdvPhone">SĐT / Zalo</label>
                <input class="input" id="newAdvPhone" placeholder="VD: 0912345678" />
              </div>
              <div class="field">
                <label for="newAdvVehicle">Dòng xe &amp; Đời xe</label>
                <input class="input" id="newAdvVehicle" required placeholder="VD: Toyota Corolla Cross 2022" />
              </div>
              <div class="field">
                <label for="newAdvAmount">Số tiền đề xuất (VNĐ)</label>
                <input class="input mono" id="newAdvAmount" type="number" value="260000000" step="1000000" />
              </div>
              <div class="field">
                <label for="newAdvTerm">Kỳ hạn</label>
                <select class="select" id="newAdvTerm">
                  <option value="6">6 tháng</option>
                  <option value="12" selected>12 tháng</option>
                  <option value="18">18 tháng</option>
                  <option value="24">24 tháng</option>
                </select>
              </div>
              <div class="field">
                <label for="newAdvChannel">Kênh dự kiến gửi</label>
                <select class="select" id="newAdvChannel">
                  <option value="Zalo">Zalo</option>
                  <option value="Fanpage Messenger">Fanpage Messenger</option>
                  <option value="Zalo / Messenger">Zalo / Messenger</option>
                </select>
              </div>
              <div class="field full">
                <button type="submit" class="btn btn-primary" id="btnCreateDraft">Tạo bản nháp tư vấn chờ duyệt</button>
              </div>
            </form>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Lịch sử đã duyệt &amp; gửi (${history.length})</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Khách hàng &amp; Gói vay</th>
                  <th>Cố vấn duyệt</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                ${history.map((h) => `
                  <tr>
                    <td class="mono nowrap">${esc(h.id)}</td>
                    <td>
                      <strong>${esc(h.customerName)}</strong>
                      <div class="mono" style="font-size:12px;color:var(--brand)">${fmtVnd(h.proposedAmount)} (${h.termMonths}T)</div>
                    </td>
                    <td>
                      <div>${esc(h.advisorName || '—')}</div>
                      <div class="mono" style="font-size:11.5px;color:var(--ink-muted)">${esc(h.approvedAt || '')}</div>
                    </td>
                    <td><span class="tag ${statusTagClass(h.status)}">${esc(h.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  `;

  return {
    html,
    bind(root) {
      root.querySelectorAll('[data-approve]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.approve;
          const advisorName = root.querySelector(`#adv-name-${id}`)?.value || 'Trần Minh Khoa';
          const draftMessage = root.querySelector(`#adv-msg-${id}`)?.value || '';
          const termMonths = Number(root.querySelector(`#adv-term-${id}`)?.value || 12);
          btn.disabled = true;
          try {
            const res = await api(`/api/agent3/approvals/${id}/approve`, {
              method: 'POST',
              body: { advisorName, draftMessage, termMonths },
            });
            showToast(`Cố vấn ${advisorName} đã DUYỆT & GỬI tin tư vấn ${id} tới khách!`);
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
            btn.disabled = false;
          }
        });
      });

      root.querySelectorAll('[data-revise]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.revise;
          const revisionNote = root.querySelector(`#adv-rev-${id}`)?.value.trim() || 'Viết ngắn gọn, thân thiện và nhấn mạnh giải ngân nhanh hơn';
          const termMonths = Number(root.querySelector(`#adv-term-${id}`)?.value || 12);
          btn.disabled = true;
          btn.textContent = 'AI đang sửa...';
          try {
            const res = await api(`/api/agent3/approvals/${id}/revise`, {
              method: 'POST',
              body: { revisionNote, termMonths },
            });
            showToast(`Agent Tư Vấn đã viết lại phiếu ${id} theo yêu cầu của cố vấn!`);
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
            btn.disabled = false;
            btn.textContent = 'AI viết lại';
          }
        });
      });

      root.querySelectorAll('[data-reject]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const res = await api(`/api/agent3/approvals/${btn.dataset.reject}/reject`, { method: 'POST', body: {} });
            showToast('Đã hủy phiếu duyệt.');
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      root.querySelector('#formNewApproval')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = root.querySelector('#btnCreateDraft');
        btn.disabled = true;
        try {
          const res = await api('/api/agent3/approvals', {
            method: 'POST',
            body: {
              customerName: root.querySelector('#newAdvName').value,
              phone: root.querySelector('#newAdvPhone').value,
              vehicleModel: root.querySelector('#newAdvVehicle').value,
              proposedAmount: Number(root.querySelector('#newAdvAmount').value),
              termMonths: Number(root.querySelector('#newAdvTerm').value),
              channel: root.querySelector('#newAdvChannel').value,
            },
          });
          showToast(`Đã soạn xong phiếu ${res.approval.id} — mời cố vấn kiểm tra & bấm duyệt!`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
        }
      });
    },
  };
}
