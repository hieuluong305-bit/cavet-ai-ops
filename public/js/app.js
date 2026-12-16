import { api, showToast } from './utils.js';
import { renderOverview } from './views/overview.js';
import { renderSignalAgent } from './views/signalAgent.js';
import { renderCloserAgent } from './views/closerAgent.js';
import { renderAdvisorAgent } from './views/advisorAgent.js';
import { renderIntakeAgent } from './views/intakeAgent.js';
import { renderCareAgent } from './views/careAgent.js';
import { renderCommunityAgent } from './views/communityAgent.js';
import { renderCrmView } from './views/crmView.js';
import { renderSettingsView } from './views/settingsView.js';

const VIEW_META = {
  overview: {
    title: 'Tổng quan Hệ thống AI Vận hành',
    subtitle: 'Toàn bộ luồng 6 AI Agent tìm kiếm KHM, chốt đơn 24/7, duyệt tư vấn, tiếp nhận OCR, chăm sóc & cộng đồng',
    render: renderOverview,
  },
  signal: {
    title: 'Agent 01 · Signal (Quét Đêm 50–60 Hội Nhóm)',
    subtitle: 'Đọc hội nhóm ô tô & vay tiêu dùng mỗi đêm — sáng ra sẵn danh sách KHM kèm tin chào soạn sẵn',
    render: renderSignalAgent,
  },
  closer: {
    title: 'Agent 02 · Giám Đốc Chốt Đơn AI (24/7)',
    subtitle: 'Trực Fanpage & Website 24/7 như cố vấn dịch vụ: xin SĐT, hẹn ngày đưa xe, câu khó chuyển người thật gọi lại',
    render: renderCloserAgent,
  },
  advisor: {
    title: 'Agent 03 · Agent Tư Vấn (Cố Vấn Duyệt Trước Khi Gửi)',
    subtitle: 'Kiểm soát chất lượng Human-in-the-Loop: Cố vấn xem định giá, chỉnh sửa và bấm DUYỆT mới gửi khách',
    render: renderAdvisorAgent,
  },
  intake: {
    title: 'Agent 04 · Tiếp Nhận Nhóm Zalo & Vision OCR Ảnh Cavet',
    subtitle: 'Gửi ghi chú Zalo/Telegram hoặc tải ảnh chụp Cavet — AI tự đọc biển số, số khung, số máy nhập thẳng SQLite CRM',
    render: renderIntakeAgent,
  },
  care: {
    title: 'Agent 05 · Agent Chăm Sóc Khách Hàng Qua Zalo (ZNS/OA)',
    subtitle: 'Nhắn Zalo hỏi thăm sau giải ngân (D+1), nhắc kỳ nhẹ nhàng (T-3) và kích hoạt giới thiệu / tái vay (D+30)',
    render: renderCareAgent,
  },
  community: {
    title: 'Agent 06 · Agent Cộng Đồng & Tình Báo Đối Thủ',
    subtitle: 'Kết nối thợ xe & người mê xe nhiều tỉnh, mời nhóm Vay tiền thu khách giới thiệu và săn tin đối thủ',
    render: renderCommunityAgent,
  },
  crm: {
    title: 'CRM Hồ Sơ Cavet Xe Máy & Ô Tô (SQLite WAL)',
    subtitle: 'Quản lý tập trung trạng thái hồ sơ, tự kích hoạt chăm sóc sau giải ngân và đồng bộ Google Sheets',
    render: renderCrmView,
  },
  settings: {
    title: 'Cấu Hình AI, Bảng Định Giá Xe, Chi Nhánh, Webhook & Phân Quyền RBAC',
    subtitle: 'Quản trị toàn diện cho triển khai thực tế: Gemini Live, Meta/Zalo/Telegram API, Google Service Account & n8n',
    render: renderSettingsView,
    permission: 'manage_settings',
  },
};

let appState = null;
let currentView = 'overview';

export function hasPerm(perm) {
  return Boolean(appState?.currentUser?.permissions?.includes(perm));
}

const ctx = {
  hasPerm,
  navigate(viewId) {
    const meta = VIEW_META[viewId];
    if (!meta) return;
    if (meta.permission && !hasPerm(meta.permission)) {
      showToast('Tài khoản hiện tại không có quyền mở màn hình Quản trị hệ thống.', 'error');
      return;
    }
    currentView = viewId;
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewId);
    });
    document.getElementById('sidebar')?.classList.remove('open');
    renderCurrentView();
  },
  setState(nextState) {
    appState = nextState;
    showAuthenticatedShell();
    updateShellMeta();
    renderCurrentView();
  },
  rerender() {
    renderCurrentView();
  },
  async refresh() {
    try {
      const state = await api('/api/state');
      ctx.setState(state);
    } catch (err) {
      if (String(err.message).includes('401') || String(err.message).includes('đăng nhập')) {
        showLoginScreen();
      } else {
        showToast('Không tải được trạng thái mới: ' + err.message, 'error');
      }
    }
  },
  async syncSheets() {
    if (!hasPerm('sync_sheets')) {
      showToast('Chỉ Cố vấn duyệt hoặc Giám đốc mới có quyền đồng bộ Google Sheets.', 'error');
      return;
    }
    const btn = document.getElementById('btnSyncSheets');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Đang đồng bộ 6 tab Sheets...';
    }
    try {
      const res = await api('/api/sheets/sync', { method: 'POST' });
      showToast(`Đã đồng bộ 6 tab lên Google Sheets (${res.syncDriver} · ${res.syncedAt})!`);
      if (res.state) ctx.setState(res.state);
    } catch (err) {
      showToast('Lỗi đồng bộ Google Sheets: ' + err.message, 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Đồng bộ Google Sheets';
      }
    }
  },
};

