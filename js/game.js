/* ClueScape – game logic and interface */
{
const C = window.CASE, D = window.DIALOGUE, G = window.Geo, $ = s => document.querySelector(s);
const KEY = 'cluescape.save.v1', LB = 'cluescape.leaderboard.v1', TOK = 'cluescape.token';
const params = new URLSearchParams(location.search);
const EDIT = params.has('edit');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

const fresh = (lang, diff) => ({ v: 1, lang, diff, node: 'corner', found: {}, details: {}, facts: {}, flags: {}, notes: '', board: { pos: {}, links: [] }, talks: {}, met: {}, contra: {}, hints: 0, visited: {}, started: Date.now(), solved: null });
let S = store.get(KEY);
const prefs = store.get('cluescape.prefs') || { lang: (navigator.language || 'hu').startsWith('hu') ? 'hu' : 'en', diff: 'normal' };
const lang = () => (S && S.lang) || prefs.lang;
const t = k => (I18N[lang()] || I18N.hu)[k] ?? k;
const L = o => o ? (o[lang()] ?? o.hu) : '';
const save = () => { if (S) store.set(KEY, S); };

/* ---------- icons ---------- */
const IC = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>', statue: '<path d="M6 20h12M8 20v-3h8v3M9 17l1-6 3-3 2-4 2 2-2 3 1 3-2 5"/>', book: '<path d="M4 5h7a2 2 0 012 2v13a2 2 0 00-2-2H4zM20 5h-5a2 2 0 00-2 2v13a2 2 0 012-2h5z"/>',
  paper: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/>', phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>', cigar: '<path d="M3 14h14v4H3zM17 14h3v4h-3M19 10c0-2 2-2 2-4"/>',
  receipt: '<path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>', ticket: '<path d="M3 7h18v3a2 2 0 000 4v3H3v-3a2 2 0 000-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>',
  keypad: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 6h8v3H8zM8.5 13h.01M12 13h.01M15.5 13h.01M8.5 17h.01M12 17h.01M15.5 17h.01"/>', door: '<path d="M6 21V3h12v18M3 21h18M14 12h.01"/>',
  person: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7"/>', arrow: '<path d="M12 19V5M6 11l6-6 6 6"/>', enter: '<path d="M10 4h9v16h-9M4 12h10M10 8l4 4-4 4"/>',
  board: '<rect x="3" y="4" width="18" height="14" rx="1"/><path d="M7 9l5 4 5-5M8 21h8"/>', notes: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 9h8M8 13h8M8 17h5"/>', map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 5a3 3 0 010 6M18 14c2 .7 3 2.8 3 6"/>', gavel: '<path d="M14 4l6 6M11 7l6 6M8 10l5-5 6 6-5 5zM10 12l-7 7"/>'
};
const svg = (n, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}">${IC[n] || IC.search}</svg>`;

