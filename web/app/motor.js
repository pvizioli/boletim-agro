// Mapa de grãos do boletim e as contas da colheita. Um canvas só para os grãos, redesenhado só quando algum grão muda.
"use strict";
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"], SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const nf = (v, c = 0) => v == null ? "–" : Number(v).toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const dm = s => { if (!s) return "–"; const [, m, d] = s.split("-").map(Number); return d + " " + MES[m - 1]; };
const pct = v => v == null ? "–" : v > 0 && v < .1 ? "<0,1%" : nf(v, v > 0 && v < 10 ? 1 : 0) + "%";
const ha = v => v == null ? "–" : v >= 1e6 ? nf(v / 1e6, 1) + " mi ha" : v >= 1000 ? nf(v / 1000) + " mil ha" : nf(v) + " ha";
const ton = v => v >= 1e6 ? nf(v / 1e6, 1) + " mi t" : v >= 1000 ? nf(v / 1000) + " mil t" : nf(v) + " t";
const sem1 = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const GR = [{ n: "CERO", l: "MT, MS, RO e PA" }, { n: "CERL-GO", l: "Goiás e Catalão" }, { n: "RSSO", l: "Rio Grande do Sul" }];           // satélite e colheita
const GC = [["CERO", "CERO"], ["CERL", "CERL"], ["CENTRO", "Centro"], ["PRSC", "PR e SC"], ["RS", "RSSO"]];                            // clima: as cinco regionais do boletim
let B = null;                                                                                                                            // tudo o que veio dos arquivos

function abre(D, T) {                                                                                                                    // D vem de dados.js, T é a malha dos municípios
  const { dist, mun } = D;
  // malha: arcos compartilhados entre vizinhos, projetados uma vez
  const { scale: [sx, sy], translate: [tx, ty] } = T.transform, K = Math.cos(16 * Math.PI / 180);
  const arcos = T.arcs.map(a => { let x = 0, y = 0; const p = new Float32Array(a.length * 2); a.forEach(([dx, dy], k) => { x += dx; y += dy; p[k * 2] = (x * sx + tx) * K; p[k * 2 + 1] = -(y * sy + ty); }); return p; });
  const aneis = g => g.type === "Polygon" ? g.arcs : g.type === "MultiPolygon" ? g.arcs.flat() : [], porId = new Map(mun.map(m => [m.id, m])), lado = new Map();
  for (const g of T.objects.mun.geometries) {
    const m = porId.get(g.properties.id); if (!m) continue; m.r = aneis(g); let b = [1e9, 1e9, -1e9, -1e9];
    for (const r of m.r) for (const a of r) { const k = a < 0 ? ~a : a, p = arcos[k]; (lado.get(k) ?? lado.set(k, []).get(k)).push(m); for (let i = 0; i < p.length; i += 2) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); } }
    m.b = b;
    let s = 0; for (const r of m.r) { const p = pontos(arcos, r); for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; }
    m.dens = Math.min(1, m.a / Math.max(1, Math.abs(s) / 2 * 111.3 ** 2 * 100 / K * Math.cos((b[1] + b[3]) / 2 * Math.PI / 180)));     // parte do município que é soja
  }
  const ufs = T.objects.uf.geometries.map(aneis); const vaos = (T.objects.vao?.geometries ?? []).flatMap(aneis);   // falhas da malha entre os estados: só pintam o fundo
  B = { ...D, arcos, lado: [...lado], ufs, vaos };
}
function pontos(arcos, r) { const o = []; for (const a of r) { const p = arcos[a < 0 ? ~a : a], n = p.length / 2; for (let i = 0; i < n; i++) { const k = a < 0 ? n - 1 - i : i; o.push([p[k * 2], p[k * 2 + 1]]); } } return o; }