function showLoginScreen() {
  document.getElementById('loginScreen').hidden = false;
  document.getElementById('appShell').hidden = true;
}

function showAuthenticatedShell() {
  document.getElementById('loginScreen').hidden = true;
  document.getElementById('appShell').hidden = false;
}

function updateShellMeta() {
  if (!appState) return;
  const { kpis, settings, currentUser, dbStats } = appState;

  document.getElementById('sidebarBrandName').textContent = settings.brandName || 'CavetAI Ops';
  document.getElementById('badge-signal').textContent = kpis.morningSignalLeads;
  document.getElementById('badge-closer').textContent = kpis.pendingEscalations || kpis.bookedAppointments;
  document.getElementById('badge-closer').classList.toggle('urgent', kpis.pendingEscalations > 0);
  document.getElementById('badge-advisor').textContent = kpis.pendingApprovals;
  document.getElementById('badge-intake').textContent = kpis.totalDossiers;
  document.getElementById('badge-care').textContent = kpis.pendingCareTasks;
  document.getElementById('badge-community').textContent = kpis.totalCommunityReferrals + kpis.urgentCompetitorIntel;

  if (currentUser) {
    document.getElementById('currentUserName').textContent = currentUser.fullName;
    document.getElementById('currentUserRole').textContent = `${currentUser.roleLabel} · ${currentUser.username}`;
  }

  // Ẩn/hiện theo quyền RBAC
  const settingsNav = document.getElementById('nav-settings');
  if (settingsNav) settingsNav.style.display = hasPerm('manage_settings') ? '' : 'none';
  const syncBtn = document.getElementById('btnSyncSheets');
  if (syncBtn) syncBtn.style.display = hasPerm('sync_sheets') ? '' : 'none';

  const dot = document.getElementById('aiModeDot');
  const title = document.getElementById('aiModeTitle');
  const meta = document.getElementById('aiModeMeta');
  if (settings.hasGeminiKey) {
    dot.classList.remove('sim');
    title.textContent = `Gemini Live (${settings.geminiModel})`;
    meta.textContent = `${dbStats?.engine || 'SQLite WAL'} · ${dbStats?.sizeKb || 0} KB`;
  } else {
    dot.classList.add('sim');
    title.textContent = 'Smart Engine + SQLite WAL';
    meta.textContent = `DB ${dbStats?.sizeKb || 0} KB · Gắn Gemini Key ở Cấu hình`;
  }

  const sheetBtn = document.getElementById('btnOpenGoogleSheet');
  if (sheetBtn && settings.googleSheetId) {
    sheetBtn.href = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(settings.googleSheetId)}/edit`;
  }
}

function renderCurrentView() {
  if (!appState) return;
  if (VIEW_META[currentView]?.permission && !hasPerm(VIEW_META[currentView].permission)) {
    currentView = 'overview';
  }
  const meta = VIEW_META[currentView] || VIEW_META.overview;
  document.getElementById('topbarTitle').textContent = meta.title;
  document.getElementById('topbarSubtitle').textContent = meta.subtitle;

  const root = document.getElementById('appView');
  const rendered = meta.render(appState, ctx);
  root.innerHTML = rendered.html;
  if (typeof rendered.bind === 'function') {
    rendered.bind(root);
  }
}

function bindAuthUI() {
  document.querySelectorAll('[data-demo-user]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('loginUser').value = btn.dataset.demoUser;
      document.getElementById('loginPass').value = btn.dataset.demoPass;
      document.getElementById('formLogin').requestSubmit();
    });
  });

  document.getElementById('formLogin')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('loginError');
    const submitBtn = document.getElementById('btnLoginSubmit');
    errEl.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Đang xác thực...';
    try {
      const res = await api('/api/auth/login', {
        method: 'POST',
        body: {
          username: document.getElementById('loginUser').value,
          password: document.getElementById('loginPass').value,
        },
      });
      currentView = 'overview';
      document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === 'overview'));
      showToast(`Chào mừng ${res.user.fullName} (${res.user.roleLabel})!`);
      ctx.setState(res.state);
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Đăng nhập vào Trung tâm Điều hành';
    }
  });

  document.getElementById('btnLogout')?.addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    appState = null;
    showLoginScreen();
    showToast('Đã đăng xuất an toàn.');
  });
}

async function boot() {
  bindAuthUI();

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => ctx.navigate(btn.dataset.view));
  });
  document.getElementById('btnOpenSidebar')?.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.add('open');
  });
  document.getElementById('btnCloseSidebar')?.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.remove('open');
  });
  document.getElementById('btnSyncSheets')?.addEventListener('click', () => ctx.syncSheets());

  try {
    const me = await api('/api/auth/me');
    if (!me.authenticated) {
      showLoginScreen();
      return;
    }
    await ctx.refresh();
  } catch {
    showLoginScreen();
  }
}

boot();
