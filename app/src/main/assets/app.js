'use strict';
setTimeout(()=>{const sp=document.getElementById('splash');if(sp)sp.remove()},3500);
const $=s=>document.querySelector(s),$$=s=>Array.prototype.slice.call(document.querySelectorAll(s));
const AT=window.AndroidTV,VER='5.0.0';
const hasExo=!!(AT&&AT.hasExo&&AT.hasExo());
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ================= Ayarlar ================= */
    private void setMiniBounds(boolean mini) {
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) videoFrame.getLayoutParams();
        if (mini) {
            int h = getResources().getDisplayMetrics().heightPixels;
            int top = (int) (62 * getResources().getDisplayMetrics().density);
            lp.width = ViewGroup.LayoutParams.MATCH_PARENT;
            lp.height = (int) (h * 0.28f);
            lp.topMargin = top;
        } else {
            lp.width = ViewGroup.LayoutParams.MATCH_PARENT;
            lp.height = ViewGroup.LayoutParams.MATCH_PARENT;
            lp.topMargin = 0;
        }
        videoFrame.setLayoutParams(lp);
    }

let S;try{S=JSON.parse(localStorage.imax||localStorage.iptv)}catch(e){}
S=S||{};S.lists=S.lists||[];S.favs=S.favs||[];S.recent=S.recent||[];S.cfg=Object.assign({},DEF,S.cfg||{});
const C=S.cfg;
const save=()=>{try{localStorage.imax=JSON.stringify(S)}catch(e){}};

const ACC={
 red:['IMAX Kırmızı','#e52d27'],
 pink:['IMAX Pembe / Mor','#e86ee6'],
 cyan:['IMAX Turkuaz','#4de3ec'],
 gold:['IMAX Altın','#ffb43a'],
 green:['IMAX Yeşil','#3ee58f']
};
const THEMES={
 mert:'IMAX Koyu',
 dayi:'IMAX Lacivert',
 amoled:'AMOLED Siyah',
 light:'Açık Tema'
};
const PL={internal:'Dahili Oynatıcı (ExoPlayer 4K)',vlc:'VLC Player',mx:'MX Player',sys:'Sistem Seçici'};
const ENG={exo:'Media3 ExoPlayer (4K / HEVC)',auto:'Otomatik (Web)',hls:'hls.js',native:'HTML5'};
const ASP={fit:'Ekrana sığdır',fill:'Doldur (esnet)',zoom:'Yakınlaştır (kırp)'};
const onoff=v=>v?'Açık':'Kapalı';
const plName=k=>PL[k]+((k==='vlc'||k==='mx')&&AT&&AT.hasApp&&!AT.hasApp(k)?' (yüklü değil)':'');

const RW={
 theme:['Tema',Object.keys(THEMES),k=>THEMES[k]],
 accent:['Vurgu rengi',Object.keys(ACC),k=>ACC[k][0]],
 fs:['Yazı boyutu',[85,95,100,115,130],v=>'%'+v],
 numbers:['Kanal numaraları',[1,0],onoff],
 player:['Oynatıcı',['internal','vlc','mx','sys'],plName],
 engine:['Video Motoru',['exo','auto','hls','native'],k=>ENG[k]],
 qm:['Varsayılan Kalite',['max','auto'],k=>k==='max'?'En yüksek (4K/FHD)':'Otomatik'],
 aspect:['Görüntü Oranı',['fit','fill','zoom'],k=>ASP[k]],
 buf:['Önbellek (Hız Ayarı)',[6,10,20,40],v=>v+' sn'],
 autoNextEp:['Sonraki Bölüme Oto Geç',[1,0],onoff],
 epgOn:['EPG Rehberi',[1,0],onoff],
 epgUrl:['EPG adresi (XMLTV)','text','Otomatik (Xtream / M3U başlığı)'],
 epgShift:['Saat farkı',[-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6],v=>(v>0?'+':'')+v+' saat'],
 epgHrs:['Otomatik yenileme',[1,3,6,12,24],v=>v+' saatte bir'],
 resume:['Açılışta son kanalı aç',[0,1],onoff],
 confirmExit:['Çıkışta sor',[1,0],onoff]};
 numbers:['Kanal numaraları',[1,0],onoff],
 adult:['Yetişkin içerik (+18)',[0,1],v=>v?'Açık (Göster)':'Kapalı (Gizli)'],

const ACT={
 '@epgnow':'Rehberi şimdi güncelle',
 '@qr':'Telefondan liste ekle (QR)',
 '@reload':'Aktif listeyi yenile',
 '@lists':'Oynatma listelerini yönet',
 '@clrlive':'Canlı TV geçmişini temizle',
 '@clrvod':'Film geçmişini temizle',
 '@clrser':'Dizi geçmişini temizle',
 '@reset':'Ayarları sıfırla',
 '@about':'IMAX Player Hakkında & Sorumluluk Reddi'
};

const SECS=[
 {t:'Görünüm',i:'◐',r:['theme','accent','fs','numbers']},
 {t:'Oynatma & 4K',i:'▶',r:['player','engine','qm','aspect','buf','autoNextEp']},
 {t:'TV rehberi',i:'▤',r:['epgOn','epgUrl','epgShift','epgHrs','@epgnow']},
 {t:'Listeler & Geçmiş',i:'☰',r:['@qr','@reload','@lists','@clrlive','@clrvod','@clrser']},

 {t:'Genel & Hakkında',i:'⚙',r:['adult','resume','confirmExit','@reset','@about']}];

/* ================= Durum ================= */
let qs='user',lastStall=0,streamOn=false,lg=0,nerr=0,exp='',data={live:[],vod:[],series:[],eps:[],tvg:[]},
 tab='home',cat=null,cur=null,curList=[],mode='setup',stype='m3u',hls=null,nb='',tt,it,boot=true,splashOn=true,qrT=0,cfgSec=0;
let EP={m:new Map(),nm:new Map(),n:0,t:0,busy:0,msg:''};
let netSpeedMbps=0,isMini=false,radioMode='panel',webRadios=[],usingExo=false;

const hasData=()=>data.live.length||data.vod.length||data.series.length;
const v=$('#v');

function toast(m,ms){const t=$('#toast');clearTimeout(tt);if(!m){t.classList.add('hide');return}t.textContent=m;t.classList.remove('hide');tt=setTimeout(()=>t.classList.add('hide'),ms||3000)}

function fit(){
 const w=innerWidth,h=innerHeight,tv=(AT&&AT.isTV&&AT.isTV())||(w>=1700&&!('ontouchstart' in window));
 let b=tv?w/120:Math.min(w/26,h/24,17);b=Math.max(8,Math.min(b,24))*C.fs/100;
 document.documentElement.style.fontSize=b+'px';
 document.body.classList.toggle('tv',!!tv);
}
function applyCfg(){
 if(!THEMES[C.theme])C.theme='mert';
 const r=document.documentElement,h=(ACC[C.accent]||ACC.red)[1],rgb=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
 r.setAttribute('data-theme',C.theme);r.style.setProperty('--ac',h);r.style.setProperty('--acs','rgba('+rgb+',.18)');
 v.style.objectFit={fit:'contain',fill:'fill',zoom:'cover'}[C.aspect]||'contain';
 if(usingExo&&AT&&AT.setExoAspect)AT.setExoAspect(C.aspect);
 document.body.classList.toggle('nonum',!C.numbers);
 fit();
}
window.addEventListener('resize',fit);

function setNav(t){$$('#bnav .ntab').forEach(e=>e.classList.toggle('on',e.dataset.t===t))}

function setMini(mini){
 isMini=!!mini&&streamOn;
 const pb=$('#player-box');
 pb.classList.toggle('hide',!streamOn);
 pb.classList.toggle('mini',isMini);
 $('#v-mini-ctrls').classList.toggle('hide',!isMini);
 $('#ctl').classList.toggle('hide',isMini||!streamOn);
 if(isMini)$('#skip-intro').classList.add('hide');
 if(usingExo&&AT&&AT.setExoMini)AT.setExoMini(isMini);
 document.body.classList.toggle('has-mini',isMini&&mode==='ui'&&(tab==='live'||tab==='radio'||tab==='sport')&&cat!==null);
}

