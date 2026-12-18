'use strict';
setTimeout(()=>{const sp=document.getElementById('splash');if(sp)sp.remove()},4500);
/* IMAX Player — ana mantık */
const $=s=>document.querySelector(s),$$=s=>Array.prototype.slice.call(document.querySelectorAll(s));
const AT=window.AndroidTV,VER='2.3.0';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ================= Ayarlar ================= */
const DEF={theme:'aurora',accent:'cyan',fs:100,numbers:1,uimode:'auto',player:'internal',engine:'auto',qm:'max',aspect:'fit',buf:20,
 epgOn:1,epgUrl:'',epgShift:0,epgHrs:6,resume:0,confirmExit:1};
let S;try{S=JSON.parse(localStorage.imax||localStorage.iptv)}catch(e){}
S=S||{};S.lists=S.lists||[];S.favs=S.favs||[];S.recent=S.recent||[];S.cfg=Object.assign({},DEF,S.cfg||{});
const C=S.cfg;
const save=()=>{try{localStorage.imax=JSON.stringify(S)}catch(e){}};

const ACC={cyan:['Turkuaz (varsayılan)','#4de3ec'],gold:['Altın','#ffb43a'],pink:['Pembe','#ff5f9e'],green:['Yeşil','#3ee58f'],purple:['Mor','#a66bff'],red:['Kırmızı','#ff5a5a']};
const THEMES={aurora:'Aurora (koyu)',imax:'IMAX mavi',amoled:'AMOLED siyah',ocean:'Okyanus',sunset:'Gün batımı',forest:'Orman',light:'Açık'};
const PL={internal:'Dahili oynatıcı',vlc:'VLC',mx:'MX Player',sys:'Başka uygulama (seçici)'};
const ENG={auto:'Otomatik',hls:'hls.js',native:'Yerel (HTML5)'};
const ASP={fit:'Ekrana sığdır',fill:'Doldur (esnet)',zoom:'Yakınlaştır (kırp)'};
const onoff=v=>v?'Açık':'Kapalı';
const plName=k=>PL[k]+((k==='vlc'||k==='mx')&&AT&&AT.hasApp&&!AT.hasApp(k)?' (yüklü değil)':'');

const RW={
 uimode:['Arayüz modu',['auto','mob','tv'],k=>k==='auto'?'Otomatik':k==='mob'?'Mobil (Dikey)':'TV (Yatay)'],
 theme:['Tema',Object.keys(THEMES),k=>THEMES[k]],
 accent:['Neon arayüz rengi',Object.keys(ACC),k=>ACC[k][0]],
 fs:['Yazı / arayüz boyutu',[80,90,100,115,130],v=>'%'+v],
 numbers:['Kanal numaraları',[1,0],onoff],
 player:['Oynatıcı',['internal','vlc','mx','sys'],plName],
 engine:['Dahili motor',['auto','hls','native'],k=>ENG[k]],
 qm:['Varsayılan kalite',['max','auto'],k=>k==='max'?'En yüksek':'Otomatik'],
 aspect:['Görüntü oranı',['fit','fill','zoom'],k=>ASP[k]],
 buf:['Tampon (saniye)',[10,20,40,60],v=>v+' sn'],
 epgOn:['EPG',[1,0],onoff],
 epgUrl:['EPG adresi (XMLTV)','text','Otomatik (Xtream / M3U başlığı)'],
 epgShift:['Saat farkı',[-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6],v=>(v>0?'+':'')+v+' saat'],
 epgHrs:['Otomatik yenileme',[1,3,6,12,24],v=>v+' saatte bir'],
 resume:['Açılışta son kanalı oynat',[0,1],onoff],
 confirmExit:['Çıkışta sor',[1,0],onoff]};
const ACT={'@epgnow':'Rehberi şimdi güncelle','@qr':'Telefondan liste ekle (QR kod)','@reload':'Aktif listeyi yenile','@lists':'Listeleri yönet','@reset':'Ayarları sıfırla','@about':'IMAX Player hakkında'};
const SECS=[
 {t:'Görünüm',i:'◐',r:['uimode','theme','accent','fs','numbers']},
 {t:'Oynatıcı',i:'▶',r:['player','engine','qm','aspect','buf']},
 {t:'Program rehberi',i:'▤',r:['epgOn','epgUrl','epgShift','epgHrs','@epgnow']},
 {t:'Listeler',i:'☰',r:['@qr','@reload','@lists']},
 {t:'Genel',i:'⚙',r:['resume','confirmExit','@reset','@about']}];

/* ================= Durum ================= */
let playCtx=null,qs='user',lastStall=0,streamOn=false,lg=0,nerr=0,exp='',data={live:[],vod:[],series:[],eps:[],tvg:[]},
 tab='live',cat='all',cur=null,curList=[],mode='setup',stype='m3u',hls=null,nb='',tt,it,boot=true,splashOn=true,qrT=0,cfgSec=0,HERO={c:null};
let EP={m:new Map(),nm:new Map(),n:0,t:0,busy:0,msg:''};
let netSpeedMbps=0;
const CT=['live','vod','series','eps'];
const all=()=>data.live.concat(data.vod,data.series);
const hasData=()=>data.live.length||data.vod.length||data.series.length;
const v=$('#v');

function toast(m,ms){const t=$('#toast');clearTimeout(tt);if(!m){t.classList.add('hide');return}t.textContent=m;t.classList.remove('hide');tt=setTimeout(()=>t.classList.add('hide'),ms||3500)}

/* ---- ölçek (TV / kutu / telefon) ---- */
function fit(){const w=innerWidth,h=innerHeight,tv=(AT&&AT.isTV&&AT.isTV())||(w>=1700&&!('ontouchstart' in window));
 let b=tv?w/120:Math.min(w/26,h/24,17);b=Math.max(7,Math.min(b,26))*C.fs/100;
 document.documentElement.style.fontSize=b+'px';
 const isMob=C.uimode==='mob'||(C.uimode==='auto'&&!tv&&h>w);
 document.body.classList.toggle('mob',isMob);
 document.body.classList.toggle('nr',w/b<45);document.body.classList.toggle('tv',!!tv)}
function applyCfg(){if(!THEMES[C.theme])C.theme='aurora';const r=document.documentElement,h=(ACC[C.accent]||ACC.cyan)[1],rgb=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
 r.setAttribute('data-theme',C.theme);r.style.setProperty('--ac',h);r.style.setProperty('--acs','rgba('+rgb+',.16)');
 fit();v.style.objectFit={fit:'contain',fill:'fill',zoom:'cover'}[C.aspect]||'contain';document.body.classList.toggle('nonum',!C.numbers)}
window.addEventListener('resize',fit);

function setNav(t){$$('#top .tab').forEach(e=>e.classList.toggle('on',e.dataset.t===t))}
function go(m){lg=Date.now();mode=m;
 $('#setup').classList.toggle('hide',m!=='setup');$('#home').classList.toggle('hide',m!=='home');$('#main').classList.toggle('hide',m!=='ui');
 $('#top').classList.toggle('hide',!(m==='setup'||m==='ui'||(m==='home'&&document.body.classList.contains('mob'))));
 if(m==='home'){setNav('home');renderHome()}else if(m==='setup')setNav('');
 if(m!=='play')setTimeout(()=>{const e=document.querySelector(m==='ui'?'#top .tab.on':m==='home'?'#hub-grid .f':'#setup .f');e&&e.focus()},30)}

function endSplash(){if(!splashOn)return;splashOn=false;const s=$('#splash');if(s){s.style.opacity=0;setTimeout(()=>s.remove(),750)}}

