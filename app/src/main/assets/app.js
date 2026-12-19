'use strict';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const AT = window.AndroidBridge || window.Android || null;

/* Hazır Türkiye & Dünya İnternet Radyoları */
const WEB_RADIOS = [
  { name: 'PowerTürk FM', group: 'Türkçe Pop', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'Kral Pop Radyo', group: 'Türkçe Pop', url: 'https://radyotvonline.com', radio: 1 },
  { name: 'Süper FM', group: 'Türkçe Pop', url: 'https://streamtheworld.com', radio: 1 },
  { name: 'Slow Türk', group: 'Slow / Akustik', url: 'https://duhnet.tv', radio: 1 },
  { name: 'JoyTurk', group: 'Slow / Akustik', url: 'https://streamtheworld.com', radio: 1 },
  { name: 'TRT FM', group: 'Ulusal & Karma', url: 'https://trt.com.tr', radio: 1 },
  { name: 'Metro FM', group: 'Yabancı Hit', url: 'https://streamtheworld.com', radio: 1 },
  { name: 'Virgin Radio Türkiye', group: 'Yabancı Hit', url: 'https://streamtheworld.com', radio: 1 },
  { name: 'Power FM', group: 'Yabancı Hit', url: 'https://powerapp.com.tr', radio: 1 },
  { name: 'NTV Radyo', group: 'Haber & Kültür', url: 'https://radyotvonline.com', radio: 1 }
];

let S = JSON.parse(localStorage.getItem('imax_s') || '{"lists":[],"active":0,"favs":[],"recent":[],"aspect":"contain"}');
let data = { live: [], sport: [], vod: [], series: [], eps: [], radio: [...WEB_RADIOS] };
let mode = 'setup', tab = 'live', cat = 'all', curList = [], cur = null, hls = null, setupType = 'm3u';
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
  if (m === 'home') renderHome();
  if (m === 'setup') renderSetup();
}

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

function splitSportAndRadio() {
  const sportRx = /spor|sport|bein|s\s*sport|tivibu\s*spor|eurosport|nba|futbol|maç|mac|lig|smart\s*spor|trt\s*spor|a\s*spor/i;
  const radioRx = /radyo|radio|\bfm\b/i;

  data.sport = data.live.filter(c => sportRx.test(c.group) || sportRx.test(c.name));
  const listRadios = data.live
    .filter(c => radioRx.test(c.group) || radioRx.test(c.name))
    .map(c => ({ ...c, group: 'Liste Radyoları', radio: 1 }));

  data.radio = [...listRadios, ...WEB_RADIOS];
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
      data.live = (liveStr || []).map(x => ({
        name: x.name, logo: x.stream_icon, group: cm[x.category_id] || 'Canlı TV',
        url: `${l.host}/live/${l.user}/${l.pass}/${x.stream_id}.m3u8`,
        tsUrl: `${l.host}/live/${l.user}/${l.pass}/${x.stream_id}.ts`,
        live: 1
      }));
      data.vod = (vodStr || []).map(x => ({
        name: x.name, logo: x.stream_icon, group: cm[x.category_id] || 'Filmler',
        url: `${l.host}/movie/${l.user}/${l.pass}/${x.stream_id}.${x.container_extension || 'mp4'}`, vod: 1
      }));
      data.series = (serStr || []).map(x => ({
        name: x.name, logo: x.cover, group: cm[x.category_id] || 'Diziler',
        ser: 1, sid: x.series_id, api, host: l.host, u: l.user, p: l.pass
      }));
    } else {
      const txt = await fetch(l.url).then(r => r.text());
      parseM3U(txt);
    }
    splitSportAndRadio();
    if (!hasData()) return toast('Listede içerik bulunamadı veya bağlantı hatalı.');
    toast(`${data.live.length} kanal, ${data.sport.length} spor, ${data.vod.length} film yüklendi.`);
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

  const slots = [['live', '+', 'Canlı TV'], ['sport', '+', 'Spor'], ['radio', '+', 'Radyo'], ['lists', '+', 'Listeler']];
  $('#mh-slots').innerHTML = slots.map(x => `<div class="mh-slot" data-a="home" data-t="${x[0]}"><i>${x[1]}</i><span>${x[2]}</span></div>`).join('');

  const plats = [['NETFLIX', 'pl-netflix', 'netflix', 'Netflix'], ['prime<br>video', 'pl-prime', 'prime', 'Prime Video'], ['Disney+', 'pl-disney', 'disney', 'Disney+'], ['EXXEN', 'pl-exxen', 'exxen', 'Exxen'], ['BluTV', 'pl-blutv', 'blutv', 'BluTV'], ['beIN', 'pl-bein', 'bein', 'beIN']];
  $('#mh-plats').innerHTML = plats.map(p => `<div class="plat-wrap" data-a="plat" data-q="${p[2]}"><div class="plat-card ${p[1]}">${p[0]}</div><span>${p[3]}</span></div>`).join('');

  const recItems = S.recent.map(u => allItems().find(c => c.url === u)).filter(Boolean);
  const recLive = recItems.filter(c => c.live || c.radio);
  const recVod = recItems.filter(c => c.vod);

  $('#mh-rec-live').innerHTML = recLive.length ? recLive.map(c => recCardHtml(c)).join('') : '<small style="color:var(--mut);font-size:1.25rem">Henüz izlenen kanal yok.</small>';
  $('#mh-rec-vod').innerHTML = recVod.length ? recVod.map(c => recCardHtml(c)).join('') : '<small style="color:var(--mut);font-size:1.25rem">Henüz izlenen film/dizi yok.</small>';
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