function go(m){
 lg=Date.now();mode=m;
 const hideNav=(m!=='home');
 document.documentElement.classList.toggle('no-bnav',hideNav);
 document.documentElement.classList.toggle('is-playing',m==='play');
 $('#setup').classList.toggle('hide',m!=='setup');
 $('#home').classList.toggle('hide',m!=='home');
 $('#main').classList.toggle('hide',m!=='ui');
 $('#bnav').classList.toggle('hide',hideNav);
 if(m==='play'){setMini(false);flash()}
 else if(streamOn){setMini(true)}
 if(m==='home'){setNav('home');renderHome()}
}



function endSplash(){if(!splashOn)return;splashOn=false;const s=$('#splash');if(s){s.classList.add('hide');s.style.display='none';s.remove()}}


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

async function loadList(l){S.active=l.id;save();toast('Liste yükleniyor…',60000);$('#spin').classList.remove('hide');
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
 }catch(e){$('#spin').classList.add('hide');const m='Yüklenemedi: '+e.message;toast(m,6000);if(mode!=='setup'){go('setup');renderSetup()}$('#st').textContent=m;boot=false;return}
 $('#spin').classList.add('hide');toast(data.live.length+' kanal yüklendi.',2500);$('#st').textContent='';go('home');
 setTimeout(loadEpg,1500);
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
async function parseX(txt){const now=Date.now()/1000,lo=now-3*3600,hi=now+24*3600,m=new Map(),nm=new Map();let n=0,k=0,r;
 const rc=/<channel\s+id="([^"]*)"[^>]*>([\s\S]*?)<\/channel>/g;
 while((r=rc.exec(txt))){if(++k%1000===0)await new Promise(f=>setTimeout(f,10));
  const id=xdec(r[1]),d=/<display-name[^>]*>([\s\S]*?)<\/display-name>/g;let q;while((q=d.exec(r[2]))){const key=norm(xdec(q[1]));if(key&&!nm.has(key))nm.set(key,id)}}
 const rp=/<programme\s+([^>]*?)>([\s\S]*?)<\/programme>/g;
 while((r=rp.exec(txt))){if(++k%800===0)await new Promise(f=>setTimeout(f,10));
  const a=r[1],s=/start="([^"]*)"/.exec(a),e=/stop="([^"]*)"/.exec(a),c=/channel="([^"]*)"/.exec(a);if(!s||!e||!c)continue;
  const st=xt(s[1]),en=xt(e[1]);if(en<lo||st>hi)continue;
  const t=/<title[^>]*>([\s\S]*?)<\/title>/.exec(r[2]),d=/<desc[^>]*>([\s\S]*?)<\/desc>/.exec(r[2]),id=xdec(c[1]);
  let arr=m.get(id);if(!arr){arr=[];m.set(id,arr)}arr.push({s:st,e:en,t:t?xdec(t[1]).trim():'',d:d?xdec(d[1]).trim().slice(0,300):''});n++}
 m.forEach(a=>a.sort((x,y)=>x.s-y.s));EP.m=m;EP.nm=nm;EP.n=n;EP.t=Date.now()}