/* ================= Listeler ================= */
function renderSetup(){const s=$('#sl');s.innerHTML=S.lists.length?S.lists.map((l,i)=>`<div class="row"><div><b>${esc(l.name)}</b><small>${l.type==='xt'?'Xtream · '+esc(l.host):'M3U · '+esc(l.url)}</small></div><span><span class="btn f" tabindex="0" data-a="open" data-i="${i}">Aç</span><span class="btn f" tabindex="0" data-a="del" data-i="${i}">Sil</span></span></div>`).join(''):'<div class="empty">Henüz liste yok.</div>'}
function addList(){const v=id=>$(id).value.trim();const l={id:Date.now(),type:stype,name:v('#fn')||'Listem'};
 if(stype==='m3u'){l.url=v('#fu');if(!l.url)return toast('M3U adresini girin.')}
 else{l.host=v('#fh');l.user=v('#fx');l.pass=$('#fp').value;if(!l.host||!l.user||!l.pass)return toast('Sunucu, kullanıcı adı ve şifre gerekli.')}
 S.lists.push(l);save();renderSetup();toast('Liste kaydedildi.');loadList(l)}

function parseM3U(t){const out=[],L=t.split(/\r?\n/);let m=null;data.tvg=[];
 for(const raw of L){const x=raw.trim();if(!x)continue;
  if(x.startsWith('#EXTM3U')){const h=/(?:url-tvg|x-tvg-url)="([^"]*)"/i.exec(x);if(h)data.tvg=h[1].split(',').map(s=>s.trim()).filter(Boolean)}
  else if(x.startsWith('#EXTINF')){m={};x.replace(/([\w-]+)="([^"]*)"/g,(a,k,v)=>(m[k.toLowerCase()]=v));m.name=m['tvg-name']||x.slice(x.lastIndexOf(',')+1).trim()}
  else if(x[0]!=='#'&&m){out.push({name:m.name||'Kanal',logo:m['tvg-logo'],group:m['group-title']||'Diğer',url:x,live:!/\.(mp4|mkv|avi)(\?|$)/i.test(x),eid:m['tvg-id']||''});m=null}}
 return out}

async function loadList(l){S.active=l.id;save();toast('Liste yükleniyor…',90000);$('#spin').classList.remove('hide');
 EP={m:new Map(),nm:new Map(),n:0,t:0,busy:0,msg:''};
 try{
  if(l.type==='m3u'){const r=await fetch(l.url);if(!r.ok)throw Error('HTTP '+r.status);data.live=parseM3U(await r.text());data.vod=[];data.series=[];exp=''}
  else{data.tvg=[];const b=l.host.replace(/\/+$/,''),q=`${b}/player_api.php?username=${encodeURIComponent(l.user)}&password=${encodeURIComponent(l.pass)}`;
   const J=a=>fetch(q+'&action='+a).then(r=>r.json()).then(j=>Array.isArray(j)?j:[]).catch(()=>[]);
   const [lc,ls,vc,vs,sc,ss]=await Promise.all([J('get_live_categories'),J('get_live_streams'),J('get_vod_categories'),J('get_vod_streams'),J('get_series_categories'),J('get_series')]);
   const cm=a=>Object.fromEntries(a.map(c=>[c.category_id,c.category_name]));const lm=cm(lc),vm=cm(vc),sm=cm(sc);
   data.live=ls.map(s=>({name:s.name,logo:s.stream_icon,group:lm[s.category_id]||'Diğer',url:`${b}/live/${l.user}/${l.pass}/${s.stream_id}.m3u8`,sid:s.stream_id,xt:q,live:1,eid:s.epg_channel_id||''}));
   data.vod=vs.map(s=>({name:s.name,logo:s.stream_icon,group:vm[s.category_id]||'Diğer',url:`${b}/movie/${l.user}/${l.pass}/${s.stream_id}.${s.container_extension||'mp4'}`,vod:1}));exp='';
   data.series=ss.map(s=>({name:s.name,logo:s.cover,group:sm[s.category_id]||'Diğer',url:'series:'+s.series_id,ser:1,sid2:s.series_id,api:q,b:b,u:l.user,p:l.pass}));
   fetch(q).then(r=>r.json()).then(j=>{const e=j&&j.user_info&&j.user_info.exp_date;exp=e&&+e?new Date(e*1000).toLocaleDateString('tr'):''}).catch(()=>{})}
  if(!hasData())throw Error('Liste boş veya okunamadı');
 }catch(e){$('#spin').classList.add('hide');const m='Yüklenemedi: '+e.message;toast(m,7000);if(mode!=='setup'){go('setup');renderSetup()}$('#st').textContent=m;boot=false;return}
 $('#spin').classList.add('hide');toast(data.live.length+' kanal yüklendi.',3500);$('#st').textContent='';go('home');loadEpg();
 if(boot&&C.resume&&S.recent[0]){const c=all().find(x=>x.url===S.recent[0]);if(c&&!c.ser)setTimeout(()=>play(c),400)}boot=false}

/* ================= EPG ================= */
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9ğüşıöç]+/g,'');
const b64=t=>{try{return decodeURIComponent(escape(atob(t)))}catch(e){return t}};
const hm=s=>new Date(s*1000).toLocaleTimeString('tr',{hour:'2-digit',minute:'2-digit'});
function xdec(s){return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(a,n)=>String.fromCharCode(+n)).replace(/&amp;/g,'&')}
function xt(s){const m=/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?\s*([+-]\d{4})?/.exec(s||'');if(!m)return 0;
 let t=Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0));
 if(m[7]){const sg=m[7][0]==='-'?-1:1;t-=sg*(parseInt(m[7].slice(1,3),10)*60+parseInt(m[7].slice(3,5),10))*60000}
 return t/1000+C.epgShift*3600}
async function fetchText(u){const r=await fetch(u);if(!r.ok)throw Error('HTTP '+r.status);
 if(/\.gz(\?|$)/i.test(u)){if(!window.DecompressionStream)throw Error('.gz desteklenmiyor');
  return await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text()}
 return await r.text()}
async function parseX(txt){const now=Date.now()/1000,lo=now-4*3600,hi=now+36*3600,m=new Map(),nm=new Map();let n=0,k=0,r;
 const rc=/<channel\s+id="([^"]*)"[^>]*>([\s\S]*?)<\/channel>/g;
 while((r=rc.exec(txt))){const id=xdec(r[1]),d=/<display-name[^>]*>([\s\S]*?)<\/display-name>/g;let q;while((q=d.exec(r[2]))){const key=norm(xdec(q[1]));if(key&&!nm.has(key))nm.set(key,id)}}
 const rp=/<programme\s+([^>]*?)>([\s\S]*?)<\/programme>/g;
 while((r=rp.exec(txt))){if(++k%3000===0)await new Promise(f=>setTimeout(f,0));
  const a=r[1],s=/start="([^"]*)"/.exec(a),e=/stop="([^"]*)"/.exec(a),c=/channel="([^"]*)"/.exec(a);if(!s||!e||!c)continue;
  const st=xt(s[1]),en=xt(e[1]);if(en<lo||st>hi)continue;
  const t=/<title[^>]*>([\s\S]*?)<\/title>/.exec(r[2]),d=/<desc[^>]*>([\s\S]*?)<\/desc>/.exec(r[2]),id=xdec(c[1]);
  let arr=m.get(id);if(!arr){arr=[];m.set(id,arr)}arr.push({s:st,e:en,t:t?xdec(t[1]).trim():'',d:d?xdec(d[1]).trim().slice(0,400):''});n++}
 m.forEach(a=>a.sort((x,y)=>x.s-y.s));EP.m=m;EP.nm=nm;EP.n=n;EP.t=Date.now()}
