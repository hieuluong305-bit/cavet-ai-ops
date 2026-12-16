import { api, esc, fmtVnd, showToast } from '../utils.js';

let activeSettingsTab = 'integrations';

export function renderSettingsView(state, ctx) {
  const { settings, vehicleCatalog = [], branches = [], users = [], dbStats = {} } = state;
  const origin = window.location.origin;

  const widgetSnippet = `<script src="${origin}/widget/cavet-chat-widget.js"
  data-api-base="${origin}"
  data-brand="${esc(settings.brandName)}"
  data-primary="#0D6E52"
  defer></script>`;

  const tabBar = `
    <div class="toolbar" style="justify-content:space-between">
      <div class="tabs-inline">
        <button class="tab-btn ${activeSettingsTab === 'integrations' ? 'active' : ''}" data-stab="integrations">1. AI, Token &amp; Webhook</button>
        <button class="tab-btn ${activeSettingsTab === 'vehicles' ? 'active' : ''}" data-stab="vehicles">2. Bảng Định Giá Xe (${vehicleCatalog.length})</button>
        <button class="tab-btn ${activeSettingsTab === 'branches' ? 'active' : ''}" data-stab="branches">3. Chi Nhánh / PGD (${branches.length})</button>
        <button class="tab-btn ${activeSettingsTab === 'users' ? 'active' : ''}" data-stab="users">4. Tài Khoản &amp; RBAC (${users.length})</button>
      </div>
      <span class="tag tag-brand mono">${esc(dbStats.engine || 'SQLite WAL')} · ${dbStats.sizeKb || 0} KB</span>
    </div>
  `;

  let bodyHtml = '';

  if (activeSettingsTab === 'integrations') {
    bodyHtml = `
      <div class="split-equal">
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Cấu hình Production AI, Kênh Gửi Tin Thật &amp; Google Service Account</h2>
              <p class="panel-desc">Nhập API Key/Token để bật gửi tin thật qua Gemini 4, Meta Messenger, Zalo OA/ZNS &amp; Telegram Bot</p>
            </div>
            <span class="tag ${settings.hasGeminiKey ? 'tag-brand' : 'tag-warn'}">${settings.hasGeminiKey ? 'Gemini Live' : 'Smart Sim'}</span>
          </div>
          <div class="panel-body">
            <form id="formSettings" class="form-grid">
              <div class="field">
                <label for="setBrand">Tên thương hiệu</label>
                <input class="input" id="setBrand" value="${esc(settings.brandName)}" />
              </div>
              <div class="field">
                <label for="setHotline">Hotline tổng đài</label>
                <input class="input mono" id="setHotline" value="${esc(settings.hotline)}" />
              </div>
              <div class="field full">
                <label for="setGeminiKey">Gemini API Key (@google/genai · Vision OCR + 6 Agent)</label>
                <input class="input mono" id="setGeminiKey" type="password" placeholder="AIza..." value="${esc(settings.geminiApiKey || '')}" />
              </div>
              <div class="field">
                <label for="setModel">Mô hình AI chính</label>
                <select class="select mono" id="setModel">
                  <option value="gemini-4-hydrogen" ${settings.geminiModel === 'gemini-4-hydrogen' ? 'selected' : ''}>gemini-4-hydrogen</option>
                  <option value="gemini-4-neon" ${settings.geminiModel === 'gemini-4-neon' ? 'selected' : ''}>gemini-4-neon</option>
                  <option value="gemini-3.5-flash-lite" ${settings.geminiModel === 'gemini-3.5-flash-lite' ? 'selected' : ''}>gemini-3.5-flash-lite</option>
                </select>
              </div>
              <div class="field">
                <label for="setLtv">Tỷ lệ LTV tối đa (%)</label>
                <input class="input mono" id="setLtv" type="number" min="50" max="85" value="${settings.maxLtvPercent}" />
              </div>
              <div class="field">
                <label for="setMotoMax">Hạn mức Xe máy tối đa (VNĐ)</label>
                <input class="input mono" id="setMotoMax" type="number" step="1000000" value="${settings.motoMax}" />
              </div>
              <div class="field">
                <label for="setCarMax">Hạn mức Ô tô tối đa (VNĐ)</label>
                <input class="input mono" id="setCarMax" type="number" step="10000000" value="${settings.carMax}" />
              </div>
              <div class="field">
                <label for="setFbPageToken">Facebook Page Access Token ${settings.hasFbToken ? '✓' : ''}</label>
                <input class="input mono" id="setFbPageToken" type="password" placeholder="EAAG..." value="${esc(settings.fbPageAccessToken || '')}" />
              </div>
              <div class="field">
                <label for="setFbToken">FB Webhook Verify Token</label>
                <input class="input mono" id="setFbToken" value="${esc(settings.fbVerifyToken)}" />
              </div>
              <div class="field">
                <label for="setZaloToken">Zalo OA Access Token ${settings.hasZaloToken ? '✓' : ''}</label>
                <input class="input mono" id="setZaloToken" type="password" placeholder="Zalo OA Token..." value="${esc(settings.zaloOaAccessToken || '')}" />
              </div>
              <div class="field">
                <label for="setZnsD1">Zalo ZNS Template ID (D+1 / T-3)</label>
                <input class="input mono" id="setZnsD1" placeholder="VD: 318492" value="${esc(settings.zaloZnsTemplateD1 || '')}" />
              </div>
              <div class="field">
                <label for="setTgToken">Telegram Group Bot Token ${settings.hasTelegramToken ? '✓' : ''}</label>
                <input class="input mono" id="setTgToken" type="password" placeholder="123456:ABC-DEF..." value="${esc(settings.telegramBotToken || '')}" />
              </div>
              <div class="field">
                <label for="setN8nKey">n8n API Key (header x-n8n-key)</label>
                <input class="input mono" id="setN8nKey" value="${esc(settings.n8nApiKey || '')}" />
              </div>
              <div class="field full">
                <label for="setSheetId">Google Sheets CRM ID</label>
                <input class="input mono" id="setSheetId" value="${esc(settings.googleSheetId)}" />
              </div>
              <div class="field full">
                <label for="setSaJson">Google Service Account JSON (cho VPS/Docker chạy 24/7) ${settings.hasServiceAccount ? '✓ Đã cấu hình' : ''}</label>
                <textarea class="textarea mono" id="setSaJson" rows="2" placeholder='Dán toàn bộ nội dung file service-account.json vào đây khi deploy lên VPS/Render...'>${esc(settings.googleServiceAccountJson || '')}</textarea>
              </div>
              <div class="field full" style="display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap">
                <button type="submit" class="btn btn-primary" id="btnSaveSettings">Lưu cấu hình Production</button>
                <button type="button" class="btn btn-ghost btn-sm" id="btnResetDemo">Khôi phục dữ liệu mẫu gốc</button>
              </div>
            </form>
          </div>
        </section>

        <div style="display:flex;flex-direction:column;gap:18px">
          <section class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">Mã Nhúng Website Live Chat Widget 24/7</h2>
                <p class="panel-desc">Hoạt động công khai cho khách vãng lai mà không cần đăng nhập</p>
              </div>
              <a href="/widget/demo-landing.html" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Mở Trang Demo ↗</a>
            </div>
            <div class="panel-body" style="display:flex;flex-direction:column;gap:10px">
              <pre class="code-block">${esc(widgetSnippet)}</pre>
              <button class="btn btn-secondary btn-sm" id="btnCopyWidget" style="align-self:flex-start">Copy mã nhúng Website</button>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">5 Cổng Webhook + API cho n8n</h2>
                <p class="panel-desc">Đã xuất sẵn 3 file workflow JSON trong thư mục <code>/n8n</code></p>
              </div>
            </div>
            <div class="panel-body" style="display:flex;flex-direction:column;gap:10px;font-size:12.5px">
              <div class="excerpt-box"><strong>1. Meta Fanpage Messenger:</strong> <span class="mono">${esc(origin)}/api/webhooks/facebook</span></div>
              <div class="excerpt-box"><strong>2. Zalo OA &amp; CSKH:</strong> <span class="mono">${esc(origin)}/api/webhooks/zalo-oa</span></div>
              <div class="excerpt-box"><strong>3. Nhóm Zalo (Text + Ảnh OCR):</strong> <span class="mono">${esc(origin)}/api/webhooks/zalo-group</span></div>
              <div class="excerpt-box"><strong>4. Telegram Group Bot (Ảnh Cavet OCR):</strong> <span class="mono">${esc(origin)}/api/webhooks/telegram-group</span></div>
              <div class="excerpt-box"><strong>5. n8n Signal Ingest &amp; Cron APIs:</strong> <span class="mono">${esc(origin)}/api/webhooks/signal-ingest</span> · <span class="mono">GET /api/n8n/groups</span> · <span class="mono">GET /api/n8n/care-due</span></div>

              <div class="toolbar" style="padding-top:4px">
                <button class="btn btn-secondary btn-sm" id="btnTestFbWebhook">Test Fanpage</button>
                <button class="btn btn-secondary btn-sm" id="btnTestTgWebhook">Test Telegram OCR</button>
                <button class="btn btn-secondary btn-sm" id="btnTestSignalWebhook">Test Signal n8n</button>
              </div>
            </div>
          </section>
        </div>
      </div>
    `;
  } else if (activeSettingsTab === 'vehicles') {
    bodyHtml = `
      <div class="split-2">
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Bảng Định Giá Xe Thị Trường Tham Chiếu (${vehicleCatalog.length} dòng)</h2>
              <p class="panel-desc">Chỉnh trực tiếp giá gốc tham chiếu — Agent 1, Agent 2, Agent 3 và OCR tự động cập nhật hạn mức LTV theo bảng này</p>
            </div>
          </div>
          <div class="table-wrap" style="max-height:560px;overflow-y:auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Loại</th>
                  <th>Dòng xe</th>
                  <th>Giá tham chiếu (VNĐ)</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                ${vehicleCatalog.map((v) => `
                  <tr>
                    <td class="mono nowrap">${esc(v.id)}</td>
                    <td><span class="tag">${esc(v.type)}</span></td>
                    <td>
                      <strong>${esc(v.label)}</strong>
                      <div style="font-size:11.5px;color:var(--ink-muted)">Từ khóa: ${esc((v.keywords || []).join(', '))}</div>
                    </td>
                    <td>
                      <input class="input mono" id="veh-price-${esc(v.id)}" type="number" step="1000000" value="${v.basePrice}" style="width:155px;padding:6px 8px" />
                    </td>
                    <td class="nowrap">
                      <button class="btn btn-secondary btn-sm" data-save-veh="${esc(v.id)}">Lưu</button>
                      <button class="btn btn-ghost btn-sm" data-del-veh="${esc(v.id)}">Xóa</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Thêm Dòng Xe Mới Vào Bảng Định Giá</h2>
          </div>
          <div class="panel-body">
            <form id="formAddVehicle" class="form-grid">
              <div class="field full">
                <label for="newVehLabel">Tên dòng xe hiển thị</label>
                <input class="input" id="newVehLabel" required placeholder="VD: Ford Territory Titanium" />
              </div>
              <div class="field">
                <label for="newVehType">Loại tài sản</label>
                <select class="select" id="newVehType">
                  <option value="Ô tô">Ô tô</option>
                  <option value="Xe máy">Xe máy</option>
                </select>
              </div>
              <div class="field">
                <label for="newVehPrice">Giá gốc thị trường (VNĐ)</label>
                <input class="input mono" id="newVehPrice" type="number" step="5000000" value="760000000" required />
              </div>
              <div class="field full">
                <label for="newVehKeywords">Từ khóa nhận diện AI (phân cách dấu phẩy)</label>
                <input class="input" id="newVehKeywords" placeholder="VD: territory, ford territory" />
              </div>
              <div class="field full">
                <button type="submit" class="btn btn-primary">Thêm dòng xe vào khung định giá</button>
              </div>
            </form>
          </div>
        </section>
      </div>
    `;
  } else if (activeSettingsTab === 'branches') {
    bodyHtml = `
      <div class="split-2">
        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Mạng Lưới Phòng Giao Dịch / Chi Nhánh (${branches.length})</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Phòng giao dịch</th>
                  <th>Tỉnh/TP</th>
                  <th>Địa chỉ &amp; Quản lý</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${branches.map((b) => `
                  <tr>
                    <td class="mono nowrap">${esc(b.id)}</td>
                    <td><strong>${esc(b.name)}</strong><div class="mono" style="font-size:12px;color:var(--brand)">${esc(b.hotline)}</div></td>
                    <td><span class="tag tag-sky">${esc(b.province)}</span></td>
                    <td>
                      <div>${esc(b.address)}</div>
                      <div style="font-size:11.5px;color:var(--ink-muted)">Quản lý: ${esc(b.manager || '—')}</div>
                    </td>
                    <td><button class="btn btn-ghost btn-sm" data-del-branch="${esc(b.id)}">Xóa</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Thêm Chi Nhánh / PGD Mới</h2>
          </div>
          <div class="panel-body">
            <form id="formAddBranch" class="form-grid">
              <div class="field">
                <label for="brName">Tên phòng giao dịch</label>
                <input class="input" id="brName" required placeholder="VD: PGD Long Xuyên" />
              </div>
              <div class="field">
                <label for="brProvince">Tỉnh / Thành phố</label>
                <input class="input" id="brProvince" required placeholder="VD: An Giang" />
              </div>
              <div class="field full">
                <label for="brAddress">Địa chỉ thẩm định xe</label>
                <input class="input" id="brAddress" placeholder="VD: 120 Trần Hưng Đạo, TP. Long Xuyên" />
              </div>
              <div class="field">
                <label for="brManager">Trưởng điểm / Cố vấn chính</label>
                <input class="input" id="brManager" placeholder="VD: Nguyễn Văn Minh" />
              </div>
              <div class="field">
                <label for="brHotline">Hotline điểm</label>
                <input class="input mono" id="brHotline" placeholder="VD: 0912 688 701" />
              </div>
              <div class="field full">
                <button type="submit" class="btn btn-primary">Thêm chi nhánh hoạt động</button>
              </div>
            </form>
          </div>
        </section>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="split-2">
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Danh Sách Tài Khoản Nhân Sự &amp; Phân Quyền RBAC (${users.length})</h2>
              <p class="panel-desc">Bảo vệ dữ liệu CCCD, SĐT, biển số xe theo chuẩn phân quyền từng vai trò</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Tài khoản</th>
                  <th>Họ tên &amp; Chi nhánh</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                ${users.map((u) => `
                  <tr>
                    <td class="mono nowrap"><strong>${esc(u.username)}</strong><div style="font-size:11px;color:var(--ink-muted)">${esc(u.id)}</div></td>
                    <td>
                      <strong>${esc(u.fullName)}</strong>
                      <div style="font-size:11.5px;color:var(--ink-muted)">${esc(u.branch)}</div>
                    </td>
                    <td><span class="tag ${u.role === 'admin' ? 'tag-brand' : u.role === 'advisor' ? 'tag-warn' : 'tag-sky'}">${esc(u.roleLabel)}</span></td>
                    <td><span class="tag ${u.active ? 'tag-brand' : 'tag-rose'}">${u.active ? 'Đang hoạt động' : 'Đã khóa'}</span></td>
                    <td class="nowrap">
                      <button class="btn btn-ghost btn-sm" data-toggle-user="${esc(u.id)}" data-active="${u.active ? '1' : '0'}">
                        ${u.active ? 'Khóa' : 'Mở khóa'}
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Tạo Tài Khoản Nhân Viên Mới</h2>
          </div>
          <div class="panel-body">
            <form id="formAddUser" class="form-grid">
              <div class="field">
                <label for="uUsername">Tên đăng nhập</label>
                <input class="input mono" id="uUsername" required placeholder="VD: sale_binhduong" />
              </div>
              <div class="field">
                <label for="uPassword">Mật khẩu ban đầu</label>
                <input class="input mono" id="uPassword" type="password" required minlength="6" placeholder="Tối thiểu 6 ký tự" />
              </div>
              <div class="field full">
                <label for="uFullName">Họ tên nhân viên</label>
                <input class="input" id="uFullName" required placeholder="VD: Lê Văn Phong" />
              </div>
              <div class="field">
                <label for="uRole">Vai trò phân quyền</label>
                <select class="select" id="uRole">
                  <option value="sale">Sale hiện trường (Signal, OCR, Cộng đồng)</option>
                  <option value="advisor">Cố vấn duyệt (Duyệt Agent 3, Ca khó, CRM)</option>
                  <option value="admin">Giám đốc / Admin (Toàn quyền)</option>
                </select>
              </div>
              <div class="field">
                <label for="uBranch">Chi nhánh công tác</label>
                <input class="input" id="uBranch" placeholder="VD: PGD Thủ Dầu Một" />
              </div>
              <div class="field full">
                <button type="submit" class="btn btn-primary">Tạo tài khoản nhân viên</button>
              </div>
            </form>
          </div>
        </section>
      </div>
    `;
  }

  return {
    html: tabBar + bodyHtml,
    bind(root) {
      root.querySelectorAll('[data-stab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeSettingsTab = btn.dataset.stab;
          ctx.rerender();
        });
      });

      root.querySelector('#formSettings')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/settings', {
            method: 'PATCH',
            body: {
              brandName: root.querySelector('#setBrand').value,
              hotline: root.querySelector('#setHotline').value,
              geminiApiKey: root.querySelector('#setGeminiKey').value,
              geminiModel: root.querySelector('#setModel').value,
              maxLtvPercent: Number(root.querySelector('#setLtv').value),
              motoMax: Number(root.querySelector('#setMotoMax').value),
              carMax: Number(root.querySelector('#setCarMax').value),
              fbPageAccessToken: root.querySelector('#setFbPageToken').value,
              fbVerifyToken: root.querySelector('#setFbToken').value,
              zaloOaAccessToken: root.querySelector('#setZaloToken').value,
              zaloZnsTemplateD1: root.querySelector('#setZnsD1').value,
              telegramBotToken: root.querySelector('#setTgToken').value,
              n8nApiKey: root.querySelector('#setN8nKey').value,
              googleSheetId: root.querySelector('#setSheetId').value,
              googleServiceAccountJson: root.querySelector('#setSaJson').value,
            },
          });
          showToast('Đã lưu cấu hình Production thành công!');
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      root.querySelector('#btnResetDemo')?.addEventListener('click', async () => {
        try {
          const res = await api('/api/reset', { method: 'POST' });
          showToast('Đã khôi phục toàn bộ dữ liệu mẫu gốc!');
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      root.querySelector('#btnCopyWidget')?.addEventListener('click', async () => {
        await navigator.clipboard.writeText(widgetSnippet).catch(() => {});
        showToast('Đã copy đoạn mã nhúng Website Chat Widget 24/7!');
      });

      root.querySelector('#btnTestFbWebhook')?.addEventListener('click', async () => {
        try {
          const res = await api('/api/webhooks/facebook', {
            method: 'POST',
            body: {
              senderId: 'FB-TEST-' + Math.floor(1000 + Math.random() * 9000),
              customerName: 'Nguyễn Minh Tuấn (Test Fanpage)',
              text: 'Shop ơi mình có xe Hyundai Accent 2022 chính chủ ở Hà Nội cần vay 180tr bằng cavet, SĐT 0911223344 chiều nay 16h qua được không?',
            },
          });
          showToast(`Webhook Fanpage 200 OK! Tạo phiên ${res.sessionId}.`);
          ctx.refresh();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      root.querySelector('#btnTestTgWebhook')?.addEventListener('click', async () => {
        try {
          const res = await api('/api/webhooks/telegram-group', {
            method: 'POST',
            body: {
              groupName: 'Telegram Tiếp Nhận Cavet - Test',
              advisorName: 'Trần Minh Khoa',
              text: 'Anh Phạm Văn Lộc 0933889900 Dĩ An Bình Dương xe Kia Seltos 2022 biển 61K-192.88 cavet gốc chính chủ đề xuất vay 260tr',
            },
          });
          showToast(`Telegram Bot Webhook 200 OK! Tự nhập hồ sơ ${res.dossier.id}.`);
          ctx.refresh();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      root.querySelector('#btnTestSignalWebhook')?.addEventListener('click', async () => {
        try {
          const res = await api('/api/webhooks/signal-ingest', {
            method: 'POST',
            body: {
              posts: [{
                groupName: 'Hội Chủ Xe Toyota Veloz (Webhook n8n)',
                customerName: 'Lê Minh Quang',
                province: 'Đà Nẵng',
                postExcerpt: 'Xe Toyota Veloz 2023 chính chủ tại Đà Nẵng cần vay nhanh 280tr bằng cavet không giữ xe trong 24h.',
              }],
            },
          });
          showToast(`Webhook Signal n8n 200 OK! Thêm ${res.created[0]?.id}.`);
          ctx.refresh();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      // Vehicle Valuation Catalog CRUD
      root.querySelectorAll('[data-save-veh]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.saveVeh;
          const price = Number(root.querySelector(`#veh-price-${id}`)?.value);
          try {
            const res = await api(`/api/policy/vehicles/${id}`, { method: 'PATCH', body: { basePrice: price } });
            showToast(`Đã cập nhật giá định giá ${id} -> ${fmtVnd(price)}!`);
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      root.querySelectorAll('[data-del-veh]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const res = await api(`/api/policy/vehicles/${btn.dataset.delVeh}`, { method: 'DELETE' });
            showToast('Đã xóa dòng xe khỏi bảng định giá.');
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      root.querySelector('#formAddVehicle')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/policy/vehicles', {
            method: 'POST',
            body: {
              label: root.querySelector('#newVehLabel').value,
              type: root.querySelector('#newVehType').value,
              basePrice: Number(root.querySelector('#newVehPrice').value),
              keywords: root.querySelector('#newVehKeywords').value,
            },
          });
          showToast(`Đã thêm dòng xe ${res.entry.label} vào bảng định giá!`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      // Branch CRUD
      root.querySelector('#formAddBranch')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/policy/branches', {
            method: 'POST',
            body: {
              name: root.querySelector('#brName').value,
              province: root.querySelector('#brProvince').value,
              address: root.querySelector('#brAddress').value,
              manager: root.querySelector('#brManager').value,
              hotline: root.querySelector('#brHotline').value,
            },
          });
          showToast(`Đã thêm chi nhánh ${res.branch.name} (${res.branch.province})!`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      root.querySelectorAll('[data-del-branch]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const res = await api(`/api/policy/branches/${btn.dataset.delBranch}`, { method: 'DELETE' });
            showToast('Đã xóa chi nhánh.');
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      // RBAC User CRUD
      root.querySelector('#formAddUser')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/users', {
            method: 'POST',
            body: {
              username: root.querySelector('#uUsername').value,
              password: root.querySelector('#uPassword').value,
              fullName: root.querySelector('#uFullName').value,
              role: root.querySelector('#uRole').value,
              branch: root.querySelector('#uBranch').value,
            },
          });
          showToast(`Đã tạo tài khoản ${res.user.username} (${res.user.roleLabel})!`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

      root.querySelectorAll('[data-toggle-user]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const isCurrentlyActive = btn.dataset.active === '1';
          try {
            const res = await api(`/api/users/${btn.dataset.toggleUser}`, {
              method: 'PATCH',
              body: { active: !isCurrentlyActive },
            });
            showToast(isCurrentlyActive ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.');
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    },
  };
}