// ---- contas ----
const N = () => B.sem.length - 1;
const em = (c, t) => { if (t <= 0) return c[0]; const i = Math.floor(t), n = c.length - 1; return i >= n ? c[n] : c[i] + (c[i + 1] - c[i]) * (t - i); };
const lidos = g => B.dist.filter(d => d.s && (g < 0 || d.g === g));
const quando = (c, ds, q) => { const i = c.findIndex(v => v >= q); if (i < 1) return i ? null : ds[0]; const a = Date.parse(ds[i - 1]), b = Date.parse(ds[i]); return new Date(Math.ceil((a + (b - a) * (q - c[i - 1]) / (c[i] - c[i - 1])) / 864e5) * 864e5).toISOString().slice(0, 10); };   // dia em que a curva passa de q%
function conta(ds) {
  const A = ds.reduce((s, d) => s + d.a, 0) || 1, c = B.sem.map((_, k) => ds.reduce((s, d) => s + d.c[k] * d.a, 0) / A);
  const ha = Array.from({ length: N() }, (_, k) => ds.reduce((s, d) => s + d.a * (d.c[k + 1] - d.c[k]) / 100, 0)), t = Array.from({ length: N() }, (_, k) => ds.reduce((s, d) => s + d.a * d.sc * .06 * (d.c[k + 1] - d.c[k]) / 100, 0));
  if (ds.every(d => d.h)) ha[B.H] = ds.reduce((s, d) => s + d.h[1] - d.h[0], 0);
  const um = ds.length === 1 ? ds[0] : null;
  return { a: A, c, ha, t, ini: um?.ini ?? quando(c, B.sem, 5), met: um?.m ?? quando(c, B.sem, 50), pico: ha.indexOf(Math.max(...ha)) };
}
const faixa = k => { const a = B.sem[k], b = B.sem[Math.min(N(), k + 1)]; return (a.slice(5, 7) === b.slice(5, 7) ? +a.slice(8) : dm(a)) + " a " + dm(b); };