async function loadEpg(force){if(!C.epgOn||EP.busy)return;const l=S.lists.find(x=>x.id===S.active);if(!l)return;
 let urls=[];
 if(C.epgUrl)urls=[C.epgUrl];
 else if(l.type==='xt')urls=[l.host.replace(/\/+$/,'')+'/xmltv.php?username='+encodeURIComponent(l.user)+'&password='+encodeURIComponent(l.pass)];
 else urls=data.tvg.slice(0,3);
 if(!urls.length){EP.msg='EPG adresi yok.';updEpgInfo();return}
 if(!force&&EP.n&&Date.now()-EP.t<C.epgHrs*3600e3)return;
 if(!force&&EP.ft&&Date.now()-EP.ft<600000)return;
 EP.busy=1;EP.msg='Rehber indiriliyor…';updEpgInfo();let err='';
 for(const u of urls){try{await parseX(await fetchText(u));err='';break}catch(e){err=e.message||'hata'}}
 EP.busy=0;EP.ft=err?Date.now():0;EP.msg=err?'Rehber alınamadı: '+err:(EP.n?EP.n+' program yüklendi':'Program bulunamadı');
 data.live.forEach(c=>c._et=0);paintEpg();updEpgInfo()}
function updEpgInfo(){const e=$('#xepgnow');if(e)e.textContent=EP.msg||(EP.n?EP.n+' program':'Henüz yüklenmedi')}
function eid(c){if(c._et===EP.t&&EP.t)return c._e;let id=null;
 if(c.eid&&EP.m.has(c.eid))id=c.eid;else{const x=EP.nm.get(norm(c.name));if(x&&EP.m.has(x))id=x}
 c._e=id;c._et=EP.t;return id}
function nn(c){const id=eid(c);if(!id)return null;const a=EP.m.get(id),n=Date.now()/1000;let i=-1;
 for(let j=0;j<a.length;j++){if(a[j].s<=n&&a[j].e>n){i=j;break}if(a[j].s>n)break}
 if(i<0){const nx=a.find(p=>p.s>n);return nx?{now:null,next:nx}:null}
 return{now:a[i],next:a[i+1]||null}}
function progs(c,n){const id=eid(c),t=Date.now()/1000;
 if(id)return Promise.resolve(EP.m.get(id).filter(p=>p.e>t).slice(0,n));
 if(c.sid&&c.xt)return fetch(c.xt+'&action=get_short_epg&stream_id='+c.sid+'&limit='+n).then(r=>r.json())
  .then(j=>(j.epg_listings||[]).map(x=>({s:+x.start_timestamp,e:+x.stop_timestamp,t:b64(x.title),d:b64(x.description||'')}))).catch(()=>[]);
 return Promise.resolve([])}
function paintEpg(){$$('#list .ch').forEach(e=>{const c=curList[+e.dataset.i],np=e.querySelector('.np'),pb=e.querySelector('.pb');if(!c||!np)return;
 const x=nn(c);if(!x){np.textContent='';pb.classList.remove('on');return}
 if(x.now){np.textContent=hm(x.now.s)+'  '+x.now.t+(x.next?'  ›  '+x.next.t:'');pb.classList.add('on');pb.firstChild.style.width=Math.max(0,Math.min(100,(Date.now()/1000-x.now.s)/(x.now.e-x.now.s)*100))+'%'}
 else{np.textContent='Sonra '+hm(x.next.s)+'  '+x.next.t;pb.classList.remove('on')}})}
setInterval(()=>{loadEpg();if(mode==='ui')paintEpg()},60000);

/* ================= Ana Sayfa (TV + Mobil) ================= */
const CARDS=[['resume','↺','Devam et'],['fav','★','Favoriler'],['rec','↺','Son izlenen'],['qr','▦','Telefondan ekle'],['lists','☰','Listeler'],['cfg','⚙','Ayarlar'],['quit','✕','Çıkış']];
function getGreeting(){const h=new Date().getHours();return h<6?'İyi geceler':h<12?'Günaydın':h<18?'İyi günler':'İyi akşamlar'}
function getTrDate(){return new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'long'})}

function renderHome(){clk();const l=S.lists.find(x=>x.id===S.active);
 $('#av').textContent=(l&&l.name?l.name.trim().charAt(0):'I').toUpperCase();
 $('#hgreet').textContent=getGreeting();
 $('#hdate').textContent=getTrDate();
 $('#hl').textContent=(l?l.name+' · '+data.live.length+' kanal':'Liste seçilmedi');
 $('#hexp').textContent=exp?'Üyelik bitişi: '+exp:'';

 const lastCh=(cur&&cur.live?cur:data.live[0]);
 const lastProg=lastCh&&nn(lastCh)&&nn(lastCh).now?nn(lastCh).now.t:(lastCh?lastCh.name:'Yayın seçilmedi');
 const vodPosters=data.vod.filter(x=>x.logo).slice(0,3);
 const serPosters=data.series.filter(x=>x.logo).slice(0,3);
 const recPosters=data.vod.concat(data.series).filter(x=>x.logo).slice(-3).reverse();
 const mkCollage=arr=>arr.length?arr.map(x=>`<img src="${esc(x.logo)}" onerror="this.style.display='none'">`).join(''):'<div class="hub-empty-art">🎬</div>';

 $('#hub-grid').innerHTML=`
  <div class="hub-card f" tabindex="0" data-a="home" data-t="live">
   <div class="hub-art live-art">
    ${lastCh&&lastCh.logo?`<img src="${esc(lastCh.logo)}" class="hub-live-logo">`:'<span style="font-size:3rem">📺</span>'}
    <span class="hub-live-tag">CANLI</span>
   </div>
   <div class="hub-info"><b>Canlı TV</b><small>Şu an: ${esc(lastProg)}</small></div>
  </div>
  <div class="hub-card f" tabindex="0" data-a="home" data-t="vod">
   <div class="hub-art collage">${mkCollage(vodPosters)}</div>
   <div class="hub-info"><b>Filmler</b><small>Film arşivi (${data.vod.length})</small></div>
  </div>
  <div class="hub-card f" tabindex="0" data-a="home" data-t="series">
   <div class="hub-art collage">${mkCollage(serPosters)}</div>
   <div class="hub-info"><b>Diziler</b><small>Dizi arşivi (${data.series.length})</small></div>
  </div>
  <div class="hub-card f" tabindex="0" data-a="home" data-t="rec">
   <div class="hub-art collage">${mkCollage(recPosters)}</div>
   <div class="hub-info"><b>Güncel</b><small>Son eklenenler</small></div>
  </div>`;

 const bgItem=vodPosters[0]||serPosters[0];
 $('#himg').style.backgroundImage=bgItem&&bgItem.logo?'url("'+bgItem.logo.replace(/"/g,'%22')+'")':'none';
 const hasRec=!!(S.recent[0]&&all().find(x=>x.url===S.recent[0]&&!x.ser));
 $('#cards').innerHTML=CARDS.filter(x=>x[0]!=='resume'||hasRec).map((x,i)=>`<div class="card f" tabindex="0" data-a="home" data-t="${x[0]}"><div class="ci g${i%6}">${x[1]}</div><span>${x[2]}</span></div>`).join('');

 /* Mobil Ana Sayfa Doldurma */
 $('#mav').textContent=(l&&l.name?l.name.trim().charAt(0):'I').toUpperCase();
 $('#muname').textContent=l?l.name:'IMAX';
 const slots=[['live','◉','Canlı TV'],['fav','★','Favoriler'],['qr','▦','QR Ekle'],['lists','⇄','Liste Seç']];
 $('#mh-slots').innerHTML=slots.map(x=>`<div class="mh-slot" data-a="home" data-t="${x[0]}"><i>${x[1]}</i><span>${x[2]}</span></div>`).join('');
 const plats=[['NETFLIX','pl-netflix','netflix'],['prime video','pl-prime','prime'],['Disney+','pl-disney','disney'],['EXXEN','pl-exxen','exxen'],['bluTV','pl-blutv','blutv'],['beIN','pl-bein','bein']];
 $('#mh-plats').innerHTML=plats.map(p=>`<div class="plat-card ${p[1]}" data-a="plat" data-q="${p[2]}">${p[0]}</div>`).join('');
 const recItems=S.recent.map(u=>all().find(c=>c.url===u)).filter(Boolean);
 const recLive=recItems.filter(x=>x.live).slice(0,10);
 const recVod=recItems.filter(x=>!x.live).slice(0,10);
 const mkRec=arr=>arr.length?arr.map(c=>`<div class="rec-item" data-a="recplay" data-u="${esc(c.url)}"><span class="rec-del" data-a="recdel" data-u="${esc(c.url)}">✕</span><div class="rec-circle">${c.logo?`<img src="${esc(c.logo)}" onerror="this.remove()">`:ini(c)}</div><small>${esc(c.name)}</small></div>`).join(''):'<div class="m" style="font-size:1.15rem">Henüz izlenen yok</div>';
 $('#mh-rec-live').innerHTML=mkRec(recLive);
 $('#mh-rec-vod').innerHTML=mkRec(recVod);
}
/* ================= Gezinti ================= */
function items(){let a;
 if(tab==='fav')a=all().filter(c=>S.favs.includes(c.url));
 else if(tab==='rec'){const m=all();a=S.recent.map(u=>m.find(c=>c.url===u)).filter(Boolean)}
 else a=data[tab]||[];
 if(CT.includes(tab)&&cat!=='all')a=a.filter(c=>c.group===cat);
 const q=$('#q').value.trim().toLowerCase();if(q)a=a.filter(c=>c.name.toLowerCase().includes(q));return a}