async function loadEpg(force){if(!C.epgOn||EP.busy)return;const l=S.lists.find(x=>x.id===S.active);if(!l)return;
 let urls=[];
 if(C.epgUrl)urls=[C.epgUrl];
 else if(l.type==='xt')urls=[l.host.replace(/\/+$/,'')+'/xmltv.php?username='+encodeURIComponent(l.user)+'&password='+encodeURIComponent(l.pass)];
 else urls=data.tvg.slice(0,2);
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
function paintEpg(){$$('#list .ch').forEach(e=>{const c=curList[+e.dataset.i],np=e.querySelector('.np');if(!c||!np)return;
 const x=nn(c);if(!x){np.textContent=c.radioMeta||'Yayın bilgisi yok';np.classList.add('empty-epg');return}
 np.classList.remove('empty-epg');
 if(x.now){np.textContent=x.now.t}else{np.textContent='Sonra: '+x.next.t}})}

/* ================= 1. Giriş Ekranı ================= */
function renderHome(){const l=S.lists.find(x=>x.id===S.active);
 $('#mav').textContent=(l&&l.name?l.name.trim().charAt(0):'I').toUpperCase();
 $('#muname').textContent=l?l.name:'IMAX Player';
 const slots=[['live','📺','Canlı TV'],['sport','⚽','Günün Maçları'],['radio','📻','Radyo'],['fav','★','Favoriler']];
 $('#mh-slots').innerHTML=slots.map(x=>`<div class="mh-slot" data-a="home" data-t="${x[0]}"><i>${x[1]}</i><span>${x[2]}</span></div>`).join('');
 const plats=[['NETFLIX','pl-netflix','netflix'],['prime video','pl-prime','prime'],['Disney+','pl-disney','disney'],['EXXEN','pl-exxen','exxen'],['bluTV','pl-blutv','blutv'],['beIN','pl-bein','bein']];
 $('#mh-plats').innerHTML=plats.map(p=>`<div class="plat-card ${p[1]}" data-a="plat" data-q="${p[2]}">${p[0]}</div>`).join('');
 const recItems=S.recent.map(u=>all().concat(data.eps).find(c=>c.url===u)).filter(Boolean);
 const recLive=recItems.filter(x=>x.live&&!x.isRadio).slice(0,10);
 const recVod=recItems.filter(x=>!x.live).slice(0,10);
 const mkRec=arr=>arr.length?arr.map(c=>`<div class="rec-item" data-a="recplay" data-u="${esc(c.url)}"><span class="rec-del" data-a="recdel" data-u="${esc(c.url)}">✕</span><div class="rec-circle">${c.logo?`<img src="${esc(c.logo)}" onerror="this.remove()">`:ini(c)}</div><small>${esc(c.name)}</small></div>`).join(''):'<div class="m" style="font-size:1.15rem">Henüz izlenen yok</div>';
 $('#mh-rec-live').innerHTML=mkRec(recLive);
 $('#mh-rec-vod').innerHTML=mkRec(recVod)}
/* ================= 2. Gezinti, Günün Maçları & Radio Browser ================= 
const isAdult=c=>/\b(adult|xxx|\+18|18\+|erotik|erotic|porn|sex|yetişkin|yetiskin)\b/i.test((c.group||'')+' '+(c.name||''));
const filterSafe=arr=>C.adult?arr:arr.filter(c=>!isAdult(c));
const all=()=>filterSafe(data.live.concat(data.vod,data.series));

function getTabSource(){
 if(tab==='fav')return all().filter(c=>S.favs.includes(c.url));
 if(tab==='rec'){const m=all();return S.recent.map(u=>m.find(c=>c.url===u)).filter(Boolean)}
 if(tab==='radio')return radioMode==='web'?webRadios:filterSafe(data.live).filter(c=>/radyo|radio|fm|müzik|muzik/i.test((c.group||'')+' '+c.name)).map(c=>Object.assign({},c,{isRadio:1}));
 return filterSafe(data[tab]||[]);
}


function items(){
 let a=getTabSource();
 if(cat&&cat!=='all')a=a.filter(c=>c.group===cat);
 const q=($('#q').value||'').trim().toLowerCase();
 if(q)a=a.filter(c=>c.name.toLowerCase().includes(q)||(c.radioMeta&&c.radioMeta.toLowerCase().includes(q)));
 return a;
}

function setTab(t){
 tab=t;cat=null;$('#q').value='';$('#search-bar').classList.add('hide');
 setNav(t);
 const titles={live:'Canlı TV',vod:'Filmler',series:'Diziler',eps:'Bölümler',radio:'Radyo',sport:'Günün Maçları',explore:'Keşfet',fav:'Favoriler',rec:'Son İzlenenler'};
 $('#m-title').textContent=titles[t]||'IMAX Player';

 $('#explore-view').classList.toggle('hide',t!=='explore');
 $('#list').classList.toggle('hide',t==='explore');
 $('#live-cat-bar').classList.add('hide');
 $('#vod-top-sec').classList.add('hide');
 $('#radio-tabs').classList.toggle('hide',t!=='radio');
 $('#btn-cat-pop').classList.toggle('hide',t==='explore'||t==='fav'||t==='rec'||t==='sport'||(t==='radio'&&radioMode==='web'));

 if(t==='explore'){setMini(false);return}

 if(t==='sport'){
  setMini(false);
  renderSportsBulletin();
  return;
 }

 if(t==='radio'){
  if(radioMode==='web'){
   cat='all';
   loadWebRadios();
   return;
  }
  renderCategoryCards();
  return;
 }

 if(t==='live'){
  if(streamOn&&cur&&cur.live&&cat!==null)setMini(true);else setMini(false);
  renderCategoryCards();
  return;
 }

 if(t==='vod'||t==='series'){
  setMini(false);
  cat='all';
  $('#vod-top-sec').classList.remove('hide');
  $('#vts-lbl').textContent=t==='vod'?'SON EKLENEN FİLMLER':'SON EKLENEN DİZİLER';
  $('#vod-cat-name').textContent='Tümü';
  const recArr=getTabSource().slice(0,15);
  $('#vts-recent').innerHTML=recArr.map((c,i)=>`<div class="vts-card" data-a="ch" data-i="${i}"><div class="pi"><span class="z">${ini(c)}</span>${c.logo?`<img src="${esc(c.logo)}" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</div><div class="pt">${esc(c.name)}</div></div>`).join('');
  renderList();
  return;
 }

 setMini(false);
 cat='all';
 renderList();
}

/* ---- Günün Maçları Bülteni ---- */
function findSportChannel(keywords){
 const kw=keywords.toLowerCase().split('|');
 return data.live.find(c=>{
  const n=c.name.toLowerCase()+' '+(c.group||'').toLowerCase();
  return kw.some(k=>n.includes(k.trim()));
 });
}

function renderSportsBulletin(){
 const l=$('#list');
 l.className='scr-body';
 const sportChs=data.live.filter(c=>/spor|sport|bein|tabii|exxen|ssport|smart|tivibu|trt spor|a spor/i.test((c.group||'')+' '+c.name));
 let dynamicMatches=[];
 sportChs.forEach(c=>{
  const x=nn(c);
  if(x&&x.now&&/vs|-|maç|lig|cup|derbi|basket|euroleague|nba|premier|şampiyon/i.test(x.now.t)){
   dynamicMatches.push({time:hm(x.now.s),league:c.group||'Canlı Spor',match:x.now.t,chName:c.name,kw:c.name,live:1});
  }
 });

 const fixedMatches=[
  {time:'19:00',league:'Trendyol Süper Lig',match:'Günün Süper Lig Karşılaşması',chName:'beIN Sports 1',kw:'bein sports 1|bein 1',live:1},
  {time:'20:00',league:'Trendyol Süper Lig',match:'Akşam Seansı Karşılaşması',chName:'beIN Sports 2',kw:'bein sports 2|bein 2',live:1},
  {time:'20:30',league:'Turkish Airlines EuroLeague',match:'Basketbol Avrupa Ligi Maçı',chName:'S Sport / S Sport 2',kw:'s sport|ssport',live:1},
  {time:'21:00',league:'UEFA / Avrupa Kupaları',match:'Avrupa Gecesi Özel Yayını',chName:'TRT 1 / Tabii Spor',kw:'tabii|trt 1|trt spor',live:0},
  {time:'22:00',league:'Premier League / LaLiga',match:'Avrupa Ligleri Haftanın Maçı',chName:'beIN Sports 3 / S Sport Plus',kw:'bein sports 3|s sport plus',live:0},
  {time:'22:45',league:'Serie A / Ligue 1',match:'Gece Maçı Canlı Yayın',chName:'S Sport 2 / beIN Sports 4',kw:'s sport 2|bein sports 4',live:0}
 ];

 const allMatches=dynamicMatches.concat(fixedMatches);
 l.innerHTML=allMatches.map(m=>{
  const matchedCh=findSportChannel(m.kw);
  return `<div class="match-card" data-a="playmatch" data-kw="${esc(m.kw)}">
   <div class="mc-top"><span>⏰ ${m.time} · ${esc(m.league)}</span>${m.live?'<span class="mc-live">CANLI / BUGÜN</span>':''}</div>
   <div class="mc-teams">${esc(m.match)}</div>
   <div class="mc-ch"><span>📺 ${matchedCh?esc(matchedCh.name):esc(m.chName)}</span><span>${matchedCh?'▶ Kanala Git':'Listede Ara ›'}</span></div>
  </div>`;
 }).join('');
}

/* ---- Radio Browser (Yedekli Sunucular ile Kesintisiz) ---- */
async function loadWebRadios(query){
 const l=$('#list');
 l.className='scr-body';
 l.innerHTML='<div class="empty">İnternet radyoları yükleniyor…</div>';
 const hosts=['de1.api.radio-browser.'+'info','nl1.api.radio-browser.'+'info','at1.api.radio-browser.'+'info'];
 for(const host of hosts){
  try{
   const base='https://'+host+'/json/stations/';
   const url=query
    ?base+'byname/'+encodeURIComponent(query)+'?limit=60&hidebroken=true'
    :base+'bycountrycodeexact/TR?limit=80&hidebroken=true&order=clickcount&reverse=true';
   const r=await fetch(url);
   if(!r.ok)continue;
   const arr=await r.json();
   webRadios=arr.filter(s=>s.url_resolved).map(s=>({
    name:s.name.trim(),
    logo:s.favicon||'',
    group:s.tags||'İnternet Radyosu',
    url:s.url_resolved,
    live:1,
    isRadio:1,
    radioMeta:(s.country||'TR')+(s.bitrate?' · '+s.bitrate+' kbps':'')+(s.tags?' · '+s.tags.split(',')[0]:'')
   }));
   renderList();
   return;
  }catch(e){}
 }
 l.innerHTML='<div class="empty">Radyo sunucularına şu an ulaşılamıyor. Lütfen tekrar deneyin.</div>';
}

function renderCategoryCards(){
 const src=getTabSource(),g={};
 src.forEach(c=>g[c.group]=(g[c.group]||0)+1);
 const l=$('#list');
 l.className='scr-body';
 let h=`<div class="cat-row" data-a="selcat" data-k="fav"><div class="cat-row-l"><i>★</i><b>Favori Kanallar</b></div><span class="cat-cnt">${S.favs.length}</span></div>`;
 h+=`<div class="cat-row" data-a="selcat" data-k="all"><div class="cat-row-l"><i>📺</i><b>Tümü</b></div><span class="cat-cnt">${src.length}</span></div>`;
 h+=Object.entries(g).map(([k,cnt])=>`<div class="cat-row" data-a="selcat" data-k="${esc(k)}"><div class="cat-row-l"><i>${tab==='radio'?'📻':'📺'}</i><b>${esc(k)}</b></div><span class="cat-cnt">${cnt}</span></div>`).join('');
 l.innerHTML=h;
}

function openCatSheet(){
 const src=getTabSource(),g={};
 src.forEach(c=>g[c.group]=(g[c.group]||0)+1);
 const arr=[['all','Tümü',src.length]].concat(Object.entries(g).map(([k,cnt])=>[k,k,cnt]));
 window._catArr=arr;
 $('#q-cat').value='';
 renderCatSheetList('');
 openOv('catsheet','#cat-sheet');
}

function renderCatSheetList(q){
 const arr=(window._catArr||[]).filter(x=>!q||x[1].toLowerCase().includes(q));
 $('#cat-sheet-list').innerHTML=arr.map(([k,name,cnt])=>`<div class="cat-row" data-a="selcat" data-k="${esc(k)}"><div class="cat-row-l"><i>📁</i><b>${esc(name)}</b></div><span class="cat-cnt">${cnt}</span></div>`).join('');
}

const ini=c=>esc((c.name||'?').trim().charAt(0).toUpperCase());
function rowHtml(c,i){
 const isFav=S.favs.includes(c.url);
 return `<div class="ch${c===cur?' now':''}" data-a="ch" data-i="${i}"><span class="lg">${c.logo?`<img src="${esc(c.logo)}" referrerpolicy="no-referrer" onerror="this.remove()">`:''}${ini(c)}</span><span class="t"><b>${esc(c.name)}</b>${c.live&&!c.isRadio?'<span class="np"></span>':`<span class="np empty-epg">${esc(c.radioMeta||c.group||'')}</span>`}</span><span class="fav-star${isFav?' on':''}" data-a="rowfav" data-i="${i}">${isFav?'★':'☆'}</span></div>`;
}
function posterHtml(c,i){
 return `<div class="pc" data-a="ch" data-i="${i}"><div class="pi"><span class="z">${ini(c)}</span>${c.logo?`<img src="${esc(c.logo)}" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</div><div class="pt">${esc(c.name)}</div></div>`;
}

function renderList(){
 curList=items();
 const isGrid=(tab==='vod'||tab==='series'||tab==='eps');
 const l=$('#list');
 l.className='scr-body'+(isGrid?' grid-list':'');
 const lim=isGrid?180:250;
 l.innerHTML=curList.length?curList.slice(0,lim).map(isGrid?posterHtml:rowHtml).join(''):'<div class="empty">Burada gösterilecek içerik yok.</div>';
 if(!isGrid)paintEpg();
}

function toggleFav(c){if(!c)return;const i=S.favs.indexOf(c.url);i<0?S.favs.push(c.url):S.favs.splice(i,1);save();toast(i<0?'Favorilere eklendi ★':'Favorilerden çıkarıldı');updTiles()}

function openSeries(c){toast('Bölümler yükleniyor…',20000);
 fetch(c.api+'&action=get_series_info&series_id='+c.sid2).then(r=>r.json()).then(j=>{const ep=j.episodes||{},out=[];
  Object.keys(ep).sort((a,b)=>a-b).forEach(sn=>(ep[sn]||[]).forEach(e=>out.push({
   name:'S'+sn+' B'+e.episode_num+' · '+(e.title||'Bölüm '+e.episode_num),
   logo:(e.info&&e.info.movie_image)||c.logo,
   group:'Sezon '+sn,
   url:c.b+'/series/'+c.u+'/'+c.p+'/'+e.id+'.'+(e.container_extension||'mp4'),
   vod:1,
   isEp:1
  })));
  if(!out.length)return toast('Bu dizide bölüm bulunamadı.');
  data.eps=out;tab='eps';cat='all';$('#m-title').textContent=c.name;$('#vod-top-sec').classList.add('hide');renderList()}).catch(()=>toast('Bölümler alınamadı.'))}

/* ================= Media3 ExoPlayer (4K / HEVC) + Web Hibrit Motor ================= */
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
function touchRecent(c){cur=c;S.recent=[c.url].concat(S.recent.filter(u=>u!==c.url)).slice(0,40);clearTimeout(window._sv);window._sv=setTimeout(save,1500)}
function startPlay(c,miniMode){
 if(C.player!=='internal'&&AT&&AT.openExternal){openExt(c,C.player,true);return}
 play(c,0,miniMode);
}
function openExt(c,key,fallback){touchRecent(c);const r=AT.openExternal(c.url,c.name,key);
 if(r==='ok')toast(PL[key]+' ile açılıyor…');
 else if(r==='missing'){toast(PL[key]+' yüklü değil.'+(fallback?' Dahili oynatıcı kullanılıyor.':''),4000);if(fallback)play(c,0,false)}
 else toast('Harici oynatıcı açılamadı.',3500)}

function updatePlayerModeUI(c){
 const isVod=!!c.vod,isEp=!!c.isEp,isLive=!!c.live&&!c.isRadio,isRadio=!!c.isRadio;
 $$('.vod-ctl').forEach(e=>e.classList.toggle('hide',!isVod));
 $$('.ep-ctl').forEach(e=>e.classList.toggle('hide',!isEp));
 $$('.live-ctl').forEach(e=>e.classList.toggle('hide',!isLive));
 $('#radio-stage').classList.toggle('hide',!isRadio);
 if(isRadio){
  $('#rs-cover').src=c.logo||'img/logo.png';
  $('#rs-station').textContent=c.name;
  $('#rs-song').textContent='Canlı Radyo Yayını';
  $('#rs-meta').textContent=c.radioMeta||c.group||'';
 }
}

window.onExoState=st=>{
 if(!usingExo)return;
 if(st==='buffering')$('#spin').classList.remove('hide');
 else if(st==='ready')$('#spin').classList.add('hide');
 else if(st==='ended'){
  $('#spin').classList.add('hide');
  if(cur&&cur.isEp&&C.autoNextEp)playNextEp();
 }
};
window.onExoError=msg=>{
 if(!usingExo)return;
 $('#spin').classList.add('hide');
 toast('Yayın hatası: '+(msg||'Bağlantı kurulamadı'),4500);
};

function play(c,delay,miniMode){
 touchRecent(c);streamOn=true;netSpeedMbps=0;
 updatePlayerModeUI(c);
 usingExo=(hasExo&&C.engine==='exo'&&!c.isRadio);
  document.documentElement.classList.toggle('exo-on',usingExo);


 if(miniMode){
  if(mode!=='ui')go('ui');
  setMini(true);
 }else{
  go('play');
 }
 showInfo();
 $('#spin').classList.remove('hide');
 clearTimeout(zt);zt=setTimeout(()=>tune(c,0),delay||20);
}

function tune(c,retry){if(cur!==c)return;const my=++tok;clearTimeout(wd);stl=0;
 if(usingExo){
  killHls();v.pause();v.removeAttribute('src');
  AT.setExoAspect(C.aspect);
  AT.playExo(c.url,isMini);
  return;
 }
 if(hasExo&&AT.stopExo)AT.stopExo();
 v.onerror=()=>{if(my===tok){$('#spin').classList.add('hide');toast('Bu yayın için Ayarlardan Video Motorunu "Media3 ExoPlayer (4K)" seçin.',5000)}};
 const nat=()=>{killHls();v.src=c.url;v.play().catch(()=>{})};
 const guard=()=>{wd=setTimeout(()=>{if(my!==tok||v.readyState>=3)return;if(!retry)tune(c,1);else{$('#spin').classList.add('hide');toast('Yayın gecikti.',4000)}},9000)};
 if(!/\.m3u8/i.test(c.url)||C.engine==='native'){nat();guard();return}
 loadHlsJs(ok=>{if(my!==tok)return;if(!ok||!window.Hls||!Hls.isSupported()){nat();guard();return}
  if(!hls){v.removeAttribute('src');v.load();
   hls=new Hls({lowLatencyMode:true,enableWorker:true,capLevelToPlayerSize:false,maxBufferLength:C.buf,maxMaxBufferLength:C.buf+8,maxBufferSize:25*1000*1000,backBufferLength:10,manifestLoadingMaxRetry:2,levelLoadingMaxRetry:2,fragLoadingMaxRetry:3,startFragPrefetch:true});
   hls.on(Hls.Events.MANIFEST_PARSED,(e,d)=>{qs=(C.qm==='max'&&d.levels.length>1)?'max':'user';stl=0;hls.currentLevel=qs==='max'?d.levels.length-1:-1;v.play().catch(()=>{})});
   hls.on(Hls.Events.FRAG_LOADED,(e,d)=>{
    if(d&&d.frag&&d.frag.stats){const st=d.frag.stats,bytes=st.total||st.loaded||0,dur=(st.loading.end-st.loading.start)/1000;
     if(bytes>0&&dur>0)netSpeedMbps=((bytes*8)/(dur*1000000)).toFixed(1)}});
   hls.on(Hls.Events.ERROR,(e,d)=>{
    if(!d.fatal)return;
    if(d.type===Hls.ErrorTypes.NETWORK_ERROR&&++nerr<3)hls.startLoad();
    else if(d.type===Hls.ErrorTypes.MEDIA_ERROR&&++nerr<3)hls.recoverMediaError();
    else{killHls();nat()}});
   hls.attachMedia(v)}
  nerr=0;hls.loadSource(c.url);guard()})}

v.addEventListener('ended',()=>{if(!usingExo&&cur&&cur.isEp&&C.autoNextEp)playNextEp()});

function playNextEp(){
 if(!cur||!cur.isEp)return;
 const idx=data.eps.indexOf(cur);
 if(idx>=0&&idx+1<data.eps.length){toast('Sonraki bölüm: '+data.eps[idx+1].name,2500);play(data.eps[idx+1],200,false)}
 else toast('Son bölümdesiniz.');
}

function stopPlay(){
 streamOn=false;setMini(false);clearTimeout(zt);clearTimeout(wd);tok++;
 if(usingExo&&hasExo&&AT.stopExo)AT.stopExo();
 usingExo=false; document.documentElement.classList.remove('exo-on');

 v.pause();if(hls)hls.stopLoad();
 $('#spin').classList.add('hide');$('#skip-intro').classList.add('hide');
}

function zap(d){const list=curList.length?curList:data.live;if(!list.length)return;let i=list.indexOf(cur);i=(i+d+list.length)%list.length;const c=list[i];if(c.ser)return;play(c,80,isMini)}

function seek(d){
 if(!cur||!cur.vod){toast('Canlı yayında ileri/geri sarma kapalı.');return}
 if(usingExo&&hasExo){
  try{const st=JSON.parse(AT.getExoStats());if(st.dur>0){AT.seekExo(st.pos+d*1000);flash()}}catch(e){}
  return;
 }
 if(isFinite(v.duration)&&v.duration>0){v.currentTime=Math.max(0,Math.min(v.duration-1,v.currentTime+d));flash()}
}

const fm=s=>{s=Math.floor(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};
function hideCtl(){clearTimeout(it);if(mode==='play'){$('#ctl').classList.add('hide');$('#skip-intro').classList.add('hide')}}
function flash(){if(mode!=='play')return;$('#ctl').classList.remove('hide','menu');clearTimeout(it);it=setTimeout(hideCtl,4500)}
function updTiles(){$('#tlas').textContent=ASP[C.aspect];const f=!!(cur&&S.favs.includes(cur.url));$('#tlfi').textContent=f?'★':'☆';$('#tlfs').textContent=f?'Ekli':'Ekle'}

function showInfo(){const c=cur;if(!c)return;const list=curList.length?curList:data.live;const i=list.indexOf(c);
 $('#il').style.visibility=c.logo?'visible':'hidden';$('#il').src=c.logo||'';
 $('#ich-num').textContent=(i>=0&&C.numbers?(i+1):'');
 $('#ich-name').textContent=c.name;
 $('#iprog-time').textContent='';$('#in').textContent=c.group;$('#inext').textContent='';
 $('#ib i').style.width='0';$('#tm').textContent='';updTiles();
 if(mode==='play')flash();
 if(c.live&&!c.isRadio){
  const x=nn(c);if(x&&x.now){const n=Date.now()/1000,a=x.now,b=x.next;
   $('#iprog-time').textContent=hm(a.s)+' – '+hm(a.e);$('#in').textContent=a.t;
   const rem=Math.max(1,Math.round((a.e-n)/60));$('#tm').textContent=rem+' dk kaldı';
   const pct=Math.max(0,Math.min(100,(n-a.s)/(a.e-a.s)*100))+'%';
   $('#ib i').style.width=pct;
   if(b)$('#inext').textContent='Sonra: '+hm(b.s)+'  '+b.t}}}

function clk(){const n=new Date(),t=n.toLocaleTimeString('tr',{hour:'2-digit',minute:'2-digit'});$('#ic').textContent=t}
setInterval(clk,5000);clk();

let lastFrames=0,lastFrameTime=Date.now(),curFps=50;
setInterval(()=>{if(!streamOn)return;
 if(usingExo&&hasExo){
  try{
   const st=JSON.parse(AT.getExoStats());
   const posSec=(st.pos||0)/1000,durSec=(st.dur||0)/1000;
   if(cur&&cur.isEp&&durSec>0&&posSec>5&&posSec<240&&mode==='play')$('#skip-intro').classList.remove('hide');
   else $('#skip-intro').classList.add('hide');
   if($('#ctl').classList.contains('hide'))return;
   if(cur&&cur.vod&&durSec>0){$('#ib i').style.width=(posSec/durSec*100)+'%';$('#tm').textContent=fm(posSec)+' / '+fm(durSec)}
   const h=st.h||0;
   $('#tb-res').textContent=h?(h>=2160?'4K UHD':h>=1080?'1080p':h>=720?'720p':h+'p'):'--';
   $('#tb-fps').textContent=h?(st.fps||50)+' fps':'--';
   $('#tb-spd').textContent=st.br?(st.br/1000000).toFixed(1)+' Mb/sn':'ExoPlayer';
   $('#tb-aud').textContent=st.aud||'Stereo';
  }catch(e){}
  return;
 }
 const d=v.duration,f=isFinite(d)&&d>0&&cur&&cur.vod;
 if(cur&&cur.isEp&&f&&v.currentTime>5&&v.currentTime<240&&mode==='play')$('#skip-intro').classList.remove('hide');
 else $('#skip-intro').classList.add('hide');
 if($('#ctl').classList.contains('hide'))return;
 const h=v.videoHeight,resTxt=h?(h>=2160?'4K':h>=1080?'1080p':h>=720?'720p':h+'p'):(cur&&cur.isRadio?'RADYO':'--');
 if(f){$('#ib i').style.width=v.currentTime/d*100+'%';$('#tm').textContent=fm(v.currentTime)+' / '+fm(d)}
 $('#tb-res').textContent=resTxt;
 if(v.getVideoPlaybackQuality){const q=v.getVideoPlaybackQuality(),now=Date.now(),dt=(now-lastFrameTime)/1000;
  if(dt>=1&&q.totalVideoFrames>lastFrames){const fps=Math.round((q.totalVideoFrames-lastFrames)/dt);if(fps>10&&fps<=65)curFps=fps;lastFrames=q.totalVideoFrames;lastFrameTime=now}}
 $('#tb-fps').textContent=h?curFps+' fps':'--';
 let bw=netSpeedMbps;
 if(!bw&&hls&&hls.levels&&hls.currentLevel>=0&&hls.levels[hls.currentLevel]){bw=(hls.levels[hls.currentLevel].bitrate/1000000).toFixed(1)}
 $('#tb-spd').textContent=(bw?bw:'0.0')+' Mb/sn';
 $('#tb-aud').textContent=(hls&&hls.audioTracks&&hls.audioTracks[hls.audioTrack]&&hls.audioTracks[hls.audioTrack].name)||'Stereo';
},1000);

$('#ib').addEventListener('click',e=>{
 e.stopPropagation();
 if(!cur||!cur.vod)return;
 const rect=$('#ib').getBoundingClientRect();
 const ratio=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));
 if(usingExo&&hasExo){
  try{const st=JSON.parse(AT.getExoStats());if(st.dur>0){AT.seekExo(ratio*st.dur);flash()}}catch(err){}
  return;
 }
 if(isFinite(v.duration)&&v.duration>0){v.currentTime=ratio*v.duration;flash()}
});

v.addEventListener('waiting',()=>$('#spin').classList.remove('hide'));
['playing','canplay'].forEach(e=>v.addEventListener(e,()=>$('#spin').classList.add('hide')));

let tx=0,ty=0,tMoved=false;
const pbox=$('#player-box');
pbox.addEventListener('touchstart',e=>{
 if(e.target.closest('.ctls')||e.target.closest('#ib'))return;
 const t=e.touches[0];tx=t.clientX;ty=t.clientY;tMoved=false;
},{passive:true});

pbox.addEventListener('touchend',e=>{
 if(e.target.closest('.ctls')||e.target.closest('#ib'))return;
 if(mode!=='play'&&mode!=='pm')return;
 const t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;
 if(Math.abs(dy)>65&&Math.abs(dy)>Math.abs(dx)*1.6){
  tMoved=true;
  if(cur&&cur.live)zap(dy<0?1:-1);
 }else if(Math.abs(dx)>75&&Math.abs(dx)>Math.abs(dy)*1.6){
  tMoved=true;
  if(cur&&cur.vod)seek(dx>0?15:-15);
 }
},{passive:true});

pbox.addEventListener('click',e=>{
 if(tMoved||e.target.closest('.ctls')||e.target.closest('#ib')||e.target.closest('#skip-intro')||e.target.closest('#v-mini-ctrls'))return;
 if(isMini){go('play');return}
 if(mode==='pm')closeOv();else if(mode==='play')openPm();
});
$('#ctl').addEventListener('click',e=>{if(e.target===$('#ctl')&&mode==='pm')closeOv()});
window.onAppPause=()=>{if(streamOn&&!usingExo)v.pause()};
window.onAppResume=()=>{if(streamOn&&cur&&!usingExo)tune(cur,0)};

/* ================= Paneller, ExoPlayer Altyazı Seçimi & Sorumluluk Reddi ================= */
const OV={exit:'#exit',opt:'#opt',epg:'#epg',cfg:'#cfg',pm:'#ctl',qr:'#qr',catsheet:'#cat-sheet'};
let pmode='ui',opts=[];
function openOv(m,id){if(OV[mode])closeOv();pmode=mode;mode=m;if(m!=='pm')$('#ctl').classList.add('hide');
 $(id).classList.remove('hide');$('#bd').classList.toggle('hide',m==='exit'||m==='qr'||m==='pm')}
function closeOv(){Object.keys(OV).forEach(k=>{if(k!=='pm')$(OV[k]).classList.add('hide')});$('#bd').classList.add('hide');$('#ctl').classList.remove('menu');
 if(qrT){clearInterval(qrT);qrT=0;if(AT&&AT.stopServer)AT.stopServer()}
 mode=pmode==='pm'?'play':pmode;if(mode==='play')flash();else $('#ctl').classList.add('hide')}
function openExit(){openOv('exit','#exit')}
function openPm(){if(!cur)return;updTiles();$('#ctl').classList.add('menu');openOv('pm','#ctl');$('#ctl').classList.remove('hide')}
$('#bd').addEventListener('click',closeOv);

function epgRows(e,full){const n=Date.now()/1000;
 return e.map(x=>{const cu=x.s<=n&&x.e>n;return `<div class="ep${cu?' cur':''}"><time>${hm(x.s)} – ${hm(x.e)}</time><div><b>${esc(x.t)}</b>${full&&x.d?`<small>${esc(x.d)}</small>`:''}</div></div>`}).join('')}
function openEpg(c){c=c||cur;if(!c){toast('Önce bir kanal seçin.');return}
 openOv('epg','#epg');const p=$('#epg'),h=`<div class="dh"><b>${esc(c.name)}</b><span class="btn" data-a="close">✕</span></div>`;
 if(!c.live){p.innerHTML=h+'<div class="m">TV rehberi yalnızca canlı kanallarda var.</div>';return}
 p.innerHTML=h+'<div class="m">Yükleniyor…</div>';
 progs(c,30).then(e=>{if(mode!=='epg')return;p.innerHTML=h+(e.length?epgRows(e,true):'<div class="m">Bu kanal için program bilgisi yok.</div>')})}

function openOpt(){
 opts=[];
 const add=(g,l,fn)=>opts.push({g:g,l:l,fn:fn});

 if(usingExo&&hasExo&&AT.getExoTracks){
  try{
   const trs=JSON.parse(AT.getExoTracks());
   add('Altyazı','Altyazı Kapalı',()=>AT.selectExoTrack(-1,-1,true));
   trs.filter(t=>t.type==='text').forEach(t=>add('Altyazı',t.label+(t.selected?' ✓':''),()=>AT.selectExoTrack(t.gi,t.ti,false)));
   trs.filter(t=>t.type==='audio').forEach(t=>add('Ses Parçası',t.label+(t.selected?' ✓':''),()=>AT.selectExoTrack(t.gi,t.ti,false)));
  }catch(e){}
 }else{
  const st=[...(v.textTracks||[])];
  add('Altyazı','Altyazı Kapalı',()=>{st.forEach(t=>t.mode='disabled');if(hls)hls.subtitleTrack=-1});
  if(hls&&hls.subtitleTracks&&hls.subtitleTracks.length){
   hls.subtitleTracks.forEach((t,i)=>add('Altyazı',(t.name||t.lang||'Altyazı '+(i+1)),()=>{hls.subtitleDisplay=true;hls.subtitleTrack=i}));
  }
  st.forEach((t,i)=>add('Altyazı',t.label||t.language||'Gömülü Altyazı '+(i+1),()=>{st.forEach(x=>x.mode='disabled');t.mode='showing'}));
  const at=hls&&hls.audioTracks&&hls.audioTracks.length?hls.audioTracks:[...(v.audioTracks||[])];
  if(at.length>0)at.forEach((t,i)=>add('Ses Parçası',t.name||t.label||t.lang||t.language||'Ses '+(i+1),()=>{if(hls&&hls.audioTracks.length)hls.audioTrack=i;else[...v.audioTracks].forEach((x,j)=>x.enabled=j===i)}));
 }

 if(!usingExo&&hls&&hls.levels&&hls.levels.length>1){
  const n=hls.levels.length;
  add('Görüntü Kalitesi','En yüksek (4K / FHD)',()=>{C.qm='max';save();qs='max';hls.currentLevel=n-1});
  add('Görüntü Kalitesi','Otomatik (Hıza göre)',()=>{C.qm='auto';save();qs='user';hls.currentLevel=-1});
  hls.levels.forEach((l,i)=>add('Görüntü Kalitesi',l.height?l.height+'p':Math.round(l.bitrate/1e6)+' Mb/s',()=>{qs='user';hls.currentLevel=i}));
 }

 let g='',h='<div class="dh"><b>Altyazı · Ses · Kalite</b><span class="btn" data-a="close">✕</span></div>';
 opts.forEach((o,i)=>{if(o.g!==g){g=o.g;h+='<div class="g">'+g+'</div>'}h+=`<div class="row" data-a="opt" data-i="${i}"><b>${esc(o.l)}</b></div>`});
 $('#opt').innerHTML=h;openOv('opt','#opt');
}

const cfgVal=k=>{const r=RW[k];return r[2]?r[2](C[k]):String(C[k])};
function cfgSide(){return SECS.map((s,i)=>`<div class="sbi${i===cfgSec?' on':''}" data-a="csec" data-i="${i}"><i>${s.i}</i>${s.t}</div>`).join('')}
function cfgBody(){
 let html=SECS[cfgSec].r.map(k=>{
  if(k[0]==='@')return `<div class="row" data-a="cact" data-k="${k}"><div><b>${ACT[k]}</b>${k==='@epgnow'?'<small id="xepgnow"></small>':''}</div></div>`;
  const r=RW[k];
  if(r[1]==='text')return `<label style="margin-top:.6rem">${r[0]}</label><input readonly data-k="${k}" value="${esc(C[k])}" placeholder="${esc(r[2])}">`;
  return `<div class="row" data-a="cfg" data-k="${k}"><b>${r[0]}</b><span class="val"><span class="ar" data-d="-1">◀</span><em>${esc(cfgVal(k))}</em><span class="ar" data-d="1">▶</span></span></div>`;
 }).join('');

 if(cfgSec===4){
  html+=`<div class="disclaimer-box"><b>⚖️ YASAL UYARI VE SORUMLULUK REDDİ</b><br><br>
  IMAX Player (v${VER}) yalnızca kullanıcının kendi eklediği M3U/Xtream çalma listelerini ve açık kaynaklı radyo akışlarını oynatmaya yarayan bir medya oynatıcıdır.<br><br>
  Uygulama hiçbir TV kanalı, film, dizi veya telif hakkıyla korunan medya içeriği barındırmaz, sağlamaz ve dağıtmaz. Eklenen listelerin yasal sorumluluğu tamamen kullanıcıya aittir.</div>`;
 }
 return html;
}
function renderCfg(){$('#cfg').innerHTML=`<div class="sh"><img class="lg0" src="img/logo.png"><b>Ayarlar</b><span class="sp"></span><span class="btn" data-a="close">✕ Kapat</span></div><div class="sw"><div class="sb">${cfgSide()}</div><div class="sc">${cfgBody()}</div></div>`;updEpgInfo()}
function openCfg(){renderCfg();openOv('cfg','#cfg')}
function changeCfg(k,d){const r=RW[k];if(!r)return;const o=r[1];let i=o.indexOf(C[k]);i=(i+d+o.length)%o.length;C[k]=o[i];save();applyCfg();
 const em=document.querySelector(`#cfg [data-k="${k}"] em`);if(em)em.textContent=cfgVal(k);
 if(k==='engine'||k==='buf'){if(streamOn&&cur){killHls();tune(cur,0)}}
 else if(k==='qm'&&!usingExo&&hls&&hls.levels.length>1){qs=C.qm==='max'?'max':'user';hls.currentLevel=C.qm==='max'?hls.levels.length-1:-1}
 else if(k==='epgOn'||k==='epgShift'){clearTimeout(window._ec);window._ec=setTimeout(()=>{EP.n=0;loadEpg(true)},900)}
 if(k==='aspect')updTiles()}

function cfgAction(k){
 if(k==='@epgnow'){toast('Rehber güncelleniyor…');EP.n=0;loadEpg(true)}
 else if(k==='@qr'){closeOv();openQr()}
 else if(k==='@reload'){const l=S.lists.find(x=>x.id===S.active);closeOv();if(l)loadList(l);else toast('Aktif liste yok.')}
 else if(k==='@lists'){closeOv();if(streamOn)stopPlay();go('setup');renderSetup()}
 else if(k==='@clrlive'){
  const liveUrls=new Set(data.live.map(x=>x.url));
  S.recent=S.recent.filter(u=>!liveUrls.has(u));save();toast('Canlı TV geçmişi temizlendi.');
 }
 else if(k==='@clrvod'){
  const vodUrls=new Set(data.vod.map(x=>x.url));
  S.recent=S.recent.filter(u=>!vodUrls.has(u));save();toast('Film geçmişi temizlendi.');
 }
 else if(k==='@clrser'){
  const serUrls=new Set(data.series.concat(data.eps).map(x=>x.url));
  S.recent=S.recent.filter(u=>!serUrls.has(u)&&!u.includes('/series/'));save();toast('Dizi geçmişi temizlendi.');
 }
 else if(k==='@reset'){Object.assign(C,DEF);save();applyCfg();renderCfg();toast('Ayarlar varsayılana döndü.')}
 else if(k==='@about'){cfgSec=4;renderCfg();toast('Sorumluluk reddi aşağıda görüntüleniyor.',3500)}
}

function drawQr(u){const m=(AT.qr(u)||'').trim().split('\n'),n=m.length;if(!n||n<2)return;
 const s=Math.max(4,Math.floor(300/(n+4))),z=(n+4)*s,cv=$('#qrc'),x=cv.getContext('2d');cv.width=cv.height=z;
 x.fillStyle='#fff';x.fillRect(0,0,z,z);x.fillStyle='#000';
 for(let y=0;y<n;y++)for(let i=0;i<m[y].length;i++)if(m[y][i]==='1')x.fillRect((i+2)*s,(y+2)*s,s,s)}
function openQr(){if(!AT||!AT.startServer){toast('QR ile ekleme yalnızca Android uygulamasında çalışır.',4000);return}
 const u=AT.startServer();if(!u){toast('Yerel ağ adresi bulunamadı.',5000);return}
 openOv('qr','#qr');$('#qru').textContent=u;$('#qrs').textContent='Telefondan gönderim bekleniyor…';drawQr(u);
 clearInterval(qrT);qrT=setInterval(()=>{const r=AT.pollImport();if(!r)return;let o;try{o=JSON.parse(r)}catch(e){return}
  clearInterval(qrT);qrT=0;AT.stopServer();closeOv();importList(o)},1500)}
function importList(o){const l={id:Date.now(),type:o.type==='xt'?'xt':'m3u',name:(o.name||'').trim()||'Telefon listesi'};
 if(l.type==='m3u'){l.url=(o.url||'').trim();if(!l.url)return toast('Telefondan boş adres geldi.')}
 else{l.host=(o.host||'').trim();l.user=(o.user||'').trim();l.pass=o.pass||'';if(!l.host||!l.user||!l.pass)return toast('Xtream bilgileri eksik geldi.')}
 S.lists.push(l);save();renderSetup();toast('Liste telefondan alındı.');loadList(l)}

/* ================= Geri Tuşu & Klavye ================= */
function exitApp(){if(AT){AT.exit();return}try{window.close()}catch(e){}}
function askExit(){if(!AT||!C.confirmExit){exitApp();return}openExit()}
let sb=0,lb=0;
function back(){
 if(OV[mode])return closeOv();
 if(mode==='play'){if(cur&&cur.live&&!cur.isRadio){go('ui');return}stopPlay();go('ui');return}
 if(mode==='setup'){if(hasData())return go('home');if(Date.now()-sb<3000)return askExit();sb=Date.now();toast('Çıkmak için tekrar Geri tuşuna basın.',3000);return}
 if(mode==='ui'){
  if(tab==='eps'){setTab('series');return}
  if((tab==='live'||(tab==='radio'&&radioMode==='panel'))&&cat!==null){stopPlay();cat=null;setTab(tab);return}
  stopPlay();go('home');return;
 }
 askExit();
}

function startEdit(i){i.readOnly=false;i.focus();try{i.setSelectionRange(i.value.length,i.value.length)}catch(e){}}
function endEdit(i){if(!document.body.classList.contains('mob'))i.readOnly=true;i.blur();if(i.id==='q'){renderList();setTimeout(()=>{const f=document.querySelector('.ch,.pc');f&&f.focus()},60)}}
document.addEventListener('focusout',e=>{if(e.target.tagName==='INPUT'&&!document.body.classList.contains('mob'))e.target.readOnly=true});
document.addEventListener('click',e=>{const i=e.target.closest&&e.target.closest('input');if(i&&i.readOnly)startEdit(i)});

document.addEventListener('focusout',e=>{if(e.target.tagName==='INPUT')e.target.readOnly=true});
document.addEventListener('click',e=>{const i=e.target.closest&&e.target.closest('input');if(i&&i.readOnly)startEdit(i)});
document.addEventListener('change',e=>{const i=e.target;if(i.dataset&&i.dataset.k==='epgUrl'){C.epgUrl=i.value.trim();save();EP.n=0;loadEpg(true)}});
$('#q').addEventListener('input',()=>{clearTimeout(window._qt);window._qt=setTimeout(()=>{if(tab==='radio'&&radioMode==='web')loadWebRadios($('#q').value.trim());else renderList()},350)});
$('#q-cat').addEventListener('input',()=>{clearTimeout(window._qct);window._qct=setTimeout(()=>renderCatSheetList($('#q-cat').value.trim().toLowerCase()),150)});

document.addEventListener('keydown',e=>{const k=e.keyCode,a=document.activeElement,inp=a&&a.tagName==='INPUT'&&!a.readOnly;
 if(splashOn){e.preventDefault();endSplash();return}
 if(inp&&(k===461||k===27||k===13)){e.preventDefault();endEdit(a);return}
 if(k===461||k===27||e.key==='GoBack'||(k===8&&!inp)){e.preventDefault();if(e.repeat||Date.now()-lb<350)return;lb=Date.now();back();return}
});

/* ================= Dokunmatik / Tıklama Olayları ================= */
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a;
 if(a==='type'){stype=t.dataset.t;$$('[data-a=type]').forEach(b=>b.classList.toggle('on',b===t));$('#gm').classList.toggle('hide',stype!=='m3u');$('#gx').classList.toggle('hide',stype!=='xt')}
 else if(a==='add')addList();
 else if(a==='open')loadList(S.lists[+t.dataset.i]);
 else if(a==='del'){S.lists.splice(+t.dataset.i,1);save();renderSetup()}
 else if(a==='tab'){
  const h=t.dataset.t;
  if(streamOn&&h!=='live')stopPlay();
  if(h==='home')go('home');else{if(mode!=='ui')go('ui');setTab(h)}
 }
 else if(a==='rmode'){
  radioMode=t.dataset.m;
  $$('#radio-tabs .btn').forEach(b=>b.classList.toggle('on',b.dataset.m===radioMode));
  setTab('radio');
 }
 else if(a==='playmatch'){
  const ch=findSportChannel(t.dataset.kw);
  if(ch){
   tab='live';cat='all';setNav('live');
   $('#live-cat-bar').classList.remove('hide');
   $('#cur-cat-name').textContent='Spor Kanalları';
   $('#m-title').textContent=ch.name;
   startPlay(ch,true);
   renderList();
  }else{
   toast('Bu maç için panelinizde eşleşen spor kanalı bulunamadı.');
  }
 }
 else if(a==='mback')back();
 else if(a==='catsheet')openCatSheet();
 else if(a==='selcat'){
  if(OV[mode])closeOv();
  const k=t.dataset.k;
  if(k==='fav'){tab='fav';cat='all';$('#m-title').textContent='Favori Kanallar';$('#live-cat-bar').classList.add('hide');renderList();return}
  cat=k;
  if(tab==='live'||tab==='radio'){
   $('#live-cat-bar').classList.remove('hide');
   $('#cur-cat-name').textContent=(k==='all'?'Tümü':k);
   $('#m-title').textContent=(k==='all'?(tab==='radio'?'Radyo':'Canlı TV'):k);
  }else{
   $('#vod-cat-name').textContent=(k==='all'?'Tümü':k);
  }
  renderList();
 }
 else if(a==='search'){
  if(mode!=='ui'){go('ui');setTab('live');cat='all'}
  $('#search-bar').classList.remove('hide');
  setTimeout(()=>startEdit($('#q')),50);
 }
 else if(a==='closeSearch'){$('#search-bar').classList.add('hide');$('#q').value='';if(tab==='radio'&&radioMode==='web')loadWebRadios('');else renderList()}
 else if(a==='refresh'){const l=S.lists.find(x=>x.id===S.active);if(l)loadList(l);else toast('Yüklü liste yok.')}
 else if(a==='qr')openQr();
 else if(a==='rowfav'){e.stopPropagation();const c=curList[+t.dataset.i];if(c){toggleFav(c);renderList()}}
 else if(a==='ch'){
  const c=curList[+t.dataset.i];if(!c)return;
  if(c.ser){openSeries(c);return}
  if(c.live&&!c.isRadio){
   startPlay(c,true);
   renderList();
  }else{
   startPlay(c,false);
  }
 }
 else if(a==='home'){const h=t.dataset.t;if(h==='cfg')openCfg();else if(h==='lists'){stopPlay();go('setup');renderSetup()}else if(h==='qr')openQr();else{go('ui');setTab(h)}}
 else if(a==='cfgopen')openCfg();
 else if(a==='plat'){go('ui');setTab('vod');$('#search-bar').classList.remove('hide');$('#q').value=t.dataset.q;renderList()}
 else if(a==='recplay'){const c=all().concat(data.eps).find(x=>x.url===t.dataset.u);if(c){if(c.ser)openSeries(c);else startPlay(c,false)}}
 else if(a==='recdel'){e.stopPropagation();S.recent=S.recent.filter(u=>u!==t.dataset.u);save();renderHome()}
 else if(a==='pfull'){go('play')}
 else if(a==='pback'){if(cur&&cur.live&&!cur.isRadio)go('ui');else{stopPlay();go('ui')}}
 else if(a==='seekb')seek(-15);
 else if(a==='seekf')seek(15);
 else if(a==='skipintro'){seek(85);$('#skip-intro').classList.add('hide');toast('Jenerik atlandı (+85 sn)')}
 else if(a==='nextep')playNextEp();
 else if(a==='ppause'){
  if(usingExo&&hasExo){
   try{const st=JSON.parse(AT.getExoStats());if(st.paused){AT.resumeExo();$('#tlpi').textContent='❚❚';$('#tlpt').textContent='Duraklat'}else{AT.pauseExo();$('#tlpi').textContent='▶';$('#tlpt').textContent='Oynat'}}catch(e){}
  }else{
   if(v.paused){v.play();$('#tlpi').textContent='❚❚';$('#tlpt').textContent='Duraklat'}else{v.pause();$('#tlpi').textContent='▶';$('#tlpt').textContent='Oynat'}
  }
 }
 else if(a==='preload'){closeOv();if(cur)tune(cur,0);toast('Yayın yenileniyor…')}
 else if(a==='csec'){cfgSec=+t.dataset.i;renderCfg()}
 else if(a==='cfg')changeCfg(t.dataset.k,e.target.closest('.ar')&&e.target.closest('.ar').dataset.d==='-1'?-1:1);
 else if(a==='cact')cfgAction(t.dataset.k);
 else if(a==='close'||a==='stay')closeOv();
 else if(a==='zprev')zap(-1);
 else if(a==='znext')zap(1);
 else if(a==='quit')exitApp();
 else if(a==='opt'){const o=opts[+t.dataset.i];closeOv();o&&o.fn();o&&toast(o.g+': '+o.l)}
 else if(a==='pfav')toggleFav(cur);
 else if(a==='pepg')openEpg(cur);
 else if(a==='popt')openOpt();
 else if(a==='pcfg')openCfg();
 else if(a==='paspect'){const o=['fit','fill','zoom'];C.aspect=o[(o.indexOf(C.aspect)+1)%3];save();applyCfg();updTiles();toast('Görüntü: '+ASP[C.aspect])}
 else if(a==='pext'){if(!cur)return;if(!AT||!AT.openExternal)return toast('Harici oynatıcı yalnızca Android uygulamasında çalışır.');
  const key=C.player==='internal'?'sys':C.player,c=cur;closeOv();stopPlay();openExt(c,key,false)}});

