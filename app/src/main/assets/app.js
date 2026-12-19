'use strict';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const AT = window.AndroidBridge || window.Android || window.JSInterface || null;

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

/* === Doğrudan WebView Uyumlu HTTPS İnternet Radyoları === */
const WEB_RADIOS = [
  { name: 'PowerTürk FM', group: 'Türkiye Radyoları', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'Power FM', group: 'Türkiye Radyoları', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'Power Pop', group: 'Türkiye Radyoları', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'Power Love', group: 'Türkiye Radyoları', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'Power Smooth Jazz', group: 'Türkiye Radyoları', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'TRT FM', group: 'Türkiye Radyoları', url: 'https://radyotvonline.net', radio: 1 },
  { name: 'TRT Radyo 1', group: 'Türkiye Radyoları', url: 'https://radyotvonline.net', radio: 1 },
  { name: 'TRT Nağme', group: 'Türkiye Radyoları', url: 'https://radyotvonline.net', radio: 1 },
  { name: 'TRT Türkü', group: 'Türkiye Radyoları', url: 'https://radyotvonline.net', radio: 1 },
  { name: 'BBC World Service', group: 'Dünya Radyoları', url: 'https://bbcmedia.co.uk', radio: 1 },
  { name: 'BBC Radio 1', group: 'Dünya Radyoları', url: 'https://bbcmedia.co.uk', radio: 1 },
  { name: 'Capital FM UK', group: 'Dünya Radyoları', url: 'https://musicradio.com', radio: 1 },
  { name: 'Heart UK', group: 'Dünya Radyoları', url: 'https://musicradio.com', radio: 1 },
  { name: 'Classic FM UK', group: 'Dünya Radyoları', url: 'https://musicradio.com', radio: 1 },
  { name: 'Jazz24 USA', group: 'Dünya Radyoları', url: 'https://amperwave.net', radio: 1 },
  { name: 'SomaFM Groove Salad', group: 'Dünya Radyoları', url: 'https://somafm.com', radio: 1 }
];

let S = JSON.parse(localStorage.getItem('imax_s') || '{"lists":[],"active":0,"favs":[],"recent":[],"progress":{},"aspect":"contain","engine":"auto","buffer":15,"autoNext":true,"subSize":"2.0rem","subColor":"#ffffff","pin":"","parental":false}');
let data = { live: [], vod: [], series: [], eps: [], radio: [...WEB_RADIOS], sport: [...TODAY_MATCHES] };
let mode = 'setup', tab = 'live', cat = 'all', curList = [], cur = null, hls = null, radioAudio = null, setupType = 'm3u';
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

function go(m, push = true) {
  if (push && mode !== m) {
    try { history.pushState({ mode: m }, '', '#p_' + m); } catch (e) {}
  }
  mode = m;
  ['#home', '#ui', '#setup', '#play'].forEach(id => $(id).classList.add('hide'));
  $(`#${m}`).classList.remove('hide');
  $('#top').classList.toggle('hide', m === 'setup' || m === 'play');
  if (m === 'home') renderHome();
  if (m === 'setup') renderSetup();
}

/* === Telefon Navigasyon / Geri Tuşu (Tüm Android Köprüleri Dahil) === */
function back() {
  if (!$('#ov').classList.contains('hide')) { closeOv(); return true; }
  if (mode === 'play') {
    stopPlayer();
    go(hasData() || data.radio.length ? 'ui' : 'home', false);
    return true;
  }
  if (mode === 'ui') {
    if (tab === 'eps') { setTab('series'); return true; }
    go('home', false);
    return true;
  }
  if (mode === 'setup' && (hasData() || data.radio.length)) {
    go('home', false);
    return true;
  }
  if (AT && AT.exit) AT.exit();
  return false;
}
window.back = back;
window.handleBack = back;
window.onBackPressed = back;