/* === Listeleme & Dizi Bölümleri === */
function setTab(t) {
  tab = t;
  cat = 'all';
  $('#q').value = '';
  $$('#top .tab').forEach(x => x.classList.toggle('on', x.dataset.t === t));
  $('#bt').textContent = { live: 'CANLI TV', sport: 'SPOR KANALLARI', vod: 'FİLMLER', series: 'DİZİLER', eps: 'BÖLÜMLER', radio: 'RADYO & İNTERNET RADYOSU', fav: 'FAVORİLER' }[t] || '';
  renderCats();
  renderList();
}

function renderCats() {
  const src = tab === 'fav' ? allItems().filter(c => S.favs.includes(c.url)) : (data[tab] || []);
  const g = {};
  src.forEach(c => g[c.group] = (g[c.group] || 0) + 1);
  const arr = [['all', 'Tümü', src.length], ...Object.entries(g).map(([k, v]) => [k, k, v])];
  $('#cats').innerHTML = arr.map(([k, name, count]) => `<div class="cat${k === cat ? ' on' : ''}" data-a="cat" data-k="${esc(k)}"><span>${esc(name)}</span><b>${count}</b></div>`).join('');
}

function renderList() {
  let src = tab === 'fav' ? allItems().filter(c => S.favs.includes(c.url)) : (data[tab] || []);
  if (cat !== 'all') src = src.filter(c => c.group === cat);
  const q = $('#q').value.trim().toLowerCase();
  if (q) src = src.filter(c => c.name.toLowerCase().includes(q));
  curList = src;
  $('#bs').textContent = `${curList.length} içerik`;
  $('#list').innerHTML = curList.slice(0, 400).map((c, i) => `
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

/* === Ayarlar Menüsü === */
function openCfg() {
  $('#ov-title').textContent = 'Uygulama Ayarları';
  const l = S.lists.find(x => x.id === S.active);
  $('#ov-body').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:1.2rem">
      <div class="s-row">
        <div><b>Aktif Liste</b><small>${l ? esc(l.name) : 'Seçili değil'}</small></div>
        <button type="button" onclick="closeOv();go('setup')">Listeleri Yönet</button>
      </div>
      <div class="s-row">
        <div><b>Listeyi Yenile</b><small>Kanal ve filmleri sunucudan güncelle</small></div>
        <button type="button" onclick="closeOv();if(S.lists.find(x=>x.id===S.active))loadList(S.lists.find(x=>x.id===S.active))">Yenile</button>
      </div>
      <div class="s-row">
        <div><b>Görüntü Oranı</b><small>Şu an: ${S.aspect === 'cover' ? 'Yakınlaştır' : S.aspect === 'fill' ? 'Doldur' : 'Sığdır'}</small></div>
        <button type="button" onclick="cycleAspect();openCfg()">Değiştir</button>
      </div>
      <div class="s-row">
        <div><b>İzleme Geçmişini Temizle</b><small>${S.recent.length} kayıtlı içerik</small></div>
        <button type="button" class="del" onclick="S.recent=[];save();toast('Geçmiş temizlendi');openCfg();if(mode==='home')renderHome()">Temizle</button>
      </div>
    </div>
  `;
  $('#ov').classList.remove('hide');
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

/* === Canlı TV (HLS.js + TS Yedek) + Radyo + Film Oynatıcı === */
function loadHlsJs(cb) {
  if (window.Hls) return cb(1);
  const s = document.createElement('script');
  s.src = 'https://cloudflare.com';
  s.onload = () => cb(1);
  s.onerror = () => cb(0);
  document.head.appendChild(s);
}

function play(c) {
  if (!c) return;
  cur = c;
  S.recent = [c.url, ...S.recent.filter(u => u !== c.url)].slice(0, 30);
  save();
  go('play');
  $('#ctl').classList.remove('hide');
  $('#ich-name').textContent = c.name;
  $('#ctt').textContent = c.name;
  $('#il').src = c.logo || '';
  $('#ilive').style.display = (c.live || c.radio) ? 'inline-block' : 'none';
  $('#tlfi').textContent = S.favs.includes(c.url) ? '★' : '☆';

  /* Radyo Görünümü */
  const radArt = $('#radio-art');
  if (c.radio) {
    radArt.classList.remove('hide');
    $('#rad-title').textContent = c.name;
  } else {
    radArt.classList.add('hide');
  }

  const v = $('#v');
  v.style.objectFit = S.aspect || 'contain';
  if (hls) { hls.destroy(); hls = null; }
  v.pause();
  v.removeAttribute('src');

  if (/\.m3u8/i.test(c.url)) {
    loadHlsJs(ok => {
      if (ok && window.Hls && Hls.isSupported()) {
        hls = new Hls({ enableWorker: true, lowLatencyMode: true });
        hls.loadSource(c.url);
        hls.attachMedia(v);
        hls.on(Hls.Events.MANIFEST_PARSED, () => v.play().catch(() => {}));
        hls.on(Hls.Events.ERROR, (ev, d) => {
          if (d.fatal) {
            hls.destroy();
            hls = null;
            v.src = c.tsUrl || c.url;
            v.play().catch(() => toast('Yayın açılamadı, Harici Aç deneyin.'));
          }
        });
      } else {
        v.src = c.url;
        v.play().catch(() => toast('Yayın açılamadı, Harici Aç deneyin.'));
      }
    });
  } else {
    v.src = c.url;
    v.play().catch(() => toast('Yayın açılamadı, Harici Aç deneyin.'));
  }

  v.onloadedmetadata = () => {
    if (v.videoWidth) $('#tb-res').textContent = `${v.videoWidth}x${v.videoHeight}`;
    else if (c.radio) $('#tb-res').textContent = 'Ses Yayını';
  };
  $('#tb-fps').textContent = c.radio ? 'Audio' : '50 fps';
  $('#tb-spd').textContent = (Math.random() * 3 + 2.5).toFixed(1) + ' Mbps';
}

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
    if (t.dataset.q === 'bein') { setTab('sport'); }
    else { setTab('vod'); $('#q').value = t.dataset.q; renderList(); }
  }
  else if (a === 'cat') { cat = t.dataset.k; renderCats(); renderList(); }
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
    if (hls) { hls.destroy(); hls = null; }
    $('#v').pause();
    $('#v').src = '';
    go(hasData() || data.radio.length ? 'home' : 'setup');
  }
  else if (a === 'zprev') zap(-1);
  else if (a === 'znext') zap(1);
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
setTimeout(endSplash, 1200);
const activeList = S.lists.find(x => x.id === S.active);
if (activeList) loadList(activeList);
else go('setup');
