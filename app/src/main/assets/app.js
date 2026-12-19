'use strict';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const AT = window.AndroidTV || null;
const HAS_EXO = !!(AT && AT.hasExo && AT.hasExo());

const TODAY_MATCHES = [
  { time: '13:30', league: 'Süper Lig', home: 'Konyaspor', away: 'Eyüpspor', ch: 'beIN Sports 1', live: 0 },
  { time: '16:00', league: 'Süper Lig', home: 'Başakşehir', away: 'Erzurumspor', ch: 'beIN Sports 1', live: 1 },
  { time: '19:00', league: 'Süper Lig', home: 'Galatasaray', away: 'Alanyaspor', ch: 'beIN Sports 1', live: 0 },
  { time: '15:30', league: 'Premier Lig', home: 'Brentford', away: 'Newcastle', ch: 'beIN Sports 3', live: 0 },
  { time: '18:00', league: 'Premier Lig', home: 'Manchester City', away: 'Hull City', ch: 'beIN Sports 3', live: 1 },
  { time: '18:00', league: 'Premier Lig', home: 'Liverpool', away: 'Tottenham', ch: 'beIN Sports 3', live: 1 },
  { time: '16:00', league: 'La Liga', home: 'Sevilla', away: 'Racing Santander', ch: 'S Sport 1', live: 0 },
  { time: '23:00', league: 'La Liga', home: 'Barcelona', away: 'Real Sociedad', ch: 'S Sport 1', live: 0 },
  { time: '17:00', league: 'Serie A', home: 'Sassuolo', away: 'Parma', ch: 'S Sport 2', live: 1 },
  { time: '22:45', league: 'Serie A', home: 'AS Roma', away: 'Juventus', ch: 'S Sport 2', live: 0 },
  { time: '17:30', league: 'Bundesliga', home: 'RB Leipzig', away: 'Dortmund', ch: 'S Sport Plus 1', live: 1 }
];

const WEB_RADIOS = [
  { name: 'PowerTürk FM', group: 'Radyolar', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'Power FM', group: 'Radyolar', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'Power Pop', group: 'Radyolar', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'Power Love', group: 'Radyolar', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'TRT FM', group: 'Radyolar', url: 'https://radyotvonline.net', radio: 1 },
  { name: 'TRT Radyo 1', group: 'Radyolar', url: 'https://radyotvonline.net', radio: 1 },
  { name: 'Kral Pop Radyo', group: 'Radyolar', url: 'https://radyotvonline.com', radio: 1 },
  { name: 'Kral FM', group: 'Radyolar', url: 'https://radyotvonline.com', radio: 1 },
  { name: 'BBC World Service', group: 'Dünya Radyoları', url: 'https://bbcmedia.co.uk', radio: 1 },
  { name: 'Classic FM UK', group: 'Dünya Radyoları', url: 'https://musicradio.com', radio: 1 }
];

let S = JSON.parse(localStorage.getItem('imax_s') || '{"lists":[],"active":0,"favs":[],"recent":[],"progress":{},"watched":{},"aspect":"fit","liveFmt":"ts","autoNext":true,"osdSec":5,"pin":"","parental":false}');
S.progress = S.progress || {};
S.watched = S.watched || {};
if (typeof S.osdSec === 'undefined') S.osdSec = 5;

let data = { live: [], vod: [], series: [], eps: [], radio: [...WEB_RADIOS], sport: [...TODAY_MATCHES] };
let mode = 'setup', prevMode = 'ui', tab = 'live', cat = 'all', curList = [], cur = null, setupType = 'm3u', statsTimer = 0, osdTimer = 0, isMuted = false;
const save = () => localStorage.setItem('imax_s', JSON.stringify(S));
const hasData = () => data.live.length > 0 || data.vod.length > 0 || data.series.length > 0;
const allItems = () => [...data.live, ...data.vod, ...data.series, ...data.radio];

function toast(msg, ms = 3000) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.remove('hide');
  clearTimeout(window._tt);
  window._tt = setTimeout(() => t.classList.add('hide'), ms);
}

function showHud(txt) {
  const h = $('#gesture-hud');
  if (!h) return;
  h.textContent = txt;
  h.classList.remove('hide');
  clearTimeout(window._ht);
  window._ht = setTimeout(() => h.classList.add('hide'), 1100);
}

function endSplash() {
  const s = $('#splash');
  if (s) s.classList.add('hide');
}

function showCtl() {
  const c = $('#ctl');
  if (!c) return;
  c.classList.remove('hide');
  clearTimeout(osdTimer);
  const sec = Number(S.osdSec);
  if (sec > 0) {
    osdTimer = setTimeout(() => {
      if (mode === 'play' && $('#ov').classList.contains('hide')) {
        c.classList.add('hide');
      }
    }, sec * 1000);
  }
}

function go(m) {
  if (m === 'detail') prevMode = mode;
  mode = m;
  ['#home', '#ui', '#setup', '#play', '#detail'].forEach(id => {
    const el = $(id);
    if (el) el.classList.add('hide');
  });
  const target = $(`#${m}`);
  if (target) target.classList.remove('hide');
  $('#top').classList.toggle('hide', m === 'setup' || m === 'play' || m === 'detail');

  document.documentElement.style.background = m === 'play' ? 'transparent' : '#0c0d11';
  document.body.style.background = m === 'play' ? 'transparent' : '#0c0d11';
  $('#play').style.background = m === 'play' && HAS_EXO ? 'transparent' : '#000';

  if (m === 'home') renderHome();
  if (m === 'setup') renderSetup();
}

function closeDetail() {
  go(prevMode || 'ui');
}

function hideNextEpPrompt() {
  const el = $('#next-ep-toast');
  if (el) el.remove();
}

function back() {
  if (!$('#ov').classList.contains('hide')) { closeOv(); return; }
  if (mode === 'detail') { closeDetail(); return; }
  if (mode === 'play') {
    hideNextEpPrompt();
    stopPlayer();
    go(hasData() || data.radio.length ? 'ui' : 'home');
    return;
  }
  if (mode === 'ui') {
    if (tab === 'eps') { setTab('series'); return; }
    go('home');
    return;
  }
  if (mode === 'setup' && (hasData() || data.radio.length)) {
    go('home');
    return;
  }
  if (AT && AT.exit) AT.exit();
}

