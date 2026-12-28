// PNG e PDF de clima e colheita, por Brasil, regional ou distrito. O PNG é desenhado em canvas; o PDF sai pela impressão do navegador, em folhas A4 (impressao.css).
"use strict";
{
const X = () => window.Boletim, RAIZ = document.documentElement;
const SAT = () => !!B.sat, media = (ds, f) => { const v = ds.filter(d => d.cl), A = v.reduce((s, d) => s + d.a, 0) || 1; return v.length ? v.reduce((s, d) => s + f(d) * d.a, 0) / A : null; };
const dias7 = ds => B.dias.map((_, i) => { const n = {}; ds.forEach(d => d.cl && (n[d.cl[i][4]] = (n[d.cl[i][4]] ?? 0) + d.a)); return [0, 1, 2].map(j => media(ds, d => d.cl[i][j])).concat(+(Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0)); });
const mm = v => v == null ? "–" : nf(v, v >= .05 && v < 9.95 ? 1 : 0), graus = v => v == null ? "–" : nf(v) + "°";
const hojeTxt = () => B.temHoje ? "hoje" : X().diaN(B.hj), hojeLongo = () => { const [a, m, d] = hojeISO().split("-").map(Number); return `${d} ${MES[m - 1]} ${a}`; };

// ---- recortes ----
// O PNG leva só estes distritos: CERO sem Sinop, Primavera e Rondonópolis, CERL-GO sem Formosa e o RSSO inteiro. O PDF segue com todos.
const SEM_PNG = new Set(["sinop_soja", "primavera_soja_ics", "rondonopolis_soja_ics", "formosa_soja_ics"]), GO = new Set(["goiania_soja_ics", "goiatuba_soja_ics", "rio_verde_soja_ics", "jatai_soja", "catalao_soja_ics"]);
const noPNG = d => !SEM_PNG.has(d.id) && (d.gc === 0 || d.gc === 4 || GO.has(d.id)), temPNG = k => k === "br" || (k[0] === "d" ? noPNG(B.dist[+k.slice(1)]) : GR.some(g => g.n === regs().find(x => x[0] === k)[1]));
const CORTE = { br: "CERO sem Sinop, Primavera e Rondonópolis; CERL-GO sem Formosa.", CERO: "CERO sem Sinop, Primavera e Rondonópolis.", "CERL-GO": "CERL-GO sem Formosa." };
// No Brasil cada distrito entra num grupo só: as três regionais do satélite e, à parte, o que ainda é só calendário.
const grupos = () => SAT() ? [["CERO", d => d.s && d.g === 0], ["CERL-GO", d => d.s && d.g === 1], ["RSSO", d => d.s && d.g === 2], ["CERL, fora de Goiás", d => !d.s && d.gc === 1], ["Centro, sem Catalão", d => !d.s && d.gc === 2], ["PR e SC", d => !d.s && d.gc === 3]].map(([n, f]) => ({ n, ds: B.dist.filter(f) })).filter(g => g.ds.length) : GC.map((g, i) => ({ n: g[1], ds: B.dist.filter(d => d.gc === i) }));
const regs = () => [...(SAT() ? GR.map((g, i) => ["s" + i, g.n, B.dist.filter(d => d.s && d.g === i)]) : []), ...GC.map((g, i) => ["c" + i, g[1], B.dist.filter(d => d.gc === i)]).filter(r => !SAT() || !GR.some(g => g.n === r[1]))];
function recorte(k, img = false) {
  const d = k[0] === "d" ? B.dist[+k.slice(1)] : null, r = d || k === "br" ? null : regs().find(x => x[0] === k), ds = (d ? [d] : r ? r[2] : B.dist.slice()).filter(x => !img || noPNG(x)), sat = ds.filter(x => x.s), ufs = [...new Set(ds.flatMap(x => x.mun.filter(m => m.a > 0).map(m => m.uf)))].sort();
  const col = sat.length ? sat : ds.filter(x => x.c), prova = sat.filter(x => !x.p), nm = d ? d.mun.filter(m => m.a > 0).length : 0;
  return { k, d, ds, corte: img && !d ? CORTE[r ? r[1] : k] ?? "" : "", nome: d ? d.n : r ? r[1] : "Brasil", sub: (d ? `${d.uf}, ${nm} ${nm === 1 ? "município" : "municípios"}` : r ? `${ds.length} distritos, ${ufs.join(", ")}` : `${ds.length} distritos${img ? " de CERO, CERL-GO e RSSO" : ""}`) + `, ${ha(ds.reduce((s, x) => s + x.a, 0))} de soja`, sat, cal: !sat.length, col, K: col.length ? conta(col) : null, prova, v: dias7(ds), ch7: media(ds, x => x.ch7) };
}
const atual = () => { const { S } = X(); if (S.dis != null) return "d" + S.dis; if (S.reg < 0) return "br"; if (S.cam === "resumo") { const s = Resumo.para("colheita", S.reg); return SAT() && s >= 0 ? "s" + s : "c" + Resumo.para("clima", S.reg); } if (S.cam === "colheita") return "s" + S.reg; const n = GC[S.reg][1], i = SAT() ? GR.findIndex(g => g.n === n) : -1; return i >= 0 ? "s" + i : "c" + S.reg; };
const origem = r => r.cal ? "pelo calendário oficial, sem satélite" : `por satélite, até ${dm(B.img)}${r.sat.length < r.ds.length ? `, em ${r.sat.length} de ${r.ds.length} distritos` : ""}`;
const junta = v => v.length > 1 ? v.slice(0, -1).join(", ") + " e " + v.at(-1) : v[0];
const avisoProva = r => !r.prova.length ? "" : r.d ? "Leitura em prova: neste distrito o satélite ainda não venceu o calendário da Emater." : `Leitura em prova em ${junta(r.prova.map(d => d.n))}: o satélite ainda não venceu o calendário da Emater.`;
const FONTES = r => `Clima: NASA GEOS FP, previsão experimental. Colheita: ${r.cal ? "calendário oficial das últimas safras" : "estimativa própria por Sentinel-2, não substitui o dado oficial"}.${!r.cal && r.sat.length < r.ds.length ? " No mapa, os pontos menores e apagados seguem o calendário oficial." : ""}`;

// ---- mapa fora da tela ----
function mapaImg(r, clima, cor, w, h, dpr, mg = [14, 14, 14, 14], temp = false) {
  const el = document.createElement("div"); el.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px`; document.body.append(el);
  const ids = new Set(r.ds.map(d => d.i)), m = new Mapa(el, { cor, dpr, margem: () => mg, estado: () => ({ clima, temp, reg: r.k === "br" ? -1 : 0, dis: r.d?.i ?? null, mun: null, t: B.H, dia: -1, hj: B.hj, perto: r.k !== "br", corChuva: (v, s) => X().cChuva(v, s, cor), dentro: x => ids.has(x.d) }) });
  const f = r.ds.flatMap(d => d.mun).filter(x => x.b && x.a > (r.d ? 0 : r.k === "br" ? 3000 : 1500)); m.enquadra(f.length ? f : r.ds.flatMap(d => d.mun).filter(x => x.b));
  const cv = document.createElement("canvas"); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const g = cv.getContext("2d"); g.fillStyle = cor.mar; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(m.fundo, 0, 0); g.drawImage(m.cv, 0, 0); cv.falta = !clima && m.graos.some(x => B.dist[x.m.d].s && !x.m.c); m.fim(); el.remove(); return cv;
}

// ---- PNG: 400 pontos de largura, a mesma medida da tela do celular, em 1080 px ----
const LG = 400, Z = 2.7, FT = '"Barlow",system-ui,sans-serif';
const fontes = () => Promise.all([400, 500, 600, 700].map(p => document.fonts.load(`${p} 16px Barlow`))).catch(() => 0);
const imgs = {}, icone = t => imgs[t] ??= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "data:image/svg+xml," + encodeURIComponent((X().TEMPO[t] ?? X().TEMPO.nuvem).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/width="26" height="26"/, 'width="104" height="104"').replace("currentColor", "#93a5ad")); });
async function png(k) {
  const r = recorte(k, true), css = getComputedStyle(RAIZ), c = Object.fromEntries("bg ink mut sup li ac foi barra chu max min mar reg lk".split(" ").map(n => [n, css.getPropertyValue("--" + n).trim()])), C = { ...X().cores(), mar: c.mar };
  const ic = {}; await Promise.all([fontes(), ...B.tempos.map(async t => ic[t] = await icone(t))]);
  const linhas = r.d ? [] : k === "br" ? grupos().map(g => ({ n: g.n, ds: g.ds.filter(noPNG) })).filter(g => g.ds.length).map(g => linha(g.n, g.ds)) : r.ds.slice().sort((a, b) => a.s !== b.s ? b.s - a.s : ordem(a, b)).map(d => linha(d.n, [d]));
  const hM = k === "br" ? 330 : r.d ? 250 : 280, temp = r.v[0][1] != null, so = r.cal, m = mapaImg(r, so, C, LG, hM, Z, [16, 14, 18, 14], temp), falta = m.falta, hL = falta ? 39 : 22, topoLst = 84 + hM + hL + (temp ? 176 : 0) + (r.K ? 172 : 0), cv = document.createElement("canvas"), g = cv.getContext("2d");
  const quebra = (s, w) => { const o = [""]; for (const p of s.split(" ")) { const t = o.at(-1) + (o.at(-1) ? " " : "") + p; if (g.measureText(t).width > w && o.at(-1)) o.push(p); else o[o.length - 1] = t; } return o; };
  g.font = `400 12px ${FT}`; const pv = avisoProva(r), pvL = pv ? quebra(pv, LG - 32) : [], ft = quebra((r.corte && "Neste PNG: " + r.corte + " ") + FONTES(r), LG - 32);
  const H = topoLst + (linhas.length ? 52 + 25 * linhas.length : 0) + (pvL.length ? 14 + 16 * pvL.length : 0) + 16 * ft.length + 70;
  cv.width = LG * Z; cv.height = Math.round(H * Z); g.scale(Z, Z); g.fillStyle = c.bg; g.fillRect(0, 0, LG, H); g.textBaseline = "alphabetic";
  const tx = (s, x, y, f, cor, al = "left") => { g.font = `${f}px ${FT}`; g.fillStyle = cor; g.textAlign = al; g.fillText(s, x, y); return g.measureText(s).width; }, risco = y => { g.fillStyle = c.li; g.fillRect(16, y, LG - 32, 1); };
  tx("Boletim agro", 16, 24, "600 14", c.lk); tx(hojeLongo(), LG - 16, 24, "500 14", c.mut, "right"); tx(r.nome, 15, 55, "700 30", c.ink); tx(r.sub, 16, 74, "400 14", c.mut);
  // mapa: cor da colheita quando há satélite; sem satélite, a chuva
  g.drawImage(m, 0, 84, LG, hM); m.width = m.height = 0;
  let x = 16, y = 84 + hM + 17; const L = so ? X().FX7.map((v, i) => [C.chuva[i], "até " + v]).concat([[C.chuva[4], "mais, em mm"]]) : [[C.pe, "em pé"], [C.perto, "em 4 semanas"], [C.sai, "sai na semana"], [C.col, "colhido"]];
  for (const [cor, n] of L) { g.fillStyle = cor; g.beginPath(); g.arc(x + 5, y - 4, 5, 0, 7); g.fill(); x += 15 + tx(n, x + 14, y, "500 12.5", c.ink) + 11; }
  if (falta) { g.fillStyle = C.sem; g.beginPath(); g.arc(21, y + 13, 5, 0, 7); g.fill(); tx("sem leitura de satélite no município", 30, y + 17, "500 12.5", c.ink); }   // só quando há ponto cinza no mapa
  y = 84 + hM + hL;
  if (temp) {
    risco(y + 8); tx("Clima em 7 dias", 16, y + 31, "700 17", c.ink); let e = LG - 16; e -= tx(`${mm(r.ch7)} mm`, e, y + 31, "700 17", c.chu, "right") + 6; tx("chuva", e, y + 31, "400 13", c.mut, "right");
    const cw = (LG - 24) / 7, topo = Math.max(8, ...r.v.map(z => z[0])); r.v.forEach((z, i) => { const cx = 12 + cw * (i + .5), h = Math.max(2, 26 * z[0] / topo), im = ic[B.tempos[z[3]]]; tx(X().diaN(i), cx, y + 55, "500 13.5", i === B.hj && B.temHoje ? c.ink : c.mut, "center"); if (im) g.drawImage(im, cx - 13, y + 59, 26, 26); tx(graus(z[1]), cx, y + 102, "700 17", c.max, "center"); tx(graus(z[2]), cx, y + 120, "500 15.5", c.min, "center"); g.fillStyle = X().cChuva(z[0], false, C); g.fillRect(cx - cw * .32, y + 152 - h, cw * .64, h); tx(mm(z[0]) + " mm", cx, y + 167, "600 12.5", c.chu, "center"); });
    y += 176;
  }
  if (r.K) {
    risco(y + 8); const w = tx("Colheita", 16, y + 31, "700 17", c.ink); tx(origem(r), 16 + w + 7, y + 31, "400 13", c.mut);
    const K = r.K, F = [...(r.cal ? [] : [["colhido", pct(K.c[B.H])], ["sai em 7 dias", ha(K.ha[B.H])]]), ["começa (5%)", dm(K.ini)], ["metade", dm(K.met)]], fw = (LG - 32) / F.length;
    F.forEach(([a, b], i) => { tx(b, 16 + fw * i, y + 59, "700 19", c.ink); tx(a, 16 + fw * i, y + 75, "400 13", c.mut); });
    const n = N(), bw = (LG - 32) / n, M = Math.max(...K.ha) || 1; K.ha.forEach((v, i) => { const h = Math.max(2, 56 * v / M); g.fillStyle = i === B.H && !r.cal ? c.ac : i < B.H ? c.foi : c.barra; g.fillRect(16 + bw * i, y + 144 - h, bw - 1.5, h); });
    let u = 0; B.sem.slice(0, -1).forEach((s, i) => { const q = +s.slice(5, 7); if (q !== u && (i || +s.slice(8) < 16)) tx(MES[q - 1], 16 + bw * i, y + 159, "400 12.5", c.mut); u = q; });
    y += 172;
  }
  if (linhas.length) {
    risco(y + 8); y += 28; tx(k === "br" ? "Regional" : "Distrito", 16, y, "400 12.5", c.mut); if (temp) { tx("Máx. e mín. " + hojeTxt(), 236, y, "400 12.5", c.mut, "right"); tx("Chuva", 292, y, "400 12.5", c.mut, "right"); } tx("Metade colhida", LG - 16, y, "400 12.5", c.mut, "right"); y += 4;
    linhas.forEach((l, i) => { const Y = y + 25 * (i + 1) - 7; if (i) risco(Y - 18); const w = tx(l.n, 16, Y, "600 14.5", c.ink); if (l.pr) tx("em prova", 21 + w, Y, "400 11.5", c.mut); if (l.t) { const b = tx(graus(l.t[2]), 236, Y, "600 14.5", c.min, "right"); tx(graus(l.t[1]), 231 - b, Y, "600 14.5", c.max, "right"); tx(mm(l.ch) + " mm", 292, Y, "500 14", c.ink, "right"); } const q = tx(dm(l.met), LG - 16, Y, "600 14.5", l.cal ? c.mut : c.ink, "right"); if (l.cal) tx("cal.", LG - 20 - q, Y, "400 11.5", c.mut, "right"); });
    y += 25 * linhas.length + 20;
  } else y += 6;
  y += 10; for (const s of pvL) { tx(s, 16, y, "500 12", c.ac); y += 16; } if (pvL.length) y += 4;
  const cal = linhas.some(l => l.cal); if (cal) { ft[ft.length - 1] += " cal.: data pelo calendário oficial."; } g.font = `400 12px ${FT}`; for (const s of cal ? quebra(ft.join(" "), LG - 32) : ft) { tx(s, 16, y, "400 12", c.mut); y += 16; }
  tx("boletim-agro.vercel.app", 16, y + 3, "600 12.5", c.lk);
  const fim = document.createElement("canvas"); fim.width = cv.width; fim.height = Math.round((y + 19) * Z); fim.getContext("2d").drawImage(cv, 0, 0); cv.width = cv.height = 0;   // corta a sobra de baixo
  const blob = await new Promise(ok => fim.toBlob(ok, "image/png")), o = { blob, w: fim.width, h: fim.height, alt: `${r.nome}: clima de 7 dias e colheita` }; fim.width = fim.height = 0; return o;
}
const ordem = (a, b) => (a.m ?? conta1(a).met ?? "9") < (b.m ?? conta1(b).met ?? "9") ? -1 : 1, conta1 = d => d.c ? conta([d]) : {};
function linha(n, ds) { const sat = ds.filter(d => d.s), col = sat.length ? sat : ds.filter(d => d.c), K = col.length ? conta(col) : null, v = dias7(ds); return { n, ds, cal: !sat.length, pr: ds.length === 1 && ds[0].s && !ds[0].p, t: v[B.hj][1] == null ? null : v[B.hj], ch: media(ds, d => d.ch7), v, K, ini: K?.ini, met: K?.met, a: ds.reduce((s, d) => s + d.a, 0) }; }

// ---- PDF ----
const FORA = () => { try { return JSON.parse(localStorage.getItem("pdf_fora")) ?? {}; } catch { return {}; } };
const tab = (cls, cab, corpo) => `<table class="${cls}${corpo.split("<tr").length < 17 ? " junto" : ""}"><thead><tr>${cab.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${corpo}</tbody></table>`, tr = (v, cls = "") => `<tr class="${cls}">${v.map(c => `<td>${c}</td>`).join("")}</tr>`;
const T2 = z => z ? `<b class="x">${graus(z[1])}</b> <b class="n">${graus(z[2])}</b>` : "–";
async function folhaPDF(k) {
  const r = recorte(k), C = { ...X().CORES.light, mar: "#ffffff", terra: "#eef3ec", uf: "#ffffff" }, fora = new Set(r.d ? FORA()[r.d.id] : []); await fontes();
  const foto = (clima, alt) => { const cv = mapaImg(r, clima, C, 350, k === "br" ? 335 : 280, 3, [12, 12, 12, 12]), u = cv.toDataURL("image/png"); cv.width = cv.height = 0; return `<img src="${u}" alt="${alt}">`; };
  const K = r.K, temp = r.v[0][1] != null, n = N(), M = K ? Math.max(...K.ha) || 1 : 1; let u = 0;
  const kp = (a, b, c = "") => `<div><span>${a}</span><b>${b}</b>${c ? `<i>${c}</i>` : ""}</div>`, h = B.hj;
  const barras = K && `<svg class="sem" viewBox="0 0 720 96" role="img" aria-label="Área que sai por semana">${K.ha.map((v, i) => { const b = Math.max(1.5, 72 * v / M); return `<rect x="${(720 / n * i).toFixed(1)}" y="${(76 - b).toFixed(1)}" width="${(720 / n - 3).toFixed(1)}" height="${b.toFixed(1)}" fill="${r.cal ? "#a9b8ab" : i === B.H ? C.sai : i < B.H ? C.col : "#7fae8d"}"/>`; }).join("")}${B.sem.slice(0, -1).map((s, i) => { const q = +s.slice(5, 7), y = q !== u; u = q; return y && (i || +s.slice(8) < 16) ? `<text x="${720 / n * i}" y="92">${MES[q - 1]}</text>` : ""; }).join("")}</svg>`;
  const lin = l => tr([esc(l.n) + (l.pr ? " <i>em prova</i>" : ""), ha(l.a), T2(l.t), mm(l.ch) + " mm", ...(l.cal ? ["–", "–"] : [pct(l.K.c[B.H]), ha(l.K.ha[B.H])]), dm(l.ini) + (l.cal && l.K ? " <i>cal.</i>" : ""), dm(l.met) + (l.cal && l.K ? " <i>cal.</i>" : "")]);
  const cab = p => [p, "Soja", "Máx. e mín. " + hojeTxt(), "Chuva, 7 dias", ...(r.d && r.cal ? [] : ["Colhido", "Sai em 7 dias", "Começa", "Metade"])], diaDia = (p, l) => temp ? `<h2>Clima dia a dia</h2>` + tab("dd", [p, ...B.dias.map((x, i) => `${X().diaN(i)}<br>${dm(x)}`)], l.map(([nm, v]) => tr([esc(nm), ...v.map(z => z ? `${T2(z)}<br>${mm(z[0])} mm` : "–")])).join("")) : "";
  let t = "";
  if (r.d) {
    const ms = r.d.mun.filter(m => m.a > 0 && !fora.has(m.id)).sort((a, b) => (a.met ?? "9") < (b.met ?? "9") ? -1 : a.met === b.met ? b.a - a.a : 1);
    t = `<h2>Por município</h2>` + tab("tm", cab("Município"), ms.map(m => tr([`${esc(m.n)}, ${m.uf}`, ha(m.a), T2(m.cl?.[h]), m.cl ? mm(m.cl.reduce((s, z) => s + z[0], 0)) + " mm" : "–", ...(r.cal ? [] : [...(m.c && m.ha ? [pct(m.c[B.H]), ha(m.ha[1] - m.ha[0])] : ["sem leitura", "–"]), dm(m.ini), dm(m.met)])])).join("")) + diaDia("Município", ms.map(m => [m.n, m.cl ?? B.dias.map(() => null)]));
  } else if (k === "br") { const G = grupos().map(g => ({ g, l: linha(g.n, g.ds) })); t = `<h2>Por regional</h2>` + tab("tm", cab("Regional"), G.map(x => lin(x.l)).join("")) + diaDia("Regional", G.map(x => [x.g.n, x.l.v])) + G.map(x => `<h2>${esc(x.g.n)}, por distrito</h2>` + tab("tm", cab("Distrito"), x.g.ds.slice().sort(ordem).map(d => lin(linha(d.n, [d]))).join(""))).join(""); }
  else { const L = r.ds.slice().sort((a, b) => a.s !== b.s ? b.s - a.s : ordem(a, b)).map(d => linha(d.n, [d])); t = `<h2>Por distrito</h2>` + tab("tm", cab("Distrito"), L.map(lin).join("")) + diaDia("Distrito", L.map(l => [l.n, l.v])); }
  const extra = await X().htmlExtra(r.d, r.d ? null : k === "br" ? "nacional" : k[0] === "s" ? ["cero_soja", "cerl_soja", "rs_soja"][+k[1]] : GC[+k[1]][0].toLowerCase() + "_soja").catch(() => "");
  const calL = !r.cal && r.sat.length < r.ds.length, pv = avisoProva(r);
  return `<header><div><p class="mk">Boletim agro, clima e colheita da soja</p><h1>${esc(r.nome)}</h1><p>${esc(r.sub)}</p></div><p class="dt">${hojeLongo()}</p></header>
  <div class="kp">${K ? (r.cal ? "" : kp("Colhido até " + dm(B.img), pct(K.c[B.H]), ha(K.a * K.c[B.H] / 100)) + kp("Sai em 7 dias", ha(K.ha[B.H]), "até " + dm(B.sem[B.H + 1]))) + kp("Começa (5%)", dm(K.ini), r.cal ? "calendário" : "") + kp("Metade colhida", dm(K.met), r.cal ? "calendário" : "") : ""}${temp ? kp("Máx. e mín. " + hojeTxt(), T2(r.v[h]), "média") + kp("Chuva em 7 dias", mm(r.ch7) + " mm", "média") : ""}</div>
  <div class="duo"><figure><figcaption>Colheita, ${K ? origem(r) : "sem dado agora"}</figcaption>${K ? foto(false, "Mapa da colheita") : ""}<p class="lg">${[[r.cal ? C.pe2 : C.pe, "em pé"], [r.cal ? C.perto2 : C.perto, "em 4 semanas"], [r.cal ? C.sai2 : C.sai, "sai na semana"], [r.cal ? C.col2 : C.col, "colhido"]].map(([c, s]) => `<span><i style="background:${c}"></i>${s}</span>`).join("")}</p></figure>
  <figure><figcaption>Clima, chuva de ${dm(B.dias[0])} a ${dm(B.dias.at(-1))}</figcaption>${temp ? foto(true, "Mapa da chuva em 7 dias, com a temperatura") : ""}<p class="lg">${X().FX7.map((v, i) => [C.chuva[i], "até " + v]).concat([[C.chuva[4], "mais, em mm"]]).map(([c, s]) => `<span><i style="background:${c}"></i>${s}</span>`).join("")}</p></figure></div>
  ${temp ? `<div class="d7">${r.v.map((z, i) => `<div><span>${X().diaN(i)}, ${dm(B.dias[i])}</span>${X().TEMPO[B.tempos[z[3]]] ?? X().TEMPO.nuvem}<b class="x">${graus(z[1])}</b><b class="n">${graus(z[2])}</b><em>${mm(z[0])} mm</em></div>`).join("")}</div>` : ""}
  ${K ? `<div class="bl"><h2>Área que sai por semana${r.cal ? ", pelo calendário" : ""}</h2>${barras}</div>` : ""}
  ${pv ? `<p class="av">${esc(pv)}</p>` : ""}${r.cal && K ? '<p class="av">Sem leitura de satélite neste recorte: as datas seguem o calendário oficial das últimas safras.</p>' : calL ? '<p class="av">Onde aparece "cal.", a data vem do calendário oficial, porque ainda não há leitura de satélite.</p>' : ""}
  ${extra}${t}<footer>${FONTES(r)} boletim-agro.vercel.app</footer>`;
}

// ---- janela de exportação ----
const E = $("#exp"); let vez = 0, arq = null, url = "";
const nomeArq = r => "clima-colheita-" + sem1(r.nome).replace(/[^a-z0-9]+/g, "-") + "-" + hojeISO();
function abre2() {
  const k = atual(), op = (v, t) => `<option value="${v}"${v === k ? " selected" : ""}>${esc(t)}</option>`;
  $("#expk").innerHTML = op("br", "Brasil") + `<optgroup label="Regional">${regs().map(([v, n, ds]) => op(v, `${n}, ${ds.length} distritos`)).join("")}</optgroup>` + grupos().map(g => `<optgroup label="${esc(g.n)}">${g.ds.slice().sort((a, b) => a.n.localeCompare(b.n, "pt")).map(d => op("d" + d.i, d.n)).join("")}</optgroup>`).join("");
  E.showModal(); monta();
}
async function monta() {
  const k = $("#expk").value, v = ++vez, d = k[0] === "d" ? B.dist[+k.slice(1)] : null, bs = $$("[data-png-env],[data-png-baixa],[data-pdf-sai]", E); bs.forEach(b => b.disabled = true); $("#expimg").innerHTML = '<p class="pe">Gerando…</p>'; muns(d); $("#expc").textContent = temPNG(k) ? (c => c && `O PNG sai com ${c} Por isso os números diferem dos da tela e do PDF.`)(recorte(k, true).corte) : "";
  try {
    if (!temPNG(k)) { $("#expimg").innerHTML = '<p class="pe">O PNG sai para Brasil, CERO, CERL-GO e RSSO e para os distritos que entram neles. Este recorte sai só em PDF.</p>'; $("[data-png-env]", E).hidden = true; arq = { nome: nomeArq(recorte(k)) }; await folhaPronta(k, v); return; }
    const o = await png(k); if (v !== vez) return; const nm = nomeArq(recorte(k)); URL.revokeObjectURL(url); url = URL.createObjectURL(o.blob); arq = new File([o.blob], nm + ".png", { type: "image/png" }); arq.nome = nm;
    $("#expimg").innerHTML = `<img src="${url}" width="${o.w}" height="${o.h}" alt="${esc(o.alt)}">`; $("[data-png-env]", E).hidden = !navigator.canShare?.({ files: [arq] }); bs[0].disabled = bs[1].disabled = false; await folhaPronta(k, v);
  } catch (e) { console.error(e); if (v === vez) $("#expimg").innerHTML = '<p class="pe">Não consegui gerar agora. Feche e tente de novo.</p>'; }
}
// a folha fica pronta antes do toque: o iPhone só abre a impressão se ela sair direto do toque
async function folhaPronta(k, v) { const b = $("[data-pdf-sai]", E); b.disabled = true; const h = await folhaPDF(k); if (v !== vez) return; const p = $("#print-area"); p.innerHTML = h; await Promise.all($$("img", p).map(i => i.decode().catch(() => 0))); if (v === vez) b.disabled = false; }
function muns(d) { const e = $("#expm"); e.hidden = !d; if (!d) return; const f = new Set(FORA()[d.id]), v = d.mun.filter(m => m.a > 0).sort((a, b) => a.n.localeCompare(b.n, "pt")); $("summary", e).textContent = `Municípios no PDF: ${v.filter(m => !f.has(m.id)).length} de ${v.length}`; $("div", e).innerHTML = `<button data-xm="*">Todos</button>` + v.map(m => `<button data-xm="${m.id}" aria-pressed="${!f.has(m.id)}">${esc(m.n)}</button>`).join(""); }
let relogio = 0;
function troca(id) { const k = $("#expk").value, d = B.dist[+k.slice(1)], o = FORA(), f = new Set(o[d.id]); if (id === "*") f.clear(); else f.has(id) ? f.delete(id) : f.add(id); o[d.id] = [...f]; try { localStorage.setItem("pdf_fora", JSON.stringify(o)); } catch { } muns(d); $("[data-pdf-sai]", E).disabled = true; clearTimeout(relogio); relogio = setTimeout(() => folhaPronta(k, vez), 350); }
function imprime() {
  const t = document.title; let abriu = false; document.title = arq.nome; addEventListener("beforeprint", () => abriu = true, { once: true }); addEventListener("afterprint", () => document.title = t, { once: true });
  window.print(); setTimeout(() => { if (!abriu) $("#expn").textContent = "A impressão não abriu aqui. Abra o boletim no Safari ou no Chrome e tente de novo."; }, 1500);
}
$("#expk").addEventListener("change", monta); E.addEventListener("close", () => { vez++; });
E.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset; if (d.xm) troca(d.xm); else if ("pdfSai" in d) imprime(); else if ("pngEnv" in d) navigator.share({ files: [arq] }).catch(() => 0); else if ("pngBaixa" in d) { const a = document.createElement("a"); a.href = url; a.download = arq.name; document.body.append(a); a.click(); a.remove(); } });
window.Exporta = { abre: abre2, png, folhaPDF, regs, recorte, temPNG };
}
