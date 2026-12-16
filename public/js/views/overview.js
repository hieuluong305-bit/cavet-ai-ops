import { esc, fmtShort, fmtVnd, statusTagClass } from '../utils.js';

export function renderOverview(state, ctx) {
  const { kpis, settings, webhookLogs, dossiers, chatSessions } = state;
  const escalatedChats = chatSessions.filter((c) => c.escalated && c.status === 'Chờ người thật gọi');

  const html = `
    <section class="kpi-grid" aria-label="Chỉ số vận hành hôm nay">
      <div class="kpi-card">
        <div class="kpi-label">KHM Sáng Từ Agent Signal</div>
        <div class="kpi-value">${kpis.morningSignalLeads} <span style="font-size:13px;font-weight:500;color:var(--ink-muted)">(${kpis.hotSignalLeads} tín hiệu nóng)</span></div>
        <div class="kpi-meta">Đang theo dõi ${kpis.activeGroups}/${kpis.totalGroups} hội nhóm ô tô &amp; vay tiêu dùng</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Giám đốc Chốt Đơn 24/7</div>
        <div class="kpi-value">${kpis.bookedAppointments} lịch hẹn</div>
        <div class="kpi-meta">${kpis.pendingEscalations > 0 ? `<strong style="color:var(--rose)">${kpis.pendingEscalations} ca câu khó chờ người thật gọi lại</strong>` : 'Chưa có ca chuyển người thật tồn đọng'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Hàng Đợi Cố Vấn Duyệt</div>
        <div class="kpi-value">${kpis.pendingApprovals} chờ duyệt</div>
        <div class="kpi-meta">Đã duyệt &amp; gửi khách: ${kpis.approvedSent} phương án vay</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Tổng Giá Trị Hồ Sơ Cavet</div>
        <div class="kpi-value money">${fmtShort(kpis.totalPipelineValue)}</div>
        <div class="kpi-meta">Đã giải ngân: ${fmtShort(kpis.totalDisbursedValue)} (${kpis.disbursedCount} hồ sơ)</div>
      </div>
    </section>

    ${escalatedChats.length > 0 ? `
      <div class="alert-banner alert-rose">
        <div>
          <strong>Cảnh báo Chuyển Người Thật (${escalatedChats.length} ca câu khó):</strong>
          ${escalatedChats.map((c) => `${esc(c.customerName)} (${esc(c.phone || 'chưa có SĐT')} — ${esc(c.vehicleModel)})`).join(' · ')}
        </div>
        <button class="btn btn-danger btn-sm" id="btnJumpEscalations">Xử lý ngay →</button>
      </div>
    ` : ''}

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Bản đồ vận hành khép kín 6 AI Agent</h2>
          <p class="panel-desc">Nhấn vào từng Agent để trực tiếp vận hành, duyệt tin, bóc tách hồ sơ Zalo hoặc chạy thử kịch bản</p>
        </div>
        <span class="tag tag-brand">Khung chuẩn VN: Xe máy ${fmtShort(settings.motoMin)}–${fmtShort(settings.motoMax)} · Ô tô ${fmtShort(settings.carMin)}–${fmtShort(settings.carMax)} · Chỉ giữ cavet</span>
      </div>
      <div class="panel-body">
        <div class="agent-flow-grid">
          <article class="agent-card" data-jump="signal">
            <div class="agent-card-top">
              <span class="agent-step">AGENT 01 · SIGNAL</span>
              <span class="tag tag-brand">${kpis.activeGroups} hội nhóm</span>
            </div>
            <h3>Agent Tìm Khách (Quét Đêm)</h3>
            <p>Mỗi đêm đọc 50–60 hội nhóm ô tô, vay tiêu dùng. Sáng ra sẵn danh sách KHM kèm điểm tín hiệu &amp; tin chào cá nhân hóa.</p>
            <div class="agent-metric-row">
              <span>${kpis.morningSignalLeads} KHM sẵn sàng sáng nay</span>
              <span>Mở →</span>
            </div>
          </article>

          <article class="agent-card" data-jump="closer">
            <div class="agent-card-top">
              <span class="agent-step">AGENT 02 · CLOSER 24/7</span>
              <span class="tag ${kpis.pendingEscalations ? 'tag-rose' : 'tag-brand'}">${kpis.pendingEscalations} chuyển người thật</span>
            </div>
            <h3>Giám đốc Chốt Đơn AI</h3>
            <p>Trực Fanpage &amp; Website 24/7 như cố vấn dịch vụ: báo hạn mức sơ bộ, xin SĐT, hẹn ngày đưa xe. Câu khó tự chuyển người thật gọi lại.</p>
            <div class="agent-metric-row">
              <span>${kpis.bookedAppointments} lịch hẹn mang xe</span>
              <span>Mở →</span>
            </div>
          </article>

          <article class="agent-card" data-jump="advisor">
            <div class="agent-card-top">
              <span class="agent-step">AGENT 03 · HITL DUYỆT</span>
              <span class="tag tag-warn">${kpis.pendingApprovals} chờ duyệt</span>
            </div>
            <h3>Agent Tư Vấn (Cố vấn duyệt)</h3>
            <p>Lập bảng tính gói vay, định giá xe &amp; soạn nội dung tư vấn chi tiết. Bắt buộc cố vấn con người xem &amp; bấm duyệt mới gửi khách.</p>
            <div class="agent-metric-row">
              <span>${kpis.approvedSent} phương án đã gửi</span>
              <span>Mở →</span>
            </div>
          </article>

          <article class="agent-card" data-jump="intake">
            <div class="agent-card-top">
              <span class="agent-step">AGENT 04 · ZALO INTAKE</span>
              <span class="tag tag-sky">${kpis.totalDossiers} hồ sơ CRM</span>
            </div>
            <h3>Agent Tiếp Nhận (Nhóm Zalo)</h3>
            <p>Cố vấn nhắn nhanh thông tin khách/cavet vào nhóm Zalo. Agent tự bóc tách nhập hồ sơ CRM chuẩn — không ghi sổ, không gõ lại.</p>
            <div class="agent-metric-row">
              <span>Nhập tự động 100%</span>
              <span>Mở →</span>
            </div>
          </article>

          <article class="agent-card" data-jump="care">
            <div class="agent-card-top">
              <span class="agent-step">AGENT 05 · ZALO CARE</span>
              <span class="tag tag-brand">${kpis.pendingCareTasks} lịch gửi Zalo</span>
            </div>
            <h3>Agent Chăm Sóc Khách</h3>
            <p>Tự động nhắn Zalo hỏi thăm sau giải ngân (D+1), nhắc kỳ nhẹ nhàng (T-3) và kích hoạt giới thiệu người quen / tái vay (D+30).</p>
            <div class="agent-metric-row">
              <span>Chăm sóc tự động sau vay</span>
              <span>Mở →</span>
            </div>
          </article>

          <article class="agent-card" data-jump="community">
            <div class="agent-card-top">
              <span class="agent-step">AGENT 06 · CỘNG ĐỒNG</span>
              <span class="tag ${kpis.urgentCompetitorIntel ? 'tag-rose' : 'tag-brand'}">${kpis.totalCommunityReferrals} KHM giới thiệu</span>
            </div>
            <h3>Agent Cộng Đồng &amp; Đối Thủ</h3>
            <p>Kết nối thợ sửa xe, chủ gara, người mê xe đa tỉnh thành, mời nhóm Vay tiền để tạo nguồn KHM giới thiệu &amp; săn tin đối thủ.</p>
            <div class="agent-metric-row">
              <span>${kpis.urgentCompetitorIntel} tin đối thủ cần phản ứng</span>
              <span>Mở →</span>
            </div>
          </article>
        </div>
      </div>
    </section>

    <div class="split-2">
      <section class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Hồ sơ cavet tiếp nhận mới nhất</h2>
            <p class="panel-desc">Đồng bộ tự động từ nhóm Zalo &amp; lịch hẹn Giám đốc Chốt Đơn AI</p>
          </div>
          <button class="btn btn-ghost btn-sm" id="btnGoCrm">Xem toàn bộ CRM →</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mã HS</th>
                <th>Khách hàng</th>
                <th>Xe &amp; Biển số</th>
                <th>Số tiền</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              ${dossiers.slice(0, 5).map((d) => `
                <tr>
                  <td class="mono"><strong>${esc(d.id)}</strong></td>
                  <td>
                    <div><strong>${esc(d.customerName)}</strong></div>
                    <div class="mono" style="font-size:12px;color:var(--ink-muted)">${esc(d.phone)} · ${esc(d.province)}</div>
                  </td>
                  <td>
                    <div>${esc(d.vehicleModel)}</div>
                    <div class="mono" style="font-size:12px;color:var(--ink-muted)">${esc(d.licensePlate)}</div>
                  </td>
                  <td class="mono"><strong>${fmtVnd(d.loanAmount)}</strong></td>
                  <td><span class="tag ${statusTagClass(d.status)}">${esc(d.status)}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Nhật ký Webhook &amp; Đồng bộ thời gian thực</h2>
            <p class="panel-desc">Lần đồng bộ Google Sheets gần nhất: <span class="mono">${esc(settings.lastSheetSyncAt || 'Chưa đồng bộ')}</span></p>
          </div>
          <button class="btn btn-ghost btn-sm" id="btnGoSettings">Cấu hình Webhook →</button>
        </div>
        <div class="panel-body" style="padding:12px 18px;display:flex;flex-direction:column;gap:10px;max-height:360px;overflow-y:auto">
          ${webhookLogs.slice(0, 8).map((log) => `
            <div style="padding-bottom:10px;border-bottom:1px solid var(--border-hairline);display:flex;flex-direction:column;gap:4px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <strong style="font-size:12.5px">${esc(log.channel)}</strong>
                <span class="tag ${log.direction === 'ESCALATION' ? 'tag-rose' : 'tag-brand'} mono">${esc(log.status)} · ${esc(log.time)}</span>
              </div>
              <div style="font-size:12.5px;color:var(--ink-secondary)">${esc(log.summary)}</div>
            </div>
          `).join('')}
        </div>
      </section>
    </div>
  `;

  return {
    html,
    bind(root) {
      root.querySelectorAll('[data-jump]').forEach((el) => {
        el.addEventListener('click', () => ctx.navigate(el.dataset.jump));
      });
      root.querySelector('#btnJumpEscalations')?.addEventListener('click', () => ctx.navigate('closer'));
      root.querySelector('#btnGoCrm')?.addEventListener('click', () => ctx.navigate('crm'));
      root.querySelector('#btnGoSettings')?.addEventListener('click', () => ctx.navigate('settings'));
    },
  };
}
