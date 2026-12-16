import { api, esc, fmtVnd, showToast, statusTagClass } from '../utils.js';

export function renderIntakeAgent(state, ctx) {
  const { zaloGroupFeed, dossiers, currentUser } = state;
  const defaultAdvisor = currentUser?.fullName || 'Trần Minh Khoa';

  const html = `
    <div class="alert-banner alert-brand">
      <div>
        <strong>Agent Tiếp Nhận Nhóm Zalo/Telegram + Gemini Vision OCR Ảnh Cavet</strong>
        <div style="font-size:12.5px;margin-top:2px">Cố vấn nhắn 1 dòng vào nhóm <strong>HOẶC tải ảnh chụp Cavet/CCCD</strong> — AI tự bóc tách Họ tên, SĐT, Biển số, Số khung, Số máy, Số tiền nhập thẳng SQLite CRM &amp; Google Sheets.</div>
      </div>
      <div class="toolbar">
        <span class="tag tag-sky mono">POST /api/webhooks/zalo-group</span>
        <span class="tag tag-sky mono">POST /api/webhooks/telegram-group</span>
      </div>
    </div>

    <!-- Khung Gemini Vision OCR Ảnh Cavet -->
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Đọc Ảnh Chụp Cavet Xe Máy / Ô Tô Tự Động (Gemini Vision OCR)</h2>
          <p class="panel-desc">Tải ảnh đăng ký xe (JPG/PNG) từ điện thoại cố vấn — tự đọc biển số, số khung, số máy, tên chủ xe &amp; tạo hồ sơ ngay</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="btnSampleCavetOcr">Thử OCR Ảnh Cavet Mẫu (Vios 2022)</button>
      </div>
      <div class="panel-body">
        <form id="formCavetOcr" class="ocr-dropzone">
          <div class="form-grid">
            <div class="field">
              <label for="inpOcrFile">Chọn ảnh chụp Cavet xe / CCCD</label>
              <input class="input" id="inpOcrFile" type="file" accept="image/*" style="background:#fff" />
            </div>
            <div class="field">
              <label for="inpOcrNote">Ghi chú kèm theo của cố vấn (SĐT, số tiền cần vay, chi nhánh)</label>
              <input class="input" id="inpOcrNote" placeholder="VD: SĐT 0909556677 ở Tân Bình, khách cần vay 190tr chiều nay ký" />
            </div>
          </div>
          <div class="ocr-preview-row" id="ocrPreviewRow" style="display:none">
            <img class="ocr-thumb" id="ocrThumbImg" alt="Ảnh cavet tải lên" />
            <div style="font-size:12.5px;color:var(--ink-secondary)" id="ocrFileInfo"></div>
          </div>
          <div class="toolbar" style="justify-content:space-between">
            <span style="font-size:12px;color:#065f46">Hỗ trợ đọc trực tiếp trên ảnh khi có <code>GEMINI_API_KEY</code> (Gemini 4 Vision), hoặc chạy Smart OCR Simulator khi chưa gắn key.</span>
            <button type="submit" class="btn btn-primary" id="btnRunCavetOcr">Quét OCR &amp; Tạo Hồ Sơ CRM</button>
          </div>
        </form>
      </div>
    </section>

    <div class="split-equal">
      <section class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Nhóm Zalo / Telegram Tiếp Nhận Nội Bộ (Live)</h2>
            <p class="panel-desc">Thử gửi tin nhắn vắn tắt như cố vấn ngoài hiện trường để xem Agent bóc tách tự động</p>
          </div>
        </div>

        <div class="chat-box">
          <div class="chat-messages" id="zaloIntakeFeed">
            ${zaloGroupFeed.map((m) => `
              <div class="msg ${esc(m.role)}">
                <div class="msg-meta">
                  <span>${esc(m.sender)} · ${esc(m.groupName)}</span>
                  <span class="mono">${esc(m.time)}</span>
                </div>
                <div class="msg-body">${esc(m.text)}</div>
              </div>
            `).join('')}
          </div>

          <div class="chat-composer">
            <div style="font-size:11.5px;font-weight:600;color:var(--ink-muted)">Chọn mẫu tin nhắn thực tế cố vấn hay gõ vội vào nhóm Zalo:</div>
            <div class="quick-prompts">
              <button class="chip-btn" data-zalo-sample="Khách anh Nguyễn Thành Đạt 0909.812.345 ở Thủ Đức HCM, xe Mazda CX-5 2022 biển 51K-771.28 cavet chính chủ gốc đủ, đề xuất vay 420tr đang thẩm định tại điểm.">Mẫu 1: Cavet Ô tô CX-5</button>
              <button class="chip-btn" data-zalo-sample="Lên hồ sơ chị Phạm Thị Thu Thảo sđt 0975332198 Cầu Giấy Hà Nội. Xe Honda SH 160i 2024 biển 29B2-668.19 chính chủ, đã giải ngân 45 triệu chuyển khoản xong!">Mẫu 2: SH 160i Đã giải ngân</button>
              <button class="chip-btn" data-zalo-sample="Tiếp nhận gấp khách anh Võ Minh Hải 0914228765 Biên Hòa Đồng Nai xe Xpander 2021 biển 60A-904.12 vay 210tr chờ ký HĐ chiều nay.">Mẫu 3: Xpander Chờ ký HĐ</button>
            </div>

            <form id="formZaloIntake" style="display:flex;flex-direction:column;gap:8px">
              <div class="form-grid">
                <input class="input" id="inpZaloAdvisor" value="${esc(defaultAdvisor)}" placeholder="Tên cố vấn gửi" />
                <select class="select" id="inpZaloGroup">
                  <option value="Zalo Tiếp Nhận Hồ Sơ - KV Miền Nam">Nhóm Zalo - KV Miền Nam</option>
                  <option value="Zalo Tiếp Nhận Hồ Sơ - KV Miền Bắc">Nhóm Zalo - KV Miền Bắc</option>
                  <option value="Zalo Tiếp Nhận Hồ Sơ - KV Miền Trung">Nhóm Zalo - KV Miền Trung</option>
                </select>
              </div>
              <div class="composer-row">
                <textarea class="textarea" id="inpZaloRawMsg" rows="2" placeholder="Nhập hoặc dán tin nhắn cố vấn gửi vào nhóm Zalo..."></textarea>
                <button type="submit" class="btn btn-primary" id="btnSendZaloIntake" style="align-self:stretch">Gửi nhóm Zalo</button>
              </div>
            </form>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Hồ sơ tự động nhập vào SQLite CRM (${dossiers.length})</h2>
            <p class="panel-desc">Tự động chuẩn hóa từng cột — bao gồm số khung, số máy từ ảnh Cavet OCR</p>
          </div>
          <button class="btn btn-ghost btn-sm" id="btnGoFullCrm">Mở sổ CRM →</button>
        </div>
        <div class="table-wrap" style="max-height:540px;overflow-y:auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mã HS</th>
                <th>Khách hàng</th>
                <th>Xe &amp; Biển số</th>
                <th>Số tiền &amp; Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              ${dossiers.map((d) => `
                <tr>
                  <td class="mono nowrap">
                    <strong>${esc(d.id)}</strong>
                    <div style="font-size:11px;color:var(--ink-muted)">${esc(d.createdAt.slice(5))}</div>
                  </td>
                  <td>
                    <div><strong>${esc(d.customerName)}</strong></div>
                    <div class="mono" style="font-size:12px;color:var(--ink-secondary)">${esc(d.phone)}</div>
                    <div style="font-size:11.5px;color:var(--ink-muted)">${esc(d.province)} · ${esc(d.advisorName)}</div>
                  </td>
                  <td>
                    <div><span class="tag">${esc(d.assetType)}</span> ${esc(d.vehicleModel)}</div>
                    <div class="mono" style="font-size:12px;margin-top:3px">${esc(d.licensePlate)}</div>
                    ${d.chassisNumber ? `<div class="mono" style="font-size:11px;color:var(--brand)">SK: ${esc(d.chassisNumber)}</div>` : ''}
                    <div style="font-size:11.5px;color:var(--ink-muted)">${esc(d.cavetStatus)}</div>
                  </td>
                  <td class="nowrap">
                    <div class="mono" style="font-weight:700;color:var(--brand)">${fmtVnd(d.loanAmount)}</div>
                    <div style="margin-top:4px"><span class="tag ${statusTagClass(d.status)}">${esc(d.status)}</span></div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;

  return {
    html,
    bind(root) {
      const feed = root.querySelector('#zaloIntakeFeed');
      if (feed) feed.scrollTop = feed.scrollHeight;

      let loadedImage = { base64: '', mimeType: 'image/jpeg', fileName: '' };

      root.querySelector('#inpOcrFile')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          loadedImage = {
            base64: dataUrl,
            mimeType: file.type || 'image/jpeg',
            fileName: file.name,
          };
          const row = root.querySelector('#ocrPreviewRow');
          const img = root.querySelector('#ocrThumbImg');
          const info = root.querySelector('#ocrFileInfo');
          if (row && img && info) {
            img.src = dataUrl;
            info.textContent = `${file.name} (${Math.round(file.size / 1024)} KB) — sẵn sàng quét Vision OCR`;
            row.style.display = 'flex';
          }
        };
        reader.readAsDataURL(file);
      });

      root.querySelector('#btnSampleCavetOcr')?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = 'Đang chạy Vision OCR mẫu...';
        try {
          const res = await api('/api/agent4/intake-ocr', {
            method: 'POST',
            body: {
              fileName: 'cavet_toyota_vios_2022_51K61842.jpg',
              advisorNote: 'Khách anh Nguyễn Quốc Tuấn 0909556677 Q.Tân Bình HCM, cavet Vios 2022 chính chủ cần vay 195tr thẩm định nhanh',
              advisorName: defaultAdvisor,
            },
          });
          showToast(`Vision OCR đã đọc xong cavet & tạo hồ sơ ${res.dossier.id} (SK: ${res.dossier.chassisNumber})!`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Thử OCR Ảnh Cavet Mẫu (Vios 2022)';
        }
      });

      root.querySelector('#formCavetOcr')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const note = root.querySelector('#inpOcrNote').value.trim();
        if (!loadedImage.base64 && !note) {
          return showToast('Vui lòng chọn ảnh chụp Cavet hoặc bấm nút Thử OCR Ảnh Cavet Mẫu.', 'error');
        }
        const btn = root.querySelector('#btnRunCavetOcr');
        btn.disabled = true;
        btn.textContent = 'Đang đọc ảnh Cavet OCR...';
        try {
          const res = await api('/api/agent4/intake-ocr', {
            method: 'POST',
            body: {
              imageBase64: loadedImage.base64,
              mimeType: loadedImage.mimeType,
              fileName: loadedImage.fileName || 'cavet-upload.jpg',
              advisorNote: note,
              advisorName: defaultAdvisor,
            },
          });
          showToast(`OCR hoàn tất [${res.engineMode}] — Tạo hồ sơ ${res.dossier.id} (${res.dossier.licensePlate})!`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Quét OCR & Tạo Hồ Sơ CRM';
        }
      });

      root.querySelector('#btnGoFullCrm')?.addEventListener('click', () => ctx.navigate('crm'));

      root.querySelectorAll('[data-zalo-sample]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ta = root.querySelector('#inpZaloRawMsg');
          if (ta) {
            ta.value = btn.dataset.zaloSample;
            ta.focus();
          }
        });
      });

      root.querySelector('#formZaloIntake')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const rawMessage = root.querySelector('#inpZaloRawMsg').value.trim();
        if (!rawMessage) return showToast('Vui lòng nhập nội dung tin nhắn cố vấn gửi nhóm Zalo.', 'error');
        const btn = root.querySelector('#btnSendZaloIntake');
        btn.disabled = true;
        btn.textContent = 'Đang bóc tách...';
        try {
          const res = await api('/api/agent4/intake', {
            method: 'POST',
            body: {
              rawMessage,
              advisorName: root.querySelector('#inpZaloAdvisor').value.trim() || defaultAdvisor,
              groupName: root.querySelector('#inpZaloGroup').value,
            },
          });
          showToast(`Agent Tiếp Nhận đã tự nhập hồ sơ ${res.dossier.id} (${res.dossier.customerName}) vào SQLite CRM!`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Gửi nhóm Zalo';
        }
      });
    },
  };
}
