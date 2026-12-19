let authTokenGetter = null;

export function setAuthTokenGetter(fn) {
  authTokenGetter = fn;
}

export function esc(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function fmtVnd(amount) {
  return new Intl.NumberFormat('vi-VN').format(Math.round(Number(amount) || 0)) + 'đ';
}

export function fmtShort(amount) {
  const n = Number(amount) || 0;
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2).replace(/\.00$/, '')} tỷ`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')} tr`;
  return fmtVnd(n);
}

export function statusTagClass(status = '') {
  const s = status.toLowerCase();
  if (s.includes('giải ngân') || s.includes('đã duyệt') || s.includes('chốt lịch') || s.includes('mang về') || s.includes('đã gửi')) {
    return 'tag-brand';
  }
  if (s.includes('người thật') || s.includes('phản ứng') || s.includes('từ chối') || s.includes('hủy') || s.includes('khẩn')) {
    return 'tag-rose';
  }
  if (s.includes('chờ') || s.includes('thẩm định') || s.includes('nhu cầu mới')) {
    return 'tag-warn';
  }
  return 'tag-sky';
}

export function showToast(message, type = 'info') {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'error' : ''}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 200ms ease';
    setTimeout(() => el.remove(), 220);
  }, 4200);
}

export async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (typeof authTokenGetter === 'function') {
    const token = await authTokenGetter();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
    body: options.body && typeof options.body !== 'string' ? JSON.stringify(options.body) : options.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}