const sorte = (a, b) => { let h = Math.imul(a + 1, 0x9E3779B1) ^ Math.imul(b + 1, 0x85EBCA6B); h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); return (h ^ h >>> 13) >>> 0; };   // ordem fixa e espalhada dos grãos
// ---- mapa ----
class Mapa {
  constructor(el, o) {
    this.el = el; this.o = o; this.v = null; this.chave = ""; this.ms = []; this.quadros = 0;
    el.innerHTML = '<canvas aria-hidden="true"></canvas><canvas role="img"></canvas>'; [this.fundo, this.cv] = $$("canvas", el); this.pc = document.createElement("canvas");
    this.ro = new ResizeObserver(() => { cancelAnimationFrame(this.rq); this.rq = requestAnimationFrame(() => { if (el.clientWidth && (el.clientWidth !== this.w || el.clientHeight !== this.h)) { this.alvo && this.enquadra(this.alvo); } }); }); this.ro.observe(el);
    this.gestos();
  }
  fim() { this.ro.disconnect(); for (const c of [this.fundo, this.cv, this.pc]) c.width = c.height = 0; }                               // devolve a memória dos canvas ao trocar de tela
  enquadra(f) {                                                                                                                          // f: lista de municípios que devem caber
    this.alvo = f; const w = this.w = this.el.clientWidth, h = this.h = this.el.clientHeight; this.larg = this.o.larg?.() ?? w; const m = this.o.margem?.() ?? [14, 14, 14, 14]; if (!w || !h) return;
    let b = [1e9, 1e9, -1e9, -1e9]; for (const x of f) if (x.b) { b[0] = Math.min(b[0], x.b[0]); b[1] = Math.min(b[1], x.b[1]); b[2] = Math.max(b[2], x.b[2]); b[3] = Math.max(b[3], x.b[3]); }
    const s = Math.min((w - m[1] - m[3]) / (b[2] - b[0]), (h - m[0] - m[2]) / (b[3] - b[1]));
    this.v = { s, x: m[3] + (w - m[1] - m[3] - (b[2] - b[0]) * s) / 2 - b[0] * s, y: m[0] + (h - m[0] - m[2] - (b[3] - b[1]) * s) / 2 - b[1] * s }; this.monta();
  }
  traca(g, r) { const { s, x, y } = this.v; for (const an of r) { let p0 = true; for (const a of an) { const p = B.arcos[a < 0 ? ~a : a], n = p.length / 2; for (let i = p0 ? 0 : 1; i < n; i++) { const k = (a < 0 ? n - 1 - i : i) * 2; g[p0 ? "moveTo" : "lineTo"](p[k] * s + x, p[k + 1] * s + y); p0 = false; } } g.closePath(); } }
  linha(g, ks) { const { s, x, y } = this.v; for (const k of ks) { const p = B.arcos[k]; g.moveTo(p[0] * s + x, p[1] * s + y); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] * s + x, p[i + 1] * s + y); } }
  monta() {                                                                                                                              // fundo, sorteio dos grãos e área de toque: só quando o enquadramento muda
    const { w, h } = this, C = this.o.cor, dpr = this.dpr = this.o.dpr ?? Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (w * h)));               // teto de 3,2 milhões de pontos por canvas
    for (const c of [this.fundo, this.cv]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const z = this.z = w * h < 4e5 ? 2 : 1; this.pc.width = Math.round(w * z); this.pc.height = Math.round(h * z); // no celular a leitura é feita no dobro, para não perder município pequeno
    const g = this.fundo.getContext("2d"), q = this.pc.getContext("2d", { willReadFrequently: true }), { s, x, y } = this.v, E = this.o.estado();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = C.terra; g.strokeStyle = C.uf; g.lineWidth = 1; for (const an of B.vaos) { g.beginPath(); this.traca(g, [an]); g.fill(); } for (const u of B.ufs) { for (const an of u) { g.beginPath(); this.traca(g, [an]); g.fill(); } g.beginPath(); this.traca(g, u); g.stroke(); }
    const dentro = B.mun.filter(m => m.b && m.b[2] * s + x > 0 && m.b[0] * s + x < w && m.b[3] * s + y > 0 && m.b[1] * s + y < h);
    q.setTransform(z, 0, 0, z, 0, 0); q.clearRect(0, 0, w, h); for (const m of dentro) { const c = m.i + 1; q.beginPath(); this.traca(q, m.r); q.fillStyle = `rgb(${c & 255},${c >> 8},${(c * 37 + 11) & 255})`; q.fill("evenodd"); }
    const px = this.px = q.getImageData(0, 0, this.pc.width, this.pc.height).data, W = this.pc.width, H = this.pc.height;
    this.quem = (X, Y) => { X = X * z | 0; Y = Y * z | 0; if (X < 0 || Y < 0 || X >= W || Y >= H) return null; const k = (Y * W + X) * 4, c = px[k] + (px[k + 1] << 8); return px[k + 3] === 255 && c && px[k + 2] === ((c * 37 + 11) & 255) ? B.mun[c - 1] : null; };
    // perto, os limites dos municípios; sempre, os dos distritos
    const meu = m => m.a > 0 && E.dentro(m) && (E.clima || E.perto || B.dist[m.d].s);
    if (E.perto) { g.beginPath(); for (const m of dentro) if (meu(m)) this.traca(g, m.r); g.strokeStyle = C.mun; g.lineWidth = .7; g.stroke(); }
    g.beginPath(); this.linha(g, B.lado.filter(([, l]) => { const [a, b] = l.map(m => meu(m) ? (E.perto ? m.d : E.clima ? B.dist[m.d].gc : B.dist[m.d].g) : -1); return l.length < 2 ? a >= 0 : a !== b; }).map(x => x[0])); g.strokeStyle = C.dist; g.lineWidth = E.perto ? 1.4 : .7; g.stroke();
    // grãos numa malha de colmeia, com o mesmo espaço em qualquer aproximação
    const lg = this.larg > 700, p = (lg ? 6.6 : 5.4) * (E.perto ? 1 : lg ? .86 : .78), por = new Map(); this.n = 0;
    for (let l = 0, Y = p / 2; Y < h; Y += p * .866, l++) for (let X = l & 1 ? p : p / 2; X < w; X += p) { const m = this.quem(X, Y); if (m && m.a > 0 && E.dentro(m)) { (por.get(m) ?? por.set(m, []).get(m)).push(X, Y); this.n++; } }
    this.graos = [...por].map(([m, v]) => { const n = v.length / 2, o = Array.from({ length: n }, (_, i) => i).sort((a, b) => sorte(a, m.i) - sorte(b, m.i)), xy = new Float32Array(n * 2); o.forEach((k, i) => { xy[i * 2] = v[k * 2]; xy[i * 2 + 1] = v[k * 2 + 1]; });
      return { m, n, xy, r: p * .47 * (.5 + .5 * Math.sqrt(Math.min(1, m.dens / .45))) }; });
    this.nomes(g, dentro, E); this.chave = ""; this.pinta();
  }
  nomes(g, dentro, E) {
    const C = this.o.cor, { s, x, y } = this.v, ocupado = [], meio = ms => { let A = 0, X = 0, Y = 0; for (const m of ms) if (m.b) { const a = m.a + 1; A += a; X += a * (m.b[0] + m.b[2]) / 2; Y += a * (m.b[1] + m.b[3]) / 2; } X /= A; Y /= A; if (ms.length > 1) { const c = m => [(m.b[0] + m.b[2]) / 2, (m.b[1] + m.b[3]) / 2], q = m => (c(m)[0] - X) ** 2 + (c(m)[1] - Y) ** 2, v = ms.filter(m => m.b && m.a > 0); if (v.length) [X, Y] = c(v.reduce((a, b) => q(b) < q(a) ? b : a)); } return [X * s + x, Y * s + y]; };   // o nome cai em cima de um município do distrito
    const L = E.dis != null ? B.dist[E.dis].mun.filter(m => m.a > 0 && m.b).sort((a, b) => b.a - a.a).map(m => [m.n, [m]]) : B.dist.filter(d => d.mun.some(E.dentro) && (E.reg >= 0 || E.clima || d.s)).sort((a, b) => b.a - a.a).map(d => [d.n, d.mun]);
    this.rot = []; g.font = `600 ${this.larg > 700 ? 13 : 12}px ${C.fonte}`; const max = E.reg < 0 && E.dis == null ? (this.larg > 700 ? 30 : this.w > 700 ? 18 : 12) : 40, alto = E.clima || E.temp ? 34 : 17;
    for (const [n, ms] of L) { if (this.rot.length >= max) break; const [X, Y] = meio(ms), w = g.measureText(n).width / 2 + 4; if (X - w < 2 || X + w > this.w - 2 || Y < 10 || Y > this.h - 8 || ocupado.some(o => Math.abs(o[0] - X) < o[2] + w && Math.abs(o[1] - Y) < alto)) continue; ocupado.push([X, Y, w]); this.rot.push([n, X, Y, ms]); }
  }
  pinta(forca) {                                                                                                                         // um quadro
    if (!this.v || !this.graos) return; const E = this.o.estado(), C = this.o.cor, fila = {}, t = E.t; let k = E.clima ? "c" + E.dia : "h"; k += (E.mun ?? "") + "|" + (E.dis ?? "") + "|" + E.reg;
    const poe = (c, g, a, b) => { if (b > a) (fila[c] ?? (fila[c] = [])).push(g, a, b); };
    for (const g of this.graos) {
      const m = g.m, d = B.dist[m.d];
      if (E.clima) { poe(m.cl ? E.corChuva(E.dia < 0 ? m.cl.reduce((s, z) => s + z[0], 0) : m.cl[E.dia][0], E.dia < 0) : C.sem, g, 0, g.n); continue; }
      const c = d.s ? m.c : d.c; if (!c) { poe(C.sem, g, 0, g.n); continue; }
      const q = z => Math.round(g.n * em(c, z) / 100), a = q(t), b = Math.max(a, q(t + 1)), e = Math.max(b, q(t + 5)); k += "," + a + "." + b + "." + e;
      const L = d.s ? "" : "2"; poe(C["col" + L], g, 0, a); poe(C["sai" + L], g, a, b); poe(C["perto" + L], g, b, e); poe(C["pe" + L], g, e, g.n);
    }
    if (k === this.chave && !forca) return; this.chave = k;                                                                              // nada mudou desde o último quadro: não desenha
    const T0 = performance.now(), g = this.cv.getContext("2d"), P = 6.2832; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.w, this.h);
    for (const c in fila) { g.beginPath(); const f = fila[c]; for (let i = 0; i < f.length; i += 3) { const { xy, r, m } = f[i], R = E.clima || B.dist[m.d].s ? r : r * .62; for (let j = f[i + 1]; j < f[i + 2]; j++) { const X = xy[j * 2], Y = xy[j * 2 + 1]; g.moveTo(X + R, Y); g.arc(X, Y, R, 0, P); } } g.fillStyle = c; g.fill(); }
    if (E.mun != null && B.mun[E.mun].r) { g.beginPath(); this.traca(g, B.mun[E.mun].r); g.strokeStyle = C.sel; g.lineWidth = 2.4; g.lineJoin = "round"; g.stroke(); }
    g.font = `600 ${this.larg > 700 ? 13 : 12}px ${C.fonte}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 3.5; g.strokeStyle = C.halo; g.fillStyle = C.texto; for (const [n, X, Y, ms] of this.rot) {
      g.strokeText(n, X, Y); g.fillText(n, X, Y); if (!E.clima && !E.temp) continue;
      const cl = E.dis != null ? ms[0].cl : B.dist[ms[0].d].cl, j = E.dia < 0 ? E.hj : E.dia; if (!cl) continue; const med = q => Math.round(cl[j][q]), a = med(1) + "°", b = med(2) + "°", la = g.measureText(a).width;   // máxima e mínima junto do nome
      g.strokeText(a, X - la / 2 - 2, Y + 15); g.strokeText(b, X + la / 2 + 2, Y + 15); g.fillStyle = C.max; g.fillText(a, X - la / 2 - 2, Y + 15); g.fillStyle = C.min; g.fillText(b, X + la / 2 + 2, Y + 15); g.fillStyle = C.texto; }
    this.quadros++; this.ms.push(performance.now() - T0); if (this.ms.length > 400) this.ms.shift(); this.cv.setAttribute("aria-label", E.rotulo ?? "Mapa da colheita");
  }
  zoom(f, X = this.w / 2, Y = this.h / 2) { const v = this.v, s = Math.max(6, Math.min(260, v.s * f)), k = s / v.s; this.v = { s, x: X - (X - v.x) * k, y: Y - (Y - v.y) * k }; this.monta(); }
  gestos() {                                                                                                                             // toque escolhe; arrastar e pinça só onde o mapa ocupa a tela
    const el = this.el, P = new Map(); let ini = null, tr = null;
    const pos = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const larga = () => { if (tr) { const v = this.v; this.v = { s: v.s * tr.k, x: tr.x + v.x * tr.k, y: tr.y + v.y * tr.k }; tr = null; for (const c of [this.fundo, this.cv]) c.style.transform = ""; this.monta(); } };
    el.style.touchAction = this.o.livre ? "none" : "pan-y";
    el.addEventListener("pointerdown", e => { P.set(e.pointerId, pos(e)); const v = [...P.values()]; if (P.size === 2) larga(); ini = { v: v.map(p => [...p]), m: false }; if (this.o.livre) try { el.setPointerCapture(e.pointerId); } catch { } });
    el.addEventListener("pointermove", e => {
      if (!P.has(e.pointerId)) return; P.set(e.pointerId, pos(e)); const a = ini.v, b = [...P.values()]; if (Math.hypot(b[0][0] - a[0][0], b[0][1] - a[0][1]) > 8 || P.size > 1) ini.m = true; if (!this.o.livre || !ini.m) return;
      if (P.size > 1 && a.length > 1) { const k = Math.hypot(b[0][0] - b[1][0], b[0][1] - b[1][1]) / Math.max(20, Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1])), cx = (a[0][0] + a[1][0]) / 2, cy = (a[0][1] + a[1][1]) / 2; tr = { k, x: (b[0][0] + b[1][0]) / 2 - cx * k, y: (b[0][1] + b[1][1]) / 2 - cy * k }; } else tr = { k: 1, x: b[0][0] - a[0][0], y: b[0][1] - a[0][1] };
      for (const c of [this.fundo, this.cv]) { c.style.transformOrigin = "0 0"; c.style.transform = `translate(${tr.x}px,${tr.y}px) scale(${tr.k})`; }
    });
    const solta = e => { if (!P.has(e.pointerId)) return; const m = ini.m, p = pos(e); P.delete(e.pointerId); if (m) larga(); else if (e.type === "pointerup") { const q = this.quem?.(...p); this.o.toca?.(q); } if (P.size) ini = { v: [...P.values()].map(p => [...p]), m: true }; };
    el.addEventListener("pointerup", solta); el.addEventListener("pointercancel", solta);
    if (this.o.livre) el.addEventListener("wheel", e => { e.preventDefault(); clearTimeout(this.rw); this.fz = (this.fz ?? 1) * Math.exp(-e.deltaY * .0016); const p = pos(e); this.rw = setTimeout(() => { this.zoom(this.fz, ...p); this.fz = 1; }, 40); }, { passive: false });
  }
}