/* ---------- stages ---------- */
let token = (window.CLUESCAPE_CONFIG && CLUESCAPE_CONFIG.mapillaryToken) || store.get(TOK) || '';
const sketch = new Stages.SketchStage($('#sketch'));
let street = null, inStreet = false, lastErr = '';
const gKey = (window.CLUESCAPE_CONFIG && CLUESCAPE_CONFIG.googleMapsKey) || params.get('gkey') || '';
function loadGoogle() { return new Promise((res, rej) => { if (window.google && google.maps && google.maps.StreetViewPanorama) return res(); window.__gmReady = res; window.gm_authFailure = () => { window.__gmAuthFailed = true; lastErr = 'Google API key rejected (gm_authFailure)'; toast(lastErr); }; const sc = document.createElement('script'); sc.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(gKey)}&v=weekly&loading=async&callback=__gmReady&language=${lang()}`; sc.async = true; sc.onerror = () => rej(new Error('Google Maps script failed to load')); document.head.appendChild(sc); }); }
async function makeStreet() { if (street) return; if (gKey) { try { await loadGoogle(); street = new Stages.GoogleStage($('#street')); street.onChange(onView); } catch (e) { console.warn(e); lastErr = e.message; street = null; } return; } if (!token) return; if (!window.mapillary) { lastErr = 'mapillary.js not loaded'; return; } try { street = new Stages.StreetStage($('#street'), token); street.onChange(onView); } catch (e) { console.warn(e); lastErr = 'viewer: ' + e.message; street = null; } }
sketch.onChange(onView);
const nodeById = Object.fromEntries(C.nodes.map(n => [n.id, n]));
const evById = Object.fromEntries(C.evidence.map(e => [e.id, e]));
const pById = Object.fromEntries(C.people.map(p => [p.id, p]));
const nominal = n => G.offset(C.center, n.pos[0], n.pos[1]);
async function realPos(n) {
  if (n._real) return n._real;
  if (street) { try { const r = await street.nearest(nominal(n)); if (r) { n._img = r.id; return (n._real = r.p); } } catch (e) { console.warn(e); lastErr = e.message; return nominal(n); } }
  return (n._real = nominal(n));
}
const stage = () => inStreet ? street : sketch;

/* ---------- markers ---------- */
let markers = [], dirty = true, curNode = null;
function clearMarkers() { markers.forEach(m => m.el.remove()); markers = []; $('#overlay').innerHTML = ''; }
function addMarker(m) {
  const b = document.createElement('button'); b.className = 'mk ' + m.cls; b.setAttribute('aria-label', m.label || '');
  b.innerHTML = `<span class="dot">${svg(m.icon)}</span>${m.label ? `<span class="lbl">${esc(m.label)}</span>` : ''}`;
  b.addEventListener('click', e => { e.stopPropagation(); m.go(); }); $('#overlay').appendChild(b); m.el = b; markers.push(m);
}
async function buildMarkers() {
  clearMarkers(); const n = nodeById[S.node]; curNode = n;
  if (n.kind === 'room') {
    for (const e of C.evidence.filter(e => e.at === n.id)) addMarker({ cls: 'ev' + (S.found[e.id] ? ' done' : ''), icon: e.icon, label: L(e.name), a: { bearing: e.off[0], tilt: e.off[1] }, ev: e, go: () => openEvidence(e.id, true) });
    for (const p of C.people.filter(p => p.at === n.id)) addMarker({ cls: 'person', icon: 'person', label: p.name, a: { bearing: n.id === 'showroom' ? 200 : 300, tilt: 2 }, go: () => openTalk(p.id, true) });
    const exits = C.links.filter(l => l.includes(n.id)).map(l => l[0] === n.id ? l[1] : l[0]);
    exits.forEach((x, i) => { const tn = nodeById[x]; addMarker({ cls: 'nav door', icon: tn.kind === 'room' ? 'enter' : 'arrow', label: (tn.kind === 'room' ? t('enter') : t('exit')) + ': ' + L(tn.name), a: { bearing: tn.kind === 'room' ? 0 : 180, tilt: -6 }, go: () => goTo(x) }); });
  } else {
    const base = await realPos(n);
    for (const e of C.evidence.filter(e => e.at === n.id)) addMarker({ cls: 'ev' + (S.found[e.id] ? ' done' : ''), icon: e.icon, label: L(e.name), a: G.offset(base, e.off[0], e.off[1]), h: e.h || 0, ev: e, go: () => openEvidence(e.id, true) });
    for (const p of C.people.filter(p => p.at === n.id)) addMarker({ cls: 'person', icon: 'person', label: p.name, a: G.offset(base, 2.5, 2.5), h: 1.6, go: () => openTalk(p.id, true) });
    for (const l of C.links.filter(l => l.includes(n.id))) {
      const x = l[0] === n.id ? l[1] : l[0], tn = nodeById[x];
      if (tn.kind === 'room') addMarker({ cls: 'nav door', icon: 'enter', label: t('enter') + ': ' + L(tn.name), a: G.offset(base, -3.5, 0.5), h: 1.2, go: () => goTo(x) });
      else { const tp = await realPos(tn), br = G.bearing(base, tp) * Math.PI / 180; addMarker({ cls: 'nav', icon: 'arrow', label: L(tn.name), a: G.offset(base, Math.sin(br) * 7, Math.cos(br) * 7), h: 0, rot: G.bearing(base, tp), go: () => goTo(x) }); }
    }
    if (n.tape) { const tp = document.createElement('div'); tp.className = 'tape'; tp.innerHTML = '<span>RENDŐRSÉG · POLICE · NE LÉPJ BE · DO NOT CROSS</span>'; $('#overlay').appendChild(tp); markers.push({ el: tp, tape: true, a: G.offset(base, -3.5, 0.5), h: 1.0 }); }
  }
  dirty = true;
}
function onView() { dirty = true; }
let busy = false;
async function frame() {
  requestAnimationFrame(frame);
  if (!dirty || busy || !S) return; dirty = false; busy = true;
  try {
    const st = stage(), pv = st.pov();
    $('#compass i').style.transform = `rotate(${-pv.bearing}deg)`;
    const zoomed = pv.fov < 45;
    await Promise.all(markers.map(async m => {
      const p = m.a ? await st.project(m.a, m.h || 0) : null;
      const W = innerWidth, H = innerHeight;
      if (!p || p.x < -80 || p.x > W + 80 || p.y < -80 || p.y > H + 80 || (p.d && p.d > 45)) { m.el.style.display = 'none'; return; }
      if (S.diff === 'hard' && m.ev && !S.found[m.ev.id] && !(zoomed || (p.d && p.d < 5))) { m.el.style.display = 'none'; return; }
      m.el.style.display = '';
      if (m.tape) { m.el.style.top = (p.y - 17) + 'px'; m.el.style.transform = `scaleY(${Math.max(.5, Math.min(1.4, 4 / (p.d || 4)))})`; return; }
      const s = p.d ? Math.max(24, Math.min(54, 150 / p.d)) : 40;
      m.el.style.setProperty('--s', s + 'px');
      m.el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%)`;
    }));
    // free walking in real imagery: if the camera drifts to another point, follow it
    if (inStreet && pv.pos && curNode && curNode.kind === 'street') {
      let best = null, bd = 1e9; for (const n of C.nodes) if (n.kind === 'street' && n._real) { const d = G.dist(pv.pos, n._real); if (d < bd) { bd = d; best = n; } }
      if (best && best.id !== S.node && bd < 12) { S.node = best.id; S.visited[best.id] = 1; save(); updHud(); buildMarkers(); }
    }
  } finally { busy = false; }
}
requestAnimationFrame(frame);

