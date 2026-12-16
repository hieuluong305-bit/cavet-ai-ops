import { api, esc, showToast, statusTagClass } from '../utils.js';

export function renderCommunityAgent(state, ctx) {
  const { communityPartners, competitorIntel, settings } = state;
  const totalRefs = communityPartners.reduce((s, p) => s + (Number(p.referralsCount) || 0), 0);

  const html = `
    <div class="alert-banner alert-brand">
      <div>
        <strong>Agent Cộng Đồng — Kết nối Thợ Sửa Xe, Chủ Gara &amp; Người Mê Xe Đa Tỉnh Thành</strong>
        <div style="font-size:12.5px;margin-top:2px">Xây dựng nhóm <strong>Vay Tiền &amp; Cộng Đồng Chủ Xe</strong> theo tỉnh để tạo nguồn <strong>khách giới thiệu tự nhiên (${totalRefs} KHM)</strong> và thu thập <strong>tin tình báo đối thủ (${competitorIntel.length} báo cáo)</strong>.</div>
      </div>
      <span class="tag tag-brand mono">${communityPartners.length} đối tác đa tỉnh</span>
    </div>

    <div class="split-equal">
      <!-- Cột trái: Mạng lưới Thợ & Người Mê Xe -->
      <div style="display:flex;flex-direction:column;gap:18px">
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Thêm kết nối Thợ xe / Người mê xe mới</h2>
              <p class="panel-desc">AI tự soạn kịch bản kết bạn &amp; mời vào nhóm Cộng đồng theo đúng nghề nghiệp và tỉnh thành</p>
            </div>
          </div>
          <div class="panel-body">
            <form id="formAddPartner" class="form-grid">
              <div class="field">
                <label for="partName">Họ tên / Tên Gara</label>
                <input class="input" id="partName" required placeholder="VD: Gara Ô Tô Minh Phát" />
              </div>
              <div class="field">
                <label for="partRole">Vai trò</label>
                <select class="select" id="partRole">
                  <option value="Chủ gara sửa ô tô">Chủ gara sửa ô tô</option>
                  <option value="Thợ sửa &amp; độ xe máy">Thợ sửa &amp; độ xe máy</option>
                  <option value="Mua bán xe lướt / Cò xe">Mua bán xe lướt / Cò xe</option>
                  <option value="Admin hội mê xe / CLB">Admin hội mê xe / CLB</option>
                </select>
              </div>
              <div class="field">
                <label for="partProvince">Tỉnh / Thành phố</label>
                <select class="select" id="partProvince">
                  ${(settings.provinces || ['TP.HCM', 'Hà Nội', 'Bình Dương', 'Đồng Nai', 'Đà Nẵng', 'Cần Thơ']).map((p) => `<option value="${esc(p)}">${esc(p)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="partPhone">SĐT / Zalo</label>
                <input class="input mono" id="partPhone" placeholder="VD: 0918223344" />
              </div>
              <div class="field full">
                <button type="submit" class="btn btn-primary" id="btnAddPartner">Thêm &amp; Soạn Lời Mời Vào Nhóm</button>
              </div>
            </form>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Mạng lưới Thợ &amp; Người Mê Xe (${communityPartners.length})</h2>
          </div>
          <div class="panel-body">
            <div class="lead-list">
              ${communityPartners.map((p) => `
                <article class="lead-card">
                  <div class="lead-card-header">
                    <div>
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                        <strong>${esc(p.name)}</strong>
                        <span class="tag">${esc(p.role)}</span>
                        <span class="tag tag-sky">${esc(p.province)}</span>
                        <span class="tag ${statusTagClass(p.status)}">${esc(p.status)}</span>
                      </div>
                      <div style="font-size:12px;color:var(--ink-muted);margin-top:3px">
                        Nhóm mục tiêu: ${esc(p.channel)} · SĐT: <span class="mono">${esc(p.phone || 'Chưa cập nhật')}</span>
                      </div>
                    </div>
                    <div style="text-align:right">
                      <span class="score-pill">${p.referralsCount || 0} KHM giới thiệu</span>
                    </div>
                  </div>

                  <div class="excerpt-box">
                    <strong>Lời mời kết bạn &amp; mời nhóm AI soạn:</strong> ${esc(p.inviteScript)}
                  </div>

                  <div class="toolbar">
                    <button class="btn btn-secondary btn-sm" data-copy-invite="${esc(p.id)}" data-script="${esc(p.inviteScript)}">Copy lời mời</button>
                    <button class="btn btn-ghost btn-sm" data-partner-join="${esc(p.id)}" ${p.status === 'Đã vào nhóm' || p.status === 'Đang mang về KHM' ? 'disabled' : ''}>Đã vào nhóm</button>
                    <button class="btn btn-primary btn-sm" data-partner-ref="${esc(p.id)}">+1 KHM giới thiệu (Đẩy Agent 3)</button>
                  </div>
                </article>
              `).join('')}
            </div>
          </div>
        </section>
      </div>

      <!-- Cột phải: Tin Tình Báo Đối Thủ từ Cộng Đồng -->
      <div style="display:flex;flex-direction:column;gap:18px">
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Phân tích Tin Tình Báo Đối Thủ từ Cộng đồng</h2>
              <p class="panel-desc">Dán thông tin nghe được từ nhóm thợ xe/chủ xe để AI bóc tách điểm yếu &amp; gợi ý cách phản ứng ngay</p>
            </div>
          </div>
          <div class="panel-body">
            <form id="formIntelAnalyze" class="form-grid">
              <div class="field">
                <label for="intelCompetitor">Tên đối thủ (tùy chọn)</label>
                <input class="input" id="intelCompetitor" placeholder="VD: Chuỗi Cầm Đồ X / Tài chính Y" />
              </div>
              <div class="field">
                <label for="intelProvince">Khu vực ảnh hưởng</label>
                <input class="input" id="intelProvince" placeholder="VD: Bình Dương &amp; Đồng Nai" />
              </div>
              <div class="field full">
                <label for="intelRaw">Thông tin ghi nhận từ nhóm cộng đồng</label>
                <textarea class="textarea" id="intelRaw" placeholder="VD: Anh em gara Bình Dương báo bên đối thủ Z đang giảm 10% phí tháng đầu cho cavet ô tô, nhưng bắt buộc gắn GPS và giữ thêm sổ đăng kiểm gốc nên nhiều tài xế dịch vụ không thích..."></textarea>
              </div>
              <div class="field full">
                <button type="submit" class="btn btn-primary" id="btnAnalyzeIntel">AI Phân Tích &amp; Đề Xuất Phản Đòn</button>
              </div>
            </form>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Bảng Tin Tình Báo Đối Thủ (${competitorIntel.length})</h2>
          </div>
          <div class="panel-body">
            <div class="lead-list">
              ${competitorIntel.map((i) => `
                <article class="lead-card">
                  <div class="lead-card-header">
                    <div>
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                        <strong style="font-size:15px">${esc(i.competitor)}</strong>
                        <span class="tag">${esc(i.province)}</span>
                        <span class="tag ${statusTagClass(i.status)}">${esc(i.status)}</span>
                      </div>
                      <div style="font-size:12px;color:var(--ink-muted);margin-top:2px">
                        Nguồn: ${esc(i.source)} · Ghi nhận <span class="mono">${esc(i.reportedAt)}</span>
                      </div>
                    </div>
                    <span class="tag ${i.priority === 'Cao' ? 'tag-rose' : 'tag-warn'}">Ưu tiên ${esc(i.priority)}</span>
                  </div>

                  <div style="font-size:13px;color:var(--ink-primary)">
                    <strong>Động thái đối thủ:</strong> ${esc(i.detail)}
                  </div>

                  <div class="excerpt-box" style="border-left-color:var(--brand);background:var(--brand-soft);color:#064e3b">
                    <strong>Chiến lược phản ứng AI đề xuất:</strong> ${esc(i.counterStrategy)}
                  </div>

                  <div class="toolbar">
                    <button class="btn btn-secondary btn-sm" data-intel-done="${esc(i.id)}" ${i.status === 'Đã báo Ban Giám đốc' ? 'disabled' : ''}>
                      ${i.status === 'Đã báo Ban Giám đốc' ? 'Đã báo Ban Giám đốc' : 'Đánh dấu Đã báo Ban Giám đốc'}
                    </button>
                  </div>
                </article>
              `).join('')}
            </div>
          </div>
        </section>
      </div>
    </div>
  `;

  return {
    html,
    bind(root) {
      root.querySelector('#formAddPartner')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = root.querySelector('#btnAddPartner');
        btn.disabled = true;
        try {
          const res = await api('/api/agent6/partners', {
            method: 'POST',
            body: {
              name: root.querySelector('#partName').value,
              role: root.querySelector('#partRole').value,
              province: root.querySelector('#partProvince').value,
              phone: root.querySelector('#partPhone').value,
            },
          });
          showToast(`Đã thêm ${res.partner.name} và soạn xong lời mời vào nhóm cộng đồng!`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
        }
      });

      root.querySelectorAll('[data-copy-invite]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await navigator.clipboard.writeText(btn.dataset.script || '').catch(() => {});
          showToast('Đã copy lời mời kết bạn & mời nhóm!');
        });
      });

      root.querySelectorAll('[data-partner-join]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const res = await api(`/api/agent6/partners/${btn.dataset.partnerJoin}/action`, {
              method: 'POST',
              body: { action: 'join_group' },
            });
            showToast(`Đã cập nhật ${res.partner.name} tham gia nhóm cộng đồng!`);
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      root.querySelectorAll('[data-partner-ref]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const res = await api(`/api/agent6/partners/${btn.dataset.partnerRef}/action`, {
              method: 'POST',
              body: { action: 'add_referral' },
            });
            showToast(`Ghi nhận +1 KHM giới thiệu từ ${res.partner.name} và đã đẩy sang Agent Tư Vấn duyệt!`);
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      root.querySelector('#formIntelAnalyze')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const rawReport = root.querySelector('#intelRaw').value.trim();
        if (!rawReport) return showToast('Vui lòng nhập nội dung tin đối thủ ghi nhận được.', 'error');
        const btn = root.querySelector('#btnAnalyzeIntel');
        btn.disabled = true;
        btn.textContent = 'AI đang phân tích...';
        try {
          const res = await api('/api/agent6/intel/analyze', {
            method: 'POST',
            body: {
              rawReport,
              competitor: root.querySelector('#intelCompetitor').value,
              province: root.querySelector('#intelProvince').value,
            },
          });
          showToast(`Đã phân tích tin đối thủ ${res.item.competitor} & đề xuất chiến lược phản ứng!`);
          ctx.setState(res.state);
        } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'AI Phân Tích & Đề Xuất Phản Đòn';
        }
      });

      root.querySelectorAll('[data-intel-done]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const res = await api(`/api/agent6/intel/${btn.dataset.intelDone}`, {
              method: 'PATCH',
              body: { status: 'Đã báo Ban Giám đốc' },
            });
            showToast('Đã cập nhật trạng thái báo cáo Ban Giám đốc.');
            ctx.setState(res.state);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    },
  };
}
