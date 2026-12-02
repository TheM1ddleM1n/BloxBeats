// ==UserScript==
// @name         BloxBeats
// @namespace    music4life
// @version      3.7
// @description  A minimal Youtube music overlay for miniblox
// @author       TheM1ddleM1n
// @match        https://miniblox.io/*
// @grant        none
// ==/UserScript==

(function() {
'use strict';
const QK = 'bloxbeats-queue';
const CK = 'bloxbeats-oembed-cache';
const CLIM = 200;

let rawQ, rawC;
try { rawQ = JSON.parse(localStorage.getItem(QK) || '[]'); } catch { rawQ = []; }
try { rawC = JSON.parse(localStorage.getItem(CK) || '{}'); } catch { rawC = {}; }

let cache = rawC;
let queue = rawQ;
let storageOk = true;

function warnStorage() {
  if (!storageOk) return;
  storageOk = false;
  els.msgBanner.textContent = 'storage unavailable, changes will not be saved';
  els.msgBanner.style.display = 'block';
}

function saveQ() {
  try {
    localStorage.setItem(QK, JSON.stringify(queue));
    if (!storageOk) { storageOk = true; els.msgBanner.style.display = 'none'; }
  } catch {
    warnStorage();
  }
}

function saveC() {
  const k = Object.keys(cache);
  if (k.length > CLIM) k.slice(0, k.length - CLIM).forEach(x => delete cache[x]);
  try {
    localStorage.setItem(CK, JSON.stringify(cache));
    if (!storageOk) { storageOk = true; els.msgBanner.style.display = 'none'; }
  } catch {
    warnStorage();
  }
}

const ID_RE = [
  /(?:youtube\.com\/watch\?v=)([\w-]{11})/,
  /(?:youtu\.be\/)([\w-]{11})/,
  /(?:youtube\.com\/embed\/)([\w-]{11})/,
  /(?:youtube\.com\/shorts\/)([\w-]{11})/
];

function extractId(url) {
  for (const r of ID_RE) { const m = url.match(r); if (m) return m[1]; }
  return null;
}

function hue(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = s.charCodeAt(i) + ((h << 5) - h);
  return Math.abs(h) % 360;
}

function fmt(s) {
  if (!isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${sec < 10 ? '0' : ''}${sec}`;
}

const ic = {
  play: '<svg viewBox="0 0 24 24" width="21" height="21"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="21" height="21"><path fill="currentColor" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
  repeat: '<svg viewBox="0 0 24 24" width="17" height="17"><path fill="currentColor" d="M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z"/></svg>',
  heart: '<svg viewBox="0 0 24 24" width="17" height="17"><path fill="none" stroke="currentColor" stroke-width="2" d="M12 21s-7-4.6-9.5-8.5C.7 9.3 2 5.5 6 5c2.2-.3 3.8 1 6 3.2C14.2 6 15.8 4.7 18 5c4 .5 5.3 4.3 3.5 7.5C19 16.4 12 21 12 21z"/></svg>',
  load: '<svg viewBox="0 0 24 24" width="17" height="17"><path fill="currentColor" d="M19 13v6H5v-6H3v8h18v-8zm-8-11v13.17l-4.59-4.58L5 12l7 7 7-7-1.41-1.41L13 15.17V2z"/></svg>',
  list: '<svg viewBox="0 0 24 24" width="17" height="17"><path fill="currentColor" d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z"/></svg>',
  note: '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3z"/></svg>'
};

const st = document.createElement('style');
st.textContent = `.bb-fc{display:flex;align-items:center;justify-content:center}
#bb-root{position:fixed;bottom:24px;right:24px;width:420px;background:#0a0a0a;border:1px solid rgba(255,255,255,.08);border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.55);font-family:'Segoe UI',sans-serif;color:#fff;z-index:99999;overflow:hidden;user-select:none;contain:layout style}
#bb-bar{display:flex;align-items:center;gap:14px;padding:16px 18px;cursor:move}
#bb-mount{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden}
#bb-thumbwrap{width:52px;height:52px;border-radius:50%;background:#161616;flex-shrink:0;box-shadow:0 0 13px var(--bb-glow,rgba(231,76,60,.4));overflow:hidden}
#bb-thumb{width:100%;height:100%;object-fit:cover;display:none}
#bb-thumbicon{color:#444}
#bb-info{flex:1;min-width:0}
#bb-title{font-size:18px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--bb-primary,#fff)}
#bb-meta{display:flex;align-items:baseline;gap:8px;margin-top:2px}
#bb-artist{font-size:14px;color:#999;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:155px}
#bb-timelabel{font-size:13px;color:#555;flex-shrink:0}
#bb-controls{display:flex;align-items:center;gap:9px;flex-shrink:0}
#bb-controls button{background:none;border:none;color:#999;cursor:pointer;padding:6px;border-radius:6px;transition:color .15s,background .15s}
#bb-controls button:hover{color:var(--bb-primary,#fff);background:rgba(255,255,255,.06)}
#bb-playbtn{color:#fff!important}
#bb-playbtn:hover{color:#ddd!important}
#bb-repeatbtn.active,#bb-favbtn.active,#bb-listbtn.active{color:var(--bb-primary,#e74c3c)}
#bb-favbtn.active svg path{fill:currentColor}
#bb-progressbar{width:100%;height:4px;background:#1a1a1a;cursor:pointer}
#bb-progressfill{height:100%;width:0%;background:var(--bb-primary,#e74c3c);will-change:width}
#bb-urlwrap{display:flex;padding:11px 14px;border-top:1px solid rgba(255,255,255,.06)}
#bb-urlinput{flex:1;background:#161616;border:1px solid rgba(255,255,255,.07);color:#ccc;padding:9px 11px;font-size:13px;border-radius:6px 0 0 6px;outline:none;min-width:0}
#bb-loadbtn{background:var(--bb-primary,#e74c3c);color:#000;border:none;padding:9px 13px;border-radius:0 6px 6px 0;cursor:pointer;flex-shrink:0}
#bb-queue{max-height:0;overflow-y:auto;transition:max-height .2s ease;border-top:1px solid transparent;contain:content}
#bb-queue.open{max-height:220px;border-top:1px solid rgba(255,255,255,.06)}
#bb-queue::-webkit-scrollbar{width:3px}
#bb-queue::-webkit-scrollbar-thumb{background:var(--bb-primary,#e74c3c)}
.bb-row{display:flex;align-items:center;gap:11px;padding:9px 16px;cursor:pointer;border-bottom:1px solid #141414}
.bb-row:hover{background:#131313}
.bb-row img{width:32px;height:32px;border-radius:5px;object-fit:cover;background:#1a1a1a;flex-shrink:0}
.bb-row-text{flex:1;min-width:0}
.bb-row-name{font-size:14px;color:#ddd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bb-row-fav{background:none;border:none;cursor:pointer;font-size:14px;color:#444;flex-shrink:0}
.bb-row-fav.active{color:#e74c3c}
.bb-row-rm{color:#444;flex-shrink:0;background:none;border:none;cursor:pointer;font-size:14px}
.bb-row-rm:hover{color:#e74c3c}
#bb-msg{padding:14px;text-align:center;font-size:12px;color:#444}
#bb-storagewarn{display:none;padding:8px 14px;text-align:center;font-size:12px;color:#e74c3c;background:rgba(231,76,60,.08);border-top:1px solid rgba(231,76,60,.2)}`;
document.head.appendChild(st);

const root = document.createElement('div');
root.id = 'bb-root';
root.innerHTML = `<div id="bb-mount"></div>
<div id="bb-bar">
<div id="bb-thumbwrap" class="bb-fc"><img id="bb-thumb" src="" alt="" fetchpriority="high" loading="eager"/><div id="bb-thumbicon" class="bb-fc">${ic.note}</div></div>
<div id="bb-info"><div id="bb-title">nothing loaded</div><div id="bb-meta"><span id="bb-artist">paste a link below</span><span id="bb-timelabel">0:00 / 0:00</span></div></div>
<div id="bb-controls"><button id="bb-repeatbtn">${ic.repeat}</button><button id="bb-playbtn">${ic.play}</button><button id="bb-favbtn">${ic.heart}</button><button id="bb-listbtn">${ic.list}</button></div>
</div>
<div id="bb-progressbar"><div id="bb-progressfill"></div></div>
<div id="bb-urlwrap"><input id="bb-urlinput" type="text" placeholder="paste youtube link..." autocomplete="off" spellcheck="false"/><button id="bb-loadbtn">${ic.load}</button></div>
<div id="bb-queue"><div id="bb-msg">no songs yet</div></div>
<div id="bb-storagewarn"></div>`;
document.body.appendChild(root);

const qs = s => root.querySelector(s);
const els = {
  mount: qs('#bb-mount'),
  bar: qs('#bb-bar'),
  thumb: qs('#bb-thumb'),
  thumbIcon: qs('#bb-thumbicon'),
  title: qs('#bb-title'),
  artist: qs('#bb-artist'),
  timeLabel: qs('#bb-timelabel'),
  progressBar: qs('#bb-progressbar'),
  progressFill: qs('#bb-progressfill'),
  playBtn: qs('#bb-playbtn'),
  repeatBtn: qs('#bb-repeatbtn'),
  favBtn: qs('#bb-favbtn'),
  listBtn: qs('#bb-listbtn'),
  urlInput: qs('#bb-urlinput'),
  loadBtn: qs('#bb-loadbtn'),
  queueEl: qs('#bb-queue'),
  msgBanner: qs('#bb-storagewarn')
};

let player = null, ready = false, pendingId = null, curId = null;
let playing = false, repeatOn = false, rafId = null, queueOpen = false;
let lastTime = '', lastPct = -1;

function accent(id) {
  const c = `hsl(${hue(id)},78%,58%)`;
  root.style.setProperty('--bb-primary', c);
  root.style.setProperty('--bb-glow', c);
}

function findQ(id) { return queue.find(x => x.id === id); }

function updateFav() {
  const e = findQ(curId);
  els.favBtn.classList.toggle('active', !!(e && e.fav));
}

function renderQueue() {
  if (!queue.length) {
    els.queueEl.innerHTML = '<div id="bb-msg">no songs yet</div>';
    return;
  }
  const frag = document.createDocumentFragment();
  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    const row = document.createElement('div');
    row.className = 'bb-row';
    row.dataset.id = item.id;
    const img = document.createElement('img');
    img.src = `https://i.ytimg.com/vi/${item.id}/default.jpg`;
    img.width = 32;
    img.height = 32;
    img.loading = 'lazy';
    const txt = document.createElement('div');
    txt.className = 'bb-row-text';
    const name = document.createElement('div');
    name.className = 'bb-row-name';
    name.textContent = item.title;
    txt.appendChild(name);
    const fav = document.createElement('button');
    fav.className = 'bb-row-fav' + (item.fav ? ' active' : '');
    fav.innerHTML = ic.heart;
    const rm = document.createElement('button');
    rm.className = 'bb-row-rm';
    rm.textContent = '\u2715';
    row.appendChild(img);
    row.appendChild(txt);
    row.appendChild(fav);
    row.appendChild(rm);
    frag.appendChild(row);
  }
  els.queueEl.innerHTML = '';
  els.queueEl.appendChild(frag);
}

els.queueEl.addEventListener('click', e => {
  const row = e.target.closest('.bb-row');
  if (!row) return;
  const id = row.dataset.id;
  if (e.target.closest('.bb-row-rm')) {
    queue = queue.filter(x => x.id !== id);
    saveQ();
    renderQueue();
    return;
  }
  if (e.target.closest('.bb-row-fav')) {
    const item = findQ(id);
    if (!item) return;
    item.fav = !item.fav;
    saveQ();
    e.target.closest('.bb-row-fav').classList.toggle('active', item.fav);
    updateFav();
    return;
  }
  const item = findQ(id);
  if (item) loadById(item.id, item.title, item.artist);
});

function toggleFav() {
  const e = findQ(curId);
  if (!e) return;
  e.fav = !e.fav;
  saveQ();
  updateFav();
  if (queueOpen) renderQueue();
}

function toggleQueue() {
  queueOpen = !queueOpen;
  els.queueEl.classList.toggle('open', queueOpen);
  els.listBtn.classList.toggle('active', queueOpen);
  if (queueOpen) renderQueue();
}

function addToQueue(id, title, artist) {
  if (findQ(id)) return;
  queue.push({ id, title, artist, fav: false });
  saveQ();
  if (queueOpen) renderQueue();
}

function tick() {
  if (!player || !player.getCurrentTime) { rafId = null; return; }
  const c = player.getCurrentTime(), t = player.getDuration();
  const txt = `${fmt(c)} / ${fmt(t)}`;
  if (txt !== lastTime) { els.timeLabel.textContent = txt; lastTime = txt; }
  const pct = t > 0 ? (c / t) * 100 : 0;
  const rpct = Math.round(pct * 10) / 10;
  if (rpct !== lastPct) { els.progressFill.style.width = rpct + '%'; lastPct = rpct; }
  if (playing) rafId = requestAnimationFrame(tick);
}

function startTick() {
  if (rafId) return;
  rafId = requestAnimationFrame(tick);
}

function stopTick() {
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopTick(); else if (playing) startTick();
});

function nowPlaying(id, title, artist) {
  curId = id;
  els.title.textContent = title;
  els.artist.textContent = artist || 'unknown artist';
  els.thumb.src = `https://i.ytimg.com/vi/${id}/default.jpg`;
  els.thumb.style.display = 'block';
  els.thumbIcon.style.display = 'none';
  els.timeLabel.textContent = '0:00 / 0:00';
  els.progressFill.style.width = '0%';
  lastTime = '0:00 / 0:00'; lastPct = 0;
  accent(id);
  updateFav();
}

const inflight = new Set();

function fetchMeta(id, cb) {
  if (cache[id]) { cb(cache[id].title, cache[id].author); return; }
  if (inflight.has(id)) return;
  inflight.add(id);
  fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`)
    .then(r => r.json())
    .then(d => {
      const title = d.title || id, author = d.author_name || 'unknown artist';
      cache[id] = { title, author };
      saveC();
      inflight.delete(id);
      cb(title, author);
    })
    .catch(() => { inflight.delete(id); cb(id, 'unknown artist'); });
}

function loadById(id, kt, ka) {
  pendingId = id;
  if (kt) {
    nowPlaying(id, kt, ka);
    addToQueue(id, kt, ka);
  } else if (cache[id]) {
    nowPlaying(id, cache[id].title, cache[id].author);
    addToQueue(id, cache[id].title, cache[id].author);
  } else {
    nowPlaying(id, 'loading...', '');
    fetchMeta(id, (title, author) => {
      if (pendingId === id) { nowPlaying(id, title, author); addToQueue(id, title, author); }
    });
  }
  if (ready && player) player.loadVideoById(id);
}

function onReady() { ready = true; if (pendingId) player.loadVideoById(pendingId); }

function onState(e) {
  const S = window.YT.PlayerState;
  if (e.data === S.PLAYING) {
    playing = true;
    els.playBtn.innerHTML = ic.pause;
    startTick();
  } else if (e.data === S.PAUSED) {
    playing = false;
    els.playBtn.innerHTML = ic.play;
    stopTick();
  } else if (e.data === S.ENDED) {
    playing = false;
    els.playBtn.innerHTML = ic.play;
    stopTick();
    if (repeatOn && curId) player.loadVideoById(curId);
  }
}

function createPlayer() {
  player = new window.YT.Player(els.mount, {
    height: '1', width: '1',
    playerVars: { autoplay: 0, controls: 0, disablekb: 1, modestbranding: 1, rel: 0 },
    events: { onReady, onStateChange: onState }
  });
}

if (window.YT && window.YT.Player) {
  createPlayer();
} else {
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(s);
  window.onYouTubeIframeAPIReady = createPlayer;
}

els.loadBtn.addEventListener('click', () => {
  const raw = els.urlInput.value.trim();
  if (!raw) return;
  const id = extractId(raw);
  if (!id) {
    els.title.textContent = 'invalid link';
    els.artist.textContent = 'paste a valid youtube url';
    return;
  }
  loadById(id);
  els.urlInput.value = '';
});

els.urlInput.addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.key === 'Enter') els.loadBtn.click();
});
els.urlInput.addEventListener('keyup', e => e.stopPropagation());
els.urlInput.addEventListener('keypress', e => e.stopPropagation());

els.playBtn.addEventListener('click', () => {
  if (!player || !curId) return;
  if (playing) player.pauseVideo(); else player.playVideo();
});
els.repeatBtn.addEventListener('click', () => {
  repeatOn = !repeatOn;
  els.repeatBtn.classList.toggle('active', repeatOn);
});
els.favBtn.addEventListener('click', toggleFav);
els.listBtn.addEventListener('click', toggleQueue);
els.progressBar.addEventListener('click', e => {
  if (!player || !curId) return;
  const r = els.progressBar.getBoundingClientRect();
  const t = player.getDuration();
  if (t > 0) player.seekTo(t * ((e.clientX - r.left) / r.width), true);
});

let dragging = false, offX = 0, offY = 0, rafDrag = null, pL = 0, pT = 0;
function clamp(l, t) {
  const r = root.getBoundingClientRect();
  return {
    l: Math.min(Math.max(l, 0), window.innerWidth - r.width),
    t: Math.min(Math.max(t, 0), window.innerHeight - r.height)
  };
}
function applyDrag() {
  const c = clamp(pL, pT);
  root.style.left = c.l + 'px';
  root.style.top = c.t + 'px';
  root.style.right = 'auto';
  root.style.bottom = 'auto';
  root.style.position = 'fixed';
  rafDrag = null;
}
els.bar.addEventListener('mousedown', e => {
  if (e.target.closest('#bb-controls')) return;
  dragging = true;
  const r = root.getBoundingClientRect();
  offX = e.clientX - r.left;
  offY = e.clientY - r.top;
  e.preventDefault();
});
document.addEventListener('mousemove', e => {
  if (!dragging) return;
  pL = e.clientX - offX;
  pT = e.clientY - offY;
  if (!rafDrag) rafDrag = requestAnimationFrame(applyDrag);
});
document.addEventListener('mouseup', () => { dragging = false; });
window.addEventListener('resize', () => {
  const r = root.getBoundingClientRect();
  const c = clamp(r.left, r.top);
  if (c.l !== r.left || c.t !== r.top) {
    root.style.left = c.l + 'px';
    root.style.top = c.t + 'px';
    root.style.right = 'auto';
    root.style.bottom = 'auto';
    root.style.position = 'fixed';
  }
});
})();