/* ---------- moving around ---------- */
async function goTo(id) {
  const n = nodeById[id]; S.node = id; S.visited[id] = 1; save(); updHud(); clearMarkers();
  if (n.kind === 'room') {
    if (street) street.hide(); inStreet = false; sketch.unhide();
    await sketch.show({ kind: 'room', bearing: 10, palette: { shop: 0, office: 1, cafe: 2 }[n.room] });
  } else {
    let ok = false;
    if (street) { street.unhide(); sketch.hide(); try { const rp = await realPos(n); const nx = C.links.find(l => l[0] === id && nodeById[l[1]].kind === 'street') || C.links.find(l => l[1] === id); let br = null; if (nx) { const o = nodeById[nx[0] === id ? nx[1] : nx[0]]; br = G.bearing(rp, await realPos(o)); } ok = await street.show({ lngLat: rp, imageId: n._img, bearing: br }); } catch (e) { console.warn(e); lastErr = e.message; } if (!ok) toast(t('imgFail') + (lastErr ? ' [' + lastErr + ']' : '')); }
    inStreet = ok;
    if (!ok) { if (street) street.hide(); sketch.unhide(); const rp = await realPos(n); const nx = C.links.find(l => l[0] === id); const br = nx ? G.bearing(rp, await realPos(nodeById[nx[1]])) : 0; await sketch.show({ kind: 'street', lngLat: rp, bearing: br }); }
  }
  await buildMarkers(); showDesc(L(n.desc));
}
function updHud() {
  const n = nodeById[S.node]; $('#locName').textContent = L(n.name);
  $('#locSub').textContent = n.kind === 'room' ? t('inRoom') : (inStreet || !token ? L(C.street) : L(C.street));
  const nf = Object.keys(S.found).length; const b = $('#dock [data-k=evidence] .badge'); if (b) b.textContent = nf + '/' + C.evidence.length;
}
let descT; function showDesc(s) { const d = $('#nodesc'); d.textContent = s; d.style.opacity = 1; clearTimeout(descT); descT = setTimeout(() => d.style.opacity = 0, 6000); }
let toastT; function toast(s) { const el = $('#toast'); el.textContent = s; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 7000); }

