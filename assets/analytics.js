/*
 * ĐẾM LƯỢT XEM WEB bằng Google Analytics 4 + Meta Pixel + TikTok Pixel — mỗi công cụ chỉ chạy khi có mã trong
 * assets/apps.js (PTV_SITE: ga, fbPixel, ttPixel) và khách bấm "Đồng ý" ở dòng hỏi cuối trang
 * (Nghị định 13/2023: xử lý dữ liệu cá nhân phải có đồng ý). Khách bấm "Không" thì không tải mã nào, không đặt cookie.
 * Lựa chọn nhớ trên máy khách; nút có thuộc tính data-ga-reset (trang Hỗ trợ → Chính sách) cho khách chọn lại.
 *
 * Sự kiện (GA → Báo cáo → Thời gian thực → "Số lượt sự kiện theo Tên sự kiện"; Pixel: tên trong ngoặc):
 *   tai_ptv_studio, tai_event_sound_control   bấm nút Tải trên máy tính Windows (Meta: TaiDungThu · TikTok: Download)
 *   gui_link_may_tinh                         trên điện thoại bấm "Gửi link về máy tính" (Meta: GuiLinkMayTinh · TikTok: ClickButton)
 *   nhan_zalo                                 bấm nút nhắn Zalo (Meta + TikTok: Contact)
 *   xem_video_ptv_studio, xem_video_event_sound_control   bấm xem video giới thiệu (một lần mỗi lượt mở trang)
 * Meta + TikTok còn nhận PageView và ViewContent ở trang app (để tạo tệp bám đuổi người đã xem trang).
 *
 * Thử trên máy: http://127.0.0.1:<cổng>/...?ga=G-THU123&fbp=1234567890123&ttp=THUPIXEL123456789 — chạy đủ (dòng hỏi,
 * sự kiện vào window.dataLayer, fbq.queue, ttq) nhưng KHÔNG tải mã Google / Meta / TikTok: không có số liệu giả.
 */