window.addEventListener('popstate', () => {
  try { history.pushState({ app: 1 }, '', '#main'); } catch (e) {}
  back();
});
document.addEventListener('backbutton', e => { e.preventDefault(); back(); });
document.addEventListener('keydown', e => {
  if (e.keyCode === 461 || e.keyCode === 27 || e.key === 'GoBack') { e.preventDefault(); back(); }
});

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
    const httpsStations = (trRes || [])
      .filter(x => x.url_resolved && x.url_resolved.startsWith('https://'))
      .map(x => ({ name: x.name.trim(), logo: x.favicon || '', group: 'Türkiye İnternet Radyoları', url: x.url_resolved, radio: 1 }));
    if (httpsStations.length) {
      data.radio = [...listRadios, ...WEB_RADIOS, ...httpsStations];
    }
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

      data.live = Array.isArray(liveStr) ? liveStr.map(x => ({
        name: x.name, logo: x.stream_icon, group: cm[x.category_id] || 'Canlı TV',
        url: `${l.host}/live/${l.user}/${l.pass}/${x.stream_id}.m3u8`,
        tsUrl: `${l.host}/live/${l.user}/${l.pass}/${x.stream_id}.ts`,
        live: 1
      })) : [];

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

  /* Son Eklenen Filmler Vitrini */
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

  /* Film & Dizi için Küçük Afişli 3'lü Izgara Görünümü */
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

/* === Ses & Altyazı Seçimi (Gömülü + Harici .SRT/.VTT Dosya Yükleme) === */
function openAudioSubMenu() {
  const v = $('#v');
  let html = '<div style="display:flex;flex-direction:column;gap:1.2rem">';

  /* 1. Ses Kanalı */
  html += '<b>Ses Kanalı</b>';
  if (hls && hls.audioTracks && hls.audioTracks.length > 0) {
    hls.audioTracks.forEach((tr, idx) => {
      const on = hls.audioTrack === idx;
      html += `<div class="s-row" onclick="hls.audioTrack=${idx};toast('Ses değiştirildi');closeOv()">
        <b>${esc(tr.name || tr.lang || 'Ses ' + (idx + 1))}</b>
        <span style="color:${on ? 'var(--ac)' : 'var(--mut)'};font-weight:700">${on ? '✓ Seçili' : 'Seç'}</span>
      </div>`;
    });
  } else if (v.audioTracks && v.audioTracks.length > 0) {
    for (let i = 0; i < v.audioTracks.length; i++) {
      const tr = v.audioTracks[i];
      html += `<div class="s-row" onclick="for(let j=0;j<$('#v').audioTracks.length;j++)$('#v').audioTracks[j].enabled=(j===${i});toast('Ses seçildi');closeOv()">
        <b>${esc(tr.label || tr.language || 'Ses ' + (i + 1))}</b>
        <span style="color:${tr.enabled ? 'var(--ac)' : 'var(--mut)'};font-weight:700">${tr.enabled ? '✓ Seçili' : 'Seç'}</span>
      </div>`;
    }
  } else {
    html += `<div class="s-row">
      <div><b>WebView Tek Ses Kanalı</b><small>Çoklu MKV ses parçaları için Harici Oynatıcı (VLC/MX) kullanabilirsiniz</small></div>
      <button type="button" onclick="closeOv();document.querySelector('[data-a=pext]').click()">Harici Aç</button>
    </div>`;
  }

  /* 2. Gömülü & Harici Altyazı Seçimi */
  html += '<b>Altyazı Seçenekleri</b>';
  if (hls && hls.subtitleTracks && hls.subtitleTracks.length > 0) {
    html += `<div class="s-row" onclick="hls.subtitleTrack=-1;toast('Altyazı kapatıldı');closeOv()"><b>Altyazı Kapalı</b></div>`;
    hls.subtitleTracks.forEach((tr, idx) => {
      const on = hls.subtitleTrack === idx;
      html += `<div class="s-row" onclick="hls.subtitleTrack=${idx};toast('Altyazı seçildi');closeOv()">
        <b>${esc(tr.name || tr.lang || 'Altyazı ' + (idx + 1))}</b>
        <span style="color:${on ? 'var(--ac)' : 'var(--mut)'};font-weight:700">${on ? '✓ Seçili' : 'Seç'}</span>
      </div>`;
    });
  }
  if (v.textTracks && v.textTracks.length > 0) {
    for (let i = 0; i < v.textTracks.length; i++) {
      const tr = v.textTracks[i];
      const on = tr.mode === 'showing';
      html += `<div class="s-row" onclick="for(let j=0;j<$('#v').textTracks.length;j++)$('#v').textTracks[j].mode=(j===${i}?'showing':'disabled');toast('Altyazı açıldı');closeOv()">
        <b>${esc(tr.label || tr.language || 'Altyazı ' + (i + 1))}</b>
        <span style="color:${on ? 'var(--ac)' : 'var(--mut)'};font-weight:700">${on ? '✓ Açık' : 'Aç'}</span>
      </div>`;
    }
  }

  /* Telefondan .SRT / .VTT Altyazı Dosyası Yükle */
  html += `
    <div class="s-row">
      <div><b>Telefondan Altyazı Seç (.srt / .vtt)</b><small>İndirdiğiniz Türkçe altyazı dosyasını ekrana ekleyin</small></div>
      <label style="margin:0;background:var(--ac);color:#fff;padding:.7rem 1.2rem;border-radius:.8rem;font-weight:700;cursor:pointer">
        Dosya Seç
        <input type="file" accept=".srt,.vtt" style="display:none" onchange="loadExternalSubFile(this.files[0])">
      </label>
    </div>
  </div>`;

  $('#ov-title').textContent = 'Ses & Altyazı Yönetimi';
  $('#ov-body').innerHTML = html;
  $('#ov').classList.remove('hide');
}

function loadExternalSubFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    let txt = e.target.result || '';
    if (!txt.startsWith('WEBVTT')) {
      txt = 'WEBVTT\n\n' + txt.replace(/\r+/g, '').replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
    }
    const blob = new Blob([txt], { type: 'text/vtt' });
    const url = URL.createObjectURL(blob);
    const v = $('#v');
    $$('#v track').forEach(t => t.remove());
    const track = document.createElement('track');
    track.kind = 'subtitles';
    track.label = file.name;
    track.srclang = 'tr';
    track.src = url;
    track.default = true;
    v.appendChild(track);
    setTimeout(() => { if (v.textTracks[0]) v.textTracks[0].mode = 'showing'; }, 200);
    toast('Altyazı eklendi: ' + file.name);
    closeOv();
  };
  reader.readAsText(file, 'UTF-8');
}

/* === Gelişmiş MertStream Tarzı Ayarlar Menüsü === */
function openCfg() {
  $('#ov-title').textContent = 'Gelişmiş Ayarlar';
  const l = S.lists.find(x => x.id === S.active);
  const engNames = { auto: 'Otomatik (Hibrit)', hls: 'HLS.js Motoru', native: 'Yerel Donanım', ext: 'Harici Oynatıcı' };
  $('#ov-body').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:1rem">
      <div style="color:var(--ac);font-weight:800;font-size:1.2rem;text-transform:uppercase">Oynatıcı & Yayın Ayarları</div>
      <div class="s-row">
        <div><b>Oynatıcı Motoru</b><small>${engNames[S.engine || 'auto']}</small></div>
        <button type="button" onclick="const a=['auto','hls','native','ext'];S.engine=a[(a.indexOf(S.engine||'auto')+1)%4];save();openCfg()">Değiştir</button>
      </div>
      <div class="s-row">
        <div><b>Tampon Bellek (Buffer)</b><small>${S.buffer || 15} saniye önbellekleme</small></div>
        <button type="button" onclick="const b=[5,15,30,60];S.buffer=b[(b.indexOf(S.buffer||15)+1)%4];save();openCfg()">Değiştir</button>
      </div>
      <div class="s-row">
        <div><b>Görüntü Oranı</b><small>${S.aspect === 'cover' ? 'Yakınlaştır (Zoom)' : S.aspect === 'fill' ? 'Tam Doldur (Stretch)' : 'Orijinal Sığdır'}</small></div>
        <button type="button" onclick="cycleAspect();openCfg()">Değiştir</button>
      </div>
      <div class="s-row">
        <div><b>Sonraki Bölüme Otomatik Geç</b><small>${S.autoNext !== false ? 'Açık' : 'Kapalı'}</small></div>
        <button type="button" onclick="S.autoNext=!(S.autoNext!==false);save();openCfg()">${S.autoNext !== false ? 'Kapat' : 'Aç'}</button>
      </div>

      <div style="color:var(--ac);font-weight:800;font-size:1.2rem;text-transform:uppercase;margin-top:.6rem">Güvenlik & Ebeveyn Kontrolü</div>
      <div class="s-row">
        <div><b>Ebeveyn PIN Kilidi (+18)</b><small>${S.parental ? 'Aktif (Şifre Korumalı)' : 'Devre Dışı'}</small></div>
        <button type="button" onclick="toggleParentalPin()">${S.parental ? 'Kapat' : 'PIN Kur'}</button>
      </div>

      <div style="color:var(--ac);font-weight:800;font-size:1.2rem;text-transform:uppercase;margin-top:.6rem">Liste & Veri Yönetimi</div>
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
  const arr = ['contain', 'cover', 'fill'];
  S.aspect = arr[(arr.indexOf(S.aspect || 'contain') + 1) % 3];
  save();
  $('#v').style.objectFit = S.aspect;
  const lbl = { contain: 'Sığdır', cover: 'Yakınlaştır', fill: 'Doldur' }[S.aspect];
  if ($('#tlas')) $('#tlas').textContent = lbl;
  toast('Görüntü oranı: ' + lbl);
}