function mainMode(){const m=$('#main');m.classList.remove('m-live','m-grid','m-list');
 m.classList.add(tab==='live'?'m-live':(tab==='vod'||tab==='series'||tab==='eps')?'m-grid':'m-list');
 $('#bt').textContent={live:'CANLI TV',vod:'FİLMLER',series:'DİZİLER',eps:'BÖLÜMLER',fav:'FAVORİLER',rec:'SON İZLENEN'}[tab]||''}
function setTab(t){tab=t;cat='all';$('#q').value='';setNav(t);mainMode();renderCats();renderList()}
function renderCats(){const n=$('#cats');if(!CT.includes(tab)){n.innerHTML='';return}
 const src=data[tab],g={};src.forEach(c=>g[c.group]=(g[c.group]||0)+1);
 n.innerHTML=[['all','Tümü',src.length]].concat(Object.entries(g).map(([k,x])=>[k,k,x])).map(([k,t,c])=>`<div class="cat f${k===cat?' on':''}" tabindex="0" data-a="cat" data-k="${esc(k)}"><span>${esc(t)}</span><span>${c}</span></div>`).join('')}
const ini=c=>esc((c.name||'?').trim().charAt(0).toUpperCase());
function rowHtml(c,i){const lv=!!c.live;
 return `<div class="ch f${c===cur?' now':''}" tabindex="0" data-a="ch" data-i="${i}"><span class="n">${i+1}</span><span class="lg">${c.logo?`<img src="${esc(c.logo)}" referrerpolicy="no-referrer" onerror="this.remove()">`:''}${ini(c)}</span><span class="t"><b>${esc(c.name)}</b>${lv?'<span class="np"></span><i class="pb"><u></u></i>':''}</span>${S.favs.includes(c.url)?'<span class="s">★</span>':''}${lv?`<span class="cb2 f" tabindex="0" data-a="sched" data-i="${i}">Program</span>`:''}</div>`}