function navFocus(dx, dy) {
  const root = !$('#ov').classList.contains('hide') ? $('#ov') : $(`#${mode}`);
  if (!root) return;
  const els = [...root.querySelectorAll('.f'), ...(!$('#top').classList.contains('hide') ? $$('#top .f') : [])]
    .filter(e => e.offsetParent !== null);
  const a = document.activeElement;
  if (!els.includes(a)) { if (els[0]) els[0].focus(); return; }
  const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best = null, bs = 1e9;
  for (const e of els) {
    if (e === a) continue;
    const b = e.getBoundingClientRect(), x = b.left + b.width / 2 - cx, y = b.top + b.height / 2 - cy;
    const ok = dx ? (x * dx > 4 && Math.abs(y) <= Math.abs(x) * 2 + r.height) : (y * dy > 4 && Math.abs(x) <= Math.abs(y) * 3 + r.width);
    if (!ok) continue;
    const s = dx ? Math.abs(x) + Math.abs(y) * 3 : Math.abs(y) + Math.abs(x) * 0.6;
    if (s < bs) { bs = s; best = e; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}

document.addEventListener('keydown', e => {
  const k = e.keyCode;
  if (mode === 'play') showCtl();
  if (k === 13 && $('#next-ep-toast')) {
    e.preventDefault();
    hideNextEpPrompt();
    zap(1);
    return;
  }
  if (k === 461 || k === 27 || e.key === 'GoBack') {
    e.preventDefault();
    back();
    return;
  }
  if (mode === 'play') {
    if (k === 38 || k === 427) { e.preventDefault(); zap(-1); return; }
    if (k === 40 || k === 428) { e.preventDefault(); zap(1); return; }
    if (k === 13 && document.activeElement === document.body) {
      e.preventDefault();
      $('#ctl').classList.contains('hide') ? showCtl() : $('#ctl').classList.add('hide');
      return;
    }
  }
  if (k === 37) { e.preventDefault(); navFocus(-1, 0); }
  else if (k === 39) { e.preventDefault(); navFocus(1, 0); }
  else if (k === 38) { e.preventDefault(); navFocus(0, -1); }
  else if (k === 40) { e.preventDefault(); navFocus(0, 1); }
  else if (k === 13 && document.activeElement && document.activeElement.tagName !== 'INPUT') {
    e.preventDefault();
    document.activeElement.click();
  }
});
/* === ExoPlayer Native Olayları === */
window.onExoState = function(st) {
  if (st === 'buffering') $('#spin').classList.remove('hide');
  else if (st === 'ready') {
    $('#spin').classList.add('hide');
    if (cur && cur.radio) $('#rad-sub').textContent = 'Canlı Radyo Çalıyor';
    showCtl();
  }
  else if (st === 'ended') {
    if (cur && tab === 'eps') {
      S.watched[cur.url] = true;
      save();
      if (S.autoNext !== false) {
        toast('Sonraki bölüme geçiliyor...');
        setTimeout(() => zap(1), 1500);
      }
    }
  }
};
window.onExoMeta = function(w, h) {
  if (w && h) $('#tb-res').textContent = `${w}x${h}`;
};
window.onExoError = function(err) {
  $('#spin').classList.add('hide');
  if (cur && cur.live && cur.altUrl && !cur._triedAlt) {
    cur._triedAlt = true;
    if (HAS_EXO) AT.playExo(cur.altUrl, false);
    return;
  }
  toast('Yayın açılamadı: ' + (err || 'Bağlantı hatası'));
};

/* === Liste Ekleme, Şifre Göster & QR === */
function setSetupType(t) {
  setupType = t;
  $('#btn-m3u').classList.toggle('on', t === 'm3u');
  $('#btn-xt').classList.toggle('on', t === 'xt');
  $('#gm').style.display = t === 'm3u' ? 'block' : 'none';
  $('#gx').style.display = t === 'xt' ? 'block' : 'none';
}

function togglePassEye() {
  const fp = $('#fp');
  if (fp) fp.type = fp.type === 'password' ? 'text' : 'password';
}

function clearSetupForm() {
  ['#fn', '#fu', '#fh', '#fx', '#fp'].forEach(id => { if ($(id)) $(id).value = ''; });
  if ($('#fn')) $('#fn').focus();
  toast('Yeni liste için form temizlendi.');
}

function saveMyList() {
  if (document.activeElement) document.activeElement.blur();
  const name = ($('#fn').value || '').trim() || 'Listem';
  const l = { id: Date.now(), type: setupType, name };
  if (setupType === 'm3u') {
    l.url = ($('#fu').value || '').trim();
    if (!l.url) return toast('Lütfen M3U adresini girin.');
  } else {
    l.host = ($('#fh').value || '').trim().replace(/\/+$/, '');
    l.user = ($('#fx').value || '').trim();
    l.pass = ($('#fp').value || '').trim();
    if (!l.host || !l.user || !l.pass) return toast('Sunucu, kullanıcı adı ve şifre girin.');
  }
  S.lists.push(l);
  save();
  renderSetup();
  loadList(l);
}

function renderSetup() {
  if ($('#saved-count')) $('#saved-count').textContent = `Kayıtlı listeler (${S.lists.length})`;
  const box = $('#saved-lists');
  if (!S.lists.length) {
    box.innerHTML = '<small style="color:var(--mut);font-size:1.3rem">Henüz kayıtlı liste yok.</small>';
    return;
  }
  box.innerHTML = S.lists.map((l, i) => `
    <div class="s-row">
      <div><b>${esc(l.name)}</b><small>${l.type === 'xt' ? esc(l.host) : 'M3U Listesi'}</small></div>
      <div class="s-acts">
        <button type="button" class="f" tabindex="0" onclick="loadList(S.lists[${i}])">Aç</button>
        <button type="button" class="del f" tabindex="0" onclick="S.lists.splice(${i},1);save();renderSetup()">Sil</button>
      </div>
    </div>
  `).join('');
}

function openQr() {
  if (!AT || !AT.startServer) return toast('QR sunucusu sadece Android cihazda çalışır.');
  const url = AT.startServer();
  if (!url) return toast('Aynı Wi-Fi ağına bağlı olduğunuzdan emin olun.');
  const matrix = AT.qr ? AT.qr(url) : '';
  let qrHtml = '';
  if (matrix) {
    const rows = matrix.trim().split('\n');
    let rects = '';
    rows.forEach((r, y) => {
      for (let x = 0; x < r.length; x++) if (r[x] === '1') rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="#000"/>`;
    });
    qrHtml = `<svg viewBox="0 0 ${rows.length} ${rows.length}" style="width:18rem;height:18rem;background:#fff;padding:1rem;border-radius:1rem;margin:0 auto;display:block">${rects}</svg>`;
  }
  $('#ov-title').textContent = 'Telefondan QR ile Liste Ekle';
  $('#ov-body').innerHTML = `
    <div style="text-align:center;display:flex;flex-direction:column;gap:1rem">
      ${qrHtml}
      <p style="font-size:1.3rem;color:#ccc">Telefonunuzun kamerasıyla okutun veya tarayıcıya yazın:</p>
      <b style="font-size:1.5rem;color:var(--ac);background:#111;padding:.8rem;border-radius:.8rem">${esc(url)}</b>
    </div>
  `;
  $('#ov').classList.remove('hide');

  clearInterval(window._qrPoll);
  window._qrPoll = setInterval(() => {
    if ($('#ov').classList.contains('hide')) {
      clearInterval(window._qrPoll);
      if (AT.stopServer) AT.stopServer();
      return;
    }
    const raw = AT.pollImport ? AT.pollImport() : '';
    if (raw) {
      try {
        const o = JSON.parse(raw);
        const l = {
          id: Date.now(), type: o.type === 'xt' ? 'xt' : 'm3u',
          name: (o.name || '').trim() || 'Telefon Listesi',
          url: (o.url || '').trim(),
          host: (o.host || '').trim().replace(/\/+$/, ''),
          user: (o.user || '').trim(),
          pass: (o.pass || '').trim()
        };
        S.lists.push(l);
        save();
        clearInterval(window._qrPoll);
        if (AT.stopServer) AT.stopServer();
        closeOv();
        renderSetup();
        toast('Liste telefondan alındı!');
        loadList(l);
      } catch (e) {}
    }
  }, 1000);
}

/* === Liste İndirme & Akıllı Ayrıştırma (Canlı / Film / Dizi Kesin Ayrımı) === */
async function loadList(l) {
  if (!l) return;
  toast('Liste yükleniyor, lütfen bekleyin...', 15000);
  S.active = l.id;
  save();
  try {
    if (l.type === 'xt') {
      const api = `${l.host}/player_api.php?username=${encodeURIComponent(l.user)}&password=${encodeURIComponent(l.pass)}`;
      const [liveCats, vodCats, serCats, liveStr, vodStr, serStr] = await Promise.all([
        fetch(`${api}&action=get_live_categories`).then(r => r.json()).catch(() => []),
        fetch(`${api}&action=get_vod_categories`).then(r => r.json()).catch(() => []),
        fetch(`${api}&action=get_series_categories`).then(r => r.json()).catch(() => []),
        fetch(`${api}&action=get_live_streams`).then(r => r.json()).catch(() => []),
        fetch(`${api}&action=get_vod_streams`).then(r => r.json()).catch(() => []),
        fetch(`${api}&action=get_series`).then(r => r.json()).catch(() => [])
      ]);
      const cm = {};
      [...(liveCats || []), ...(vodCats || []), ...(serCats || [])].forEach(c => cm[c.category_id] = c.category_name);

      const useTs = (S.liveFmt || 'ts') === 'ts';
      data.live = Array.isArray(liveStr) ? liveStr.map(x => {
        const ts = `${l.host}/live/${l.user}/${l.pass}/${x.stream_id}.ts`;
        const m3u = `${l.host}/live/${l.user}/${l.pass}/${x.stream_id}.m3u8`;
        return { name: x.name, logo: x.stream_icon, group: cm[x.category_id] || 'Canlı TV', url: useTs ? ts : m3u, altUrl: useTs ? m3u : ts, live: 1 };
      }) : [];

      data.vod = Array.isArray(vodStr) ? vodStr.map(x => ({
        name: x.name, logo: x.stream_icon, group: cm[x.category_id] || 'Filmler',
        url: `${l.host}/movie/${l.user}/${l.pass}/${x.stream_id}.${x.container_extension || 'mp4'}`,
        vid: x.stream_id, api, vod: 1
      })) : [];

      data.series = Array.isArray(serStr) ? serStr.map(x => ({
        name: x.name, logo: x.cover, group: cm[x.category_id] || 'Diziler',
        ser: 1, sid: x.series_id, api, host: l.host, u: l.user, p: l.pass
      })) : [];
    } else {
      const txt = await fetch(l.url).then(r => r.text());
      parseM3U(txt);
    }

    const listRadios = data.live
      .filter(c => /radyo|radio|\bfm\b/i.test(c.group) || /radyo|radio|\bfm\b/i.test(c.name))
      .map(c => ({ ...c, group: 'Liste Radyoları', radio: 1 }));
    data.radio = [...listRadios, ...WEB_RADIOS];

    if (!hasData()) return toast('Listede içerik bulunamadı veya bağlantı hatalı.');
    toast(`${data.live.length} kanal, ${data.vod.length} film, ${data.series.length} dizi yüklendi.`);
    go('home');
  } catch (e) {
    toast('Liste indirilemedi: ' + (e.message || 'Bağlantı hatası'));
  }
}

function parseM3U(txt) {
  const lines = txt.split(/\r?\n/);
  const lv = [], vd = [], sr = [];
  let info = null;
  for (const line of lines) {
    const s = line.trim();
    if (s.startsWith('#EXTINF:')) {
      const name = s.split(',').pop().trim();
      const logo = (s.match(/tvg-logo="([^"]*)"/i) || [])[1] || '';
      const group = (s.match(/group-title="([^"]*)"/i) || [])[1] || 'Genel';
      info = { name, logo, group };
    } else if (s && !s.startsWith('#') && info) {
      info.url = s;
      const isVodUrl = /\/movie\/|\.(mp4|mkv|avi|mov|wmv)(\?|$)/i.test(s) || /film|sinema|movie|vod/i.test(info.group);
      const isSerUrl = /\/series\/|S\d{1,2}\s*E\d{1,2}|sezon|bölüm/i.test(s + ' ' + info.name) || /dizi|series/i.test(info.group);
      if (isSerUrl) {
        sr.push({ ...info, vod: 1, isM3uSer: 1 });
      } else if (isVodUrl) {
        vd.push({ ...info, vod: 1 });
      } else {
        lv.push({ ...info, live: 1 });
      }
      info = null;
    }
  }
  data.live = lv;
  data.vod = vd;
  data.series = sr;
}

/* === Ana Sayfa Doldurma (Tam Senin index.html ID'lerine Göre) === */
function renderHome() {
  const l = S.lists.find(x => x.id === S.active);
  if ($('#mav')) $('#mav').textContent = (l && l.name ? l.name.trim().charAt(0) : 'U').toUpperCase();
  if ($('#muname')) $('#muname').textContent = (l ? l.name : 'Listem') + ' ⌄';

  /* 1. Bugünün Maçları (#nh-matches) */
  if ($('#nh-matches')) {
    $('#nh-matches').innerHTML = data.sport.map((m, i) => `
      <div class="nh-match-card f" tabindex="0" data-a="hmatch" data-i="${i}">
        <div class="nh-m-top">
          <span class="nh-m-time${m.live ? ' live' : ''}">${m.live ? '• CANLI' : m.time}</span>
          <small>${esc(m.league)}</small>
        </div>
        <b>${esc(m.home)} - ${esc(m.away)}</b>
        <span class="nh-m-ch">📺 ${esc(m.ch)}</span>
      </div>
    `).join('');
  }

  /* 2. Yarıda Bıraktığın Film & Diziler (#nh-continue-wrap) */
  if ($('#nh-continue-wrap')) {
    const progUrls = Object.keys(S.progress).filter(u => S.progress[u] > 20);
    const contItems = progUrls.map(u => allItems().find(c => c.url === u)).filter(Boolean).reverse();
    $('#nh-continue-wrap').innerHTML = contItems.length ? `
      <div class="nh-sec-row">
        <div class="nh-sec-title"><b>İzlemeye devam et</b></div>
      </div>
      <div class="h-row">
        ${contItems.map(c => `
          <div class="nh-poster-card f" tabindex="0" data-a="recplay" data-u="${esc(c.url)}">
            <span class="rec-del" data-a="contdel" data-u="${esc(c.url)}">✕</span>
            <div class="nh-poster-box">
              ${c.logo ? `<img src="${esc(c.logo)}" onerror="this.remove()">` : '▶'}
              <span class="nh-tag">${fmtTime(S.progress[c.url])}</span>
            </div>
            <small>${esc(c.name)}</small>
          </div>
        `).join('')}
      </div>
    ` : '';
  }

  /* 3. Favori Kanallar (#nh-fav-live) */
  if ($('#nh-fav-live')) {
    const favChs = data.live.filter(c => S.favs.includes(c.url));
    $('#nh-fav-live').innerHTML = favChs.length ? favChs.slice(0, 15).map(c => `
      <div class="nh-ch-card f" tabindex="0" data-a="recplay" data-u="${esc(c.url)}">
        <div class="nh-ch-logo">${c.logo ? `<img src="${esc(c.logo)}" onerror="this.remove()">` : esc(c.name[0])}</div>
        <small>${esc(c.name)}</small>
      </div>
    `).join('') : '<small style="color:var(--mut);font-size:1.2rem">Henüz favori kanal eklenmedi (kanal yanındaki ☆ yıldızına basın).</small>';
  }

  /* 4. Son İzlenen Kanallar (#nh-rec-live) */
  if ($('#nh-rec-live')) {
    const recItems = S.recent.map(u => allItems().find(c => c.url === u)).filter(Boolean);
    const recLive = recItems.filter(c => c.live || c.radio);
    $('#nh-rec-live').innerHTML = recLive.length ? recLive.map(c => `
      <div class="nh-ch-card f" tabindex="0" data-a="recplay" data-u="${esc(c.url)}">
        <span class="rec-del" data-a="recdel" data-u="${esc(c.url)}">✕</span>
        <div class="nh-ch-logo">${c.logo ? `<img src="${esc(c.logo)}" onerror="this.remove()">` : (c.radio ? '📻' : esc(c.name[0]))}</div>
        <small>${esc(c.name)}</small>
      </div>
    `).join('') : '<small style="color:var(--mut);font-size:1.2rem">Henüz izlenen kanal yok.</small>';
  }

  /* 5. Son Eklenen Filmler (#nh-new-vod) */
  if ($('#nh-new-vod')) {
    const newVods = data.vod.slice(-15).reverse();
    $('#nh-new-vod').innerHTML = newVods.length ? newVods.map(c => `
      <div class="nh-poster-card f" tabindex="0" data-a="hvod" data-idx="${data.vod.indexOf(c)}">
        <div class="nh-poster-box">
          ${c.logo ? `<img src="${esc(c.logo)}" onerror="this.remove()">` : '🎬'}
          <span class="nh-folder">${esc(c.group)}</span>
        </div>
        <small>${esc(c.name)}</small>
      </div>
    `).join('') : '<small style="color:var(--mut);font-size:1.2rem">Listede film bulunamadı.</small>';
  }

  /* 6. Son Eklenen Diziler (#nh-new-series) */
  if ($('#nh-new-series')) {
    const newSers = data.series.slice(-15).reverse();
    $('#nh-new-series').innerHTML = newSers.length ? newSers.map(c => `
      <div class="nh-poster-card f" tabindex="0" data-a="hser" data-idx="${data.series.indexOf(c)}">
        <div class="nh-poster-box">
          ${c.logo ? `<img src="${esc(c.logo)}" onerror="this.remove()">` : '📺'}
          <span class="nh-folder">${esc(c.group)}</span>
        </div>
        <small>${esc(c.name)}</small>
      </div>
    `).join('') : '<small style="color:var(--mut);font-size:1.2rem">Listede dizi bulunamadı.</small>';
  }
}

/* === Film Detay Ekranı === */
async function openVodDetail(c) {
  go('detail');
  $('#det-title').textContent = c.name;
  $('#det-cat').textContent = c.group || 'Film';
  $('#det-poster').src = c.logo || '';
  $('#det-meta').textContent = 'Bilgiler yükleniyor...';
  $('#det-plot').textContent = 'Film özeti alınıyor...';
  $('#det-cast').innerHTML = '';
  $('#det-actor-works').innerHTML = '';

  const isFav = S.favs.includes(c.url);
  $('#det-fav-btn').textContent = isFav ? '★ Listemde' : '+ Listem';
  $('#det-play-btn').onclick = () => play(c);
  $('#det-fav-btn').onclick = () => {
    const idx = S.favs.indexOf(c.url);
    idx < 0 ? S.favs.push(c.url) : S.favs.splice(idx, 1);
    save();
    $('#det-fav-btn').textContent = idx < 0 ? '★ Listemde' : '+ Listem';
    toast(idx < 0 ? 'Listeme eklendi ★' : 'Listemden çıkarıldı');
  };

  const similars = data.vod.filter(x => x.group === c.group && x.url !== c.url).slice(0, 12);
  $('#det-similar').innerHTML = similars.length ? similars.map(x => `
    <div class="nh-poster-card f" tabindex="0" onclick='openVodDetail(${JSON.stringify(x).replace(/'/g, "&#39;")})'>
      <div class="nh-poster-box">${x.logo ? `<img src="${esc(x.logo)}" onerror="this.remove()">` : '🎬'}</div>
      <small>${esc(x.name)}</small>
    </div>
  `).join('') : '<small style="color:var(--mut)">Benzer film bulunamadı.</small>';

  if (c.api && c.vid) {
    try {
      const j = await fetch(`${c.api}&action=get_vod_info&vod_id=${c.vid}`).then(r => r.json());
      const info = j.info || {};
      const parts = [];
      if (info.releasedate) parts.push(info.releasedate.slice(0, 4));
      if (info.duration) parts.push(info.duration);
      if (info.rating) parts.push('★ ' + info.rating);
      if (info.genre) parts.push(info.genre);
      $('#det-meta').textContent = parts.join(' · ') || c.group;
      $('#det-plot').textContent = info.plot || info.description || 'Bu film için açıklama girilmemiş.';

      const castStr = info.cast || info.actors || '';
      const actors = castStr.split(',').map(s => s.trim()).filter(Boolean);
      $('#det-cast').innerHTML = actors.length ? actors.map(act => `
        <span class="cast-chip f" tabindex="0" onclick="searchActorWorks('${esc(act)}')">${esc(act)}</span>
      `).join('') : '<small style="color:var(--mut)">Oyuncu bilgisi bulunamadı.</small>';
    } catch (e) {
      $('#det-meta').textContent = c.group;
      $('#det-plot').textContent = 'Açıklama alınamadı.';
    }
  } else {
    $('#det-meta').textContent = c.group;
    $('#det-plot').textContent = 'Bu liste türünde detaylı özet bulunmuyor.';
  }
}

function searchActorWorks(actor) {
  const q = actor.toLowerCase();
  const matches = [...data.vod, ...data.series].filter(x => x.name && x.name.toLowerCase().includes(q));
  const box = $('#det-actor-works');
  if (!matches.length) {
    toast(`${actor} için listede eşleşen başka yapım bulunamadı.`);
    box.innerHTML = `<small style="color:var(--mut);display:block;margin-top:.8rem">${esc(actor)} adına göre listede ek yapım bulunamadı.</small>`;
    return;
  }
  box.innerHTML = `
    <div style="margin-top:1rem;font-size:1.3rem;font-weight:700;color:var(--ac)">${esc(actor)} Yapımları (${matches.length})</div>
    <div class="h-row" style="margin-top:.6rem">
      ${matches.slice(0, 12).map(x => `
        <div class="nh-poster-card" onclick='${x.ser ? `go("ui");setTab("series");openSeries(${JSON.stringify(x).replace(/'/g, "&#39;")})` : `openVodDetail(${JSON.stringify(x).replace(/'/g, "&#39;")})`}'>
          <div class="nh-poster-box">${x.logo ? `<img src="${esc(x.logo)}" onerror="this.remove()">` : '🎬'}</div>
          <small>${esc(x.name)}</small>
        </div>
      `).join('')}
    </div>
  `;
}

/* === Listeleme, Maçlar & Dizi Bölümleri === */
function setTab(t) {
  tab = t;
  cat = 'all';
  $('#q').value = '';
  $$('#top .tab').forEach(x => x.classList.toggle('on', x.dataset.t === t));
  $('#bt').textContent = { live: 'CANLI TV', sport: 'GÜNÜN MAÇLARI', vod: 'FİLMLER', series: 'DİZİLER', eps: 'BÖLÜMLER', radio: 'RADYOLAR', fav: 'FAVORİLER' }[t] || '';
  renderCats();
  renderList();
}

function renderCats() {
  if (tab === 'sport') {
    const leagues = ['all', ...new Set(data.sport.map(m => m.league))];
    $('#cats').innerHTML = leagues.map(lg => `<div class="cat f${lg === cat ? ' on' : ''}" tabindex="0" data-a="cat" data-k="${esc(lg)}"><span>${lg === 'all' ? 'Tüm Maçlar' : esc(lg)}</span></div>`).join('');
    return;
  }
  const src = tab === 'fav' ? allItems().filter(c => S.favs.includes(c.ser ? 'ser_' + c.sid : c.url)) : (data[tab] || []);
  const g = {};
  src.forEach(c => g[c.group] = (g[c.group] || 0) + 1);
  const arr = [['all', 'Tümü', src.length], ...Object.entries(g).map(([k, v]) => [k, k, v])];
  $('#cats').innerHTML = arr.map(([k, name, count]) => `<div class="cat f${k === cat ? ' on' : ''}" tabindex="0" data-a="cat" data-k="${esc(k)}"><span>${esc(name)}</span><b>${count}</b></div>`).join('');
}

function findChannelForMatch(chName) {
  if (!data.live.length) return null;
  const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const target = norm(chName);
  return data.live.find(c => norm(c.name).includes(target)) ||
         data.live.find(c => target.includes('beinsports1') && /bein.*1/i.test(c.name)) ||
         data.live.find(c => target.includes('beinsports2') && /bein.*2/i.test(c.name)) ||
         data.live.find(c => target.includes('beinsports3') && /bein.*3/i.test(c.name)) ||
         data.live.find(c => target.includes('ssport1') && /s\s*sport.*1/i.test(c.name)) ||
         data.live.find(c => target.includes('ssport2') && /s\s*sport.*2/i.test(c.name)) ||
         data.live.find(c => target.includes('tivibuspor1') && /tivibu.*1/i.test(c.name));
}

function renderList() {
  if (S.parental && S.pin && /\+18|adult|xxx|erotik|porn/i.test(cat)) {
    const p = prompt('Ebeveyn Kilidi Aktif! 4 haneli PIN kodunu girin:');
    if (p !== S.pin) { toast('Hatalı PIN kodu!'); cat = 'all'; }
  }

  const q = $('#q').value.trim().toLowerCase();
  const listEl = $('#list');

  if (tab === 'sport') {
    listEl.classList.remove('grid-mode');
    let matches = data.sport;
    if (cat !== 'all') matches = matches.filter(m => m.league === cat);
    if (q) matches = matches.filter(m => `${m.home} ${m.away} ${m.league} ${m.ch}`.toLowerCase().includes(q));
    curList = matches;
    $('#bs').textContent = `${matches.length} karşılaşma`;
    let lastLg = '';
    listEl.innerHTML = matches.map((m, i) => {
      const foundCh = findChannelForMatch(m.ch);
      const head = m.league !== lastLg ? `<div class="lg-header">🏆 ${esc(m.league)}</div>` : '';
      lastLg = m.league;
      return head + `
        <div class="match-card f" tabindex="0" data-a="match" data-i="${i}">
          <div class="m-time${m.live ? ' live' : ''}">${m.live ? '• CANLI' : m.time}</div>
          <div class="m-teams">
            <b>${esc(m.home)} - ${esc(m.away)}</b>
            <span class="m-ch-pill">📺 ${esc(m.ch)}</span>
          </div>
          <div class="m-play-ico${foundCh ? ' ok' : ''}">${foundCh ? '▶' : '✕'}</div>
        </div>
      `;
    }).join('');
    return;
  }

  let src = tab === 'fav' ? allItems().filter(c => S.favs.includes(c.ser ? 'ser_' + c.sid : c.url)) : (data[tab] || []);
  if (cat !== 'all') src = src.filter(c => c.group === cat);
  if (q) src = src.filter(c => c.name.toLowerCase().includes(q));
  curList = src;
  $('#bs').textContent = `${curList.length} içerik`;

  if (tab === 'vod' || tab === 'series') {
    listEl.classList.add('grid-mode');
    listEl.innerHTML = curList.slice(0, 300).map((c, i) => {
      const favKey = c.ser ? ('ser_' + c.sid) : c.url;
      const isFav = S.favs.includes(favKey);
      return `
        <div class="grid-card f" tabindex="0" data-a="ch" data-i="${i}">
          <span class="card-star" data-a="favbtn" data-i="${i}">${isFav ? '★' : '☆'}</span>
          <div class="grid-poster">
            ${c.logo ? `<img src="${esc(c.logo)}" onerror="this.remove()">` : (c.ser ? '📺' : '🎬')}
          </div>
          <div class="grid-title">${esc(c.name)}</div>
        </div>
      `;
    }).join('') || '<small style="color:var(--mut);font-size:1.4rem">Sonuç bulunamadı.</small>';
    return;
  }

  listEl.classList.remove('grid-mode');
  listEl.innerHTML = curList.slice(0, 400).map((c, i) => {
    const isWatched = tab === 'eps' && S.watched[c.url];
    return `
      <div class="ch f" tabindex="0" data-a="ch" data-i="${i}">
        <span class="n">${i + 1}</span>
        <span class="lg">${c.logo ? `<img src="${esc(c.logo)}" onerror="this.remove()">` : (c.radio ? '📻' : esc((c.name || '?')[0]))}</span>
        <span class="t">
          <b>${esc(c.name)} ${isWatched ? '<span class="watched-badge">✓ İzlendi</span>' : ''}</b>
          <small style="color:var(--mut)">${esc(c.group)}</small>
        </span>
        ${c.ser ? '<span style="color:var(--ac);font-weight:700;font-size:1.2rem">Bölümler ›</span>' : `<span class="s" data-a="favbtn" data-i="${i}">${S.favs.includes(c.url) ? '★' : '☆'}</span>`}
      </div>
    `;
  }).join('') || '<small style="color:var(--mut);font-size:1.4rem">Sonuç bulunamadı.</small>';
}

async function openSeries(c) {
  if (c.isM3uSer) { play(c); return; }
  toast('Dizi bölümleri yükleniyor...', 15000);
  try {
    const j = await fetch(`${c.api}&action=get_series_info&series_id=${c.sid}`).then(r => r.json());
    const ep = j.episodes || {}, out = [];
    Object.keys(ep).sort((a, b) => a - b).forEach(sn => {
      (ep[sn] || []).forEach(e => {
        out.push({
          name: `S${sn} B${e.episode_num} · ${e.title || ''}`,
          logo: (e.info && e.info.movie_image) || c.logo,
          group: `Sezon ${sn}`,
          url: `${c.host}/series/${c.u}/${c.p}/${e.id}.${e.container_extension || 'mp4'}`,
          vod: 1
        });
      });
    });
    if (!out.length) return toast('Bu dizide henüz bölüm bulunamadı.');
    data.eps = out;
    tab = 'eps';
    cat = 'all';
    $('#q').value = '';
    $('#bt').textContent = c.name.toUpperCase();
    renderCats();
    renderList();
    toast(`${out.length} bölüm yüklendi.`);
  } catch (e) {
    toast('Bölümler alınamadı.');
  }
}

/* === Ses & Altyazı Seçimi === */
function openAudioSubMenu() {
  let tracks = [];
  if (HAS_EXO && AT.getExoTracks) {
    try { tracks = JSON.parse(AT.getExoTracks() || '[]'); } catch (e) {}
  }
  const audioTracks = tracks.filter(t => t.type === 'audio');
  const textTracks = tracks.filter(t => t.type === 'text');

  let html = '<div style="display:flex;flex-direction:column;gap:1.2rem"><b>Ses Kanalı</b>';
  if (audioTracks.length) {
    audioTracks.forEach(tr => {
      html += `<div class="s-row f" tabindex="0" onclick="AT.selectExoTrack(${tr.gi},${tr.ti},false);toast('Ses değiştirildi: ${esc(tr.label)}');closeOv()">
        <b>${esc(tr.label)}</b>
        <span style="color:${tr.selected ? 'var(--ac)' : 'var(--mut)'};font-weight:700">${tr.selected ? '✓ Seçili' : 'Seç'}</span>
      </div>`;
    });
  } else {
    html += '<div class="s-row"><div><b>Varsayılan Ses Kanalı</b><small>Bu yayında tek ses izi bulunuyor</small></div></div>';
  }

  html += '<b>Gömülü Altyazılar</b>';
  if (textTracks.length) {
    html += `<div class="s-row f" tabindex="0" onclick="AT.selectExoTrack(-1,-1,true);toast('Altyazı kapatıldı');closeOv()"><b>Altyazı Kapalı</b></div>`;
    textTracks.forEach(tr => {
      html += `<div class="s-row f" tabindex="0" onclick="AT.selectExoTrack(${tr.gi},${tr.ti},false);toast('Altyazı seçildi: ${esc(tr.label)}');closeOv()">
        <b>${esc(tr.label)}</b>
        <span style="color:${tr.selected ? 'var(--ac)' : 'var(--mut)'};font-weight:700">${tr.selected ? '✓ Seçili' : 'Seç'}</span>
      </div>`;
    });
  } else {
    html += '<div class="s-row"><div><b>Gömülü Altyazı Bulunamadı</b><small>Bu dosyada gömülü altyazı izi yok</small></div></div>';
  }
  html += '</div>';

  $('#ov-title').textContent = 'Ses & Altyazı Seçimi';
  $('#ov-body').innerHTML = html;
  $('#ov').classList.remove('hide');
}

/* === Gelişmiş Ayarlar Menüsü === */
function openCfg() {
  $('#ov-title').textContent = 'Gelişmiş Ayarlar';
  const l = S.lists.find(x => x.id === S.active);
  const osdLabel = Number(S.osdSec) === 0 ? 'Kapalı (Sürekli Açık)' : `${S.osdSec} saniye`;
  $('#ov-body').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:1rem">
      <div style="color:var(--ac);font-weight:800;font-size:1.2rem">OYNATICI & YAYIN AYARLARI</div>
      <div class="s-row">
        <div><b>Bilgi Barı Otomatik Kapanma</b><small>Şu an: ${osdLabel}</small></div>
        <button type="button" class="f" tabindex="0" onclick="const a=[3,5,7,10,0];S.osdSec=a[(a.indexOf(Number(S.osdSec))+1)%a.length];save();openCfg()">Değiştir</button>
      </div>
      <div class="s-row">
        <div><b>Canlı Yayın Formatı</b><small>${(S.liveFmt || 'ts') === 'ts' ? 'MPEG-TS (.ts)' : 'HLS (.m3u8)'}</small></div>
        <button type="button" class="f" tabindex="0" onclick="S.liveFmt=(S.liveFmt||'ts')==='ts'?'m3u8':'ts';save();toast('Format değişti, listeyi yenileyin');openCfg()">Değiştir</button>
      </div>
      <div class="s-row">
        <div><b>Görüntü Oranı</b><small>${S.aspect === 'zoom' ? 'Yakınlaştır' : S.aspect === 'fill' ? 'Tam Doldur' : 'Sığdır'}</small></div>
        <button type="button" class="f" tabindex="0" onclick="cycleAspect();openCfg()">Değiştir</button>
      </div>
      <div class="s-row">
        <div><b>Sonraki Bölüme Otomatik Geç</b><small>${S.autoNext !== false ? 'Açık' : 'Kapalı'}</small></div>
        <button type="button" class="f" tabindex="0" onclick="S.autoNext=!(S.autoNext!==false);save();openCfg()">${S.autoNext !== false ? 'Kapat' : 'Aç'}</button>
      </div>

      <div style="color:var(--ac);font-weight:800;font-size:1.2rem;margin-top:.5rem">GÜVENLİK & EBEVEYN KİLİDİ</div>
      <div class="s-row">
        <div><b>Ebeveyn PIN Kilidi (+18)</b><small>${S.parental ? 'Aktif (Şifre Korumalı)' : 'Kapalı'}</small></div>
        <button type="button" class="f" tabindex="0" onclick="toggleParentalPin()">${S.parental ? 'Kapat' : 'PIN Kur'}</button>
      </div>

      <div style="color:var(--ac);font-weight:800;font-size:1.2rem;margin-top:.5rem">LİSTE & VERİ YÖNETİMİ</div>
      <div class="s-row">
        <div><b>Aktif Oynatma Listesi</b><small>${l ? esc(l.name) : 'Seçili değil'}</small></div>
        <button type="button" class="f" tabindex="0" onclick="closeOv();go('setup')">Listeler</button>
      </div>
      <div class="s-row">
        <div><b>Listeyi Sunucudan Yenile</b><small>Kanalları ve filmleri güncelle</small></div>
        <button type="button" class="f" tabindex="0" onclick="closeOv();if(S.lists.find(x=>x.id===S.active))loadList(S.lists.find(x=>x.id===S.active))">Yenile</button>
      </div>
      <div class="s-row">
        <div><b>Geçmişi & İzlendi Kayıtlarını Sıfırla</b><small>${S.recent.length} kayıt temizle</small></div>
        <button type="button" class="del f" tabindex="0" onclick="S.recent=[];S.progress={};S.watched={};save();toast('Tüm geçmiş sıfırlandı');openCfg();if(mode==='home')renderHome()">Sıfırla</button>
      </div>
    </div>
  `;
  $('#ov').classList.remove('hide');
}

function toggleParentalPin() {
  if (S.parental) {
    const p = prompt('Kilidi kapatmak için PIN kodunu girin:');
    if (p === S.pin) { S.parental = false; save(); toast('Ebeveyn kilidi kapatıldı.'); openCfg(); }
    else toast('Hatalı PIN!');
  } else {
    const p = prompt('Yeni 4 haneli Ebeveyn PIN kodu girin:');
    if (p && p.length >= 4) { S.pin = p; S.parental = true; save(); toast('PIN aktif edildi.'); openCfg(); }
    else toast('En az 4 haneli şifre girin.');
  }
}

function cycleAspect() {
  const arr = ['fit', 'zoom', 'fill'];
  S.aspect = arr[(arr.indexOf(S.aspect || 'fit') + 1) % 3];
  save();
  if (HAS_EXO) AT.setExoAspect(S.aspect);
  const lbl = { fit: 'Sığdır', zoom: 'Yakınlaştır', fill: 'Doldur' }[S.aspect];
  if ($('#tlas')) $('#tlas').textContent = lbl;
  toast('Görüntü oranı: ' + lbl);
}

/* === Oynatıcı & Dokunmatik Hareketler === */
function stopPlayer() {
  clearInterval(statsTimer);
  clearTimeout(osdTimer);
  hideNextEpPrompt();
  if (HAS_EXO) AT.stopExo();
  const v = $('#v');
  v.pause();
  v.removeAttribute('src');
}

function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function showNextEpPrompt() {
  if ($('#next-ep-toast') || tab !== 'eps') return;
  const idx = curList.indexOf(cur);
  const next = curList[idx + 1];
  if (!next) return;
  const div = document.createElement('div');
  div.id = 'next-ep-toast';
  div.innerHTML = `
    <div style="font-size:2.2rem">⏭</div>
    <div>
      <b>Sonraki Bölüm: ${esc(next.name)}</b>
      <small>Geçmek için OK tuşuna basın veya dokunun</small>
    </div>
  `;
  div.onclick = () => { hideNextEpPrompt(); zap(1); };
  document.body.appendChild(div);
}

function play(c) {
  if (!c) return;
  c._triedAlt = false;
  cur = c;
  S.recent = [c.url, ...S.recent.filter(u => u !== c.url)].slice(0, 30);
  if (tab === 'eps') S.watched[c.url] = true;
  save();

  go('play');
  $('#ich-name').textContent = c.name;
  $('#ctt').textContent = c.name;
  $('#il').src = c.logo || '';
  $('#ilive').style.display = (c.live || c.radio) ? 'inline-block' : 'none';
  $('#vod-seek').classList.toggle('hide', !c.vod);
  $('#tlfi').textContent = S.favs.includes(c.url) ? '★' : '☆';

  const ctls = $('#p-ctls');
  if (ctls) {
    $$('.p-dyn').forEach(x => x.remove());
    if (c.vod) {
      ctls.insertAdjacentHTML('afterbegin', `
        <span class="tl f p-dyn" tabindex="0" onclick="if(HAS_EXO){var s=JSON.parse(AT.getExoStats()||'{}');if(s.pos)AT.seekExo(s.pos+85000);toast('+85 sn Jenerik Atlandı')}"><i>⏩</i><b>Jenerik Geç</b><small>+85 sn</small></span>
        ${tab === 'eps' ? `<span class="tl f p-dyn" tabindex="0" onclick="zap(1)"><i>⏭</i><b>Sonraki Bölüm</b><small>Hemen Geç</small></span>` : ''}
      `);
    }
  }

  const radArt = $('#radio-art');
  if (c.radio) {
    radArt.classList.remove('hide');
    $('#rad-title').textContent = c.name;
    $('#rad-sub').textContent = 'Radyo bağlanıyor...';
  } else {
    radArt.classList.add('hide');
  }

  stopPlayer();
  showCtl();

  if (HAS_EXO) {
    $('#v').classList.add('hide');
    $('#spin').classList.remove('hide');
    AT.setExoAspect(S.aspect || 'fit');
    AT.playExo(c.url, false);

    if (c.vod && S.progress[c.url] && S.progress[c.url] > 20) {
      const sec = S.progress[c.url];
      setTimeout(() => { AT.seekExo(sec * 1000); toast(`Kaldığınız yerden devam ediliyor (${fmtTime(sec)})`); }, 1200);
    }

    statsTimer = setInterval(() => {
      try {
        const st = JSON.parse(AT.getExoStats() || '{}');
        if (st.w && st.h) $('#tb-res').textContent = `${st.w}x${st.h}`;
        if (st.fps) $('#tb-fps').textContent = `${st.fps} fps`;
        if (st.br && st.br > 0) {
          $('#tb-spd').textContent = (st.br / 1000000).toFixed(1) + ' Mbps';
        } else if (st.w) {
          $('#tb-spd').textContent = (st.w >= 1920 ? '6.2' : st.w >= 1280 ? '3.8' : '1.9') + ' Mbps';
        }
        if (st.dur && st.dur > 0) {
          const curSec = st.pos / 1000, durSec = st.dur / 1000;
          $('#seek-bar').value = (curSec / durSec) * 100;
          $('#tm-cur').textContent = fmtTime(curSec);
          $('#tm-dur').textContent = fmtTime(durSec);
          if (cur && cur.vod && curSec > 15) S.progress[cur.url] = Math.floor(curSec);
          if (tab === 'eps' && st.dur > 60000 && (st.dur - st.pos) <= 35000 && (st.dur - st.pos) > 1000) {
            showNextEpPrompt();
          }
        }
      } catch (e) {}
    }, 1000);
  } else {
    $('#v').classList.remove('hide');
    $('#v').src = c.url;
    $('#v').play().catch(() => {});
  }
}

$('#seek-bar').addEventListener('input', e => {
  showCtl();
  if (HAS_EXO) {
    const st = JSON.parse(AT.getExoStats() || '{}');
    if (st.dur > 0) AT.seekExo((e.target.value / 100) * st.dur);
  }
});

function zap(dir) {
  if (!curList.length || !cur) return;
  const idx = curList.indexOf(cur);
  const next = curList[(idx + dir + curList.length) % curList.length];
  if (next && !next.ser) play(next);
}

/* === Dokunmatik Kaydırma (Sağa/Sola Kanal + Dikey Ses) === */
let tx = 0, ty = 0, tMoved = false, volLevel = 80;
$('#play').addEventListener('touchstart', e => {
  if (e.target.closest('#ctl') || e.target.closest('#next-ep-toast')) return;
  const t = e.touches[0];
  tx = t.clientX;
  ty = t.clientY;
  tMoved = false;
}, { passive: true });

$('#play').addEventListener('touchmove', e => {
  if (!tx && !ty) return;
  const t = e.touches[0];
  const dx = t.clientX - tx;
  const dy = t.clientY - ty;
  if (Math.abs(dx) > 25 || Math.abs(dy) > 25) tMoved = true;

  if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 30) {
    volLevel = Math.max(0, Math.min(100, volLevel + (dy < 0 ? 4 : -4)));
    ty = t.clientY;
    const v = $('#v');
    if (v) v.volume = volLevel / 100;
    showHud(`🔊 Ses: %${volLevel}`);
  }
}, { passive: true });

$('#play').addEventListener('touchend', e => {
  if (!tx && !ty) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - tx;
  const dy = t.clientY - ty;
  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 65) {
    if (dx > 0) zap(-1);
    else zap(1);
  }
  tx = 0;
  ty = 0;
}, { passive: true });