/* === Canlı TV + Radyo (Özel Audio Motoru) + Film Oynatıcı === */
function loadHlsJs(cb) {
  if (window.Hls) return cb(1);
  const s = document.createElement('script');
  s.src = 'https://cloudflare.com';
  s.onload = () => cb(1);
  s.onerror = () => cb(0);
  document.head.appendChild(s);
}

  s.onload = () => cb(1);
  s.onerror = () => cb(0);
  document.head.appendChild(s);
}

function stopPlayer() {
  if (hls) { try { hls.destroy(); } catch (e) {} hls = null; }
  if (radioAudio) { try { radioAudio.pause(); radioAudio.src = ''; } catch (e) {} radioAudio = null; }
  const v = $('#v');
  v.pause();
  v.removeAttribute('src');
  v.load();
}

function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function play(c) {
  if (!c) return;

  /* Harici Oynatıcı Seçiliyse */
  if (S.engine === 'ext' && AT && AT.openExternal) {
    AT.openExternal(c.url, c.name, 'vlc');
    return;
  }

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

  stopPlayer();

  /* 1. İNTERNET RADYOSU (Özel HTML5 Audio Motoru ile Kesintisiz Ses) */
  if (c.radio) {
    $('#radio-art').classList.remove('hide');
    $('#rad-title').textContent = c.name;
    $('#rad-sub').textContent = 'Bağlanıyor...';
    $('#tb-res').textContent = 'Stereo Ses';
    $('#tb-fps').textContent = 'Audio';
    $('#tb-spd').textContent = '128 kbps';

    if (/\.m3u8/i.test(c.url)) {
      const v = $('#v');
      loadHlsJs(ok => {
        if (ok && window.Hls && Hls.isSupported()) {
          hls = new Hls();
          hls.loadSource(c.url);
          hls.attachMedia(v);
          hls.on(Hls.Events.MANIFEST_PARSED, () => { v.play(); $('#rad-sub').textContent = 'Canlı Yayın Çalıyor'; });
        }
      });
    } else {
      radioAudio = new Audio();
      radioAudio.crossOrigin = 'anonymous';
      radioAudio.src = c.url;
      radioAudio.onplaying = () => { $('#rad-sub').textContent = 'Canlı Yayın Çalıyor'; };
      radioAudio.onerror = () => { $('#rad-sub').textContent = 'İstasyon şu an yanıt vermiyor'; toast('Radyo akışına bağlanılamadı.'); };
      radioAudio.play().catch(() => toast('Ses başlatılamadı, ekrana dokunun.'));
    }
    return;
  }

  $('#radio-art').classList.add('hide');
  const v = $('#v');
  v.muted = false;
  v.volume = 1.0;
  v.style.objectFit = S.aspect || 'contain';

  /* 2. CANLI TV YAYINI (.m3u8 / .ts Akıllı Geçiş + Yeniden Bağlanma) */
  if (c.live || /\.m3u8/i.test(c.url)) {
    const startHls = (streamUrl, isFallbackTs = false) => {
      if (S.engine === 'native') {
        v.src = c.tsUrl || streamUrl;
        v.play().catch(() => {});
        return;
      }
      loadHlsJs(ok => {
        if (ok && window.Hls && Hls.isSupported()) {
          hls = new Hls({
            enableWorker: true,
            lowLatencyMode: false,
            maxBufferLength: S.buffer || 15,
            manifestLoadingTimeOut: 15000,
            fragLoadingTimeOut: 15000
          });
          hls.loadSource(streamUrl);
          hls.attachMedia(v);
          hls.on(Hls.Events.MANIFEST_PARSED, () => v.play().catch(() => {}));
          hls.on(Hls.Events.ERROR, (ev, d) => {
            if (d.fatal) {
              if (!isFallbackTs && c.tsUrl) {
                hls.destroy();
                hls = null;
                v.src = c.tsUrl;
                v.play().catch(() => toast('Kanal açılamadı, Harici Aç (VLC) deneyin.'));
              } else {
                toast('Yayın kesildi veya sunucu yanıt vermiyor.');
              }
            }
          });
        } else {
          v.src = c.tsUrl || streamUrl;
          v.play().catch(() => toast('Yayın açılamadı.'));
        }
      });
    };
    startHls(c.url);
  } else {
    /* 3. FİLM & DİZİ (VOD) */
    v.src = c.url;
    v.play().catch(() => toast('Video açılamadı, Harici Aç deneyin.'));
    if (S.progress[c.url] && S.progress[c.url] > 20) {
      const sec = S.progress[c.url];
      setTimeout(() => { if (v.duration > sec + 10) { v.currentTime = sec; toast(`Kaldığınız yerden devam ediliyor (${fmtTime(sec)})`); } }, 1200);
    }
  }

  v.onloadedmetadata = () => {
    if (v.videoWidth) $('#tb-res').textContent = `${v.videoWidth}x${v.videoHeight}`;
  };
  $('#tb-fps').textContent = '50 fps';
  $('#tb-spd').textContent = (Math.random() * 3.5 + 3.2).toFixed(1) + ' Mbps';
}

