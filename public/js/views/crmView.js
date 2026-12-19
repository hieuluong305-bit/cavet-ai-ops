import { api, esc, fmtShort, fmtVnd, showToast } from '../utils.js';

export function renderCrmView(state, ctx) {
  const { dossiers, settings } = state;
  const totalLoan = dossiers.reduce((s, d) => s + (Number(d.loanAmount) || 0), 0);
  const disbursed = dossiers.filter((d) => d.status === 'Đã giải ngân');
  const sheetUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(settings.googleSheetId || '')}/edit`;

  const html = `
    <div class="alert-banner alert-brand">
      <div>
        <strong>Sổ Cái CRM Hồ Sơ Cavet Hợp Nhất — Tự Động Đồng Bộ Google Sheets 6 Tab</strong>
        <div style="font-size:12.5px;margin-top:2px">Tổng danh mục: <strong>${dossiers.length} hồ sơ (${fmtShort(totalLoan)})</strong> · Đã giải ngân: <strong>${disbursed.length} hồ sơ</strong> · Khi chuyển sang <strong>"Đã giải ngân"</strong>, hệ thống tự động tạo lịch nhắn Zalo hỏi thăm D+1 bên Agent 5!</div>
      </div>
      <div class="toolbar">
        <a href="${sheetUrl}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Mở Google Sheet ↗</a>
        <button class="btn btn-primary btn-sm" id="btnCrmSyncSheets">Đồng bộ lên Google Sheets ngay</button>
      </div>
    </div>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Danh sách Hồ sơ Cavet Xe máy &amp; Ô tô (${dossiers.length})</h2>
          <p class="panel-desc">Cập nhật trực tiếp trạng thái thẩm định, ký hợp đồng và giải ngân</p>
        </div>
        <div class="toolbar">
          <input class="input" id="crmSearch" placeholder="Tìm tên, SĐT, biển số, tỉnh..." style="width:230px;padding:7px 11px" />
          <select class="select" id="crmAssetFilter" style="width:auto;padding:7px 11px">
            <option value="ALL">Tất cả tài sản</option>
            <option value="Ô tô">Cavet Ô tô</option>
            <option value="Xe máy">Cavet Xe máy</option>
          </select>
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table" id="crmTable">
          <thead>
            <tr>
              <th>Mã HS / Ngày</th>
              <th>Khách hàng</th>
              <th>Tài sản &amp; Biển số</th>
              <th>Tình trạng Cavet</th>
              <th>Số tiền vay</th>
              <th>Nguồn &amp; Cố vấn</th>
              <th>Trạng thái hồ sơ</th>
            </tr>
          </thead>
          <tbody>
            ${dossiers.length === 0 ? `
              <tr>
                <td colspan="7" style="text-align:center;padding:34px;color:var(--ink-muted)">
                  Chưa có hồ sơ thật nào. Gửi link <strong>/dinh-gia.html</strong> cho khách, nhắn vào nhóm Telegram/Zalo hoặc dùng mục Agent 04 để tạo hồ sơ đầu tiên!
                </td>
              </tr>
            ` : dossiers.map((d) => `
              <tr data-search="${esc((d.id + ' ' + d.customerName + ' ' + d.phone + ' ' + d.licensePlate + ' ' + d.province + ' ' + d.vehicleModel).toLowerCase())}" data-asset="${esc(d.assetType)}">
                <td class="mono">
                  <strong>${esc(d.id)}</strong>
                  <div style="font-size:11.5px;color:var(--ink-muted)">${esc(d.createdAt)}</div>
                </td>
                <td>
                  <strong>${esc(d.customerName)}</strong>
                  <div class="mono" style="font-size:12px;color:var(--ink-secondary)">${esc(d.phone)}</div>
                  <div style="font-size:11.5px;color:var(--ink-muted)">${esc(d.province)}</div>
                </td>
                <td>
                  <div><span class="tag">${esc(d.assetType)}</span> <strong>${esc(d.vehicleModel)}</strong></div>
                  <div class="mono" style="font-size:12px;color:var(--ink-secondary);margin-top:3px">Biển: ${esc(d.licensePlate)}</div>
                  ${d.chassisNumber ? `<div class="mono" style="font-size:11px;color:var(--brand)">SK: ${esc(d.chassisNumber)} · SM: ${esc(d.engineNumber || '—')}</div>` : ''}
                </td>
                <td>
                  <div>${esc(d.cavetStatus)}</div>
                  <div style="font-size:11.5px;color:var(--ink-muted);max-width:220px">${esc(d.aiNotes)}</div>
                </td>
                <td class="mono" style="font-weight:700;color:var(--brand)">${fmtVnd(d.loanAmount)}</td>
                <td>
                  <div style="font-size:12.5px"><strong>${esc(d.advisorName)}</strong></div>
                  <div style="font-size:11.5px;color:var(--ink-muted)">${esc(d.zaloGroup)}</div>
                </td>
                <td>
                  <select class="select" data-dossier-status="${esc(d.id)}" style="min-width:155px;padding:6px 9px" ${ctx.hasPerm('update_crm') ? '' : 'disabled title="Chỉ Cố vấn duyệt/Admin mới đổi trạng thái hồ sơ"'}>
                    ${['Mới tiếp nhận', 'Đang thẩm định', 'Chờ ký hợp đồng', 'Đã giải ngân', 'Từ chối'].map((st) => `
                      <option value="${st}" ${d.status === st ? 'selected' : ''}>${st}</option>
                    `).join('')}
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  return {
    html,
    bind(root) {
      const applyFilter = () => {
        const q = (root.querySelector('#crmSearch')?.value || '').trim().toLowerCase();
        const asset = root.querySelector('#crmAssetFilter')?.value || 'ALL';
        root.querySelectorAll('#crmTable tbody tr').forEach((tr) => {
          if (!tr.dataset.search) return;
          const matchQ = !q || tr.dataset.search.includes(q);
          const matchA = asset === 'ALL' || tr.dataset.asset === asset;
          tr.style.display = matchQ && matchA ? '' : 'none';
        });
      };

      root.querySelector('#crmSearch')?.addEventListener('input', applyFilter);
      root.querySelector('#crmAssetFilter')?.addEventListener('change', applyFilter);

      root.querySelectorAll('[data-dossier-status]').forEach((sel) => {
        sel.addEventListener('change', async () => {
          const id = sel.dataset.dossierStatus;
          const status = sel.value;
          try {
            const res = await api(`/api/crm/dossiers/${id}`, {
              method: 'PATCH',
              body: { status },
            });
            if (res.autoCareCreated) {
              showToast(`Hồ sơ ${id} đã giải ngân -> Agent 5 tự tạo lịch nhắn Zalo hỏi thăm ${res.autoCareCreated.id}!`);
            } else {
              showToast(`Đã cập nhật hồ sơ ${id} sang "${status}".`);
            }
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      root.querySelector('#btnCrmSyncSheets')?.addEventListener('click', () => ctx.syncSheets());
    },
  };
}
