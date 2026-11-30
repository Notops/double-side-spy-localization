/* Spy Alliance / 谍影成双 - Russian video overlay
 * Reads precomputed cue data from ./subs/<video>.json.
 * No OCR or frame scanning at runtime: only currentTime lookups + DOM updates.
 */
(function () {
  'use strict';
  if (window.__RU_SUBS_INSTALLED__) return;
  window.__RU_SUBS_INSTALLED__ = true;

  let fs = null, path = null;
  try {
    fs = require('node:fs');
    path = require('node:path');
  } catch (e) {
    console.warn('[RU subs] fs/path unavailable', e);
    return;
  }

  const SUBS_DIR = path.join(__dirname, 'subs');
  const cache = new Map();
  const state = {
    file: null,
    cues: [],
    ctx: null,
    items: new Map(),
    activeKey: '',
    rectKey: '',
    enabled: localStorage.getItem('ruSubs') !== 'off'
  };

  function baseName(name) {
    return String(name || '').replace(/\.[^.]+$/, '');
  }

  function loadCues(name) {
    name = baseName(name);
    if (cache.has(name)) return cache.get(name);
    let list = [];
    try {
      const file = path.join(SUBS_DIR, name + '.json');
      if (fs.existsSync(file)) {
        const data = JSON.parse(fs.readFileSync(file, 'utf8'));
        list = Array.isArray(data) ? data : (data.cues || []);
      }
    } catch (e) {
      console.warn('[RU subs] failed to load', name, e);
    }
    list = list.filter(function (c) {
      return c && typeof c.start === 'number' && typeof c.end === 'number' && (c.ru || c.text);
    });
    list.sort(function (a, b) { return a.start - b.start; });
    list.forEach(function (c, i) { c.__id = name + ':' + i; });
    cache.set(name, list);
    return list;
  }

  function setFile(name) {
    name = baseName(name);
    if (!name || state.file === name) return;
    state.file = name;
    state.cues = loadCues(name);
    state.activeKey = '';
    state.rectKey = '';
    clearItems();
    console.log('[RU subs] video', name, state.cues.length + ' cues');
  }

  function clearItems() {
    state.items.forEach(function (item) {
      try { item.el.remove(); } catch (_) {}
    });
    state.items.clear();
  }

  function liveCtx() {
    try {
      return (window.gamePlay && window.gamePlay.coreContext) || state.ctx;
    } catch (_) {
      return state.ctx;
    }
  }

  function activeVideo() {
    let ptime = null;
    try {
      const c = liveCtx();
      const p = c && c.providers && c.providers.video;
      if (p && typeof p.currentTime === 'number') ptime = p.currentTime;
    } catch (_) {}

    const list = Array.from(document.querySelectorAll('video')).filter(function (v) {
      if (!v.videoWidth) return false;
      const r = v.getBoundingClientRect();
      if (r.width < 100 || r.height < 80) return false;
      const op = parseFloat(getComputedStyle(v).opacity || '1');
      return op > 0.35;
    });
    if (!list.length) return null;

    if (ptime !== null) {
      list.sort(function (a, b) {
        return Math.abs(a.currentTime - ptime) - Math.abs(b.currentTime - ptime);
      });
      if (Math.abs(list[0].currentTime - ptime) < 1.0) return list[0];
    }
    list.sort(function (a, b) {
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return rb.width * rb.height - ra.width * ra.height;
    });
    return list[0];
  }

  function contentRect(v) {
    const r = v.getBoundingClientRect();
    const vw = v.videoWidth || 1920, vh = v.videoHeight || 1080;
    const scale = Math.min(r.width / vw, r.height / vh);
    const w = vw * scale, h = vh * scale;
    return {
      left: r.left + (r.width - w) / 2,
      top: r.top + (r.height - h) / 2,
      width: w,
      height: h
    };
  }

  function createItem() {
    const el = document.createElement('div');
    el.className = 'ru-sub-item';
    el.style.cssText = [
      'position:fixed', 'display:none', 'pointer-events:none',
      'z-index:2147483647', 'box-sizing:border-box',
      'border:1px solid rgba(255,255,255,.12)',
      'border-radius:12px', 'box-shadow:0 4px 18px rgba(0,0,0,.40)',
      'text-align:center', 'overflow:hidden'
    ].join(';');
    const tx = document.createElement('div');
    tx.className = 'ru-sub-text';
    tx.style.cssText = [
      'font-family:"Segoe UI",Arial,sans-serif', 'font-weight:600',
      'color:#fff', 'text-shadow:0 2px 4px #000', 'line-height:1.18',
      'white-space:pre-line', 'text-align:center'
    ].join(';');
    el.appendChild(tx);
    document.body.appendChild(el);
    return { el: el, tx: tx };
  }

  function applyDialogue(item, cue, rect) {
    const el = item.el, tx = item.tx;
    const bx = Number(cue.box ? cue.box[0] : 0.35) * rect.width;
    const by = Number(cue.box ? cue.box[1] : 0.89) * rect.height;
    const bw = Number(cue.box ? cue.box[2] : 0.30) * rect.width;
    const bh = Number(cue.box ? cue.box[3] : 0.06) * rect.height;
    const cx = rect.left + bx + bw / 2;
    const bottom = rect.top + by + bh;
    const padX = Math.max(10, Math.round(rect.width * 0.014));
    const padY = Math.max(6, Math.round(rect.height * 0.012));
    const fontSize = cue.fontSize || Math.max(18, Math.round(rect.height * 0.040));

    el.style.transform = 'translate(-50%,-100%)';
    el.style.left = cx + 'px';
    el.style.top = Math.min(rect.top + rect.height - 6, bottom + padY) + 'px';
    el.style.width = 'auto';
    el.style.height = 'auto';
    el.style.minWidth = Math.round(bw + 2 * padX) + 'px';
    el.style.minHeight = Math.round(bh + 2 * padY) + 'px';
    el.style.maxWidth = Math.round(rect.width * 0.92) + 'px';
    el.style.padding = padY + 'px ' + padX + 'px';
    el.style.background = 'rgba(0,0,0,' + (cue.opacity != null ? cue.opacity : 0.80) + ')';
    el.style.borderRadius = Math.round(rect.height * 0.011) + 'px';
    tx.style.fontSize = fontSize + 'px';
    tx.textContent = typeof cue.ru === 'string' ? cue.ru : (cue.ru || []).join('\n');
  }

  function applyFixed(item, cue, rect) {
    const el = item.el, tx = item.tx;
    const b = cue.plate || cue.box || [0.3, 0.4, 0.4, 0.12];
    const left = rect.left + Number(b[0]) * rect.width;
    const top = rect.top + Number(b[1]) * rect.height;
    const width = Number(b[2]) * rect.width;
    const height = Number(b[3]) * rect.height;
    const type = cue.type || 'sign';
    const fontSize = cue.fontSize || Math.max(14, Math.round(rect.height * (type === 'card' ? 0.035 : 0.024)));

    el.style.transform = 'none';
    el.style.left = left + 'px';
    el.style.top = top + 'px';
    el.style.width = width + 'px';
    el.style.height = height + 'px';
    el.style.minWidth = '0';
    el.style.minHeight = '0';
    el.style.maxWidth = 'none';
    el.style.padding = Math.round(height * 0.08) + 'px ' + Math.round(width * 0.06) + 'px';
    const paper = cue.style === 'paper';
    const opacity = cue.opacity != null ? cue.opacity : (paper ? 0.94 : 0.92);
    el.style.background = paper ? 'rgba(238,228,207,' + opacity + ')' : 'rgba(0,0,0,' + opacity + ')';
    el.style.border = paper ? '1px solid rgba(70,45,25,.28)' : '1px solid rgba(255,255,255,.12)';
    el.style.borderRadius = Math.round(rect.height * 0.012) + 'px';
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    tx.style.fontSize = fontSize + 'px';
    if (paper) {
      tx.style.color = '#241a12';
      tx.style.textShadow = '0 1px 0 rgba(255,255,255,.35)';
      tx.style.fontFamily = 'Georgia, "Times New Roman", serif';
      tx.style.fontWeight = '600';
    } else {
      tx.style.color = '#fff';
      tx.style.textShadow = '0 2px 4px #000';
      tx.style.fontFamily = '"Segoe UI",Arial,sans-serif';
      tx.style.fontWeight = '600';
    }
    tx.textContent = typeof cue.ru === 'string' ? cue.ru : (cue.ru || []).join('\n');
  }

  function update() {
    syncFile();
    if (!state.enabled) {
      if (state.items.size) clearItems();
      return;
    }
    if (!state.cues || !state.cues.length) {
      if (state.items.size) clearItems();
      return;
    }
    const v = activeVideo();
    if (!v || !v.videoWidth) {
      if (state.items.size) clearItems();
      return;
    }
    let t = v.currentTime || 0;
    try {
      const c = liveCtx();
      const p = c && c.providers && c.providers.video;
      if (p && typeof p.currentTime === 'number') t = p.currentTime;
    } catch (_) {}

    const rect = contentRect(v);
    const rectKey = Math.round(rect.left) + 'x' + Math.round(rect.top) + 'x' + Math.round(rect.width) + 'x' + Math.round(rect.height);
    const active = state.cues.filter(function (c) { return t >= c.start && t < c.end; });
    const key = active.map(function (c) { return c.__id; }).join('|') + '#' + rectKey;
    if (key === state.activeKey) return;
    state.activeKey = key;

    const wanted = new Set(active.map(function (c) { return c.__id; }));
    state.items.forEach(function (item, id) {
      if (!wanted.has(id)) {
        try { item.el.remove(); } catch (_) {}
        state.items.delete(id);
      }
    });

    active.forEach(function (cue) {
      let item = state.items.get(cue.__id);
      if (!item) {
        item = createItem();
        state.items.set(cue.__id, item);
      }
      item.el.style.display = 'block';
      if (cue.type === 'sign' || cue.type === 'card') applyFixed(item, cue, rect);
      else applyDialogue(item, cue, rect);
    });
  }

  function currentFile() {
    const ctx = liveCtx();
    try {
      const m = ctx && ctx.managers && ctx.managers.scene;
      if (!m) return null;
      const vvid = m.vvid;
      const v = vvid && ctx.config && ctx.config.resource && ctx.config.resource.video && ctx.config.resource.video[vvid];
      return (v && v.original) || m.sceneID || null;
    } catch (_) {
      return null;
    }
  }

  function syncFile() {
    const name = currentFile();
    if (name && baseName(name) !== state.file) setFile(name);
  }

  function boot(ctx) {
    state.ctx = ctx;
    syncFile();
    window.addEventListener('keydown', function (e) {
      if (e.ctrlKey && e.altKey && (e.key === 'r' || e.key === 'R')) {
        state.enabled = !state.enabled;
        localStorage.setItem('ruSubs', state.enabled ? 'on' : 'off');
        state.activeKey = '';
        if (!state.enabled) clearItems();
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    setInterval(update, 50);
  }

  const timer = setInterval(function () {
    const gp = window.gamePlay;
    if (gp && gp.coreContext) {
      clearInterval(timer);
      boot(gp.coreContext);
    }
  }, 300);
  setTimeout(function () { clearInterval(timer); }, 60000);
})();
