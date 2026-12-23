/* Reporte de colheita (gerentes regionais e operações comerciais). Núcleo: dados, agregação, mapa 3D (three.js) e curva (SVG).
   Dados em window.SAFRA, montado por carregar.js a partir de data/satelite (colheita.json, municipios*.geojson, historico/). */
(function () {
  const S = window.SAFRA, T = window.THREE3D;
  const $ = (q, el = document) => el.querySelector(q);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dia = s => { if (!s) return '–'; const [y, m, d] = s.split('-').map(Number); return String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0'); };
  const dnum = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  const nday = n => { const t = new Date(n * 864e5); return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0'); };
  const nf = (x, k = 0) => (x == null || isNaN(x)) ? '–' : Number(x).toLocaleString('pt-BR', { minimumFractionDigits: k, maximumFractionDigits: k });
  const ha = x => x >= 1e6 ? nf(x / 1e6, 2) + ' mi ha' : x >= 1e3 ? nf(x / 1e3, 0) + ' mil ha' : nf(x) + ' ha';

  const CL = {
    antes: { c: '#d3ccb4', t: 'Ainda não começou', s: 'abaixo de 5%' },
    ini: { c: '#9fd46a', t: 'Início', s: '5 a 30% colhido' },
    pico: { c: '#1c7a3e', t: 'Pico', s: '30 a 80% colhido' },
    colh: { c: '#b3893a', t: 'Colhido', s: '80% ou mais' },
    sem: { c: '#70777a', t: 'Sem leitura do satélite', s: 'nuvem ou pouca soja visível' },
    rs: { c: '#8796ad', t: 'RS, aguardando satélite', s: 'calibração no fim de janeiro' },
  };
  const classe = (m, w) => m.cf === 'rs' ? 'rs' : !m.c || m.c[w] == null ? 'sem' : m.c[w] < 5 ? 'antes' : m.c[w] < 30 ? 'ini' : m.c[w] < 80 ? 'pico' : 'colh';

  const DATAS = S.meta.datas, DN = DATAS.map(dnum), HOJE = dnum(S.meta.imagens);
  const WCONF = DN.filter(d => d <= HOJE).length - 1;           // última semana confirmada pelo satélite
  const DIST = Object.fromEntries(S.dist.map(d => [d.id, d]));
  const REG = Object.fromEntries(S.reg.map(r => [r.id, r]));

  // ---------- estado e seleção ----------
  const st = Object.assign({ reg: 'all', dist: '', w: WCONF }, window.SAFRA_INI || {});
  const fns = [];
  function set(p) {
    const old = { ...st }; Object.assign(st, p);
    if (p.reg !== undefined && p.dist === undefined) st.dist = '';
    st.w = Math.max(0, Math.min(DATAS.length - 1, st.w | 0));
    fns.forEach(f => f(st, old));
  }
  const on = f => { fns.push(f); };
  const distritosSel = (s = st) => S.dist.filter(d => s.dist ? d.id === s.dist : s.reg === 'all' || d.reg === s.reg);
  const munSel = (s = st) => { const ids = new Set(distritosSel(s).map(d => d.id)); return S.mun.filter(m => ids.has(m.d)); };
  function nomeSel(s = st) { return s.dist ? DIST[s.dist].nome : s.reg === 'all' ? 'Todas as regionais' : REG[s.reg].nome; }

  // curva interpolada (percentual) num dia qualquer
  function fcurva(c, t) {
    if (t <= DN[0]) return c[0];
    for (let i = 1; i < DN.length; i++) if (t <= DN[i]) return c[i - 1] + (c[i] - c[i - 1]) * (t - DN[i - 1]) / (DN[i] - DN[i - 1]);
    return c[c.length - 1];
  }
  function cruza(c, q) {
    if (c[0] >= q) return DN[0];
    for (let i = 1; i < c.length; i++) if (c[i] >= q) return DN[i - 1] + (q - c[i - 1]) / Math.max(c[i] - c[i - 1], 1e-6) * (DN[i] - DN[i - 1]);
    return null;
  }
  function agg(s = st) {
    const ds = distritosSel(s), sat = ds.filter(d => d.sat), rs = ds.filter(d => !d.sat);
    const area = ds.reduce((a, d) => a + d.area, 0), areaSat = sat.reduce((a, d) => a + d.area, 0);
    let curva = null;
    // semana sem leitura de um distrito fica fora da média daquela semana (não vira 0% colhido)
    const med = (k, i) => { const v = sat.filter(d => d[k] && d[k][i] != null); return v.length ? v.reduce((a, d) => a + d[k][i] * d.area, 0) / v.reduce((a, d) => a + d.area, 0) : null; };
    if (sat.length) curva = DATAS.map((_, i) => med('c', i));
    const previa = sat.length ? DATAS.map((_, i) => med('cp', i)) : null;
    const um = sat.length === 1 ? sat[0] : null;
    const ini = um ? um.ini : curva && nday(Math.round(cruza(curva, 5)));
    const q = um ? um.q : curva && cruza(curva, 25) && nday(Math.round(cruza(curva, 25)));
    const me = um ? um.m : curva && cruza(curva, 50) && nday(Math.round(cruza(curva, 50)));
    const haW = curva ? DATAS.map((_, i) => curva[i] / 100 * areaSat) : null;
    const mae = sat.length ? sat.reduce((a, d) => a + d.mae * d.area, 0) / areaSat : null;
    return { ds, sat, rs, area, areaSat, curva, previa, ini, q, me, haW, mae, nMun: ds.reduce((a, d) => a + d.nm, 0) };
  }
  // linha por distrito para tabelas
  function linhas(s = st) {
    return distritosSel(s).map(d => ({
      d, nome: d.nome, reg: REG[d.reg].nome, area: d.area, sat: !!d.sat,
      hoje: d.sat ? d.c[WCONF] : null, sem: d.sat ? d.c[s.w] : null,
      haSem: d.sat ? d.c[s.w] / 100 * d.area : null,
      prox: d.sat && s.w < DATAS.length - 1 ? (d.c[s.w + 1] - d.c[s.w]) / 100 * d.area : null,
      ini: d.ini, q: d.q, me: d.m, mae: d.mae, classe: d.sat ? classe({ c: d.c }, s.w) : 'rs'
    }));
  }

  // ---------- mapa 3D ----------
  const LON0 = -52, LAT0 = -20, KX = Math.cos(22 * Math.PI / 180);
  const px = (lon, lat) => [(lon - LON0) * KX, (lat - LAT0)];
  function mapa(host, opt = {}) {
    host.classList.add('m3d');
    const tip = document.createElement('div'); tip.className = 'm3d-tip'; host.appendChild(tip);
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = T.SRGBColorSpace;
    host.appendChild(renderer.domElement);
    const lab = new T.CSS2DRenderer(); lab.domElement.className = 'm3d-lab'; host.appendChild(lab.domElement);
    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(32, 1, 0.05, 500);
    const ctl = new T.OrbitControls(cam, renderer.domElement);
    ctl.enableDamping = true; ctl.maxPolarAngle = 1.2; ctl.minDistance = 1.5; ctl.maxDistance = 80; ctl.screenSpacePanning = false;
    scene.add(new T.HemisphereLight(0xffffff, 0x3a4a3f, 1.25));
    const sun = new T.DirectionalLight(0xffffff, 1.9); sun.position.set(-8, 14, 10); scene.add(sun);
    const mats = Object.fromEntries(Object.entries(CL).map(([k, v]) => [k, new T.MeshStandardMaterial({ color: v.c, roughness: .82, metalness: 0 })]));
    const matHi = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .6, emissive: '#444444' });
    const lineMat = new T.LineBasicMaterial({ color: opt.linha || '#0b1410', transparent: true, opacity: .55 });
    const meshes = [];
    for (const m of S.mun) {
      const gs = []; let a = 0;
      for (const ring of m.p) {
        const pts = ring.map(([lo, la]) => { const [x, y] = px(lo, la); return new T.Vector2(x, y); });
        let ar = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; ar += p.x * q.y - q.x * p.y; } a += Math.abs(ar) / 2;
        m._pts = m._pts || []; m._pts.push(pts);
      }
      const km2 = a / KX * 111.32 * 111.32 * KX; const frac = Math.min(1, m.a / Math.max(km2 * 100, 1));
      const h = 0.03 + 0.55 * Math.sqrt(frac);
      for (const pts of m._pts) {
        const g = new T.ExtrudeGeometry(new T.Shape(pts), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); gs.push(g);
      }
      if (!gs.length) continue;
      const geo = gs.length > 1 ? T.BufferGeometryUtils.mergeGeometries(gs) : gs[0];
      const mesh = new T.Mesh(geo, mats.antes); mesh.userData.m = m; m._h = h; scene.add(mesh); meshes.push(mesh);
      for (const pts of m._pts) {
        const lg = new T.BufferGeometry().setFromPoints(pts.map(p => new T.Vector3(p.x, h + 0.002, -p.y)));
        const ln = new T.LineLoop(lg, lineMat); mesh.add(ln);
      }
      let cx = 0, cy = 0, n = 0; for (const p of m._pts[0]) { cx += p.x; cy += p.y; n++; } m._c = [cx / n, cy / n];
    }
    // rótulos de distrito
    const labels = S.dist.map(d => {
      const ms = S.mun.filter(m => m.d === d.id && m._c); if (!ms.length) return null;
      let w = 0, x = 0, y = 0, hm = 0; for (const m of ms) { const k = m.a + 1; w += k; x += m._c[0] * k; y += m._c[1] * k; hm = Math.max(hm, m._h); }
      const el = document.createElement('div'); el.className = 'm3d-d'; el.textContent = d.nome;
      const o = new T.CSS2DObject(el); o.position.set(x / w, hm + 0.12, -y / w); o.userData.d = d; scene.add(o); return o;
    }).filter(Boolean);

    let alvo = null;
    function fit(anim = true) {
      const b = new T.Box3(); meshes.forEach(me => { if (me.visible) b.expandByObject(me); });
      if (b.isEmpty()) return;
      const c = b.getCenter(new T.Vector3()), sz = b.getSize(new T.Vector3());
      const r = Math.max(sz.x / Math.max(cam.aspect, .6), sz.z * 0.85) * 0.56 + 0.4;
      const d = r / Math.tan(T.MathUtils.degToRad(cam.fov / 2));
      const pos = c.clone().add(new T.Vector3(0, d * 0.72, d * 0.72));
      alvo = { p0: cam.position.clone(), t0: ctl.target.clone(), p1: pos, t1: c.clone().setY(0), s: performance.now(), anim };
    }
    function pinta(s) {
      const vis = new Set(munSel(s).map(m => m.i));
      for (const me of meshes) { const m = me.userData.m; me.visible = vis.has(m.i); me.material = mats[classe(m, s.w)]; }
      const dv = new Set(distritosSel(s).map(d => d.id));
      for (const o of labels) { o.visible = dv.has(o.userData.d.id) && !s.dist && !(s.reg === 'all' && !o.userData.d.sat); o.element.style.display = o.visible ? '' : 'none'; }
    }
    on((s, old) => { pinta(s); if (s.reg !== old.reg || s.dist !== old.dist) fit(); });
    pinta(st);
    function resize() {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); lab.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
    }
    new ResizeObserver(() => { resize(); }).observe(host); resize(); fit(false);
    // passar o mouse
    const ray = new T.Raycaster(), v2 = new T.Vector2(); let hov = null;
    renderer.domElement.addEventListener('pointermove', e => {
      const r = renderer.domElement.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(v2, cam); const hit = ray.intersectObjects(meshes.filter(m => m.visible), false)[0];
      if (hov && (!hit || hit.object !== hov)) { hov.material = mats[classe(hov.userData.m, st.w)]; hov = null; }
      if (!hit) { tip.style.display = 'none'; return; }
      hov = hit.object; hov.material = matHi; const m = hov.userData.m, d = DIST[m.d], k = classe(m, st.w);
      tip.innerHTML = `<b>${esc(m.n)}</b> <span>${esc(m.uf)}</span><br>${esc(d.nome)} · ${esc(ha(m.a))} de soja<br>` +
        (m.cf === 'rs' ? 'Satélite no RS a partir do fim de janeiro' : !m.c ? 'Sem leitura do satélite' :
          `<i style="background:${CL[k].c}"></i>${nf(m.c[st.w], 1)}% colhido em ${dia(DATAS[st.w])}${st.w > WCONF ? ' (previsto)' : ''}<br>Início ${dia(m.ini)} · metade ${dia(m.me)}`);
      tip.style.display = 'block';
      const x = e.clientX - host.getBoundingClientRect().left, y = e.clientY - host.getBoundingClientRect().top;
      tip.style.left = Math.min(x + 14, host.clientWidth - 230) + 'px'; tip.style.top = Math.max(y - 10, 4) + 'px';
    });
    renderer.domElement.addEventListener('pointerleave', () => { tip.style.display = 'none'; if (hov) { hov.material = mats[classe(hov.userData.m, st.w)]; hov = null; } });
    renderer.setAnimationLoop(() => {
      if (alvo) {
        const k = alvo.anim ? Math.min(1, (performance.now() - alvo.s) / 700) : 1, e = 1 - Math.pow(1 - k, 3);
        cam.position.lerpVectors(alvo.p0, alvo.p1, e); ctl.target.lerpVectors(alvo.t0, alvo.t1, e); if (k >= 1) alvo = null;
      }
      ctl.update(); renderer.render(scene, cam); lab.render(scene, cam);
    });
    // imagem da cena com rótulos (para impressão e PNG)
    function foto(cor = '#e6efe8', fundo = null) {
      renderer.render(scene, cam);
      const c = renderer.domElement, o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
      const g = o.getContext('2d', { willReadFrequently: true });
      g.drawImage(c, 0, 0); const sc = c.width / host.clientWidth;
      g.font = `600 ${12 * sc}px "IBM Plex Sans", system-ui, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round';
      for (const l of labels) {
        if (!l.visible) continue; const p = l.position.clone().project(cam); if (p.z > 1) continue;
        const x = (p.x + 1) / 2 * o.width, y = (1 - p.y) / 2 * o.height;
        g.lineWidth = 4 * sc; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(l.userData.d.nome, x, y); g.fillStyle = cor; g.fillText(l.userData.d.nome, x, y);
      }
      // recorta a área desenhada (fundo transparente) para a impressão aproveitar a folha
      const D = g.getImageData(0, 0, o.width, o.height).data; let x0 = o.width, y0 = o.height, x1 = 0, y1 = 0;
      for (let y = 0; y < o.height; y += 2) for (let x = 0; x < o.width; x += 2) if (D[(y * o.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 <= x0) return o.toDataURL('image/png');
      const pd = 16 * sc; x0 = Math.max(0, x0 - pd); y0 = Math.max(0, y0 - pd); x1 = Math.min(o.width, x1 + pd); y1 = Math.min(o.height, y1 + pd);
      const f = document.createElement('canvas'); f.width = x1 - x0; f.height = y1 - y0; const h = f.getContext('2d');
      if (fundo) { h.fillStyle = fundo; h.fillRect(0, 0, f.width, f.height); }
      h.drawImage(o, x0, y0, f.width, f.height, 0, 0, f.width, f.height);
      return f.toDataURL('image/png');
    }
    return { fit, foto, renderer, cam, ctl, pinta };
  }

  // ---------- curva (SVG) ----------
  function curva(svg, opt = {}) {
    const draw = () => {
      const W = svg.clientWidth || 600, H = svg.clientHeight || 260, pad = { l: 38, r: 14, t: 14, b: 26 };
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const A = opt.agg ? opt.agg() : agg(), c = A.curva;
      const x0 = DN[0] - 3, x1 = DN[DN.length - 1] + 2;
      const X = t => pad.l + (t - x0) / (x1 - x0) * (W - pad.l - pad.r), Y = p => pad.t + (1 - p / 100) * (H - pad.t - pad.b);
      let s = '';
      for (const p of [0, 25, 50, 75, 100]) s += `<line class="g" x1="${pad.l}" x2="${W - pad.r}" y1="${Y(p)}" y2="${Y(p)}"/><text class="ax" x="${pad.l - 6}" y="${Y(p) + 3}" text-anchor="end">${p}%</text>`;
      const passo = W < 420 ? 3 : 2;
      DN.forEach((t, i) => { if (i % passo === 0) s += `<text class="ax" x="${X(t)}" y="${H - 8}" text-anchor="middle">${dia(DATAS[i])}</text>`; });
      if (!c) {
        s += `<text class="vazio" x="${W / 2}" y="${H / 2 - 8}" text-anchor="middle">Sem curva por satélite para o RS ainda</text><text class="vazio s" x="${W / 2}" y="${H / 2 + 12}" text-anchor="middle">Calibração no fim de janeiro. A colheita no RS costuma ir de março a maio.</text>`;
        svg.innerHTML = s; return;
      }
      const E = S.meta.erro_ini, ts = []; for (let t = x0; t <= x1; t += 1) ts.push(t);
      const lo = ts.map(t => [X(t), Y(fcurva(c, t - E))]), hi = ts.map(t => [X(t), Y(fcurva(c, t + E))]);
      s += `<path class="banda" d="M${hi.map(p => p.join(',')).join('L')}L${lo.reverse().map(p => p.join(',')).join('L')}Z"/>`;
      const pts = DN.map((t, i) => [X(t), Y(c[i])]);
      s += `<path class="prev" d="M${pts.slice(WCONF).map(p => p.join(',')).join('L')}"/>`;
      if (opt.distritos) for (const d of A.sat) s += `<path class="dl" d="M${DN.map((t, i) => X(t) + ',' + Y(d.c[i])).join('L')}"/>`;
      s += `<path class="conf" d="M${pts.slice(0, WCONF + 1).map(p => p.join(',')).join('L')}"/>`;
      pts.forEach((p, i) => { s += `<circle class="${i <= WCONF ? 'pc' : 'pp'}" cx="${p[0]}" cy="${p[1]}" r="${i <= WCONF ? 4.5 : 3}"/>`; });
      const xw = X(DN[st.w]);
      s += `<line class="cur" x1="${xw}" x2="${xw}" y1="${pad.t}" y2="${H - pad.b}"/>`;
      s += `<text class="curv" x="${Math.min(xw + 6, W - 90)}" y="${pad.t + 28}">${nf(c[st.w], 1)}% em ${dia(DATAS[st.w])}</text>`;
      const xh = X(HOJE); s += `<text class="hoje" x="${xh + 4}" y="${pad.t + 10}">imagens ${dia(S.meta.imagens)}</text>`;
      for (const [q, k] of [[5, 'início'], [50, 'metade']]) { const t = cruza(c, q); if (t) s += `<line class="mk" x1="${X(t)}" x2="${X(t)}" y1="${Y(q)}" y2="${H - pad.b}"/><text class="mkt" x="${X(t) + 4}" y="${Y(q) - 5}">${k} ${dia(nday(Math.round(t)))}</text>`; }
      svg.innerHTML = s;
      svg.onclick = e => { const r = svg.getBoundingClientRect(), t = x0 + (e.clientX - r.left - pad.l * r.width / W) / ((W - pad.l - pad.r) * r.width / W) * (x1 - x0); let bi = 0; DN.forEach((d, i) => { if (Math.abs(d - t) < Math.abs(DN[bi] - t)) bi = i; }); set({ w: bi }); };
    };
    const ro = new ResizeObserver(draw); ro.observe(svg); on(draw); draw();
    return { draw };
  }

  // legenda HTML
  const legenda = (rs = true) => Object.entries(CL).filter(([k]) => rs || k !== 'rs').map(([k, v]) => `<span class="lg"><i style="background:${v.c}"></i><b>${v.t}</b> <small>${v.s}</small></span>`).join('');

  // imprimir: troca o canvas 3D por imagem durante a impressão
  function imprimir(mapas, cor, fundo) {
    const imgs = [];
    const antes = () => { mapas.forEach(([mp, host]) => { const im = new Image(); im.className = 'm3d-print'; im.src = mp.foto(cor, fundo); host.appendChild(im); imgs.push(im); host.classList.add('imprimindo'); }); };
    const depois = () => { imgs.splice(0).forEach(im => { im.parentNode.classList.remove('imprimindo'); im.remove(); }); };
    addEventListener('beforeprint', antes); addEventListener('afterprint', depois);
    return () => { try { window.print(); } catch (e) { } };
  }

  window.Rep = { S, st, set, on, agg, linhas, mapa, curva, legenda, imprimir, classe, CL, DATAS, DN, WCONF, HOJE, DIST, REG, distritosSel, munSel, nomeSel, dia, nf, ha, esc, cruza, nday, fcurva };
})();