function posterHtml(c,i){return `<div class="pc f${c===cur?' now':''}" tabindex="0" data-a="ch" data-i="${i}"><div class="pi"><span class="z">${ini(c)}</span>${c.logo?`<img src="${esc(c.logo)}" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</div><div class="pt">${esc(c.name)}</div></div>`}
function renderList(fi){curList=items();const grid=$('#main').classList.contains('m-grid'),lim=Math.max(grid?300:400,(fi||0)+40),l=$('#list');
 l.innerHTML=curList.length?curList.slice(0,lim).map(grid?posterHtml:rowHtml).join(''):'<div class="empty">Burada gösterilecek bir şey yok.</div>';
 if(curList.length>lim)l.insertAdjacentHTML('beforeend','<div class="empty">Tüm sonuçlar gösterilmiyor. Aramayı daraltın.</div>');
 const u={live:'kanal',vod:'film',series:'dizi',eps:'bölüm'}[tab]||'kayıt';
 $('#bs').textContent=(CT.includes(tab)?(cat==='all'?'Tümü':cat)+' | ':'')+curList.length+' '+u;paintEpg()}
function toggleFav(c){if(!c)return;const i=S.favs.indexOf(c.url);i<0?S.favs.push(c.url):S.favs.splice(i,1);save();toast(i<0?'Favorilere eklendi ★':'Favorilerden çıkarıldı');updTiles()}
function openSeries(c){toast('Bölümler yükleniyor…',30000);
 fetch(c.api+'&action=get_series_info&series_id='+c.sid2).then(r=>r.json()).then(j=>{const ep=j.episodes||{},out=[];
  Object.keys(ep).sort((a,b)=>a-b).forEach(sn=>(ep[sn]||[]).forEach(e=>out.push({name:'S'+sn+' B'+e.episode_num+' · '+(e.title||''),logo:(e.info&&e.info.movie_image)||c.logo,group:'Sezon '+sn,url:c.b+'/series/'+c.u+'/'+c.p+'/'+e.id+'.'+(e.container_extension||'mp4'),vod:1})));
  if(!out.length)return toast('Bu dizide bölüm bulunamadı.');
  data.eps=out;tab='eps';cat='all';$('#q').value='';setNav('series');mainMode();$('#bt').textContent=c.name.toUpperCase();renderCats();renderList();toast(c.name,3000);
  setTimeout(()=>{const f=document.querySelector('.pc,.ch');f&&f.focus()},30)}).catch(()=>toast('Bölümler alınamadı.'))}

/* ================= Oynatma ================= */
function killHls(){if(hls){hls.destroy();hls=null}}
function loadHlsJs(cb){
 if(window.Hls)return cb(1);
 const s=document.createElement('script');
 s.src='https://cdnjs.cloudflare.' + 'com/ajax/libs/hls.js/1.5.13/hls.min.js';
 s.onload=()=>cb(1);
 s.onerror=()=>cb(0);
 document.head.appendChild(s);
}
let zt=0,wd=0,tok=0,stl=0;
function touchRecent(c){cur=c;S.recent=[c.url].concat(S.recent.filter(u=>u!==c.url)).slice(0,30);clearTimeout(window._sv);window._sv=setTimeout(save,1500)}
function startPlay(c){if(C.player!=='internal'&&AT&&AT.openExternal){openExt(c,C.player,true);return}play(c,0)}
function openExt(c,key,fallback){touchRecent(c);const r=AT.openExternal(c.url,c.name,key);
 if(r==='ok')toast(PL[key]+' ile açılıyor…');
 else if(r==='missing'){toast(PL[key]+' yüklü değil.'+(fallback?' Dahili oynatıcı kullanılıyor.':''),4500);if(fallback)play(c,0)}
 else toast('Harici oynatıcı açılamadı.',4000)}
function play(c,delay){touchRecent(c);streamOn=true;netSpeedMbps=0;if(mode!=='play')go('play');showInfo();$('#spin').classList.remove('hide');clearTimeout(zt);zt=setTimeout(()=>tune(c,0),delay||0)}
function tune(c,retry){if(cur!==c)return;const my=++tok;clearTimeout(wd);stl=0;
 v.onerror=()=>{if(my===tok)toast('Yayın açılamadı. Harici oynatıcı deneyin.',5000)};
 const nat=()=>{killHls();v.src=c.url;v.play().catch(()=>{})};
 const guard=()=>{wd=setTimeout(()=>{if(my!==tok||v.readyState>=3)return;if(!retry)tune(c,1);else{$('#spin').classList.add('hide');toast('Yayın başlamadı. Harici oynatıcıyı deneyebilirsiniz.',5000)}},12000)};
 if(!/\.m3u8/i.test(c.url)||C.engine==='native'){nat();guard();return}
 loadHlsJs(ok=>{if(my!==tok)return;if(!ok||!window.Hls||!Hls.isSupported()){nat();guard();return}
  if(!hls){v.removeAttribute('src');v.load();
   hls=new Hls({capLevelToPlayerSize:false,maxBufferLength:C.buf,maxMaxBufferLength:C.buf+10,maxBufferSize:40*1000*1000,backBufferLength:20,manifestLoadingMaxRetry:2,levelLoadingMaxRetry:3,fragLoadingMaxRetry:4,startFragPrefetch:true});
   hls.on(Hls.Events.MANIFEST_PARSED,(e,d)=>{qs=(C.qm==='max'&&d.levels.length>1)?'max':'user';stl=0;hls.currentLevel=qs==='max'?d.levels.length-1:-1;v.play().catch(()=>{})});
   hls.on(Hls.Events.FRAG_LOADED,(e,d)=>{
    if(d&&d.frag&&d.frag.stats){const st=d.frag.stats,bytes=st.total||st.loaded||0,dur=(st.loading.end-st.loading.start)/1000;
     if(bytes>0&&dur>0)netSpeedMbps=((bytes*8)/(dur*1000000)).toFixed(1)}});
   hls.on(Hls.Events.ERROR,(e,d)=>{
    if(d.details==='bufferStalledError'){const n=Date.now();stl=(n-lastStall>20000?0:stl)+1;lastStall=n;
     if(stl>=2){stl=0;if(qs==='max'){qs='auto';hls.currentLevel=-1;toast('Bağlantı yetersiz, kalite otomatik seçiliyor.')}
      else if(qs==='hold'&&hls.currentLevel>0){hls.currentLevel=hls.currentLevel-1;toast('Kalite bir kademe düşürüldü.')}}
     return}
    if(!d.fatal)return;
    if(d.type===Hls.ErrorTypes.NETWORK_ERROR&&++nerr<3)hls.startLoad();
    else if(d.type===Hls.ErrorTypes.MEDIA_ERROR&&++nerr<3)hls.recoverMediaError();
    else{killHls();nat()}});
   hls.attachMedia(v)}
  nerr=0;hls.loadSource(c.url);guard()})}

function stopPlay(){streamOn=false;clearTimeout(zt);clearTimeout(wd);tok++;v.pause();if(hls)hls.stopLoad();$('#spin').classList.add('hide');$('#ctl').classList.add('hide');$('#ctl').classList.remove('menu')}
function openList(){if(!cur)return;const x=playCtx;if(x){tab=x.tab;cat=x.cat;$('#q').value=x.q}
 setNav(tab==='eps'?'series':tab);mainMode();const idx=items().indexOf(cur);go('ui');renderCats();renderList(idx);
 setTimeout(()=>{const f=document.querySelector('.ch.now,.pc.now')||document.querySelector('.ch,.pc');if(f){f.focus();f.scrollIntoView({block:'center'})}},80)}
function zap(d){const list=curList.length?curList:data.live;if(!list.length)return;let i=list.indexOf(cur);i=(i+d+list.length)%list.length;const c=list[i];if(c.ser)return;play(c,200)}
function seek(d){if(!cur||!cur.vod){toast('Canlı yayında ileri/geri sarma kapalı.');return}const r=v.seekable;
 if(!r||!r.length||(!isFinite(v.duration)&&r.end(r.length-1)-r.start(0)<40)){toast('Bu canlı yayında ileri/geri sarma yok.');return}
 v.currentTime=Math.max(r.start(0),Math.min(r.end(r.length-1)-1,v.currentTime+d));flash()}
const fm=s=>{s=Math.floor(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};
function hideCtl(){clearTimeout(it);if(mode==='play')$('#ctl').classList.add('hide')}
function flash(){if(mode!=='play')return;$('#ctl').classList.remove('hide','menu');clearTimeout(it);it=setTimeout(hideCtl,5000)}
function updTiles(){$('#tlxs').textContent=C.player==='internal'?'Seçici':PL[C.player];$('#tlas').textContent=ASP[C.aspect];
 const f=!!(cur&&S.favs.includes(cur.url));$('#tlfi').textContent=f?'★':'☆';$('#tlfs').textContent=f?'Favorilerde':'Ekle'}

function showInfo(){const c=cur;if(!c)return;const list=curList.length?curList:data.live;const i=list.indexOf(c);
 $('#il').style.visibility=c.logo?'visible':'hidden';$('#il').src=c.logo||'';
 $('#ilive').style.display=c.live?'inline-block':'none';
 $('#ich-num').textContent=(i>=0&&C.numbers?(i+1):'');
 $('#ich-name').textContent=c.name;
 $('#in').textContent=c.group;
 $('#ctt').textContent=c.name;
 $('#inext').textContent='';
 $('#ib i').style.width='0';$('#tm').textContent='';updTiles();flash();
 if(c.live)setTimeout(()=>progs(c,2).then(e=>{if(cur!==c||!e.length)return;const n=Date.now()/1000,a=e[0].s<=n?e[0]:null,b=a?e[1]:e[0];
  if(a){$('#in').textContent=a.t;const rem=Math.max(1,Math.round((a.e-n)/60));$('#tm').textContent=hm(a.s)+' - '+hm(a.e)+'   '+rem+' dk kaldı';
   if(!isFinite(v.duration))$('#ib i').style.width=Math.max(0,Math.min(100,(n-a.s)/(a.e-a.s)*100))+'%'}
  if(b)$('#inext').textContent='Sırada '+hm(b.s)+' '+b.t}),400)}

function clk(){const t=new Date().toLocaleTimeString('tr',{hour:'2-digit',minute:'2-digit'});$('#tclk').textContent=t;$('#ic').textContent=t;const hc=$('#hclk');if(hc)hc.textContent=t}
setInterval(clk,5000);clk();

let lastFrames=0,lastFrameTime=Date.now(),curFps=50;
setInterval(()=>{if($('#ctl').classList.contains('hide'))return;
 const d=v.duration,f=isFinite(d)&&d>0&&cur&&cur.vod;
 if(f){$('#ib i').style.width=v.currentTime/d*100+'%';$('#tm').textContent=fm(v.currentTime)+' / '+fm(d)}
 const h=v.videoHeight;
 $('#tb-res').textContent=h?(h>=2160?'4K':h>=1080?'1080p':h>=720?'720p':h+'p'):'--';
 if(v.getVideoPlaybackQuality){const q=v.getVideoPlaybackQuality(),now=Date.now(),dt=(now-lastFrameTime)/1000;
  if(dt>=1&&q.totalVideoFrames>lastFrames){const fps=Math.round((q.totalVideoFrames-lastFrames)/dt);if(fps>10&&fps<=65)curFps=fps;lastFrames=q.totalVideoFrames;lastFrameTime=now}}
 $('#tb-fps').textContent=h?curFps+' fps':'-- fps';
 let bw=netSpeedMbps;
 if(!bw&&hls&&hls.levels&&hls.currentLevel>=0&&hls.levels[hls.currentLevel]){bw=(hls.levels[hls.currentLevel].bitrate/1000000).toFixed(1)}
 $('#tb-spd').textContent=(bw?bw:'0.0')+' Mbps';
 $('#tb-aud').textContent=(hls&&hls.audioTracks&&hls.audioTracks[hls.audioTrack]&&hls.audioTracks[hls.audioTrack].name)||'MPEG · Stereo';
},1000);

v.addEventListener('waiting',()=>$('#spin').classList.remove('hide'));
['playing','canplay'].forEach(e=>v.addEventListener(e,()=>$('#spin').classList.add('hide')));

let tx=0,ty=0;
v.addEventListener('touchstart',e=>{const t=e.touches[0];tx=t.clientX;ty=t.clientY},{passive:true});
v.addEventListener('touchend',e=>{if(mode!=='play')return;const t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;
 if(Math.abs(dy)>70&&Math.abs(dy)>Math.abs(dx)*1.8)zap(dy<0?1:-1);else if(Math.abs(dx)>80&&Math.abs(dx)>Math.abs(dy)*1.8)seek(dx>0?10:-10)},{passive:true});
v.addEventListener('click',()=>{if(mode==='pm')closeOv();else if(mode==='play')openPm()});
$('#ctl').addEventListener('click',e=>{if(e.target===$('#ctl')&&mode==='pm')closeOv()});
window.onAppPause=()=>{if(streamOn)v.pause()};
window.onAppResume=()=>{if(streamOn&&cur)tune(cur,0)};

/* ================= Paneller ================= */
const OV={exit:'#exit',opt:'#opt',epg:'#epg',cfg:'#cfg',pm:'#ctl',qr:'#qr'};
let pmode='ui',lastF=null,opts=[];
function openOv(m,id){if(OV[mode])closeOv();pmode=mode;lastF=document.activeElement;mode=m;if(m!=='pm')$('#ctl').classList.add('hide');
 $(id).classList.remove('hide');$('#bd').classList.toggle('hide',m==='exit'||m==='qr'||m==='pm'||(m==='cfg'&&!$('#cfg').classList.contains('pl')))}
function closeOv(){Object.keys(OV).forEach(k=>{if(k!=='pm')$(OV[k]).classList.add('hide')});$('#bd').classList.add('hide');$('#ctl').classList.remove('menu');
 if(qrT){clearInterval(qrT);qrT=0;if(AT&&AT.stopServer)AT.stopServer()}
 mode=pmode==='pm'?'play':pmode;if(mode==='play')flash();else $('#ctl').classList.add('hide');
 if(mode!=='play'&&lastF&&lastF.focus&&document.body.contains(lastF))lastF.focus()}
function openExit(){openOv('exit','#exit');setTimeout(()=>$('#exit .f').focus(),30)}
function openPm(){if(!cur)return;updTiles();$('#ctl').classList.add('menu');openOv('pm','#ctl');$('#ctl').classList.remove('hide');setTimeout(()=>{const f=$('#ctl .tl');f&&f.focus()},30)}
$('#bd').addEventListener('click',closeOv);

function epgRows(e,full,foc){const n=Date.now()/1000;
 return e.map(x=>{const cu=x.s<=n&&x.e>n;return `<div class="ep${foc?' f':''}${cu?' cur':''}"${foc?' tabindex="0"':''}><time>${hm(x.s)} – ${hm(x.e)}</time><div><b>${esc(x.t)}</b>${full&&x.d?`<small>${esc(x.d)}</small>`:''}${cu?`<i class="pb on"><u style="width:${Math.min(100,(n-x.s)/(x.e-x.s)*100)}%"></u></i>`:''}</div></div>`}).join('')}
function openEpg(c){c=c||cur;if(!c){toast('Önce bir kanal seçin.');return}
 openOv('epg','#epg');const p=$('#epg'),h=`<div class="dh"><b>${esc(c.name)}</b><span class="btn f" tabindex="0" data-a="close">✕</span></div>`;
 if(!c.live){p.innerHTML=h+'<div class="m">Program akışı yalnızca canlı kanallarda var.</div>';return}
 p.innerHTML=h+'<div class="m">Yükleniyor…</div>';
 progs(c,40).then(e=>{if(mode!=='epg')return;p.innerHTML=h+(e.length?epgRows(e,true,true):'<div class="m">Bu kanal için program bilgisi yok.</div>');setTimeout(()=>{const f=p.querySelector('.ep')||p.querySelector('.f');f&&f.focus()},30)})}
function renderPane(c){const p=$('#pane');if(!p||!c)return;p.dataset.k=c.url;
 const head=`<div class="pv"><span class="z">${ini(c)}</span>${c.logo?`<img src="${esc(c.logo)}" referrerpolicy="no-referrer" onerror="this.remove()">`:''}${c.live?'<span class="live">CANLI</span>':''}</div><div class="pn">${esc(c.name)}</div>`;
 p.innerHTML=head;if(!c.live)return;
 progs(c,12).then(e=>{if(p.dataset.k!==c.url)return;const n=Date.now()/1000,a=e.length&&e[0].s<=n?e[0]:null;
  p.innerHTML=head+(a?`<div class="pnow">${esc(a.t)}</div><div class="pd">${esc(a.d||'')}</div>`:'')+(e.length?'<div class="lbl" style="margin-top:1rem">PROGRAM</div>'+epgRows(e.slice(a?1:0),false,false):'<div class="m">Program bilgisi yok.</div>')})}

function openOpt(){opts=[];const add=(g,l,fn)=>opts.push({g:g,l:l,fn:fn});
 const st=[...(v.textTracks||[])].filter(t=>/subtitles|captions/.test(t.kind));
 add('Altyazı','Kapalı',()=>{st.forEach(t=>t.mode='disabled');if(hls)hls.subtitleTrack=-1});
 if(hls&&hls.subtitleTracks.length)hls.subtitleTracks.forEach((t,i)=>add('Altyazı',t.name||t.lang||'Altyazı '+(i+1),()=>{hls.subtitleDisplay=true;hls.subtitleTrack=i}));
 else st.forEach((t,i)=>add('Altyazı',t.label||t.language||'Altyazı '+(i+1),()=>{st.forEach(x=>x.mode='disabled');t.mode='showing'}));
 const at=hls?hls.audioTracks:[...(v.audioTracks||[])];
 if(at.length>1)at.forEach((t,i)=>add('Ses',t.name||t.label||t.lang||t.language||'Ses '+(i+1),()=>{if(hls)hls.audioTrack=i;else[...v.audioTracks].forEach((x,j)=>x.enabled=j===i)}));
 if(hls&&hls.levels.length>1){const n=hls.levels.length;add('Kalite','En yüksek (varsayılan)',()=>{C.qm='max';save();qs='max';hls.currentLevel=n-1});add('Kalite','Otomatik',()=>{C.qm='auto';save();qs='user';hls.currentLevel=-1});
  hls.levels.forEach((l,i)=>add('Kalite',l.height?l.height+'p':Math.round(l.bitrate/1e6)+' Mb/s',()=>{qs='user';hls.currentLevel=i}))}
 let g='',h='<div class="dh"><b>Ses · Altyazı · Kalite</b><span class="btn f" tabindex="0" data-a="close">✕</span></div>';
 opts.forEach((o,i)=>{if(o.g!==g){g=o.g;h+='<div class="g">'+g+'</div>'}h+=`<div class="row f" tabindex="0" data-a="opt" data-i="${i}"><b>${esc(o.l)}</b></div>`});
 $('#opt').innerHTML=h;openOv('opt','#opt');setTimeout(()=>{const f=$('#opt .row.f');f&&f.focus()},30)}

const cfgVal=k=>{const r=RW[k];return r[2]?r[2](C[k]):String(C[k])};
function cfgSide(){return SECS.map((s,i)=>`<div class="sbi f${i===cfgSec?' on':''}" tabindex="0" data-a="csec" data-i="${i}"><i>${s.i}</i>${s.t}</div>`).join('')}
function cfgBody(){return SECS[cfgSec].r.map(k=>{
 if(k[0]==='@')return `<div class="row f" tabindex="0" data-a="cact" data-k="${k}"><div><b>${ACT[k]}</b>${k==='@epgnow'?'<small id="xepgnow"></small>':''}</div></div>`;
 const r=RW[k];
 if(r[1]==='text')return `<label style="margin-top:.6rem">${r[0]}</label><input readonly class="f" data-k="${k}" value="${esc(C[k])}" placeholder="${esc(r[2])}">`;
 return `<div class="row f" tabindex="0" data-a="cfg" data-k="${k}"><b>${r[0]}</b><span class="val"><span class="ar" data-d="-1">◀</span><em>${esc(cfgVal(k))}</em><span class="ar" data-d="1">▶</span></span></div>`}).join('')}
function renderCfg(){$('#cfg').innerHTML=`<div class="sh"><img class="lg0" src="img/logo.png"><b>AYARLAR</b><span class="sp"></span><span class="btn f" tabindex="0" data-a="close">✕ Kapat</span></div><div class="sw"><div class="sb">${cfgSide()}</div><div class="sc">${cfgBody()}</div></div>`;updEpgInfo()}
function openCfg(){const inPlay=streamOn&&(mode==='play'||mode==='pm');$('#cfg').classList.toggle('pl',inPlay);renderCfg();openOv('cfg','#cfg');
 setTimeout(()=>{const f=$('#cfg .sbi.on');f&&f.focus()},30)}
function changeCfg(k,d){const r=RW[k];if(!r)return;const o=r[1];let i=o.indexOf(C[k]);i=(i+d+o.length)%o.length;C[k]=o[i];save();applyCfg();
 const em=document.querySelector(`#cfg [data-k="${k}"] em`);if(em)em.textContent=cfgVal(k);
 if(k==='engine'||k==='buf'){if(streamOn&&cur){killHls();tune(cur,0)}}
 else if(k==='qm'&&hls&&hls.levels.length>1){qs=C.qm==='max'?'max':'user';hls.currentLevel=C.qm==='max'?hls.levels.length-1:-1}
 else if(k==='epgOn'||k==='epgShift'){clearTimeout(window._ec);window._ec=setTimeout(()=>{EP.n=0;loadEpg(true)},900)}
 if(k==='aspect')updTiles()}
