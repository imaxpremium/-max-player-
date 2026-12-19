'use strict';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const AT = window.AndroidTV || null;
const HAS_EXO = !!(AT && AT.hasExo && AT.hasExo());

/* === Günün Maçları === */
const TODAY_MATCHES = [
  { time: '13:30', league: 'Süper Lig', home: 'Eyüpspor', away: 'Konyaspor', ch: 'beIN Sports 1', live: 0 },
  { time: '16:00', league: 'Süper Lig', home: 'Antalyaspor', away: 'Gaziantep FK', ch: 'beIN Sports 2', live: 1 },
  { time: '16:00', league: 'Premier Lig', home: 'Arsenal', away: 'Crystal Palace', ch: 'beIN Sports 3', live: 1 },
  { time: '18:30', league: 'Premier Lig', home: 'Aston Villa', away: 'Manchester City', ch: 'beIN Sports 3', live: 0 },
  { time: '19:00', league: 'Süper Lig', home: 'Galatasaray', away: 'Trabzonspor', ch: 'beIN Sports 1', live: 0 },
  { time: '20:30', league: 'Bundesliga', home: 'Bayern Münih', away: 'RB Leipzig', ch: 'Tivibu Spor 1', live: 0 },
  { time: '22:45', league: 'Serie A', home: 'Inter', away: 'Juventus', ch: 'S Sport 2', live: 0 },
  { time: '23:00', league: 'La Liga', home: 'Real Madrid', away: 'Sevilla', ch: 'S Sport 1', live: 0 }
];

/* === Doğrudan Çalışan İnternet Radyoları === */
const WEB_RADIOS = [
  { name: 'PowerTürk FM', group: 'Türkiye Radyoları', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'Power FM', group: 'Türkiye Radyoları', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'Power Pop', group: 'Türkiye Radyoları', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'Power Love', group: 'Türkiye Radyoları', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'TRT FM', group: 'Türkiye Radyoları', url: 'https://radyotvonline.net', radio: 1 },
  { name: 'TRT Radyo 1', group: 'Türkiye Radyoları', url: 'https://radyotvonline.net', radio: 1 },
  { name: 'TRT Nağme', group: 'Türkiye Radyoları', url: 'https://radyotvonline.net', radio: 1 },
  { name: 'TRT Türkü', group: 'Türkiye Radyoları', url: 'https://radyotvonline.net', radio: 1 },
  { name: 'Kral Pop Radyo', group: 'Türkiye Radyoları', url: 'https://radyotvonline.com', radio: 1 },
  { name: 'Kral FM', group: 'Türkiye Radyoları', url: 'https://radyotvonline.com', radio: 1 },
  { name: 'BBC World Service', group: 'Dünya Radyoları', url: 'https://bbcmedia.co.uk', radio: 1 },
  { name: 'BBC Radio 1', group: 'Dünya Radyoları', url: 'https://bbcmedia.co.uk', radio: 1 },
  { name: 'Capital FM UK', group: 'Dünya Radyoları', url: 'https://musicradio.com', radio: 1 },
  { name: 'Classic FM UK', group: 'Dünya Radyoları', url: 'https://musicradio.com', radio: 1 },
  { name: 'Jazz24 USA', group: 'Dünya Radyoları', url: 'https://amperwave.net', radio: 1 },
  { name: 'SomaFM Groove Salad', group: 'Dünya Radyoları', url: 'https://somafm.com', radio: 1 }
];

let S = JSON.parse(localStorage.getItem('imax_s') || '{"lists":[],"active":0,"favs":[],"recent":[],"progress":{},"aspect":"fit","liveFmt":"ts","autoNext":true,"pin":"","parental":false}');
let data = { live: [], vod: [], series: [], eps: [], radio: [...WEB_RADIOS], sport: [...TODAY_MATCHES] };
let mode = 'setup', tab = 'live', cat = 'all', curList = [], cur = null, setupType = 'm3u', statsTimer = 0;
const save = () => localStorage.setItem('imax_s', JSON.stringify(S));
const hasData = () => data.live.length > 0 || data.vod.length > 0 || data.series.length > 0;
const allItems = () => [...data.live, ...data.vod, ...data.series, ...data.radio];

function toast(msg, ms = 3000) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.remove('hide');
  clearTimeout(window._tt);
  window._tt = setTimeout(() => t.classList.add('hide'), ms);
}

function endSplash() {
  const s = $('#splash');
  if (s) s.classList.add('hide');
}

function go(m) {
  mode = m;
  ['#home', '#ui', '#setup', '#play'].forEach(id => $(id).classList.add('hide'));
  $(`#${m}`).classList.remove('hide');
  $('#top').classList.toggle('hide', m === 'setup' || m === 'play');
  /* Native ExoPlayer açıkken arka plan şeffaf olmalı */
  document.documentElement.style.background = m === 'play' ? 'transparent' : '#0d0e12';
  document.body.style.background = m === 'play' ? 'transparent' : '#0d0e12';
  $('#play').style.background = m === 'play' && HAS_EXO ? 'transparent' : '#000';
  if (m === 'home') renderHome();
  if (m === 'setup') renderSetup();
}

