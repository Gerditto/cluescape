/* Stages: where the player looks around.
   StreetStage  – real Mapillary street-level imagery (needs a free client token).
   SketchStage  – offline stand-in (no token, rooms, or when imagery fails); same interface.
   Interface: show(target) · project(lngLat|{bearing,tilt}, h) -> {x,y,d}|null · pov() · onChange(fn) */
(function () {
  const R = 6378137, toRad = d => d * Math.PI / 180, toDeg = r => r * 180 / Math.PI;
  const Geo = {
    offset(ll, east, north) { return { lat: ll.lat + toDeg(north / R), lng: ll.lng + toDeg(east / (R * Math.cos(toRad(ll.lat)))) }; },
    dist(a, b) { const x = toRad(b.lng - a.lng) * Math.cos(toRad((a.lat + b.lat) / 2)), y = toRad(b.lat - a.lat); return Math.hypot(x, y) * R; },
    bearing(a, b) { const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat)), x = Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) - Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng)); return (toDeg(Math.atan2(y, x)) + 360) % 360; }
  };
  window.Geo = Geo;

  /* ---------- Offline stand-in: draws a dim, moody 360° backdrop and does its own projection ---------- */
  class SketchStage {
    constructor(el) {
      this.el = el; this.cv = document.createElement('canvas'); this.cv.className = 'sketch'; el.appendChild(this.cv);
      this.b = 0; this.t = -4; this.fov = 70; this.cam = null; this.kind = 'street'; this.fns = []; this.palette = 0;
      const ro = new ResizeObserver(() => this.draw()); ro.observe(el); this.ro = ro;
      let drag = null, pinch = null;
      const pd = e => { drag = { x: e.clientX, y: e.clientY, b: this.b, t: this.t }; this.cv.setPointerCapture(e.pointerId); };
      const pm = e => { if (!drag || pinch) return; const k = this.fov / this.el.clientHeight; this.b = (drag.b - (e.clientX - drag.x) * k + 360) % 360; this.t = Math.max(-80, Math.min(80, drag.t + (e.clientY - drag.y) * k)); this.changed(); };
      this.cv.addEventListener('pointerdown', pd); this.cv.addEventListener('pointermove', pm);
      this.cv.addEventListener('pointerup', () => drag = null); this.cv.addEventListener('pointercancel', () => drag = null);
      this.cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });
      this.cv.addEventListener('touchstart', e => { if (e.touches.length === 2) { pinch = { d: this.td(e), f: this.fov }; drag = null; } }, { passive: true });
      this.cv.addEventListener('touchmove', e => { if (pinch && e.touches.length === 2) { this.fov = Math.max(20, Math.min(90, pinch.f * pinch.d / this.td(e))); this.changed(); } }, { passive: true });
      this.cv.addEventListener('touchend', () => { pinch = null; });
      this.keys = e => { if (!this.active || e.target.closest('input,textarea')) return; const s = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key]; if (s) { this.b = (this.b + s[0] + 360) % 360; this.t = Math.max(-80, Math.min(80, this.t + s[1])); this.changed(); } };
      addEventListener('keydown', this.keys);
    }
    td(e) { return Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }
    zoom(k) { this.fov = Math.max(20, Math.min(90, this.fov * k)); this.changed(); }
    onChange(fn) { this.fns.push(fn); }
    changed() { this.draw(); this.fns.forEach(f => f()); }
    async show(target) { this.active = true; this.cam = target.lngLat || null; this.kind = target.kind; this.palette = target.palette || 0; if (target.bearing != null) this.b = target.bearing; this.t = target.kind === 'room' ? -4 : -14; this.changed(); return true; }
    pov() { return { bearing: this.b, tilt: this.t, fov: this.fov, pos: this.cam }; }
    focal() { return (this.el.clientHeight / 2) / Math.tan(toRad(this.fov / 2)); }
    /* p: {lat,lng} (ground point, h metres up) or {bearing,tilt} (rooms) */
    async project(p, h = 0) {
      const W = this.el.clientWidth, H = this.el.clientHeight, f = this.focal();
      let br, tl, d = 3;
      if (p.lat != null) { if (!this.cam) return null; d = Math.max(0.5, Geo.dist(this.cam, p)); br = Geo.bearing(this.cam, p); tl = toDeg(Math.atan2(h - 2.2, d)); }
      else { br = p.bearing; tl = p.tilt; }
      let db = ((br - this.b + 540) % 360) - 180; if (Math.abs(db) > 89) return null;
      const x = W / 2 + Math.tan(toRad(db)) * f, y = H / 2 - Math.tan(toRad(tl - this.t)) * f / Math.cos(toRad(db));
      return { x, y, d, f };
    }
    draw() {
      const c = this.cv, W = this.el.clientWidth, H = this.el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (!W) return; c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const f = this.focal(), hy = H / 2 + Math.tan(toRad(this.t)) * f;
      const room = this.kind === 'room';
      const pal = room ? [['#120d09', '#2a1d12', '#1a120c'], ['#0c0a08', '#24190f', '#120d09'], ['#14100c', '#3a2716', '#1b130c']][this.palette] : ['#05070b', '#0f1724', '#0b0d10'];
      const sky = g.createLinearGradient(0, 0, 0, hy); sky.addColorStop(0, pal[0]); sky.addColorStop(1, pal[1]);
      g.fillStyle = sky; g.fillRect(0, 0, W, Math.max(0, hy));
      const gr = g.createLinearGradient(0, hy, 0, H); gr.addColorStop(0, room ? '#2b1f15' : '#151a20'); gr.addColorStop(1, pal[2]);
      g.fillStyle = gr; g.fillRect(0, hy, W, H - hy);
      // light pools (street lamps / room lamps) fixed in world bearings so they move as you turn
      const lamps = room ? [[30, 18, '#ffb35c'], [150, 12, '#ffcf8a'], [260, 15, '#ff9f45']] : [[20, 22, '#ffb066'], [110, 22, '#9fc3ff'], [200, 22, '#ffb066'], [300, 22, '#ffd29a']];
      for (const [lb, lt, col] of lamps) {
        const db = ((lb - this.b + 540) % 360) - 180; if (Math.abs(db) > 80) continue;
        const x = W / 2 + Math.tan(toRad(db)) * f, y = H / 2 - Math.tan(toRad(lt - this.t)) * f;
        const r = f * 0.9, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col + '55'); rg.addColorStop(0.25, col + '1c'); rg.addColorStop(1, '#0000');
        g.fillStyle = rg; g.fillRect(0, 0, W, H);
      }
      // building / wall silhouettes for depth
      g.fillStyle = room ? '#0a0705aa' : '#03050899';
      for (let i = 0; i < 24; i++) {
        const wb = i * 15, db = ((wb - this.b + 540) % 360) - 180; if (Math.abs(db) > 85) continue;
        const x = W / 2 + Math.tan(toRad(db)) * f, hh = (room ? 0.55 : 0.8 + 0.35 * Math.sin(i * 2.3)) * f;
        g.fillRect(x - 2, hy - hh, room ? 2 : 3, hh);
      }
      // grain
      g.globalAlpha = 0.05; for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() > 0.5 ? '#fff' : '#000'; g.fillRect(Math.random() * W, Math.random() * H, 1, 1); } g.globalAlpha = 1;
    }
    hide() { this.active = false; this.el.style.display = 'none'; }
    unhide() { this.active = true; this.el.style.display = ''; this.draw(); }
  }

  /* ---------- Real street imagery via Mapillary ---------- */
  class StreetStage {
    constructor(el, token) {
      this.el = el; this.token = token; this.fns = []; this.cache = {}; this.cam = null; this.fov = 60; this.pv = { bearing: 0, tilt: 0 };
      this.provider = new mapillary.GraphDataProvider({ accessToken: token });
      this.viewer = new mapillary.Viewer({ dataProvider: this.provider, container: el, component: { cover: false, direction: { maxWidth: 260 }, sequence: false, zoom: false, bearing: false, attribution: true, cache: true } });
      const upd = async () => { try { this.pv = await this.viewer.getPointOfView(); this.fov = await this.viewer.getFieldOfView(); } catch (e) { } this.fns.forEach(f => f()); };
      this.viewer.on('pov', upd); this.viewer.on('position', upd); this.viewer.on('fov', upd);
      this.viewer.on('image', ev => { const im = ev.image; this.cam = im.computedLngLat || im.lngLat; this.imageId = im.id; upd(); });
      addEventListener('resize', () => this.viewer.resize());
    }
    onChange(fn) { this.fns.push(fn); }
    async nearest(ll, radius = 40) {
      const key = ll.lat.toFixed(5) + ',' + ll.lng.toFixed(5); if (this.cache[key]) return this.cache[key];
      const P = this.provider, G2 = P.geometry; let firstErr = null;
      const cells = G2.bboxToCellIds(Geo.offset(ll, -300, -300), Geo.offset(ll, 300, 300)).slice(0, 30);
      const res = await Promise.all(cells.map(c => P.getCoreImages(c).catch(e => { firstErr = firstErr || e; return { images: [] }; })));
      const all = [];
      for (const cr of res) for (const im of (cr.images || [])) { const g = im.computed_geometry || im.geometry; if (!g) continue; all.push({ id: im.id, p: { lat: g.lat, lng: g.lng }, dist: Geo.dist(ll, g) }); }
      all.sort((a, b) => a.dist - b.dist);
      for (const r of [radius, radius * 3, 300]) {
        const top = all.filter(x => x.dist <= r).slice(0, 40);
        if (!top.length) continue;
        try {
          const sp = await P.getSpatialImages(top.map(x => x.id));
          const info = {}; for (const x of sp) if (x.node) info[x.node_id] = x.node;
          for (const x of top) { const n = info[x.id] || {}; x.pano = n.camera_type === 'spherical' || n.camera_type === 'equirectangular'; x.t = n.captured_at || 0; }
        } catch (e) { console.warn(e); }
        const best = top.find(x => x.pano && x.dist < Math.max(25, r / 2)) || top[0];
        return (this.cache[key] = best);
      }
      throw new Error(firstErr ? 'Mapillary: ' + (firstErr.message || firstErr) : 'no imagery within 300 m');
    }
    async show(target) {
      const n = target.imageId ? { id: target.imageId } : await this.nearest(target.lngLat);
      if (!n) return false;
      try { await this.viewer.moveTo(n.id); } catch (e) { throw new Error('moveTo ' + n.id + ': ' + e.message); }
      return true;
    }
    pov() { return { bearing: this.pv.bearing, tilt: this.pv.tilt, fov: this.fov, pos: this.cam }; }
    zoom(k) { this.viewer.getZoom().then(z => this.viewer.setZoom(Math.max(0, Math.min(3, z + (k < 1 ? 0.4 : -0.4))))); }
    async project(p, h = 0) {
      if (p.lat == null || !this.cam) return null;
      const px = await this.viewer.project(p); if (!px) return null;
      const d = Math.max(0.5, Geo.dist(this.cam, p)), f = (this.el.clientHeight / 2) / Math.tan(toRad(this.fov / 2));
      return { x: px[0], y: px[1] - h * f / d, d, f };
    }
    unproject(x, y) { return this.viewer.unproject([x, y]); }
    hide() { this.el.style.visibility = 'hidden'; }
    unhide() { this.el.style.visibility = ''; this.viewer.resize(); }
  }

  /* ---------- Real street imagery via Google Street View (Maps JavaScript API) ---------- */
  class GoogleStage {
    constructor(el) {
      this.el = el; this.fns = []; this.cache = {}; this.cam = null; this.camH = 2.5;
      this.sv = new google.maps.StreetViewService();
      this.pano = new google.maps.StreetViewPanorama(el, { addressControl: false, fullscreenControl: false, zoomControl: false, panControl: false, motionTracking: false, motionTrackingControl: false, showRoadLabels: false, linksControl: true, clickToGo: true, enableCloseButton: false, visible: true });
      const upd = () => { const p = this.pano.getPosition(); if (p) this.cam = { lat: p.lat(), lng: p.lng() }; this.fns.forEach(f => f()); };
      ['pov_changed', 'position_changed', 'zoom_changed', 'pano_changed'].forEach(e => this.pano.addListener(e, upd));
      addEventListener('resize', upd);
    }
    onChange(fn) { this.fns.push(fn); }
    async nearest(ll) {
      const key = ll.lat.toFixed(5) + ',' + ll.lng.toFixed(5); if (this.cache[key]) return this.cache[key];
      let last = null;
      for (const radius of [30, 80, 200]) {
        try {
          if (window.__gmAuthFailed) throw new Error('Google API key rejected');
          const { data } = await Promise.race([this.sv.getPanorama({ location: ll, radius, preference: google.maps.StreetViewPreference.NEAREST, sources: [google.maps.StreetViewSource.OUTDOOR] }), new Promise((_, rj) => setTimeout(() => rj(new Error(window.__gmAuthFailed ? 'Google API key rejected' : 'timeout')), 7000))]);
          const l = data.location; return (this.cache[key] = { id: l.pano, p: { lat: l.latLng.lat(), lng: l.latLng.lng() }, dist: Geo.dist(ll, { lat: l.latLng.lat(), lng: l.latLng.lng() }) });
        } catch (e) { last = e; if (window.__gmAuthFailed) break; }
      }
      throw new Error('Street View: ' + (last && (last.code || last.message) || 'no panorama'));
    }
    async show(target) {
      const n = target.imageId ? { id: target.imageId } : await this.nearest(target.lngLat);
      this.pano.setPano(n.id);
      if (target.bearing != null) this.pano.setPov({ heading: target.bearing, pitch: -8 });
      this.pano.setZoom(1);
      await new Promise(r => { const l = this.pano.addListener('status_changed', () => { l.remove(); r(); }); setTimeout(r, 4000); });
      if (this.pano.getStatus() !== 'OK') throw new Error('Street View status ' + this.pano.getStatus());
      const p = this.pano.getPosition(); if (p) this.cam = { lat: p.lat(), lng: p.lng() };
      this.fns.forEach(f => f());
      return true;
    }
    hfov() { return 180 / Math.pow(2, this.pano.getZoom() || 1); }
    focal() { return (this.el.clientWidth / 2) / Math.tan(toRad(Math.min(170, this.hfov()) / 2)); }
    pov() { const v = this.pano.getPov(); const f = this.focal(); return { bearing: v.heading, tilt: v.pitch, fov: toDeg(2 * Math.atan((this.el.clientHeight / 2) / f)), pos: this.cam }; }
    zoom(k) { const z = this.pano.getZoom() || 1; this.pano.setZoom(Math.max(0, Math.min(4, z + (k < 1 ? 0.5 : -0.5)))); }
    async project(p, h = 0) {
      if (p.lat == null || !this.cam) return null;
      const v = this.pano.getPov(), W = this.el.clientWidth, H = this.el.clientHeight, f = this.focal();
      const d = Math.max(0.5, Geo.dist(this.cam, p)), br = Geo.bearing(this.cam, p), el = toDeg(Math.atan2(h - this.camH, d));
      const db = ((br - v.heading + 540) % 360) - 180; if (Math.abs(db) > 85) return null;
      const x = W / 2 + Math.tan(toRad(db)) * f, y = H / 2 - Math.tan(toRad(el - v.pitch)) * f / Math.cos(toRad(db));
      return { x, y, d, f };
    }
    async unproject(x, y) {
      const v = this.pano.getPov(), W = this.el.clientWidth, H = this.el.clientHeight, f = this.focal();
      const db = toDeg(Math.atan((x - W / 2) / f)), el = v.pitch + toDeg(Math.atan(-(y - H / 2) * Math.cos(toRad(db)) / f));
      if (el >= -1) return null; const d = this.camH / Math.tan(toRad(-el)), br = toRad(v.heading + db);
      return Geo.offset(this.cam, Math.sin(br) * d, Math.cos(br) * d);
    }
    hide() { this.el.style.visibility = 'hidden'; }
    unhide() { this.el.style.visibility = ''; google.maps.event.trigger(this.pano, 'resize'); }
  }
  window.Stages = { SketchStage, StreetStage, GoogleStage, Geo };
})();