function cfgAction(k){
 if(k==='@epgnow'){toast('Rehber güncelleniyor…');EP.n=0;loadEpg(true)}
 else if(k==='@qr'){closeOv();openQr()}
 else if(k==='@reload'){const l=S.lists.find(x=>x.id===S.active);closeOv();if(l)loadList(l);else toast('Aktif liste yok.')}
 else if(k==='@lists'){closeOv();if(streamOn)stopPlay();go('setup');renderSetup()}
 else if(k==='@reset'){Object.assign(C,DEF);save();applyCfg();renderCfg();toast('Ayarlar varsayılana döndü.')}
 else if(k==='@about')toast('IMAX Player '+VER+' · Android TV, kutu ve telefon',4500)}

function drawQr(u){const m=(AT.qr(u)||'').trim().split('\n'),n=m.length;if(!n||n<2)return;
 const s=Math.max(4,Math.floor(300/(n+4))),z=(n+4)*s,cv=$('#qrc'),x=cv.getContext('2d');cv.width=cv.height=z;
 x.fillStyle='#fff';x.fillRect(0,0,z,z);x.fillStyle='#000';
 for(let y=0;y<n;y++)for(let i=0;i<m[y].length;i++)if(m[y][i]==='1')x.fillRect((i+2)*s,(y+2)*s,s,s)}