/* ---------- evidence ---------- */
function addFacts(ids) { let n = 0; (ids || []).forEach(f => { if (!S.facts[f]) { S.facts[f] = 1; n++; } }); return n; }
function collect(id) {
  if (S.found[id]) return false; S.found[id] = Date.now(); addFacts(C.evidenceFacts[id]); save(); updHud();
  const m = markers.find(m => m.ev && m.ev.id === id); if (m) m.el.classList.add('done');
  toast(t('found') + ': ' + L(evById[id].name)); return true;
}
function docHTML(e) {
  const det = e.detail ? `<span class="tiny" id="tiny">${esc(L(e.detail))}</span>` : '';
  const txt = esc(L(e.text));
  const k = e.id;
  if (k === 'e6') return `<div class="paper receipt"><b>MÓKUS KÁVÉZÓ</b><br>Budapest VII.<br>------------------<br>2026.12.03 22:12<br>Asztal: 4<br>1 espresso ... 690<br>1 konyak .... 1890<br>------------------<br>ÖSSZESEN ... 2580 Ft<br>Bankkártya **** 4471<br><span style="position:relative;display:block;height:10px">${det.replace('class="tiny"', 'class="tiny" style="left:0;top:2px"')}</span>KÖSZÖNJÜK!</div>`;
  if (k === 'e7') return `<div class="paper ticket"><b>PARKOLÓJEGY / PARKING</b><br>VII. ker. – 3. zóna<br>2026.12.03<br>Kezdet: 22:05<br>Vége: 23:00<br>Díj: 600 Ft<span style="position:relative;display:block;height:12px">${det.replace('class="tiny"', 'class="tiny" style="right:0;top:4px"')}</span></div>`;
  if (k === 'e9') return `<div class="lcd">KAPU / GATE  12.03<br>19:28  KÓD 2  KI<br>22:31  KÓD 3  BE<br>22:52  KÓD 3  KI<span style="position:relative;display:block;height:10px">${det.replace('class="tiny"', 'class="tiny" style="left:0;top:3px"')}</span></div>`;
  if (k === 'e4') return `<div class="screen"><div class="muted small">Viktor H. · 12.03</div><div class="bub">↗ Kósa E. · 21:58 · 1:04</div><div class="bub">Tamás · 21:30<br>${lang() === 'hu' ? 'Bocs, hogy kiabáltam. Már a villamoson ülök, hazamegyek.' : 'Sorry I shouted. I\'m on the tram, going home.'}</div><div class="bub">Réka · 18:02<br>${lang() === 'hu' ? 'Holnap 9-re jövök.' : 'See you at 9 tomorrow.'}</div></div>`;
  if (k === 'e3') return `<div class="paper hand burnt" style="width:300px;min-height:220px">${det.replace('class="tiny"', 'class="tiny" style="left:26px;top:12px;font-family:Caveat"')}<br>${lang() === 'hu' ? '…nem hallgatok tovább.<br>Ma 22:30,<br>vagy holnap megyek<br>a rendőrségre.<br>V.' : '…I won\'t keep quiet<br>any longer. Tonight 22:30,<br>or tomorrow I go<br>to the police.<br>V.'}</div>`;
  if (k === 'e8' || k === 'e2') return `<div class="paper ledger">${k === 'e8' ? '<b>47.</b><br>K. E. – olaj, vászon „Holland mester” — HAMIS?<br>K. E. – bronz lovas — szakértő: NEM eredeti<br>K. E. – tájkép, 1890 k. — HAMIS?' : '<b>46.</b><br>…<br>Beszállító: K. E. – 3 db festmény, 2 db bronz<br><i style="opacity:.6">[47. oldal kitépve]</i>'}${det ? `<span style="position:relative;display:block;height:10px">${det.replace('class="tiny"', 'class="tiny" style="left:0;top:2px"')}</span>` : ''}</div>`;
  if (k === 'e10') return `<div class="paper" style="font-size:13px"><b>online-aukcio.hu</b><br>Ezüst kanál, 3 db — leltár: HA-2231<br>Herendi figura — leltár: HA-1874<br>Licit vége: 12.05<span style="position:relative;display:block;height:10px">${det.replace('class="tiny"', 'class="tiny" style="left:0;top:2px"')}</span></div>`;
  if (k === 'e11') return `<div class="paper ticket"><b>URÁNIA</b><br>2026.12.03 21:45<br>Terem: Díszterem · 7. sor 12<br>Vége: 23:40<span style="position:relative;display:block;height:10px">${det.replace('class="tiny"', 'class="tiny" style="left:0;top:2px"')}</span></div>`;
  return `<div class="plate">${svg(e.icon)}${det.replace('class="tiny"', 'class="tiny" style="left:46%;bottom:28%;color:#c9b38a"')}</div>`;
}
function openEvidence(id, fromScene) {
  const e = evById[id]; const isNew = fromScene ? collect(id) : false; if (!S.found[id]) return;
  modal(`<div class="modal-h"><h2>${esc(L(e.name))}</h2><button class="ibtn" data-close>${svg('arrow').replace('<svg', '<svg style="transform:rotate(-90deg)"')}</button></div>
  <div class="closeup" id="cu"><div class="zl" id="zl">${docHTML(e)}</div></div>
  <div class="zbar"><button id="zminus" aria-label="-">−</button><button id="zplus" aria-label="+">+</button><span class="muted small">${e.detail && !S.details[id] ? esc(t('zoomHint')) : ''}</span></div>
  <p>${esc(L(e.text))}</p><div id="detBox">${S.details[id] ? `<div class="detail-found"><b>${esc(t('detail'))}:</b> ${esc(L(e.detail))}</div>` : ''}</div>
  ${isNew ? `<p class="tag acc">${esc(t('found'))}</p>` : ''}`);
  zoomable($('#cu'), $('#zl'), z => { if (z >= 2.4 && e.detail && !S.details[id]) { S.details[id] = 1; save(); $('#detBox').innerHTML = `<div class="detail-found"><b>${esc(t('detail'))}:</b> ${esc(L(e.detail))}</div>`; toast(t('detail') + '!'); } });
}
function zoomable(box, layer, onZoom) {
  let z = 1, x = 0, y = 0; const apply = () => { const w = layer.offsetWidth, h = layer.offsetHeight; layer.style.transform = `translate(${x - w * z / 2}px,${y - h * z / 2}px) scale(${z})`; onZoom(z); };
  requestAnimationFrame(() => { const w = layer.offsetWidth, h = layer.offsetHeight; z = Math.min(1, (box.clientWidth - 20) / w, (box.clientHeight - 20) / h); apply(); });
  const zz = k => { z = Math.max(0.4, Math.min(8, z * k)); apply(); };
  box.addEventListener('wheel', e => { e.preventDefault(); zz(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
  $('#zplus').onclick = () => zz(1.4); $('#zminus').onclick = () => zz(1 / 1.4);
  const pts = new Map(); let last = null, pd = 0;
  box.addEventListener('pointerdown', e => { box.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; if (pts.size === 2) { const [a, b] = [...pts.values()]; pd = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  box.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) zz(d / pd); pd = d; return; }
    x += e.clientX - last[0]; y += e.clientY - last[1]; last = [e.clientX, e.clientY]; apply();
  });
  const up = e => { pts.delete(e.pointerId); pd = 0; if (pts.size === 1) last = [...pts.values()][0]; };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
}

/* ---------- interrogation ---------- */
function openTalk(pid, inPerson) {
  const p = pById[pid]; if (inPerson) { S.met[pid] = 1; save(); }
  const log = S.talks[pid] || (S.talks[pid] = []);
  if (!log.length) { const r = D.intro(pid); log.push({ w: 'them', hu: r.hu, en: r.en }); save(); }
  modal(`<div class="talk"><div><div class="modal-h"><div class="who"><div class="mono">${esc(p.name.replace('Dr. ', '').split(' ').map(s => s[0]).join(''))}</div><div><h2>${esc(p.name)}</h2><small class="muted">${esc(L(p.role))}</small></div></div><button class="ibtn" data-close>${svg('arrow').replace('<svg', '<svg style="transform:rotate(-90deg)"')}</button></div></div>
  <div class="log" id="log"></div>
  <div><div class="sugs" id="sugs"></div><form class="askf" id="askf"><input id="askIn" placeholder="${esc(t('ask'))}" autocomplete="off"><button class="primary">${esc(t('send'))}</button></form>
  <div class="row" style="margin-top:8px"><button id="showBtn">${svg('search').replace('<svg', '<svg style="width:18px;height:18px;vertical-align:-4px"')} ${esc(t('show'))}</button></div></div></div>`);
  const draw = () => { const el = $('#log'); el.innerHTML = log.map(m => `<div class="msg ${m.w === 'me' ? 'me' : m.w === 'sys' ? 'sys' : ''} ${m.b ? 'break' : ''}">${esc(m[lang()] ?? m.hu)}</div>`).join(''); el.scrollTop = 1e6; };
  const apply = (r, b) => {
    log.push({ w: 'them', hu: r.hu, en: r.en, b }); const fx = r.fx || {};
    (fx.flags || []).forEach(f => S.flags[f] = 1); const nf = addFacts(fx.facts);
    if (fx.contra && !S.contra[fx.contra]) { S.contra[fx.contra] = 1; log.push({ w: 'sys', hu: '— ' + I18N.hu.contradiction + ' —', en: '— ' + I18N.en.contradiction + ' —' }); toast(t('contradiction')); }
    if (nf) log.push({ w: 'sys', hu: `+${nf} esemény az idővonalon`, en: `+${nf} event(s) on the timeline` });
    save(); draw();
  };
  const ask = q => { if (!q.trim()) return; log.push({ w: 'me', hu: q, en: q }); const r = D.ask(pid, q, S.flags, log.length); apply(r); };
  $('#sugs').innerHTML = D.suggestions[lang()].map(s => `<button type="button">${esc(s)}</button>`).join('');
  $('#sugs').onclick = e => { const b = e.target.closest('button'); if (b) ask(b.textContent); };
  $('#askf').onsubmit = e => { e.preventDefault(); const i = $('#askIn'); ask(i.value); i.value = ''; i.focus(); };
  $('#showBtn').onclick = () => {
    const ids = Object.keys(S.found); if (!ids.length) return toast(t('notFound'));
    $('#sugs').innerHTML = `<span class="small muted" style="align-self:center;flex:none">${esc(t('chooseEv'))}</span>` + ids.map(id => `<button type="button" data-e="${id}">${esc(L(evById[id].name))}</button>`).join('');
    $('#sugs').onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.e; log.push({ w: 'me', hu: '[' + evById[id].name.hu + ']', en: '[' + evById[id].name.en + ']' }); const r = D.show(pid, id, S.flags); apply(r, !!(r.fx && r.fx.flags)); openTalkSugs(); };
  };
  const openTalkSugs = () => { $('#sugs').innerHTML = D.suggestions[lang()].map(s => `<button type="button">${esc(s)}</button>`).join(''); $('#sugs').onclick = e => { const b = e.target.closest('button'); if (b) ask(b.textContent); }; };
  draw();
}

/* ---------- modal & sheet ---------- */
function modal(html) { $('#modalIn').innerHTML = html; $('#modal').hidden = false; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) $('#modal').hidden = true; });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#modal').hidden) $('#modal').hidden = true; else if (!$('#sheet').hidden) closeSheet(); } });
let sheetK = null;
function closeSheet() { $('#sheet').hidden = true; sheetK = null; document.querySelectorAll('#dock button').forEach(b => b.classList.remove('on')); }
$('#sheetClose').onclick = closeSheet;
const TOOLS = [['evidence', 'search'], ['notes', 'notes'], ['board', 'board'], ['map', 'map'], ['timeline', 'clock'], ['suspects', 'people'], ['solve', 'gavel']];
function buildDock() {
  $('#dock').innerHTML = TOOLS.map(([k, i]) => `<button data-k="${k}">${svg(i)}<span>${esc(t(k))}</span>${k === 'evidence' ? '<span class="badge"></span>' : ''}</button>`).join('');
  $('#dock').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (sheetK === b.dataset.k) closeSheet(); else openSheet(b.dataset.k); };
  updHud();
}
function openSheet(k) {
  sheetK = k; document.querySelectorAll('#dock button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  $('#sheet').hidden = false; $('#sheet').classList.toggle('wide', k === 'board'); $('#sheetTitle').textContent = t(k); const B = $('#sheetBody');
  if (k === 'evidence') {
    const ids = C.evidence.filter(e => S.found[e.id]);
    B.innerHTML = ids.length ? `<div class="list">${ids.map(e => `<button class="item" data-e="${e.id}"><span class="ic">${svg(e.icon)}</span><span><b>${esc(L(e.name))}</b><small>${esc(L(nodeById[e.at].name))}${S.details[e.id] ? ' · ' + esc(t('detail')) : ''}</small></span></button>`).join('')}</div><p class="muted small">${ids.length}/${C.evidence.length}</p>` : `<p class="muted">${esc(t('notFound'))}</p>`;
    B.onclick = e => { const b = e.target.closest('[data-e]'); if (b) openEvidence(b.dataset.e); };
  }
  if (k === 'notes') {
    B.innerHTML = `<textarea id="notesT" rows="14" style="min-height:50vh" placeholder="${esc(t('notesPh'))}">${esc(S.notes)}</textarea>`;
    B.onclick = null; $('#notesT').oninput = e => { S.notes = e.target.value; save(); };
  }
  if (k === 'timeline') {
    const fs = C.facts.filter(f => f.start || S.facts[f.id]).sort((a, b) => (a.d - b.d) || a.t.localeCompare(b.t));
    let day = 0; B.innerHTML = `<div class="tl">${fs.map(f => { const h = f.d !== day ? `<div class="tl-day">${f.d === 3 ? (lang() === 'hu' ? 'December 3., este' : '3 December, evening') : (lang() === 'hu' ? 'December 4., reggel' : '4 December, morning')}</div>` : ''; day = f.d; return h + `<div class="tl-i ${f.claim ? 'claim' : ''}"><time>${f.t}</time><p>${esc(L(f))}</p></div>`; }).join('')}</div>`; B.onclick = null;
  }
  if (k === 'suspects') {
    B.innerHTML = `<p class="muted small">${esc(L(C.briefing))}</p><div class="list">${C.people.map(p => `<div class="item" style="grid-template-columns:52px minmax(0,1fr)"><div class="mono">${esc(p.name.replace('Dr. ', '').split(' ').map(s => s[0]).join(''))}</div><div><b>${esc(p.name)}, ${p.age}</b><small>${esc(L(p.role))}</small><small>${esc(L(p.bio))}</small>
      <div class="row" style="margin-top:6px">${p.suspect ? (S.contra[p.id] ? `<span class="tag red">${esc(t('contradiction'))}</span>` : `<span class="tag">${esc(t('noContra'))}</span>`) : ''}<span class="tag">${esc(L(nodeById[p.at].name))}</span></div>
      ${S.met[p.id] ? `<button data-p="${p.id}" style="margin-top:8px">${esc(t('interrogate'))}</button>` : ''}</div></div>`).join('')}</div>`;
    B.onclick = e => { const b = e.target.closest('[data-p]'); if (b) openTalk(b.dataset.p); };
  }
  if (k === 'map') {
    B.innerHTML = `<div id="mapEl"></div><div class="list" style="margin-top:12px">${C.nodes.map(n => `<button class="item" data-n="${n.id}"><span class="ic">${svg(n.kind === 'room' ? 'door' : 'map')}</span><span><b>${esc(L(n.name))}</b><small>${n.id === S.node ? esc(t('youAreHere')) : S.visited[n.id] ? esc(t('visited')) : ''}</small></span></button>`).join('')}</div>`;
    B.onclick = e => { const b = e.target.closest('[data-n]'); if (b) { closeSheet(); goTo(b.dataset.n); } };
    drawMap();
  }
  if (k === 'board') drawBoard(B);
  if (k === 'solve') drawSolve(B);
}
let lmap = null;
async function drawMap() {
  const LF = window.L; if (!LF || !LF.map) return; const el = $('#mapEl'); if (lmap) { lmap.remove(); lmap = null; }
  lmap = LF.map(el, { zoomControl: true, attributionControl: true }).setView([C.center.lat, C.center.lng], 18);
  LF.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(lmap);
  const pts = [];
  for (const n of C.nodes.filter(n => n.kind === 'street')) {
    const p = await realPos(n); pts.push([p.lat, p.lng]);
    const here = n.id === S.node || (nodeById[S.node].kind === 'room' && rootOf(S.node) === n.id);
    const m = LF.marker([p.lat, p.lng], { icon: LF.divIcon({ className: '', html: `<div class="pin ${here ? 'me' : S.visited[n.id] ? 'v' : ''}"></div>`, iconSize: [18, 18] }) }).addTo(lmap);
    m.bindTooltip(L(n.name)); m.on('click', () => { closeSheet(); goTo(n.id); });
  }
  LF.polyline(pts, { color: '#e8d25a', weight: 2, opacity: .5, dashArray: '4 6' }).addTo(lmap);
  setTimeout(() => lmap.invalidateSize(), 250);
}
const rootOf = id => { let n = nodeById[id]; while (n.parent) n = nodeById[n.parent]; return n.id; };

function drawBoard(B) {
  const cards = [...C.people.map(p => ({ id: 'p:' + p.id, cls: 'p', title: p.name, sub: L(p.role) })), ...C.evidence.filter(e => S.found[e.id]).map(e => ({ id: 'e:' + e.id, cls: '', title: L(e.name), sub: L(nodeById[e.at].name) })),
    ...C.facts.filter(f => S.facts[f.id] && !f.start).slice(0, 12).map(f => ({ id: 'f:' + f.id, cls: 'f', title: f.t, sub: L(f) }))];
  B.innerHTML = `<div class="row" style="margin-bottom:8px"><button id="lnk">${esc(t('linkMode'))}</button><button id="clr">${esc(t('clearLinks'))}</button><span class="muted small">${esc(t('linkHelp'))}</span></div><div class="board" id="brd"><svg class="lines" id="lines"></svg></div>`;
  const brd = $('#brd'); let linkMode = false, sel = null;
  cards.forEach((c, i) => {
    const pos = S.board.pos[c.id] || (S.board.pos[c.id] = [16 + (i % 6) * 150, 16 + Math.floor(i / 6) * 110]);
    const el = document.createElement('div'); el.className = 'bcard ' + c.cls; el.dataset.id = c.id; el.style.left = pos[0] + 'px'; el.style.top = pos[1] + 'px';
    el.innerHTML = `<b>${esc(c.title)}</b>${esc(c.sub)}`; brd.appendChild(el);
    let st = null;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); st = { x: e.clientX, y: e.clientY, l: pos[0], t: pos[1], moved: false }; });
    el.addEventListener('pointermove', e => { if (!st) return; const dx = e.clientX - st.x, dy = e.clientY - st.y; if (Math.abs(dx) + Math.abs(dy) > 4) st.moved = true; pos[0] = Math.max(0, st.l + dx); pos[1] = Math.max(0, st.t + dy); el.style.left = pos[0] + 'px'; el.style.top = pos[1] + 'px'; lines(); });
    el.addEventListener('pointerup', () => { if (st && !st.moved && linkMode) { if (!sel) { sel = c.id; el.classList.add('sel'); } else if (sel !== c.id) { S.board.links.push([sel, c.id]); brd.querySelector('.sel')?.classList.remove('sel'); sel = null; lines(); } } st = null; save(); });
  });
  function lines() {
    const ctr = id => { const el = brd.querySelector(`[data-id="${CSS.escape(id)}"]`); return el ? [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2] : null; };
    $('#lines').innerHTML = S.board.links.map((l, i) => { const a = ctr(l[0]), b = ctr(l[1]); return a && b ? `<line data-i="${i}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>` : ''; }).join('');
  }
  $('#lines').onclick = e => { const l = e.target.closest('line'); if (l) { S.board.links.splice(+l.dataset.i, 1); save(); lines(); } };
  $('#lnk').onclick = () => { linkMode = !linkMode; $('#lnk').classList.toggle('primary', linkMode); };
  $('#clr').onclick = () => { S.board.links = []; save(); lines(); };
  B.onclick = null; requestAnimationFrame(lines);
}