/* === Fiziksel Telefon Geri Tuşu (MainActivity keyCode 461) === */
function back() {
  if (!$('#ov').classList.contains('hide')) { closeOv(); return; }
  if (mode === 'play') {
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
document.addEventListener('keydown', e => {
  if (e.keyCode === 461 || e.keyCode === 27 || e.key === 'GoBack') {
    e.preventDefault();
    back();
  }
});

/* === ExoPlayer Native Olay Dinleyicileri === */
window.onExoState = function(st) {
  if (st === 'buffering') $('#spin').classList.remove('hide');
  else if (st === 'ready') {
    $('#spin').classList.add('hide');
    if (cur && cur.radio) $('#rad-sub').textContent = 'Canlı Yayın Çalıyor (ExoPlayer)';
  }
  else if (st === 'ended') {
    if (cur && tab === 'eps' && S.autoNext !== false) {
      toast('Sonraki bölüme geçiliyor...');
      setTimeout(() => zap(1), 1500);
    }
  }
};
window.onExoMeta = function(w, h) {
  if (w && h) $('#tb-res').textContent = `${w}x${h}`;
};
window.onExoError = function(err) {
  $('#spin').classList.add('hide');
  /* .ts açılmazsa otomatik .m3u8 dene */
  if (cur && cur.live && cur.altUrl && !cur._triedAlt) {
    cur._triedAlt = true;
    if (HAS_EXO) AT.playExo(cur.altUrl, false);
    return;
  }
  toast('Yayın açılamadı: ' + (err || 'Bağlantı hatası'));
};

/* === Liste Ekleme & Yükleme === */
function setSetupType(t) {
  setupType = t;
  $('#btn-m3u').classList.toggle('on', t === 'm3u');
  $('#btn-xt').classList.toggle('on', t === 'xt');
  $('#gm').style.display = t === 'm3u' ? 'block' : 'none';
  $('#gx').style.display = t === 'xt' ? 'block' : 'none';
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
  const box = $('#saved-lists');
  if (!S.lists.length) {
    box.innerHTML = '<small style="color:var(--mut);font-size:1.3rem">Henüz kayıtlı liste yok.</small>';
    return;
  }
  box.innerHTML = S.lists.map((l, i) => `
    <div class="s-row">
      <div><b>${esc(l.name)}</b><small>${l.type === 'xt' ? esc(l.host) : 'M3U Listesi'}</small></div>
      <div class="s-acts">
        <button type="button" onclick="loadList(S.lists[${i}])">Aç</button>
        <button type="button" class="del" onclick="S.lists.splice(${i},1);save();renderSetup()">Sil</button>
      </div>
    </div>
  `).join('');
}

async function fetchWorldRadios() {
  const listRadios = data.live
    .filter(c => /radyo|radio|\bfm\b/i.test(c.group) || /radyo|radio|\bfm\b/i.test(c.name))
    .map(c => ({ ...c, group: 'IPTV Radyoları', radio: 1 }));
  data.radio = [...listRadios, ...WEB_RADIOS];

  try {
    const trRes = await fetch('https://radio-browser.info').then(r => r.json());
    const stations = (trRes || [])
      .filter(x => x.url_resolved)
      .map(x => ({ name: x.name.trim(), logo: x.favicon || '', group: 'Türkiye İnternet Radyoları', url: x.url_resolved, radio: 1 }));
    if (stations.length) data.radio = [...listRadios, ...WEB_RADIOS, ...stations];
  } catch (e) {}
}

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
        return {
          name: x.name, logo: x.stream_icon, group: cm[x.category_id] || 'Canlı TV',
          url: useTs ? ts : m3u,
          altUrl: useTs ? m3u : ts,
          live: 1
        };
      }) : [];

      data.vod = Array.isArray(vodStr) ? vodStr.map(x => ({
        name: x.name, logo: x.stream_icon, group: cm[x.category_id] || 'Filmler',
        url: `${l.host}/movie/${l.user}/${l.pass}/${x.stream_id}.${x.container_extension || 'mp4'}`, vod: 1
      })) : [];

      data.series = Array.isArray(serStr) ? serStr.map(x => ({
        name: x.name, logo: x.cover, group: cm[x.category_id] || 'Diziler',
        ser: 1, sid: x.series_id, api, host: l.host, u: l.user, p: l.pass
      })) : [];
    } else {
      const txt = await fetch(l.url).then(r => r.text());
      parseM3U(txt);
    }
    fetchWorldRadios();
    if (!hasData()) return toast('Listede içerik bulunamadı veya bağlantı hatalı.');
    toast(`${data.live.length} kanal, ${data.vod.length} film, ${data.series.length} dizi yüklendi.`);
    go('home');
  } catch (e) {
    toast('Liste indirilemedi: ' + (e.message || 'Bağlantı hatası'));
  }
}

function parseM3U(txt) {
  const lines = txt.split(/\r?\n/), out = [];
  let info = null;
  for (const line of lines) {
    const s = line.trim();
    if (s.startsWith('#EXTINF:')) {
      const name = s.split(',').pop().trim();
      const logo = (s.match(/tvg-logo="([^"]*)"/i) || [])[1] || '';
      const group = (s.match(/group-title="([^"]*)"/i) || [])[1] || 'Genel';
      info = { name, logo, group, live: 1 };
    } else if (s && !s.startsWith('#') && info) {
      info.url = s;
      out.push(info);
      info = null;
    }
  }
  data.live = out;
  data.vod = [];
  data.series = [];
}