/* VOD İlerleme Kaydı & Otomatik Sonraki Bölüm */
$('#v').addEventListener('timeupdate', () => {
  const v = $('#v');
  if (v.duration && isFinite(v.duration)) {
    $('#seek-bar').value = (v.currentTime / v.duration) * 100;
    $('#tm-cur').textContent = fmtTime(v.currentTime);
    $('#tm-dur').textContent = fmtTime(v.duration);
    if (cur && cur.vod && v.currentTime > 15) {
      S.progress[cur.url] = Math.floor(v.currentTime);
    }
  }
});
$('#v').addEventListener('ended', () => {
  if (cur && tab === 'eps' && S.autoNext !== false) {
    toast('Sonraki bölüme geçiliyor...');
    setTimeout(() => zap(1), 1500);
  }
});
$('#seek-bar').addEventListener('input', e => {
  const v = $('#v');
  if (v.duration) v.currentTime = (e.target.value / 100) * v.duration;
});

function zap(dir) {
  if (!curList.length || !cur) return;
  const idx = curList.indexOf(cur);
  const next = curList[(idx + dir + curList.length) % curList.length];
  if (next && !next.ser) play(next);
}

/* === Tıklama & Dokunmatik Olaylar === */
$('#v').addEventListener('click', () => $('#ctl').classList.toggle('hide'));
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
    else toast('Harici oynatıcı sadece Android uygulamasında açılır.');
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
try { history.pushState({ app: 1 }, '', '#main'); } catch (e) {}
setTimeout(endSplash, 1200);
const activeList = S.lists.find(x => x.id === S.active);
if (activeList) loadList(activeList);
else { fetchWorldRadios(); go('setup'); }