function drawSolve(B) {
  const pick = (name, opts) => `<div class="pick" data-g="${name}">${opts.map(([v, l]) => `<button type="button" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
  const found = C.evidence.filter(e => S.found[e.id]);
  B.innerHTML = `<form id="solveF">
    <fieldset><legend>${esc(t('culprit'))}</legend>${pick('culprit', C.people.filter(p => p.suspect).map(p => [p.id, p.name]))}</fieldset>
    <fieldset><legend>${esc(t('motive'))}</legend>${pick('motive', C.motives.map(m => [m.id, L(m)]))}</fieldset>
    <fieldset><legend>${esc(t('weapon'))}</legend>${pick('weapon', found.filter(e => e.kind === 'object').map(e => [e.id, L(e.name)]).concat([['unknown', t('unknown')]]))}</fieldset>
    <fieldset><legend>${esc(t('time'))}</legend>${pick('time', C.times.map(x => [x, x]))}</fieldset>
    <fieldset><legend>${esc(t('keyEv'))}</legend>${found.length ? pick('key', found.map(e => [e.id, L(e.name)])) : `<p class="muted">${esc(t('notFound'))}</p>`}</fieldset>
    <p class="muted small" id="solveMsg"></p><div class="row"><button class="primary">${esc(t('submit'))}</button><button type="button" id="hintB">${esc(t('hint'))}${S.diff === 'easy' ? '' : ' (' + esc(t('hintCost')) + ')'}</button></div></form>`;
  const sel = { key: [] };
  B.onclick = e => { const b = e.target.closest('.pick button'); if (!b) return; const g = b.parentElement.dataset.g, v = b.dataset.v;
    if (g === 'key') { const i = sel.key.indexOf(v); if (i >= 0) sel.key.splice(i, 1); else if (sel.key.length < 3) sel.key.push(v); b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', sel.key.includes(x.dataset.v))); }
    else { sel[g] = v; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); } };
  $('#hintB').onclick = () => { const h = C.hints[S.hints % C.hints.length]; S.hints++; save(); $('#solveMsg').textContent = L(h); };
  $('#solveF').onsubmit = e => { e.preventDefault(); if (!sel.culprit || !sel.motive || !sel.weapon || !sel.time || sel.key.length < 3) { $('#solveMsg').textContent = t('needMore'); return; } finish(sel); };
}
function finish(sel) {
  const s = C.solution, r = [];
  const ok = (k, pts, good, half) => { const v = good ? pts : half ? Math.round(pts / 2) : 0; r.push([t(k), v, pts, good]); return v; };
  let sc = ok('culprit', 40, sel.culprit === s.culprit) + ok('motive', 20, sel.motive === s.motive) + ok('weapon', 15, sel.weapon === s.weapon) + ok('time', 10, sel.time === s.time, ['22:00', '23:00'].includes(sel.time));
  const kv = sel.key.filter(k => s.keyEvidence.includes(k)).length * 5; r.push([t('keyEv'), kv, 15, kv === 15]); sc += kv;
  const pen = S.diff === 'easy' ? 0 : S.hints * 5; const mult = { easy: .8, normal: 1, hard: 1.2 }[S.diff];
  const total = Math.max(0, Math.round((sc - pen) * mult)); S.solved = { total, at: Date.now() }; save();
  const lb = store.get(LB) || [];
  modal(`<div class="modal-h"><h2>${esc(sel.culprit === s.culprit ? (lang() === 'hu' ? 'Ügy lezárva' : 'Case closed') : (lang() === 'hu' ? 'Rossz embert vádolt' : 'You accused the wrong person'))}</h2><button class="ibtn" data-close>${svg('arrow').replace('<svg', '<svg style="transform:rotate(-90deg)"')}</button></div>
    <div class="score-big">${total}</div><p class="muted small">${esc(t('score'))} · ${esc(t(S.diff))}${pen ? ` · −${pen} (${S.hints}× ${esc(t('hint'))})` : ''}</p>
    <div class="res">${r.map(([k, v, m, g]) => `<div><span>${esc(k)}</span><span>${g ? '✓' : '✗'} ${v}/${m}</span></div>`).join('')}</div>
    <h3 style="margin-top:14px">${esc(t('truth'))}</h3><p>${esc(L(s.explain))}</p>
    <form id="lbF" class="askf" style="margin-top:10px"><input id="lbName" placeholder="${esc(t('yourName'))}" maxlength="24"><button class="primary">${esc(t('save'))}</button></form>
    <h3 style="margin-top:16px">${esc(t('leaderboard'))}</h3><ol id="lbL">${lb.map(x => `<li>${esc(x.n)} – ${x.s} (${esc(t(x.d))})</li>`).join('')}</ol>
    <div class="row"><button id="againB">${esc(t('again'))}</button></div>`);
  $('#lbF').onsubmit = e => { e.preventDefault(); const n = $('#lbName').value.trim() || 'Nyomozó'; lb.push({ n, s: total, d: S.diff, c: C.id }); lb.sort((a, b) => b.s - a.s); store.set(LB, lb.slice(0, 20)); $('#lbL').innerHTML = lb.slice(0, 20).map(x => `<li>${esc(x.n)} – ${x.s} (${esc(t(x.d))})</li>`).join(''); $('#lbF').remove(); };
  $('#againB').onclick = () => { $('#modal').hidden = true; S = null; store.set(KEY, null); showTitle(); };
}