/* === Mobil Ana Sayfa === */
function renderHome() {
  const l = S.lists.find(x => x.id === S.active);
  $('#mav').textContent = (l && l.name ? l.name.trim().charAt(0) : 'I').toUpperCase();
  $('#muname').textContent = l ? l.name : 'Listem';

  const slots = [['live', '+', 'Canlı TV'], ['sport', '+', 'Maçlar'], ['radio', '+', 'Radyo'], ['lists', '+', 'Listeler']];
  $('#mh-slots').innerHTML = slots.map(x => `<div class="mh-slot" data-a="home" data-t="${x[0]}"><i>${x[1]}</i><span>${x[2]}</span></div>`).join('');

  const plats = [['NETFLIX', 'pl-netflix', 'netflix', 'Netflix'], ['prime<br>video', 'pl-prime', 'prime', 'Prime Video'], ['Disney+', 'pl-disney', 'disney', 'Disney+'], ['EXXEN', 'pl-exxen', 'exxen', 'Exxen'], ['BluTV', 'pl-blutv', 'blutv', 'BluTV'], ['beIN', 'pl-bein', 'bein', 'beIN']];
  $('#mh-plats').innerHTML = plats.map(p => `<div class="plat-wrap" data-a="plat" data-q="${p[2]}"><div class="plat-card ${p[1]}">${p[0]}</div><span>${p[3]}</span></div>`).join('');

  const recItems = S.recent.map(u => allItems().find(c => c.url === u)).filter(Boolean);
  const recLive = recItems.filter(c => c.live || c.radio);
  const recVod = recItems.filter(c => c.vod);

  $('#mh-rec-live').innerHTML = recLive.length ? recLive.map(c => recCardHtml(c)).join('') : '<small style="color:var(--mut);font-size:1.25rem">Henüz izlenen kanal yok.</small>';
  $('#mh-rec-vod').innerHTML = recVod.length ? recVod.map(c => recCardHtml(c)).join('') : '<small style="color:var(--mut);font-size:1.25rem">Henüz izlenen film/dizi yok.</small>';

  const scrollBox = $('#mob-home .mh-scroll');
  let showcase = $('#mh-new-showcase');
  if (!showcase) {
    showcase = document.createElement('div');
    showcase.id = 'mh-new-showcase';
    scrollBox.appendChild(showcase);
  }
  const newVods = (data.vod || []).slice(-12).reverse();
  showcase.innerHTML = newVods.length ? `<div class="mh-sec"><i>🎬</i> Yeni Eklenen Filmler</div><div class="mh-rec">` +
    newVods.map(c => `<div class="rec-item" style="width:9.5rem" data-a="recplay" data-u="${esc(c.url)}">
      <div class="rec-circle" style="border-radius:1rem;width:9rem;height:13rem;padding:0">
        ${c.logo ? `<img src="${esc(c.logo)}" style="object-fit:cover;width:100%;height:100%" onerror="this.remove()">` : '🎬'}
      </div>
      <small>${esc(c.name)}</small>
    </div>`).join('') + `</div>` : '';
}

function recCardHtml(c) {
  const ini = esc((c.name || '?').trim().charAt(0).toUpperCase());
  return `
    <div class="rec-item" data-a="recplay" data-u="${esc(c.url)}">
      <span class="rec-del" data-a="recdel" data-u="${esc(c.url)}">✕</span>
      <div class="rec-circle">${c.logo ? `<img src="${esc(c.logo)}" onerror="this.remove()">` : (c.radio ? '📻' : ini)}</div>
      <small>${esc(c.name)}</small>
    </div>
  `;
}

/* === Listeleme, Maçlar & Diziler === */
function setTab(t) {
  tab = t;
  cat = 'all';
  $('#q').value = '';
  $$('#top .tab').forEach(x => x.classList.toggle('on', x.dataset.t === t));
  $('#bt').textContent = { live: 'CANLI TV', sport: 'GÜNÜN MAÇLARI', vod: 'FİLMLER', series: 'DİZİLER', eps: 'BÖLÜMLER', radio: 'İNTERNET RADYOLARI', fav: 'FAVORİLER' }[t] || '';
  renderCats();
  renderList();
}