function openQr(){if(!AT||!AT.startServer){toast('QR ile ekleme yalnızca Android uygulamasında çalışır.',4000);return}
 const u=AT.startServer();if(!u){toast('Yerel ağ adresi bulunamadı.',5000);return}
 openOv('qr','#qr');$('#qru').textContent=u;$('#qrs').textContent='Telefondan gönderim bekleniyor…';drawQr(u);
 setTimeout(()=>{const f=$('#qr .f');f&&f.focus()},30);
 clearInterval(qrT);qrT=setInterval(()=>{const r=AT.pollImport();if(!r)return;let o;try{o=JSON.parse(r)}catch(e){return}
  clearInterval(qrT);qrT=0;AT.stopServer();closeOv();importList(o)},1500)}
function importList(o){const l={id:Date.now(),type:o.type==='xt'?'xt':'m3u',name:(o.name||'').trim()||'Telefon listesi'};
 if(l.type==='m3u'){l.url=(o.url||'').trim();if(!l.url)return toast('Telefondan boş adres geldi.')}
 else{l.host=(o.host||'').trim();l.user=(o.user||'').trim();l.pass=o.pass||'';if(!l.host||!l.user||!l.pass)return toast('Xtream bilgileri eksik geldi.')}
 S.lists.push(l);save();renderSetup();toast('Liste telefondan alındı.');loadList(l)}

/* ================= Kumanda / dokunma ================= */
function nav(dx,dy){const root=OV[mode]?$(OV[mode]):document;const els=[...root.querySelectorAll('.f')].filter(e=>e.offsetParent!==null);const a=document.activeElement;
 if(!els.includes(a)){els[0]&&els[0].focus();return}
 const r=a.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best,bs=1e9;
 for(const e of els){if(e===a)continue;const b=e.getBoundingClientRect(),x=b.left+b.width/2-cx,y=b.top+b.height/2-cy;
  const ok=dx?(x*dx>4&&Math.abs(y)<=Math.abs(x)*2+r.height):(y*dy>4&&Math.abs(x)<=Math.abs(y)*3+r.width);if(!ok)continue;
  const s=dx?Math.abs(x)+Math.abs(y)*3:Math.abs(y)+Math.abs(x)*0.6;if(s<bs){bs=s;best=e}}
 if(best){best.focus();best.scrollIntoView({block:'nearest',inline:'nearest'})}}
function numKey(d){nb+=d;const n=$('#num');n.textContent=nb;n.classList.remove('hide');clearTimeout(window._nt);
 window._nt=setTimeout(()=>{const i=parseInt(nb,10)-1;nb='';n.classList.add('hide');if(curList[i]&&!curList[i].ser)play(curList[i]);else toast('Böyle bir kanal yok.')},1500)}
function exitApp(){if(AT){AT.exit();return}try{window.close()}catch(e){}}
function askExit(){if(!AT||!C.confirmExit){exitApp();return}openExit()}
let sb=0,lb=0;
function back(){
 if(OV[mode])return closeOv();
 if(mode==='play'){stopPlay();if(playCtx)return openList();return go('home')}
 if(mode==='setup'){if(hasData())return go('home');if(Date.now()-sb<3000)return askExit();sb=Date.now();toast('Çıkmak için tekrar Geri tuşuna basın.',3000);return}
 if(mode==='ui'){if(streamOn){go('play');showInfo();return}return tab==='eps'?setTab('series'):go('home')}
 askExit()}