/* ---------- menu ---------- */
$('#menuBtn').onclick = () => {
  modal(`<div class="modal-h"><h2>${esc(t('menu'))}</h2><button class="ibtn" data-close>${svg('arrow').replace('<svg', '<svg style="transform:rotate(-90deg)"')}</button></div>
  <h3>${esc(t('briefing'))}</h3><p>${esc(L(C.briefing))}</p><p class="muted small">${esc(t('lookAround'))}</p>${inStreet ? '' : `<p class="muted small">${esc(t('offline'))}${lastErr ? '<br>' + esc(lastErr) : ''}</p>`}
  <div class="row"><button id="mLang">${esc(t('lang'))}</button><button id="mSave">${esc(t('save'))}</button><button id="mHome">${esc(t('home'))}</button></div>`);
  $('#mLang').onclick = () => { S.lang = prefs.lang = lang() === 'hu' ? 'en' : 'hu'; store.set('cluescape.prefs', prefs); save(); $('#modal').hidden = true; applyLang(); buildDock(); buildMarkers(); updHud(); };
  $('#mSave').onclick = () => { save(); toast(t('saved')); };
  $('#mHome').onclick = () => { $('#modal').hidden = true; save(); showTitle(); };
};
$('#zoomIn').onclick = () => stage().zoom(0.8); $('#zoomOut').onclick = () => stage().zoom(1.25);
$('#locBtn').onclick = () => showDesc(L(nodeById[S.node].desc));