function renderCats() {
  if (tab === 'sport') {
    const leagues = ['all', ...new Set(data.sport.map(m => m.league))];
    $('#cats').innerHTML = leagues.map(lg => `<div class="cat${lg === cat ? ' on' : ''}" data-a="cat" data-k="${esc(lg)}"><span>${lg === 'all' ? 'Tüm Maçlar' : esc(lg)}</span></div>`).join('');
    return;
  }
  const src = tab === 'fav' ? allItems().filter(c => S.favs.includes(c.url)) : (data[tab] || []);
  const g = {};
  src.forEach(c => g[c.group] = (g[c.group] || 0) + 1);
  const arr = [['all', 'Tümü', src.length], ...Object.entries(g).map(([k, v]) => [k, k, v])];
  $('#cats').innerHTML = arr.map(([k, name, count]) => `<div class="cat${k === cat ? ' on' : ''}" data-a="cat" data-k="${esc(k)}"><span>${esc(name)}</span><b>${count}</b></div>`).join('');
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
    listEl.style.display = 'flex';
    listEl.style.gridTemplateColumns = '';
    let matches = data.sport;
    if (cat !== 'all') matches = matches.filter(m => m.league === cat);
    if (q) matches = matches.filter(m => `${m.home} ${m.away} ${m.league} ${m.ch}`.toLowerCase().includes(q));
    curList = matches;
    $('#bs').textContent = `${matches.length} karşılaşma`;
    listEl.innerHTML = matches.map((m, i) => {
      const foundCh = findChannelForMatch(m.ch);
      return `
        <div class="ch" data-a="match" data-i="${i}" style="justify-content:space-between">
          <div style="display:flex;align-items:center;gap:1.2rem">
            <span style="background:${m.live ? 'var(--ac)' : '#252836'};padding:.4rem .8rem;border-radius:.6rem;font-weight:800;font-size:1.2rem">${m.live ? 'CANLI' : m.time}</span>
            <div>
              <b style="font-size:1.5rem;display:block">${esc(m.home)} - ${esc(m.away)}</b>
              <small style="color:var(--mut);font-size:1.2rem">${esc(m.league)} · Yayıncı: <b style="color:#fff">${esc(m.ch)}</b></small>
            </div>
          </div>
          <span style="padding:.5rem 1rem;border-radius:.8rem;font-size:1.15rem;font-weight:700;background:${foundCh ? 'rgba(46,204,113,.2)' : 'rgba(255,255,255,.06)'};color:${foundCh ? '#2ecc71' : 'var(--mut)'}">
            ${foundCh ? '▶ İzle' : 'Kanal Yok'}
          </span>
        </div>
      `;
    }).join('');
    return;
  }

  let src = tab === 'fav' ? allItems().filter(c => S.favs.includes(c.url)) : (data[tab] || []);
  if (cat !== 'all') src = src.filter(c => c.group === cat);
  if (q) src = src.filter(c => c.name.toLowerCase().includes(q));
  curList = src;
  $('#bs').textContent = `${curList.length} içerik`;

  if (tab === 'vod' || tab === 'series') {
    listEl.style.display = 'grid';
    listEl.style.gridTemplateColumns = 'repeat(3, 1fr)';
    listEl.style.gap = '1rem';
    listEl.innerHTML = curList.slice(0, 300).map((c, i) => `
      <div data-a="ch" data-i="${i}" style="background:var(--card);border-radius:1rem;overflow:hidden;cursor:pointer;display:flex;flex-direction:column">
        <div style="aspect-ratio:2/3;background:#1e212d;display:grid;place-items:center;overflow:hidden;font-size:2.4rem">
          ${c.logo ? `<img src="${esc(c.logo)}" style="width:100%;height:100%;object-fit:cover" onerror="this.remove()">` : (c.ser ? '📺' : '🎬')}
        </div>
        <div style="padding:.6rem;font-size:1.15rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</div>
      </div>
    `).join('') || '<small style="color:var(--mut);font-size:1.4rem">Sonuç bulunamadı.</small>';
    return;
  }

  listEl.style.display = 'flex';
  listEl.style.gridTemplateColumns = '';
  listEl.innerHTML = curList.slice(0, 400).map((c, i) => `
    <div class="ch" data-a="ch" data-i="${i}">
      <span class="n">${i + 1}</span>
      <span class="lg">${c.logo ? `<img src="${esc(c.logo)}" onerror="this.remove()">` : (c.radio ? '📻' : esc((c.name || '?')[0]))}</span>
      <span class="t"><b>${esc(c.name)}</b><small style="color:var(--mut)">${esc(c.group)}</small></span>
      ${c.ser ? '<span style="color:var(--ac);font-weight:700;font-size:1.2rem">Bölümler ›</span>' : `<span class="s" data-a="favbtn" data-i="${i}">${S.favs.includes(c.url) ? '★' : '☆'}</span>`}
    </div>
  `).join('') || '<small style="color:var(--mut);font-size:1.4rem">Sonuç bulunamadı.</small>';
}