function startEdit(i){i.blur();i.readOnly=false;i.focus();try{i.setSelectionRange(i.value.length,i.value.length)}catch(e){}}
function endEdit(i){i.readOnly=true;i.blur();setTimeout(()=>i.focus(),20);if(i.id==='q'){renderList();setTimeout(()=>{const f=document.querySelector('.ch,.pc');f&&f.focus()},60)}}
document.addEventListener('focusout',e=>{if(e.target.tagName==='INPUT')e.target.readOnly=true});
document.addEventListener('click',e=>{const i=e.target.closest&&e.target.closest('input');if(i&&i.readOnly)startEdit(i)});
document.addEventListener('change',e=>{const i=e.target;if(i.dataset&&i.dataset.k==='epgUrl'){C.epgUrl=i.value.trim();save();EP.n=0;loadEpg(true)}});
document.addEventListener('keydown',e=>{const k=e.keyCode,a=document.activeElement,inp=a&&a.tagName==='INPUT'&&!a.readOnly;
 if(splashOn){e.preventDefault();endSplash();return}
 if(inp&&(k===461||k===27||k===13)){e.preventDefault();endEdit(a);return}
 if(k===10002){e.preventDefault();mode==='cfg'?closeOv():openCfg();return}
 if(k===10003){e.preventDefault();mode==='epg'?closeOv():openEpg(cur);return}
 if(k===404&&!OV[mode]){e.preventDefault();if(mode==='setup'&&hasData())go('home');else if(mode==='play')openList();else if(mode==='ui'&&cur){if(streamOn){go('play');showInfo()}else play(cur,0)};return}
 if(k===461||k===27||e.key==='GoBack'||(k===8&&!inp)){e.preventDefault();if(e.repeat||Date.now()-lb<350||Date.now()-lg<250)return;lb=Date.now();back();return}
 if(mode==='play'){
  if(k===38||k===427||k===33)zap(1);else if(k===40||k===428||k===34)zap(-1);
  else if(k===39)seek(10);else if(k===37)seek(-10);else if(k===417)seek(30);else if(k===412)seek(-30);
  else if(k===13)openPm();
  else if(k===415)v.play();else if(k===10001)v.paused?v.play():v.pause();else if(k===19||k===413)v.pause();
  else if(k===403)toggleFav(cur);else if(k===405)openEpg(cur);else if(k===457)showInfo();else if(k===406||k===460)openOpt();
  else if(k>=48&&k<=57)numKey(String.fromCharCode(k));else return;
  e.preventDefault();return}
 if(mode==='cfg'&&(k===37||k===39)&&a&&a.dataset.a==='cfg'){e.preventDefault();changeCfg(a.dataset.k,k===39?1:-1);return}
 if(k===37||k===39){if(inp&&a.value&&a.selectionStart!==(k===37?0:a.value.length))return;e.preventDefault();nav(k===39?1:-1,0)}
 else if(k===38||k===40){e.preventDefault();nav(0,k===40?1:-1)}
 else if(k===13){e.preventDefault();if(a&&a.tagName==='INPUT')startEdit(a);else a&&a.click&&a.click()}
 else if(k===403&&mode==='ui'&&a&&a.dataset.a==='ch'){toggleFav(curList[+a.dataset.i]);const y=$('#list').scrollTop;renderList();$('#list').scrollTop=y;const f=document.querySelector(`[data-a="ch"][data-i="${a.dataset.i}"]`);f&&f.focus()}
});
document.addEventListener('focusin',e=>{const el=e.target.closest?e.target:null;if(!el)return;
 if(mode==='cfg'){const s=el.closest('.sbi');if(s&&+s.dataset.i!==cfgSec){cfgSec=+s.dataset.i;$$('#cfg .sbi').forEach((x,i)=>x.classList.toggle('on',i===cfgSec));$('#cfg .sc').innerHTML=cfgBody();updEpgInfo()}return}
 const t=el.closest('.ch');if(!t||mode!=='ui'||!$('#main').classList.contains('m-live'))return;clearTimeout(window._ft);window._ft=setTimeout(()=>renderPane(curList[+t.dataset.i]),150)});
$('#q').addEventListener('input',()=>{clearTimeout(window._qt);window._qt=setTimeout(renderList,250)});

document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a;
 if(a==='type'){stype=t.dataset.t;$$('[data-a=type]').forEach(b=>b.classList.toggle('on',b===t));$('#gm').classList.toggle('hide',stype!=='m3u');$('#gx').classList.toggle('hide',stype!=='xt')}
 else if(a==='add')addList();
 else if(a==='open')loadList(S.lists[+t.dataset.i]);
 else if(a==='del'){S.lists.splice(+t.dataset.i,1);save();renderSetup();const f=document.querySelector('.row .f');f&&f.focus()}
 else if(a==='tab'){const h=t.dataset.t;if(h==='home')go('home');else{if(mode!=='ui')go('ui');setTab(h)}}
 else if(a==='search'){if(mode!=='ui'){go('ui');setTab('live')}setTimeout(()=>startEdit($('#q')),60)}
 else if(a==='refresh'){const l=S.lists.find(x=>x.id===S.active);if(l)loadList(l);else toast('Yüklü liste yok.')}
 else if(a==='qr')openQr();
 else if(a==='cat'){cat=t.dataset.k;renderCats();renderList();const f=document.querySelector('.cat.on');f&&f.focus()}
 else if(a==='ch'){const c=curList[+t.dataset.i];if(c.ser)openSeries(c);else{playCtx={tab:tab,cat:cat,q:$('#q').value};startPlay(c)}}
 else if(a==='sched')openEpg(curList[+t.dataset.i]);
 else if(a==='home'){const h=t.dataset.t;
  if(h==='cfg')openCfg();else if(h==='lists'){go('setup');renderSetup()}else if(h==='quit')askExit();else if(h==='qr')openQr();
  else if(h==='resume'){const c=all().find(x=>x.url===S.recent[0]);if(c){playCtx=null;startPlay(c)}}
  else{go('ui');setTab(h)}}
 else if(a==='cfgopen')openCfg();
 else if(a==='uimode'){C.uimode=document.body.classList.contains('mob')?'tv':'mob';save();applyCfg();go(mode);toast(document.body.classList.contains('mob')?'Mobil Dikey Mod':'TV Yatay Mod')}
 else if(a==='plat'){go('ui');setTab('vod');$('#q').value=t.dataset.q;renderList()}
 else if(a==='recplay'){const c=all().find(x=>x.url===t.dataset.u);if(c){if(c.ser)openSeries(c);else startPlay(c)}}
 else if(a==='recdel'){e.stopPropagation();S.recent=S.recent.filter(u=>u!==t.dataset.u);save();renderHome()}
 else if(a==='csec'){cfgSec=+t.dataset.i;renderCfg();const f=$('#cfg .sbi.on');f&&f.focus()}
 else if(a==='cfg')changeCfg(t.dataset.k,e.target.closest('.ar')&&e.target.closest('.ar').dataset.d==='-1'?-1:1);
 else if(a==='cact')cfgAction(t.dataset.k);
 else if(a==='close'||a==='stay')closeOv();
 else if(a==='phide')closeOv();
 else if(a==='zprev')zap(-1);
 else if(a==='znext')zap(1);
 else if(a==='quit')exitApp();
 else if(a==='opt'){const o=opts[+t.dataset.i];closeOv();o&&o.fn();o&&toast(o.g+': '+o.l)}
 else if(a==='pclose'){closeOv();back()}
 else if(a==='pfav')toggleFav(cur);
 else if(a==='pepg')openEpg(cur);
 else if(a==='popt')openOpt();
 else if(a==='pcfg')openCfg();
 else if(a==='plist'){closeOv();openList()}
 else if(a==='paspect'){const o=['fit','fill','zoom'];C.aspect=o[(o.indexOf(C.aspect)+1)%3];save();applyCfg();updTiles();toast('Görüntü: '+ASP[C.aspect])}
 else if(a==='pext'){if(!cur)return;if(!AT||!AT.openExternal)return toast('Harici oynatıcı yalnızca Android uygulamasında çalışır.');
  const key=C.player==='internal'?'sys':C.player,c=cur;closeOv();stopPlay();openExt(c,key,false);openList()}});
document.addEventListener('mouseover',e=>{const f=e.target.closest('.f');if(f&&f.tagName!=='INPUT'&&mode!=='play'&&mode!=='pm'&&!document.body.classList.contains('tv'))f.focus()});

/* ================= Başlangıç ================= */
try{history.pushState(null,'',location.href);window.addEventListener('popstate',()=>{history.pushState(null,'',location.href);back()})}catch(e){}
applyCfg();renderSetup();
setTimeout(endSplash,4400);$('#splash').addEventListener('click',endSplash);
const last=S.lists.find(l=>l.id===S.active);
if(last)loadList(last);else{boot=false;go('setup')}