/* ---------- placement helper (?edit) ---------- */
if (EDIT) {
  const bar = document.createElement('div'); bar.className = 'editbar'; bar.innerHTML = `<b>${t('edit')}</b><div id="edOut" class="small">click…</div><button id="edCopy">${t('copy')}</button>`; document.body.appendChild(bar);
  const target = e => e.target.closest('#street,#sketch');
  addEventListener('click', async e => {
    if (!S || !target(e)) return; const n = nodeById[S.node]; let out;
    if (n.kind === 'room' || !inStreet) { const st = sketch.pov(), f = sketch.focal(); const br = (st.bearing + Math.atan((e.clientX - innerWidth / 2) / f) * 180 / Math.PI + 360) % 360, tl = st.tilt - Math.atan((e.clientY - innerHeight / 2) / f) * 180 / Math.PI; out = `at:'${n.id}', off:[${br.toFixed(0)}, ${tl.toFixed(0)}]`; }
    else { const ll = await street.unproject(e.clientX, e.clientY); if (!ll) return; const b = n._real, dx = G.dist(b, { lat: b.lat, lng: ll.lng }) * Math.sign(ll.lng - b.lng), dy = G.dist(b, { lat: ll.lat, lng: b.lng }) * Math.sign(ll.lat - b.lat); out = `at:'${n.id}', off:[${dx.toFixed(1)}, ${dy.toFixed(1)}]`; }
    $('#edOut').textContent = out;
  }, true);
  bar.querySelector('#edCopy').onclick = () => navigator.clipboard.writeText($('#edOut').textContent).then(() => toast(t('copied'))).catch(() => { });
}