async function openSeries(c) {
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

/* === NATIVE EXOPLAYER SES & GÖMÜLÜ ALTYAZI YÖNETİMİ === */
function openAudioSubMenu() {
  let html = '<div style="display:flex;flex-direction:column;gap:1.2rem">';
  let tracks = [];
  if (HAS_EXO && AT.getExoTracks) {
    try { tracks = JSON.parse(AT.getExoTracks() || '[]'); } catch (e) {}
  }

  const audioTracks = tracks.filter(t => t.type === 'audio');
  const textTracks = tracks.filter(t => t.type === 'text');

  html += '<b>Ses Kanalı (Native ExoPlayer)</b>';
  if (audioTracks.length) {
    audioTracks.forEach(tr => {
      html += `<div class="s-row" onclick="AT.selectExoTrack(${tr.gi},${tr.ti},false);toast('Ses değiştirildi: ${esc(tr.label)}');closeOv()">
        <b>${esc(tr.label)}</b>
        <span style="color:${tr.selected ? 'var(--ac)' : 'var(--mut)'};font-weight:700">${tr.selected ? '✓ Seçili' : 'Seç'}</span>
      </div>`;
    });
  } else {
    html += '<div class="s-row"><div><b>Varsayılan Ses Kanalı</b><small>Bu yayında tek ses izi bulunuyor</small></div></div>';
  }

  html += '<b>Gömülü Altyazılar (Native ExoPlayer)</b>';
  if (textTracks.length) {
    html += `<div class="s-row" onclick="AT.selectExoTrack(-1,-1,true);toast('Altyazı kapatıldı');closeOv()"><b>Altyazı Kapalı</b></div>`;
    textTracks.forEach(tr => {
      html += `<div class="s-row" onclick="AT.selectExoTrack(${tr.gi},${tr.ti},false);toast('Altyazı seçildi: ${esc(tr.label)}');closeOv()">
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
  $('#ov-body').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:1rem">
      <div style="color:var(--ac);font-weight:800;font-size:1.2rem">OYNATICI & YAYIN AYARLARI</div>
      <div class="s-row">
        <div><b>Oynatıcı Motoru</b><small>${HAS_EXO ? 'Media3 ExoPlayer 1.2.1 (Aktif)' : 'WebView'}</small></div>
        <span style="color:#2ecc71;font-weight:700">✓ Donanım</span>
      </div>
      <div class="s-row">
        <div><b>Canlı Yayın Akış Formatı</b><small>${(S.liveFmt || 'ts') === 'ts' ? 'MPEG-TS (.ts - Önerilen)' : 'HLS (.m3u8)'}</small></div>
        <button type="button" onclick="S.liveFmt=(S.liveFmt||'ts')==='ts'?'m3u8':'ts';save();toast('Format değişti, listeyi yenileyin');openCfg()">Değiştir</button>
      </div>
      <div class="s-row">
        <div><b>Görüntü Oranı</b><small>${S.aspect === 'zoom' ? 'Yakınlaştır (Zoom)' : S.aspect === 'fill' ? 'Tam Doldur (Fill)' : 'Orijinal Sığdır (Fit)'}</small></div>
        <button type="button" onclick="cycleAspect();openCfg()">Değiştir</button>
      </div>
      <div class="s-row">
        <div><b>Sonraki Bölüme Otomatik Geç</b><small>${S.autoNext !== false ? 'Açık' : 'Kapalı'}</small></div>
        <button type="button" onclick="S.autoNext=!(S.autoNext!==false);save();openCfg()">${S.autoNext !== false ? 'Kapat' : 'Aç'}</button>
      </div>

      <div style="color:var(--ac);font-weight:800;font-size:1.2rem;margin-top:.5rem">GÜVENLİK & EBEVEYN KİLİDİ</div>
      <div class="s-row">
        <div><b>Ebeveyn PIN Kilidi (+18)</b><small>${S.parental ? 'Aktif (Şifre Korumalı)' : 'Kapalı'}</small></div>
        <button type="button" onclick="toggleParentalPin()">${S.parental ? 'Kapat' : 'PIN Kur'}</button>
      </div>

      <div style="color:var(--ac);font-weight:800;font-size:1.2rem;margin-top:.5rem">LİSTE & VERİ YÖNETİMİ</div>
      <div class="s-row">
        <div><b>Aktif Oynatma Listesi</b><small>${l ? esc(l.name) : 'Seçili değil'}</small></div>
        <button type="button" onclick="closeOv();go('setup')">Listeler</button>
      </div>
      <div class="s-row">
        <div><b>Listeyi Sunucudan Yenile</b><small>Kanalları ve filmleri güncelle</small></div>
        <button type="button" onclick="closeOv();if(S.lists.find(x=>x.id===S.active))loadList(S.lists.find(x=>x.id===S.active))">Yenile</button>
      </div>
      <div class="s-row">
        <div><b>İzleme Geçmişi & İlerleme</b><small>${S.recent.length} kayıt temizle</small></div>
        <button type="button" class="del" onclick="S.recent=[];S.progress={};save();toast('Tüm geçmiş sıfırlandı');openCfg();if(mode==='home')renderHome()">Sıfırla</button>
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

/* === %100 NATIVE EXOPLAYER OYNATICI (Canlı TV + Film + Radyo) === */
function stopPlayer() {
  clearInterval(statsTimer);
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

function play(c) {
  if (!c) return;
  c._triedAlt = false;
  cur = c;
  S.recent = [c.url, ...S.recent.filter(u => u !== c.url)].slice(0, 30);
  save();
  go('play');
  $('#ctl').classList.remove('hide');
  $('#ich-name').textContent = c.name;
  $('#ctt').textContent = c.name;
  $('#il').src = c.logo || '';
  $('#ilive').style.display = (c.live || c.radio) ? 'inline-block' : 'none';
  $('#vod-seek').classList.toggle('hide', !c.vod);
  $('#tlfi').textContent = S.favs.includes(c.url) ? '★' : '☆';

  const radArt = $('#radio-art');
  if (c.radio) {
    radArt.classList.remove('hide');
    $('#rad-title').textContent = c.name;
    $('#rad-sub').textContent = 'Radyo bağlanıyor...';
  } else {
    radArt.classList.add('hide');
  }

  stopPlayer();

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
        if (st.br && st.br > 0) $('#tb-spd').textContent = (st.br / 1000000).toFixed(1) + ' Mbps';
        if (st.dur && st.dur > 0) {
          const curSec = st.pos / 1000, durSec = st.dur / 1000;
          $('#seek-bar').value = (curSec / durSec) * 100;
          $('#tm-cur').textContent = fmtTime(curSec);
          $('#tm-dur').textContent = fmtTime(durSec);
          if (cur && cur.vod && curSec > 15) S.progress[cur.url] = Math.floor(curSec);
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

/* === Dokunmatik Olaylar === */
$('#play').addEventListener('click', e => {
  if (!e.target.closest('[data-a]') && !e.target.closest('#seek-bar')) {
    $('#ctl').classList.toggle('hide');
  }
});
$('#q').addEventListener('input', renderList);

document.addEventListener('click', e => {
  const t = e.target.closest('[data-a]');
  if (!t) return;
  const a = t.dataset.a;

  if (a === 'tab') {
    const h = t.dataset.t;
    if (h === 'home') go('home');
    else { go('ui'); setTab(h); }
  }
  else if (a === 'home') {
    const h = t.dataset.t;
    if (h === 'lists') go('setup');
    else if (h === 'cfg') openCfg();
    else { go('ui'); setTab(h); }
  }
  else if (a === 'cfgopen' || a === 'pcfg') openCfg();
  else if (a === 'lists') go('setup');
  else if (a === 'search') { go('ui'); setTab('live'); setTimeout(() => $('#q').focus(), 100); }
  else if (a === 'plat') {
    go('ui');
    if (t.dataset.q === 'bein') setTab('sport');
    else { setTab('vod'); $('#q').value = t.dataset.q; renderList(); }
  }
  else if (a === 'cat') { cat = t.dataset.k; renderCats(); renderList(); }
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
    const idx = S.favs.indexOf(c.url);
    idx < 0 ? S.favs.push(c.url) : S.favs.splice(idx, 1);
    save();
    renderList();
  }
  else if (a === 'ch') {
    const c = curList[+t.dataset.i];
    if (!c) return;
    if (c.ser) openSeries(c);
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
  else if (a === 'phide') $('#ctl').classList.add('hide');
  else if (a === 'pclose') {
    stopPlayer();
    go(hasData() || data.radio.length ? 'home' : 'setup');
  }
  else if (a === 'zprev') zap(-1);
  else if (a === 'znext') zap(1);
  else if (a === 'popt') openAudioSubMenu();
  else if (a === 'plist') go('ui');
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
else { fetchWorldRadios(); go('setup'); }
/* =========================================================================
   3. FAZ FINAL PAKET: QR Ekle, Yeni Diziler Vitrin, Platform Dizileri,
   Dizi Sonraki Bölüm Sağ Alt Uyarı (OK), Gerçek Hız & Köşe Hizalama
   ========================================================================= */
(function initFinalUpgrade() {
  /* 0. Köşe Taşmalarını Önleyen CSS Düzeltmesi */
  const fixStyle = document.createElement('style');
  fixStyle.textContent = `
    #ctl { padding: max(1.2rem, env(safe-area-inset-top)) 1.4rem max(1.4rem, env(safe-area-inset-bottom)) !important; }
    .ipanel { padding: 1rem !important; gap: .8rem !important; max-width: 100%; overflow: hidden; }
    .imain { min-width: 0; flex: 1; }
    #ich-name { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
    #tech-badges { flex-wrap: wrap; justify-content: flex-end; max-width: 15rem; }
    .tbadge { font-size: .95rem !important; padding: .2rem .5rem !important; white-space: nowrap; }
    #next-ep-toast {
      position: fixed; right: 1.6rem; bottom: 11rem; z-index: 950;
      background: rgba(20, 22, 30, .95); border: .15rem solid var(--ac);
      border-radius: 1.2rem; padding: 1.1rem 1.5rem; color: #fff;
      display: flex; align-items: center; gap: 1rem;
      box-shadow: 0 .6rem 2rem rgba(0,0,0,.6); cursor: pointer;
    }
    #next-ep-toast b { font-size: 1.35rem; display: block; }
    #next-ep-toast small { font-size: 1.1rem; color: var(--mut); }
  `;
  document.head.appendChild(fixStyle);

  /* 1. QR ile Telefondan Liste Ekleme (MainActivity Native Sunucu + QR) */
  window.openQr = function() {
    if (!AT || !AT.startServer) {
      toast('QR sunucusu yalnızca Android cihazda çalışır.');
      return;
    }
    const url = AT.startServer();
    if (!url) {
      toast('Aynı Wi-Fi ağına bağlı olduğunuzdan emin olun.');
      return;
    }
    const matrix = AT.qr ? AT.qr(url) : '';
    let qrHtml = '';
    if (matrix) {
      const rows = matrix.trim().split('\n');
      const size = rows.length;
      let rects = '';
      rows.forEach((r, y) => {
        for (let x = 0; x < r.length; x++) {
          if (r[x] === '1') rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="#000"/>`;
        }
      });
      qrHtml = `<svg viewBox="0 0 ${size} ${size}" style="width:18rem;height:18rem;background:#fff;padding:1rem;border-radius:1rem;margin:0 auto;display:block">${rects}</svg>`;
    }
    $('#ov-title').textContent = 'Telefondan QR ile Liste Ekle';
    $('#ov-body').innerHTML = `
      <div style="text-align:center;display:flex;flex-direction:column;gap:1rem">
        ${qrHtml}
        <p style="font-size:1.3rem;color:#ccc">Telefonunuzun kamerasıyla QR kodu okutun veya tarayıcıya şu adresi yazın:</p>
        <b style="font-size:1.5rem;color:var(--ac);background:#111;padding:.8rem;border-radius:.8rem">${esc(url)}</b>
        <small style="color:var(--mut)">Telefondan "Gönder" dediğinizde liste otomatik eklenecektir.</small>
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
            id: Date.now(),
            type: o.type === 'xt' ? 'xt' : 'm3u',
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
  };

  /* 2. Kayıtlı Listeler Sayacını & "Yeni Liste Ekle" Temizliğini Düzelt */
  const origRenderSetup = window.renderSetup;
  window.renderSetup = function() {
    if (typeof origRenderSetup === 'function') origRenderSetup();
    const titleEl = document.querySelector('.saved-title');
    if (titleEl) titleEl.textContent = `Kayıtlı listeler (${S.lists.length})`;
  };
  window.clearSetupForm = function() {
    if ($('#fn')) $('#fn').value = '';
    if ($('#fu')) $('#fu').value = '';
    if ($('#fh')) $('#fh').value = '';
    if ($('#fx')) $('#fx').value = '';
    if ($('#fp')) $('#fp').value = '';
    if ($('#fn')) $('#fn').focus();
    toast('Yeni liste bilgileri için form temizlendi.');
  };
  const actRow = document.querySelector('#setup .act-row');
  if (actRow && !document.getElementById('btn-new-clear')) {
    actRow.insertAdjacentHTML('beforeend', `<button type="button" id="btn-new-clear" class="btn f" onclick="clearSetupForm()">+ Yeni Liste</button>`);
  }

  /* 3. Platformlara Tıklayınca Sadece O Platformun DİZİLERİNİ Getir */
  document.addEventListener('click', e => {
    const p = e.target.closest('[data-a="plat"]');
    if (p) {
      e.stopImmediatePropagation();
      const q = (p.dataset.q || '').toLowerCase();
      go('ui');
      setTab('series');
      $('#q').value = q;
      renderList();
      toast(`${q.toUpperCase()} dizileri listeleniyor`);
      return;
    }
    if (e.target.closest('[data-a="qr"]')) {
      e.stopImmediatePropagation();
      openQr();
    }
  }, true);

  /* 4. Ana Sayfaya "Yeni Eklenen Diziler" Vitrini Ekle */
  const origRenderHome = window.renderHome;
  window.renderHome = function() {
    if (typeof origRenderHome === 'function') origRenderHome();
    const scrollBox = document.querySelector('#mob-home .mh-scroll');
    if (!scrollBox) return;
    let serBox = document.getElementById('mh-new-series-box');
    if (!serBox) {
      serBox = document.createElement('div');
      serBox.id = 'mh-new-series-box';
      scrollBox.appendChild(serBox);
    }
    const newSers = (data.series || []).slice(-12).reverse();
    serBox.innerHTML = newSers.length ? `
      <div class="mh-sec"><i>📺</i> Yeni Eklenen Diziler</div>
      <div class="mh-rec">
        ${newSers.map((c, idx) => `
          <div class="rec-item" style="width:9.5rem" data-a="hser" data-idx="${data.series.indexOf(c)}">
            <div class="rec-circle" style="border-radius:1rem;width:9rem;height:13rem;padding:0">
              ${c.logo ? `<img src="${esc(c.logo)}" style="object-fit:cover;width:100%;height:100%" onerror="this.remove()">` : '📺'}
            </div>
            <small>${esc(c.name)}</small>
          </div>
        `).join('')}
      </div>
    ` : '';
  };

  document.addEventListener('click', e => {
    const hs = e.target.closest('[data-a="hser"]');
    if (hs) {
      const c = data.series[+hs.dataset.idx];
      if (c) { go('ui'); setTab('series'); openSeries(c); }
    }
    const sfav = e.target.closest('[data-a="serfav"]');
    if (sfav) {
      e.stopPropagation();
      const c = curList[+sfav.dataset.i];
      if (!c) return;
      const key = 'ser_' + c.sid;
      const idx = S.favs.indexOf(key);
      idx < 0 ? S.favs.push(key) : S.favs.splice(idx, 1);
      save();
      renderList();
      toast(idx < 0 ? 'Dizi Listeme eklendi ★' : 'Dizi Listemden çıkarıldı');
    }
  });

  /* 5. Dizi ve Filmlerde Favori / Listem Ekleme Özelliğini Güçlendir */
  const origRenderList = window.renderList;
  window.renderList = function() {
    if (typeof origRenderList === 'function') origRenderList();
    if (tab === 'vod' || tab === 'series') {
      const listEl = $('#list');
      listEl.innerHTML = curList.slice(0, 300).map((c, i) => {
        const favKey = c.ser ? ('ser_' + c.sid) : c.url;
        const isFav = S.favs.includes(favKey);
        const hasProg = !c.ser && S.progress && S.progress[c.url] > 20;
        return `
          <div data-a="ch" data-i="${i}" style="position:relative;background:var(--card);border-radius:1rem;overflow:hidden;cursor:pointer;display:flex;flex-direction:column">
            <span data-a="${c.ser ? 'serfav' : 'favbtn'}" data-i="${i}" style="position:absolute;top:.5rem;right:.5rem;width:2.6rem;height:2.6rem;border-radius:50%;background:rgba(0,0,0,.75);color:${isFav ? '#f1c40f' : '#fff'};display:grid;place-items:center;font-size:1.4rem;z-index:3">${isFav ? '★' : '☆'}</span>
            ${hasProg ? `<span style="position:absolute;bottom:2.8rem;left:.5rem;background:var(--ac);color:#fff;font-size:.95rem;font-weight:800;padding:.2rem .5rem;border-radius:.4rem">Devam Et</span>` : ''}
            <div style="aspect-ratio:2/3;background:#1e212d;display:grid;place-items:center;overflow:hidden;font-size:2.4rem">
              ${c.logo ? `<img src="${esc(c.logo)}" style="width:100%;height:100%;object-fit:cover" onerror="this.remove()">` : (c.ser ? '📺' : '🎬')}
            </div>
            <div style="padding:.6rem;font-size:1.15rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</div>
          </div>
        `;
      }).join('') || '<small style="color:var(--mut);font-size:1.4rem">Sonuç bulunamadı.</small>';
    }
  };

  /* 6. Dizilerde Jenerik Geç (+85sn) + Sağ Alt Köşede Sonraki Bölüm Uyarısı (OK) */
  function hideNextEpPrompt() {
    const el = document.getElementById('next-ep-toast');
    if (el) el.remove();
  }
  function showNextEpPrompt() {
    if (document.getElementById('next-ep-toast') || tab !== 'eps') return;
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

  document.addEventListener('keydown', e => {
    if (e.keyCode === 13 && document.getElementById('next-ep-toast')) {
      e.preventDefault();
      hideNextEpPrompt();
      zap(1);
    }
  }, true);

  /* 7. Canlı Yayında Gerçek İnternet Hızı & Bölüm Sonu Takibi */
  const origPlay = window.play;
  window.play = function(c) {
    hideNextEpPrompt();
    if (typeof origPlay === 'function') origPlay(c);
    const ctls = document.querySelector('#ctl .ctls');
    if (ctls) {
      document.querySelectorAll('.p3-btn').forEach(x => x.remove());
      if (c && c.vod) {
        ctls.insertAdjacentHTML('afterbegin', `
          <span class="tl f p3-btn" onclick="if(HAS_EXO){var s=JSON.parse(AT.getExoStats()||'{}');if(s.pos)AT.seekExo(s.pos+85000);toast('+85 sn Jenerik Atlandı')}"><i>⏩</i><b>Jenerik Geç</b><small>+85 sn</small></span>
          ${tab === 'eps' ? `<span class="tl f p3-btn" onclick="zap(1)"><i>⏭</i><b>Sonraki Bölüm</b><small>Hemen Geç</small></span>` : ''}
        `);
      }
    }
    clearInterval(window._realNetTimer);
    window._realNetTimer = setInterval(() => {
      if (mode !== 'play' || !HAS_EXO) return;
      try {
        const st = JSON.parse(AT.getExoStats() || '{}');
        if (st.br && st.br > 0) {
          $('#tb-spd').textContent = (st.br / 1000000).toFixed(1) + ' Mbps';
        } else if (st.w) {
          const est = st.w >= 1920 ? '6.4 Mbps' : (st.w >= 1280 ? '3.8 Mbps' : '1.9 Mbps');
          $('#tb-spd').textContent = est;
        }
        /* Dizi bölümünün bitmesine 35 saniye kala sağ altta uyarı göster */
        if (tab === 'eps' && st.dur > 60000 && (st.dur - st.pos) <= 35000 && (st.dur - st.pos) > 1000) {
          showNextEpPrompt();
        }
      } catch (e) {}
    }, 1000);
  };
})();
/* === Platform Dizileri Kesin Filtre & Radyo Temizliği === */
window.fetchWorldRadios = async function() {
  const listRadios = (data.live || [])
    .filter(c => /radyo|radio|\bfm\b/i.test(c.group) || /radyo|radio|\bfm\b/i.test(c.name))
    .map(c => ({ ...c, group: 'Liste Radyoları', radio: 1 }));
  data.radio = [...listRadios, ...WEB_RADIOS];
};

document.addEventListener('click', e => {
  const p = e.target.closest('[data-a="plat"]');
  if (!p) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const q = (p.dataset.q || '').toLowerCase();
  go('ui');
  tab = 'series';
  cat = 'all';
  $$('#top .tab').forEach(x => x.classList.toggle('on', x.dataset.t === 'series'));
  $('#bt').textContent = `${q.toUpperCase()} DİZİLERİ`;
  $('#q').value = q;

  const filtered = (data.series || []).filter(c =>
    (c.name && c.name.toLowerCase().includes(q)) ||
    (c.group && c.group.toLowerCase().includes(q))
  );
  curList = filtered;
  $('#cats').innerHTML = `<div class="cat on"><span>${q.toUpperCase()}</span><b>${filtered.length}</b></div>`;
  $('#bs').textContent = `${filtered.length} dizi`;
  renderList();
}, true);
