import { api, esc, fmtVnd, showToast, statusTagClass } from '../utils.js';

export function renderSignalAgent(state, ctx) {
  const { groups, signalLeads, settings } = state;
  const activeGroups = groups.filter((g) => g.active).length;

  const html = `
    <div class="alert-banner alert-brand">
      <div>
        <strong>Agent Tìm Khách (Signal) — Lịch quét đêm: ${esc(settings.nightlyScanWindow)}</strong>
        <div style="font-size:12.5px;margin-top:2px">
          Đang theo dõi <strong>${activeGroups}/${groups.length} hội nhóm</strong> · Nguồn Apify/Feed:
          <strong style="color:${settings.hasSocialFeed ? 'var(--brand)' : 'var(--rose)'}">${settings.hasSocialFeed ? 'Đã kết nối ✓' : 'Chưa gắn (vào WH · Cấu hình)'}</strong>
        </div>
      </div>
      <button class="btn btn-primary" id="btnRunNightScan">Chạy Quét Apify / Feed Ngay</button>
    </div>

    <div class="split-2">
      <section class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Danh sách KHM Sáng Nay (${signalLeads.length} khách)</h2>
            <p class="panel-desc">Đã lọc nhiễu, chấm điểm tín hiệu (0–100) và soạn sẵn lời chào lịch sự theo đúng dòng xe</p>
          </div>
          <div class="toolbar">
            <select class="select" id="filterSignalAsset" style="width:auto">
              <option value="ALL">Tất cả loại cavet</option>
              <option value="Cavet Ô tô">Chỉ Cavet Ô tô</option>
              <option value="Cavet Xe máy">Chỉ Cavet Xe máy</option>
            </select>
          </div>
        </div>
        <div class="panel-body">
          <div class="lead-list" id="signalLeadList">
            ${signalLeads.length === 0 ? `
              <div style="text-align:center;padding:28px;color:var(--ink-muted);font-size:13px">
                Chưa có khách hàng tiềm năng nào. Hãy gắn <strong>Apify Feed URL + Token</strong> trong mục <strong>WH · Cấu hình</strong> rồi bấm quét, hoặc dán 1 bài đăng thật vào khung bên phải.
              </div>
            ` : signalLeads.map((lead) => `
              <article class="lead-card" data-asset="${esc(lead.assetType)}">
                <div class="lead-card-header">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                      <strong style="font-size:15px">${esc(lead.customerName)}</strong>
                      <span class="tag tag-sky">${esc(lead.assetType)}</span>
                      <span class="tag">${esc(lead.province)}</span>
                      <span class="tag ${statusTagClass(lead.status)}">${esc(lead.status)}</span>
                    </div>
                    <div style="font-size:12px;color:var(--ink-muted);margin-top:3px">
                      Nguồn: <strong>${esc(lead.groupName)}</strong> · Quét lúc <span class="mono">${esc(lead.scannedAt)}</span>
                      ${lead.postUrl ? ` · <a href="${esc(lead.postUrl)}" target="_blank" rel="noopener" style="color:var(--brand);font-weight:600">Xem bài gốc ↗</a>` : ''}
                    </div>
                  </div>
                  <div class="lead-card-right">
                    <span class="score-pill ${lead.signalScore >= 88 ? 'hot' : ''}">Tín hiệu ${lead.signalScore}/100</span>
                    <div class="mono" style="font-weight:700;color:var(--brand);margin-top:4px">${fmtVnd(lead.requestedAmount)}</div>
                  </div>
                </div>

                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <span class="tag">Xe: ${esc(lead.vehicleModel)}</span>
                  ${(lead.intentTags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
                </div>

                <div class="excerpt-box">
                  <strong>Trích đoạn bài đăng hội nhóm:</strong> “${esc(lead.postExcerpt)}”
                </div>

                <div class="field">
                  <label for="greet-${esc(lead.id)}">Tin chào AI soạn sẵn (có thể sửa trước khi chuyển duyệt / copy gửi):</label>
                  <textarea class="textarea" id="greet-${esc(lead.id)}" rows="3">${esc(lead.draftGreeting)}</textarea>
                </div>

                <div class="toolbar" style="justify-content:space-between">
                  <div class="toolbar">
                    <button class="btn btn-primary btn-sm" data-promote="${esc(lead.id)}" ${lead.status === 'Đã chuyển Tư vấn' ? 'disabled' : ''}>
                      ${lead.status === 'Đã chuyển Tư vấn' ? 'Đã chuyển sang Agent 3' : 'Đẩy sang Agent Tư Vấn duyệt →'}
                    </button>
                    <button class="btn btn-secondary btn-sm" data-copy="${esc(lead.id)}">Copy tin chào</button>
                    <button class="btn btn-ghost btn-sm" data-save-greet="${esc(lead.id)}">Lưu sửa</button>
                  </div>
                  <button class="btn btn-ghost btn-sm" data-dismiss="${esc(lead.id)}">Loại nhiễu</button>
                </div>
              </article>
            `).join('')}
          </div>
        </div>
      </section>

      <div style="display:flex;flex-direction:column;gap:18px">
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Phân tích bài đăng hội nhóm tức thời</h2>
              <p class="panel-desc">Dán 1 bài viết khách hỏi vay từ Facebook/Zalo Group để Agent Signal chấm điểm &amp; soạn tin chào ngay</p>
            </div>
          </div>
          <div class="panel-body">
            <form id="formAnalyzePost" class="form-grid">
              <div class="field">
                <label for="inpSigAuthor">Tên nick / Khách hàng</label>
                <input class="input" id="inpSigAuthor" placeholder="VD: Nguyễn Minh Đức" />
              </div>
              <div class="field">
                <label for="inpSigProvince">Tỉnh / TP</label>
                <input class="input" id="inpSigProvince" placeholder="VD: Bình Dương" />
              </div>
              <div class="field full">
                <label for="inpSigGroup">Tên hội nhóm nguồn</label>
                <input class="input" id="inpSigGroup" value="Hội Chủ Xe Kia Seltos &amp; Vay Vốn Nhanh" />
              </div>
              <div class="field full">
                <label for="inpSigText">Nội dung bài đăng / bình luận cần phân tích</label>
                <textarea class="textarea" id="inpSigText" placeholder="VD: Anh em cho hỏi xe Kia Seltos 2022 chính chủ ở Dĩ An muốn vay gấp 200tr bằng cavet không giữ xe trong ngày làm ở đâu uy tín?"></textarea>
              </div>
              <div class="field full">
                <button type="submit" class="btn btn-primary" id="btnAnalyzeSinglePost">Phân tích tín hiệu &amp; Soạn tin chào</button>
              </div>
            </form>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Danh mục ${groups.length} Hội Nhóm Quét Đêm</h2>
              <p class="panel-desc">Bật/tắt các hội nhóm ô tô, xe máy và vay tiêu dùng trong lịch quét</p>
            </div>
            <input class="input" id="searchGroupInput" placeholder="Tìm tên nhóm / tỉnh..." style="width:185px;padding:6px 10px" />
          </div>
          <div class="groups-scroll" id="groupsListBox">
            ${groups.map((g) => `
              <div class="group-row" data-group-search="${esc((g.name + ' ' + g.province + ' ' + g.category).toLowerCase())}">
                <div style="min-width:0">
                  <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:300px" title="${esc(g.name)}">${esc(g.name)}</div>
                  <div style="font-size:11.5px;color:var(--ink-muted)">
                    ${esc(g.category)} · ${esc(g.province)} · ${(g.members / 1000).toFixed(1)}k thành viên · Đêm qua đọc ${g.postsScannedLastNight} bài
                  </div>
                </div>
                <label style="display:flex;align-items:center;gap:6px;cursor:pointer;flex-shrink:0">
                  <input type="checkbox" data-toggle-group="${esc(g.id)}" ${g.active ? 'checked' : ''} />
                  <span style="font-size:11.5px">${g.active ? 'Bật' : 'Tắt'}</span>
                </label>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    </div>
  `;

  return {
    html,
    bind(root) {
      root.querySelector('#btnRunNightScan')?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = 'Đang kéo bài thật từ Apify / Feed...';
        try {
          const res = await api('/api/agent1/scan', { method: 'POST', body: {} });
          showToast(
            `Đọc ${res.rawCount ?? res.created.length} bài → bỏ ${res.skippedNoise ?? 0} bài trùng/nhiễu → thêm ${res.created.length} KHM thật (${res.engineMode})!`
          );
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Chạy Quét Apify / Feed Ngay';
        }
      });

      root.querySelector('#formAnalyzePost')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const customPostText = root.querySelector('#inpSigText').value.trim();
        if (!customPostText) return showToast('Vui lòng dán nội dung bài đăng hội nhóm cần phân tích.', 'error');
        const btn = root.querySelector('#btnAnalyzeSinglePost');
        btn.disabled = true;
        btn.textContent = 'AI đang chấm điểm & soạn tin chào...';
        try {
          const res = await api('/api/agent1/scan', {
            method: 'POST',
            body: {
              customPostText,
              customAuthor: root.querySelector('#inpSigAuthor').value,
              customProvince: root.querySelector('#inpSigProvince').value,
              customGroupName: root.querySelector('#inpSigGroup').value,
            },
          });
          showToast(`Đã thêm ${res.created[0]?.customerName || 'KHM mới'} với điểm tín hiệu ${res.created[0]?.signalScore}/100!`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Phân tích tín hiệu & Soạn tin chào';
        }
      });

      root.querySelector('#filterSignalAsset')?.addEventListener('change', (e) => {
        const val = e.target.value;
        root.querySelectorAll('#signalLeadList .lead-card').forEach((card) => {
          card.style.display = val === 'ALL' || card.dataset.asset === val ? '' : 'none';
        });
      });

      root.querySelector('#searchGroupInput')?.addEventListener('input', (e) => {
        const q = e.target.value.trim().toLowerCase();
        root.querySelectorAll('#groupsListBox .group-row').forEach((row) => {
          row.style.display = !q || row.dataset.groupSearch.includes(q) ? '' : 'none';
        });
      });

      root.querySelectorAll('[data-toggle-group]').forEach((chk) => {
        chk.addEventListener('change', async () => {
          try {
            await api(`/api/agent1/groups/${chk.dataset.toggleGroup}`, {
              method: 'PATCH',
              body: { active: chk.checked },
            });
            showToast(chk.checked ? 'Đã bật theo dõi hội nhóm.' : 'Đã tạm dừng quét hội nhóm.');
            ctx.refresh();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      root.querySelectorAll('[data-promote]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.promote;
          btn.disabled = true;
          try {
            const res = await api(`/api/agent1/leads/${id}/to-advisor`, { method: 'POST' });
            showToast(`Đã tạo phiếu duyệt ${res.approval.id} bên Agent Tư Vấn!`);
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
            btn.disabled = false;
          }
        });
      });

      root.querySelectorAll('[data-copy]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const ta = root.querySelector(`#greet-${btn.dataset.copy}`);
          if (ta) {
            await navigator.clipboard.writeText(ta.value).catch(() => {});
            showToast('Đã copy tin chào soạn sẵn vào bộ nhớ tạm!');
          }
        });
      });

      root.querySelectorAll('[data-save-greet]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.saveGreet;
          const ta = root.querySelector(`#greet-${id}`);
          try {
            const res = await api(`/api/agent1/leads/${id}`, {
              method: 'PATCH',
              body: { draftGreeting: ta.value },
            });
            showToast('Đã lưu chỉnh sửa tin chào!');
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      root.querySelectorAll('[data-dismiss]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const res = await api(`/api/agent1/leads/${btn.dataset.dismiss}`, {
              method: 'PATCH',
              body: { status: 'Không phù hợp' },
            });
            showToast('Đã đánh dấu loại nhiễu.');
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    },
  };
}