/* ---------- title screen ---------- */
function applyLang() {
  document.documentElement.lang = lang();
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = t(el.dataset.t));
  document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.lang === lang()));
  $('#playBtn').textContent = t('play'); $('#contBtn').textContent = t('cont');
  const modes = [['modeComplex', true], ['modeDaily'], ['modeHist'], ['modeMissing'], ['modeCold']];
  $('#cases').innerHTML = modes.map(([k, on]) => `<button class="case ${on ? 'on' : ''}" ${on ? '' : 'disabled'}><small class="muted">${esc(t(k))}</small><b>${on ? esc(L(C.title)) : esc(t('soon'))}</b><small>${on ? esc(L(C.tagline)) : ''}</small></button>`).join('');
  $('#diffs').innerHTML = ['easy', 'normal', 'hard'].map(d => `<button data-d="${d}" class="${prefs.diff === d ? 'on' : ''}" title="${esc(t('diff' + d[0].toUpperCase() + d.slice(1)))}">${esc(t(d))}</button>`).join('') + `<span class="muted small" style="flex-basis:100%">${esc(t('diff' + prefs.diff[0].toUpperCase() + prefs.diff.slice(1)))}</span>`;
}
function showTitle() { $('#title').hidden = false; $('#hud').hidden = true; $('#dock').hidden = true; closeSheet(); $('#contBtn').hidden = !(store.get(KEY) && !store.get(KEY).solved); $('#tokenIn').value = token; document.querySelector('.tokenbox').hidden = !!gKey; applyLang(); }
document.querySelectorAll('.langs button').forEach(b => b.onclick = () => { prefs.lang = b.dataset.lang; if (S) S.lang = prefs.lang; store.set('cluescape.prefs', prefs); applyLang(); });
$('#diffs').onclick = e => { const b = e.target.closest('[data-d]'); if (b) { prefs.diff = b.dataset.d; store.set('cluescape.prefs', prefs); applyLang(); } };
$('#tokenForm').onsubmit = e => { e.preventDefault(); token = $('#tokenIn').value.trim(); store.set(TOK, token); toast(t('saved')); if (token && !street) makeStreet(); };
async function begin(newGame) {
  if (newGame) { S = fresh(prefs.lang, prefs.diff); C.facts.forEach(f => { if (f.start) S.facts[f.id] = 1; }); save(); } else S = store.get(KEY);
  await makeStreet(); document.body.className = 'diff-' + S.diff;
  $('#title').hidden = true; $('#hud').hidden = false; $('#dock').hidden = false; buildDock();
  await goTo(S.node);
  if (newGame) modal(`<div class="modal-h"><h2>${esc(L(C.title))}</h2></div><p class="muted small">${esc(L(C.street))}</p><p>${esc(L(C.briefing))}</p><p class="muted small">${esc(t('lookAround'))}</p><button class="primary" data-close>${esc(t('start'))}</button>`);
}
$('#playBtn').onclick = () => { if (store.get(KEY) && !store.get(KEY).solved) { modal(`<p>${esc(t('newGameQ'))}</p><div class="row"><button class="primary" id="ngY">${esc(t('yes'))}</button><button data-close>${esc(t('no'))}</button></div>`); $('#ngY').onclick = () => { $('#modal').hidden = true; begin(true); }; } else begin(true); };
$('#contBtn').onclick = () => begin(false);
showTitle();
window.__cs = { get S() { return S; }, goTo, openEvidence, openTalk, openSheet, collect };
}
