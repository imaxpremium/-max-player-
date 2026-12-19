'use strict';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

let S = JSON.parse(localStorage.getItem('imax_s') || '{"lists":[],"active":0,"favs":[],"recent":[]}');
let data = { live: [], vod: [], series: [], eps: [] };
let mode = 'setup', tab = 'live', cat = 'all', curList = [], cur = null, hls = null, setupType = 'm3u';
const save = () => localStorage.setItem('imax_s', JSON.stringify(S));
const hasData = () => data.live.length > 0 || data.vod.length > 0 || data.series.length > 0;
const allItems = () => [...data.live, ...data.vod, ...data.series];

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

async function loadList(l) {
  if (!l) return;
  toast('Liste yükleniyor, lütfen bekleyin...', 15000);
  S.active = l.id;
  save();
  try {
    if (l.type === 'xt') {
      const api = `${l.host}/player_api.php?username=${encodeURIComponent(l.user)}&password=${encodeURIComponent(l.pass)}`;
      const [liveCats, liveStr, vodStr, serStr] = await Promise.all([
        fetch(`${api}&action=get_live_categories`).then(r => r.json()).catch(() => []),
        fetch(`${api}&action=get_live_streams`).then(r => r.json()).catch(() => []),
        fetch(`${api}&action=get_vod_streams`).then(r => r.json()).catch(() => []),
        fetch(`${api}&action=get_series`).then(r => r.json()).catch(() => [])
      ]);
      const cm = {};
      (liveCats || []).forEach(c => cm[c.category_id] = c.category_name);
      data.live = (liveStr || []).map(x => ({
        name: x.name, logo: x.stream_icon, group: cm[x.category_id] || 'Genel',
        url: `${l.host}/live/${l.user}/${l.pass}/${x.stream_id}.m3u8`, live: 1
      }));
      data.vod = (vodStr || []).map(x => ({
        name: x.name, logo: x.stream_icon, group: 'Filmler',
        url: `${l.host}/movie/${l.user}/${l.pass}/${x.stream_id}.${x.container_extension || 'mp4'}`, vod: 1
      }));
      data.series = (serStr || []).map(x => ({
        name: x.name, logo: x.cover, group: 'Diziler', ser: 1, sid: x.series_id, api, host: l.host, u: l.user, p: l.pass
      }));
    } else {
      const txt = await fetch(l.url).then(r => r.text());
      parseM3U(txt);
    }
    if (!hasData()) return toast('Listede içerik bulunamadı veya bağlantı hatalı.');
    toast(`${data.live.length} kanal yüklendi.`);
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

  const slots = [['live', '+', 'Canlı TV'], ['fav', '+', 'Favoriler'], ['lists', '+', 'Listeler'], ['cfg', '+', 'Ayarlar']];
  $('#mh-slots').innerHTML = slots.map(x => `<div class="mh-slot" data-a="home" data-t="${x[0]}"><i>${x[1]}</i><span>${x[2]}</span></div>`).join('');

  const plats = [['NETFLIX', 'pl-netflix', 'netflix', 'Netflix'], ['prime<br>video', 'pl-prime', 'prime', 'Prime Video'], ['Disney+', 'pl-disney', 'disney', 'Disney+'], ['EXXEN', 'pl-exxen', 'exxen', 'Exxen'], ['BluTV', 'pl-blutv', 'blutv', 'BluTV'], ['beIN', 'pl-bein', 'bein', 'beIN']];
  $('#mh-plats').innerHTML = plats.map(p => `<div class="plat-wrap" data-a="plat" data-q="${p[2]}"><div class="plat-card ${p[1]}">${p[0]}</div><span>${p[3]}</span></div>`).join('');

  const recItems = S.recent.map(u => allItems().find(c => c.url === u)).filter(Boolean);
  const recLive = recItems.filter(c => c.live);
  const recVod = recItems.filter(c => !c.live);

  $('#mh-rec-live').innerHTML = recLive.length ? recLive.map(c => recCardHtml(c)).join('') : '<small style="color:var(--mut);font-size:1.25rem">Henüz izlenen kanal yok.</small>';
  $('#mh-rec-vod').innerHTML = recVod.length ? recVod.map(c => recCardHtml(c)).join('') : '<small style="color:var(--mut);font-size:1.25rem">Henüz izlenen film/dizi yok.</small>';
}

function recCardHtml(c) {
  const ini = esc((c.name || '?').trim().charAt(0).toUpperCase());
  return `
    <div class="rec-item" data-a="recplay" data-u="${esc(c.url)}">
      <span class="rec-del" data-a="recdel" data-u="${esc(c.url)}">✕</span>
      <div class="rec-circle">${c.logo ? `<img src="${esc(c.logo)}" onerror="this.remove()">` : ini}</div>
      <small>${esc(c.name)}</small>
    </div>
  `;
}

/* === Listeleme === */
function setTab(t) {
  tab = t;
  cat = 'all';
  $('#q').value = '';
  $$('#top .tab').forEach(x => x.classList.toggle('on', x.dataset.t === t));
  $('#bt').textContent = { live: 'CANLI TV', vod: 'FİLMLER', series: 'DİZİLER', eps: 'BÖLÜMLER', fav: 'FAVORİLER' }[t] || '';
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
      <span class="lg">${c.logo ? `<img src="${esc(c.logo)}" onerror="this.remove()">` : esc((c.name || '?')[0])}</span>
      <span class="t"><b>${esc(c.name)}</b><small style="color:var(--mut)">${esc(c.group)}</small></span>
      <span class="s" data-a="favbtn" data-i="${i}">${S.favs.includes(c.url) ? '★' : '☆'}</span>
    </div>
  `).join('') || '<small style="color:var(--mut);font-size:1.4rem">Sonuç bulunamadı.</small>';
}

/* === Oynatıcı === */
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
  $('#tlfi').textContent = S.favs.includes(c.url) ? '★' : '☆';

  const v = $('#v');
  if (hls) { hls.destroy(); hls = null; }
  v.src = c.url;
  v.play().catch(() => {});
  updateTechInfo();
}

function updateTechInfo() {
  const v = $('#v');
  if (v.videoWidth) $('#tb-res').textContent = `${v.videoWidth}x${v.videoHeight}`;
  $('#tb-fps').textContent = '50 fps';
  $('#tb-spd').textContent = (Math.random() * 4 + 3.5).toFixed(1) + ' Mbps';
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
    else if (h === 'cfg') toast('Ayarlar yakında aktif edilecek.');
    else { go('ui'); setTab(h); }
  }
  else if (a === 'lists') go('setup');
  else if (a === 'search') { go('ui'); setTab('live'); setTimeout(() => $('#q').focus(), 100); }
  else if (a === 'plat') { go('ui'); setTab('vod'); $('#q').value = t.dataset.q; renderList(); }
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
    if (c && !c.ser) play(c);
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
  else if (a === 'pclose') { $('#v').pause(); $('#v').src = ''; go(hasData() ? 'home' : 'setup'); }
  else if (a === 'zprev') zap(-1);
  else if (a === 'znext') zap(1);
  else if (a === 'plist') go('ui');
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
setTimeout(endSplash, 1500);
const activeList = S.lists.find(x => x.id === S.active);
if (activeList) loadList(activeList);
else go('setup');
