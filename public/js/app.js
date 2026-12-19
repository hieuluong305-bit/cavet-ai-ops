import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { api, setAuthTokenGetter, showToast } from './utils.js';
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
    title: 'Agent 01 · Signal (Quét Hội Nhóm Thật)',
    subtitle: 'Phân tích bài đăng hội nhóm ô tô, xe máy & vay tiêu dùng từ Feed thật hoặc dán bài trực tiếp',
    render: renderSignalAgent,
  },
  closer: {
    title: 'Agent 02 · Giám Đốc Chốt Đơn AI (24/7)',
    subtitle: 'Trực Fanpage, Website & Trang Định Giá 15s: xin SĐT, hẹn ngày đưa xe, câu khó chuyển người thật gọi lại',
    render: renderCloserAgent,
  },
  advisor: {
    title: 'Agent 03 · Agent Tư Vấn (Cố Vấn Duyệt Trước Khi Gửi)',
    subtitle: 'Kiểm soát chất lượng Human-in-the-Loop: Cố vấn xem định giá, chỉnh sửa và bấm DUYỆT mới gửi khách',
    render: renderAdvisorAgent,
  },
  intake: {
    title: 'Agent 04 · Tiếp Nhận Nhóm Zalo & Vision OCR Ảnh Cavet',
    subtitle: 'Gửi ghi chú Zalo/Telegram hoặc tải ảnh chụp Cavet — AI tự đọc biển số, số khung, số máy nhập thẳng CRM',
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
    title: 'CRM Hồ Sơ Cavet Xe Máy & Ô Tô',
    subtitle: 'Quản lý tập trung trạng thái hồ sơ, tự kích hoạt chăm sóc sau giải ngân và đồng bộ Google Sheets',
    render: renderCrmView,
  },
  settings: {
    title: 'Cấu Hình AI, Kênh Gửi Tin, Bảng Định Giá & Nhân Sự',
    subtitle: 'Quản trị API Key thật, Webhook Facebook/Zalo/Telegram, cầu nối Google Sheets và phân quyền Google email',
    render: renderSettingsView,
    permission: 'manage_settings',
  },
};

let firebaseAuth = null;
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
      showToast('Tài khoản hiện tại không có quyền mở màn hình Cấu hình hệ thống.', 'error');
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
      showLoginScreen(err.message);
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
      showToast(`Đã đồng bộ 6 tab lên Google Sheets (${res.syncedAt})!`);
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

function showLoginScreen(errorMessage = '') {
  document.getElementById('loginScreen').hidden = false;
  document.getElementById('appShell').hidden = true;
  const errEl = document.getElementById('loginError');
  if (errEl) {
    if (errorMessage) {
      errEl.textContent = errorMessage;
      errEl.hidden = false;
    } else {
      errEl.hidden = true;
    }
  }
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
    document.getElementById('currentUserRole').textContent = `${currentUser.roleLabel} · ${currentUser.email}`;
  }

  const settingsNav = document.getElementById('nav-settings');
  if (settingsNav) settingsNav.style.display = hasPerm('manage_settings') ? '' : 'none';
  const syncBtn = document.getElementById('btnSyncSheets');
  if (syncBtn) syncBtn.style.display = hasPerm('sync_sheets') ? '' : 'none';

  const dot = document.getElementById('aiModeDot');
  const title = document.getElementById('aiModeTitle');
  const meta = document.getElementById('aiModeMeta');
  if (settings.hasGeminiKey) {
    dot.classList.remove('sim');
    title.textContent = `AI Live (${settings.geminiModel})`;
    meta.textContent = `${dbStats?.recordsCount || 0} bản ghi · Đã kết nối`;
  } else {
    dot.classList.add('sim');
    title.textContent = 'Chưa gắn Gemini API Key';
    meta.textContent = `${dbStats?.recordsCount || 0} bản ghi · Vào Cấu hình để bật AI`;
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

function setupPopupFallback() {
  const box = document.getElementById('popupFallbackBox');
  const link = document.getElementById('standaloneSignInLink');
  if (!box || !link) return;
  link.href = window.location.href;
  try {
    if (window.self !== window.top) box.hidden = false;
  } catch {
    box.hidden = false;
  }
}

function bindAuthUI() {
  setupPopupFallback();

  document.getElementById('btnGoogleSignIn')?.addEventListener('click', async () => {
    const btn = document.getElementById('btnGoogleSignIn');
    if (!firebaseAuth) return;
    btn.disabled = true;
    showLoginScreen('');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(firebaseAuth, provider);
    } catch (err) {
      const code = String(err?.code || '');
      if (
        code.includes('popup-blocked') ||
        code.includes('popup-closed-by-user') ||
        code.includes('cancelled-popup-request') ||
        code.includes('unauthorized-domain')
      ) {
        const fb = document.getElementById('popupFallbackBox');
        if (fb) fb.hidden = false;
        showLoginScreen(
          code.includes('unauthorized-domain')
            ? 'Tên miền này đang đồng bộ đăng nhập Google, vui lòng đợi ~60 giây và tải lại trang.'
            : 'Không mở được cửa sổ đăng nhập Google. Hãy bấm liên kết mở tab trình duyệt mới bên dưới.'
        );
      } else {
        showLoginScreen('Lỗi đăng nhập Google: ' + (err.message || code));
      }
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('btnLogout')?.addEventListener('click', async () => {
    if (firebaseAuth) await signOut(firebaseAuth).catch(() => {});
    appState = null;
    showLoginScreen('');
    showToast('Đã đăng xuất an toàn.');
  });
}

async function boot() {
  // Chuẩn hóa 127.0.0.1 sang localhost để tương thích Google Sign-In
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return;
  }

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
    const res = await fetch('/api/public/firebase-config');
    if (!res.ok) throw new Error('Không tải được cấu hình đăng nhập.');
    const firebaseConfig = await res.json();
    const fbApp = initializeApp(firebaseConfig);
    firebaseAuth = getAuth(fbApp);

    setAuthTokenGetter(async () => {
      const user = firebaseAuth.currentUser;
      if (!user) return '';
      return user.getIdToken();
    });

    onAuthStateChanged(firebaseAuth, async (user) => {
      if (!user) {
        appState = null;
        showLoginScreen('');
        return;
      }
      try {
        const state = await api('/api/state');
        ctx.setState(state);
      } catch (err) {
        if (err.status === 403) {
          showLoginScreen(err.message);
        } else {
          showLoginScreen(err.message || 'Không xác thực được phiên đăng nhập.');
        }
      }
    });
  } catch (err) {
    showLoginScreen(err.message);
  }
}

boot();