/* ================= Başlangıç ================= */
try{history.pushState(null,'',location.href);window.addEventListener('popstate',()=>{history.pushState(null,'',location.href);back()})}catch(e){}
applyCfg();renderSetup();
setTimeout(endSplash,3500);$('#splash').addEventListener('click',endSplash);
const last=S.lists.find(l=>l.id===S.active);
if(last)loadList(last);else{boot=false;go('setup')}

/* === Liste Ekleme & Xtream Geçiş Kesin Çözüm === */
window.stype = window.stype || 'm3u';
function startEdit(i){if(!i)return;i.removeAttribute('readonly');i.readOnly=false;i.focus()}
setInterval(()=>{document.querySelectorAll('input[readonly]').forEach(x=>{x.removeAttribute('readonly');x.readOnly=false})},400);

function switchSetupTab(toXt){
  window.stype = toXt ? 'xt' : 'm3u';
  const btns = document.querySelectorAll('#setup .seg span, #setup .seg button, [data-a="type"]');
  btns.forEach(b=>{
    const isXtBtn = b.dataset.t==='xt' || /xtream/i.test(b.textContent);
    b.classList.toggle('on', toXt ? isXtBtn : !isXtBtn);
  });
  const gm = document.getElementById('gm');
  const gx = document.getElementById('gx');
  if(gm) gm.classList.toggle('hide', toXt);
  if(gx) gx.classList.toggle('hide', !toXt);
}