/* === Tıklama Olayları === */
$('#play').addEventListener('click', e => {
  if (tMoved) { tMoved = false; return; }
  if (!e.target.closest('[data-a]') && !e.target.closest('#seek-bar') && !e.target.closest('#next-ep-toast')) {
    if ($('#ctl').classList.contains('hide')) showCtl();
    else { clearTimeout(osdTimer); $('#ctl').classList.add('hide'); }
  }
});
$('#q').addEventListener('input', renderList);

document.addEventListener('click', e => {
  if (mode === 'play' && e.target.closest('#ctl')) showCtl();
  const t = e.target.closest('[data-a]');
  if (!t) return;
  const a = t.dataset.a;

  if (a === 'tab') {
    const h = t.dataset.t;
    if (h === 'home') go('home');
    else { go('ui'); setTab(h); }
  }
  else if (a === 'qr') openQr();
  else if (a === 'cfgopen' || a === 'pcfg') openCfg();
  else if (a === 'lists') go('setup');
  else if (a === 'search') { go('ui'); setTab('live'); setTimeout(() => $('#q').focus(), 100); }
  else if (a === 'cat') { cat = t.dataset.k; renderCats(); renderList(); }
  else if (a === 'hmatch') {
    const m = data.sport[+t.dataset.i];
    if (!m) return;
    const ch = findChannelForMatch(m.ch);
    if (ch) { toast(`${ch.name} açılıyor...`); play(ch); }
    else toast(`Listenizde "${m.ch}" kanalı bulunamadı.`);
  }
  else if (a === 'hvod') {
    const c = data.vod[+t.dataset.idx];
    if (c) openVodDetail(c);
  }
  else if (a === 'hser') {
    const c = data.series[+t.dataset.idx];
    if (c) { go('ui'); setTab('series'); openSeries(c); }
  }
  else if (a === 'match') {
    const m = curList[+t.dataset.i];
    if (!m) return;
    const ch = findChannelForMatch(m.ch);
    if (ch) { toast(`${ch.name} açılıyor...`); play(ch); }
    else toast(`Listenizde "${m.ch}" kanalı bulunamadı.`);
  }
  else if (a === 'favbtn') {
    e.stopPropagation();
    const c = curList[+t.dataset.i];
    if (!c) return;
    const key = c.ser ? ('ser_' + c.sid) : c.url;
    const idx = S.favs.indexOf(key);
    idx < 0 ? S.favs.push(key) : S.favs.splice(idx, 1);
    save();
    renderList();
    toast(idx < 0 ? 'Listeme eklendi ★' : 'Listemden çıkarıldı');
  }
  else if (a === 'ch') {
    const c = curList[+t.dataset.i];
    if (!c) return;
    if (c.ser) openSeries(c);
    else if (tab === 'vod') openVodDetail(c);
    else play(c);
  }
  else if (a === 'recplay') {
    const c = allItems().find(x => x.url === t.dataset.u);
    if (c) play(c);
  }
  else if (a === 'recdel') {
    e.stopPropagation();
    S.recent = S.recent.filter(u => u !== t.dataset.u);
    save();
    renderHome();
  }
  else if (a === 'contdel') {
    e.stopPropagation();
    delete S.progress[t.dataset.u];
    save();
    renderHome();
  }
  else if (a === 'pmute') {
    isMuted = !isMuted;
    const v = $('#v');
    if (v) v.muted = isMuted;
    $('#tlmi').textContent = isMuted ? '🔇' : '🔊';
    $('#tlms').textContent = isMuted ? 'Sessiz' : 'Açık';
    showHud(isMuted ? '🔇 Ses Kapatıldı' : '🔊 Ses Açıldı');
  }
  else if (a === 'phide') { clearTimeout(osdTimer); $('#ctl').classList.add('hide'); }
  else if (a === 'pclose') {
    stopPlayer();
    go(hasData() || data.radio.length ? 'home' : 'setup');
  }
  else if (a === 'zprev') zap(-1);
  else if (a === 'znext') zap(1);
  else if (a === 'popt') openAudioSubMenu();
  else if (a === 'plist') { stopPlayer(); go('ui'); }
  else if (a === 'paspect') cycleAspect();
  else if (a === 'pext') {
    if (!cur) return;
    if (AT && AT.openExternal) AT.openExternal(cur.url, cur.name, 'vlc');
    else toast('Harici oynatıcı açılamadı.');
  }
  else if (a === 'pfav') {
    if (!cur) return;
    const idx = S.favs.indexOf(cur.url);
    idx < 0 ? S.favs.push(cur.url) : S.favs.splice(idx, 1);
    save();
    $('#tlfi').textContent = idx < 0 ? '★' : '☆';
    toast(idx < 0 ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı');
  }
});

function closeOv() { $('#ov').classList.add('hide'); }

/* === Başlangıç === */
setTimeout(endSplash, 1200);
const activeList = S.lists.find(x => x.id === S.active);
if (activeList) loadList(activeList);
else go('setup');
/* === BİLGİ BARI AÇIKKEN KAYDIRMA + GERÇEK SES KONTROLÜ DÜZELTMESİ === */
(function fixGesturesAndAudio() {
  let gStartX = 0, gStartY = 0, gSliding = false;
  const playRoot = document.getElementById('play');
  if (!playRoot) return;

  playRoot.addEventListener('touchstart', e => {
    if (e.target.closest('.ctls') || e.target.closest('#seek-bar') || e.target.closest('[data-a]')) return;
    gStartX = e.touches[0].clientX;
    gStartY = e.touches[0].clientY;
    gSliding = false;
  }, { capture: true, passive: true });

  playRoot.addEventListener('touchmove', e => {
    if (!gStartX && !gStartY) return;
    if (e.target.closest('.ctls') || e.target.closest('#seek-bar')) return;
    const dx = e.touches[0].clientX - gStartX;
    const dy = e.touches[0].clientY - gStartY;

    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 28) {
      gSliding = true;
      const step = dy < 0 ? 1 : -1;
      gStartY = e.touches[0].clientY;
      volLevel = Math.max(0, Math.min(100, volLevel + step * 5));
      if (AT && typeof AT.setVolume === 'function') {
        AT.setVolume(volLevel);
      } else {
        const v = document.getElementById('v');
        if (v) v.volume = volLevel / 100;
      }
      showHud(`🔊 Ses: %${volLevel}`);
    }
  }, { capture: true, passive: true });

  playRoot.addEventListener('touchend', e => {
    if (!gStartX && !gStartY) return;
    if (e.target.closest('.ctls') || e.target.closest('#seek-bar') || e.target.closest('[data-a]')) {
      gStartX = 0; gStartY = 0; return;
    }
    const dx = e.changedTouches[0].clientX - gStartX;
    const dy = e.changedTouches[0].clientY - gStartY;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 60) {
      if (dx > 0) zap(-1);
      else zap(1);
    }
    gStartX = 0;
    gStartY = 0;
  }, { capture: true, passive: true });
})();