(function () {
  'use strict';
  const SITE = window.PTV_SITE || {};
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const q = new URLSearchParams(location.search);
  const pick = (param, key, re) => {
    const v = String((local && q.get(param)) || SITE[key] || '').trim();
    return re.test(v) ? v : '';
  };
  const ID = pick('ga', 'ga', /^G-[A-Z0-9]{4,}$/i);
  const FB = pick('fbp', 'fbPixel', /^\d{10,20}$/);
  const TT = pick('ttp', 'ttPixel', /^[A-Z0-9]{15,25}$/i);
  if (!ID && !FB && !TT) return;

  const KEY = 'ptv-ga';
  const read = () => {
    try {
      return localStorage.getItem(KEY);
    } catch (_) {
      return null;
    }
  };
  const write = (v) => {
    try {
      if (v) localStorage.setItem(KEY, v);
      else localStorage.removeItem(KEY);
    } catch (_) {}
  };

  // Đồng ý gắn với bộ công cụ đang bật: thêm công cụ mới (vd. Pixel) thì hỏi lại người đã đồng ý trước đó
  const TOOLS = [ID && 'ga', FB && 'fb', TT && 'tt'].filter(Boolean);
  const NAMES = { ga: 'Google Analytics', fb: 'Meta Pixel', tt: 'TikTok Pixel' };
  const agreed = (v) => {
    const got = v === 'yes' ? ['ga'] : /^yes:/.test(v || '') ? v.slice(4).split(',') : [];
    return TOOLS.every((t) => got.includes(t));
  };

  window.dataLayer = window.dataLayer || [];
  const gtag = function () {
    window.dataLayer.push(arguments);
  };
  const page = document.body.dataset.app || '';
  const where = { trang: page || 'trang-chu' };
  const load = (src) => {
    if (local) return;
    const s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  };
  let on = false;
  function start() {
    if (on) return;
    on = true;
    if (ID) {
      gtag('js', new Date());
      gtag('config', ID);
      load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID));
    }
    if (FB) {
      // Hàng đợi fbq như đoạn mã chuẩn của Meta: lệnh gọi trước khi fbevents.js tải xong vẫn được gửi
      if (!window.fbq) {
        const f = (window.fbq = function () {
          if (f.callMethod) f.callMethod.apply(f, arguments);
          else f.queue.push(arguments);
        });
        if (!window._fbq) window._fbq = f;
        Object.assign(f, { push: f, loaded: true, version: '2.0', queue: [] });
      }
      load('https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', FB);
      window.fbq('track', 'PageView');
      if (page) window.fbq('track', 'ViewContent', { content_name: page });
    }
    if (TT) {
      // Hàng đợi ttq như đoạn mã chuẩn của TikTok: mỗi lệnh ghi vào mảng, events.js tải xong thì gửi
      window.TiktokAnalyticsObject = 'ttq';
      const t = (window.ttq = window.ttq || []);
      t.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent'];
      t.setAndDefer = (o, m) => (o[m] = (...args) => o.push([m, ...args]));
      t.methods.forEach((m) => t.setAndDefer(t, m));
      t.instance = (id) => {
        const e = t._i[id] || [];
        t.methods.forEach((m) => t.setAndDefer(e, m));
        return e;
      };
      t.load = (id, o) => {
        const src = 'https://analytics.tiktok.com/i18n/pixel/events.js';
        t._i = t._i || {};
        t._i[id] = [];
        t._i[id]._u = src;
        t._t = t._t || {};
        t._t[id] = +new Date();
        t._o = t._o || {};
        t._o[id] = o || {};
        load(src + '?sdkid=' + encodeURIComponent(id) + '&lib=ttq');
      };
      t.load(TT);
      t.page();
      if (page) t.track('ViewContent', { content_id: page, content_name: page });
    }
  }
  /** Một sự kiện gửi tới mọi công cụ đang bật: tên GA, tên Meta (custom: tự đặt), tên TikTok. */
  function ev(gaName, fb, tt, data) {
    if (!on) return;
    if (ID) gtag('event', gaName, Object.assign({ transport_type: 'beacon' }, where, data));
    if (FB && fb) window.fbq(fb.custom ? 'trackCustom' : 'track', fb.name, data || {});
    if (TT && tt) window.ttq.track(tt, data || {});
  }

  // Bấm Tải (site.js gắn data-dl-app, chỉ trên máy tính Windows) / Zalo: tên sự kiện theo phần mềm để đọc thẳng trong báo cáo
  document.addEventListener(
    'click',
    (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      if (a.dataset.dlApp) ev('tai_' + a.dataset.dlApp.replace(/-/g, '_'), { name: 'TaiDungThu', custom: true }, 'Download', { content_id: a.dataset.dlApp });
      else if (/^https:\/\/zalo\.me\//.test(a.href)) ev('nhan_zalo', { name: 'Contact' }, 'Contact');
    },
    true
  );
  // Sự kiện site.js báo (không phải lượt bấm link): điện thoại bấm "Gửi link về máy tính"
  document.addEventListener('ptv:track', (e) => {
    if (e.detail && e.detail.name === 'gui_link_may_tinh') ev('gui_link_may_tinh', { name: 'GuiLinkMayTinh', custom: true }, 'ClickButton', { content_name: 'gui_link_may_tinh' });
  });
  // Bấm xem video giới thiệu: một lần mỗi lượt mở trang
  let watched = false;
  document.addEventListener(
    'play',
    (e) => {
      if (!on || watched || !(e.target instanceof HTMLVideoElement)) return;
      watched = true;
      if (ID) gtag('event', 'xem_video_' + (page || 'trang_chu').replace(/-/g, '_'), where);
    },
    true
  );

  /* ---------- Dòng hỏi đồng ý ---------- */
  let bar = null;
  function ask() {
    if (bar) return;
    if (!document.getElementById('ga-css')) {
      const st = document.createElement('style');
      st.id = 'ga-css';
      st.textContent =
        '.ga-bar{position:fixed;left:16px;right:16px;bottom:16px;z-index:60;max-width:760px;margin:0 auto;display:flex;align-items:center;gap:16px;padding:14px 16px;background:var(--s2);border:1px solid var(--line2);border-left:3px solid var(--amber);border-radius:var(--r-ctl);box-shadow:0 12px 32px rgb(0 0 0 / .45);font-size:14px;line-height:1.5}' +
        '.ga-bar p{margin:0;flex:1;color:var(--text2)}' +
        '.ga-bar .ga-btns{display:flex;gap:8px;flex:none}' +
        '.ga-bar .btn{height:40px;padding:0 16px;font-size:14px;margin:0;width:auto}' +
        '.ga-bar .ga-no{background:transparent;color:var(--text);border-color:var(--line2)}' +
        '.ga-bar .ga-no:hover{border-color:var(--muted)}' +
        '@media (max-width:600px){.ga-bar{flex-direction:column;align-items:stretch;gap:12px}.ga-bar .ga-btns .btn{flex:1;justify-content:center}}';
      document.head.appendChild(st);
    }
    bar = document.createElement('div');
    bar.className = 'ga-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Đếm lượt xem');
    const names = TOOLS.map((t) => NAMES[t]);
    const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' và ' + names[names.length - 1] : names[0];
    bar.innerHTML =
      `<p>Web dùng ${list} để đếm lượt xem${FB || TT ? ', lượt bấm tải và đo hiệu quả quảng cáo' : ' và lượt bấm tải'}. Không lấy tên hay số điện thoại của bạn.</p>` +
      '<div class="ga-btns"><button type="button" class="btn btn-go ga-yes">Đồng ý</button><button type="button" class="btn ga-no">Không</button></div>';
    document.body.appendChild(bar);
    bar.querySelector('.ga-yes').addEventListener('click', () => choose('yes:' + TOOLS.join(',')));
    bar.querySelector('.ga-no').addEventListener('click', () => choose('no'));
  }
  function choose(v) {
    write(v);
    if (bar) bar.remove();
    bar = null;
    if (agreed(v)) start();
    // Đổi từ đồng ý sang không: tải lại trang để mã Google / Meta / TikTok không còn chạy
    else if (on) location.reload();
  }
  document.querySelectorAll('[data-ga-reset]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', () => {
      write('');
      ask();
    });
  });

  const v = read();
  if (agreed(v)) start();
  else if (v !== 'no') ask();
})();