function handleSetupTap(e){
  const inp = e.target.closest('input');
  if(inp){inp.removeAttribute('readonly');inp.readOnly=false;inp.focus();return}
  const t = e.target.closest('[data-a], .seg span, .seg button, .btn');
  if(!t) return;
  const a = t.dataset.a || '';
  const txt = t.textContent || '';
  if(a==='type' || /xtream|m3u/i.test(txt)){
    e.preventDefault();
    e.stopPropagation();
    const toXt = t.dataset.t==='xt' || /xtream/i.test(txt);
    switchSetupTab(toXt);
  }
  else if(a==='add' || /kaydet/i.test(txt)){
    e.preventDefault();
    if(typeof addList==='function') addList();
  }
  else if(a==='qr' || /qr/i.test(txt)){
    e.preventDefault();
    if(typeof openQr==='function') openQr();
  }
  else if(a==='open'){if(typeof loadList==='function') loadList(S.lists[+t.dataset.i])}
  else if(a==='del'){S.lists.splice(+t.dataset.i,1);save();if(typeof renderSetup==='function') renderSetup()}
}
document.addEventListener('touchend', handleSetupTap, {capture:true, passive:false});
document.addEventListener('click', handleSetupTap, true);
/* === Garantili Liste Kaydetme Fonksiyonu === */
window.saveMyList = function() {
  const isXt = document.getElementById('btn-xt').classList.contains('on');
  const name = (document.getElementById('fn').value || '').trim() || 'Listem';
  const l = { id: Date.now(), type: isXt ? 'xt' : 'm3u', name: name };
  if (!isXt) {
    l.url = (document.getElementById('fu').value || '').trim();
    if (!l.url) return toast('Lütfen M3U adresini girin.');
  } else {
    l.host = (document.getElementById('fh').value || '').trim();
    l.user = (document.getElementById('fx').value || '').trim();
    l.pass = (document.getElementById('fp').value || '').trim();
    if (!l.host || !l.user || !l.pass) return toast('Sunucu, kullanıcı adı ve şifre eksiksiz girilmelidir.');
  }
  S.lists.push(l);
  save();
  if (typeof renderSetup === 'function') renderSetup();
  toast('Liste kaydedildi ve yükleniyor...');
  if (typeof loadList === 'function') loadList(l);
};
