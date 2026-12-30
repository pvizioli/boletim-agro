// Tela do boletim: o mapa ocupa tudo, as semanas ficam embaixo e a lista sobe num painel. No computador, o painel vira coluna.
"use strict";
{
const CORES = {
  dark: { fonte: '"Barlow",system-ui,sans-serif', terra: "#15392a", uf: "#26523d", mun: "#3a6b53", dist: "#6f9a83", pe: "#3fa867", perto: "#cfd24c", sai: "#ff7a2b", col: "#efe2bd", pe2: "#2c6a48", perto2: "#6d7a37", sai2: "#9a5a30", col2: "#8f8a72", sem: "#61746a", sel: "#ffffff", texto: "#ffffff", halo: "#0d2419dd", max: "#ffc49c", min: "#a9d4ff", chuva: ["#e2c98a", "#9ccfd0", "#54a9d6", "#2f7fd0", "#8b74e8"] },
  light: { fonte: '"Barlow",system-ui,sans-serif', terra: "#e3f0e8", uf: "#b9d2c3", mun: "#b3c4b4", dist: "#6c8574", pe: "#3d9556", perto: "#d2bd18", sai: "#e4521b", col: "#bfa673", pe2: "#a6cdb0", perto2: "#e3da93", sai2: "#efb79c", col2: "#d8ccad", sem: "#a3ae9c", sel: "#0f2417", texto: "#0f2417", halo: "#f4faf6ee", max: "#a83c0c", min: "#0f5296", chuva: ["#d3b45f", "#83c1c3", "#4498c9", "#1f61b0", "#54399f"] },
};
const I = (p, t = 20) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const NUV = (y, c = "#93a5ad") => `<path d="M7 ${y}h10a3.700 3.700 0 0 0 .3-7.400A5.200 5.200 0 0 0 7.200 ${y - 5.7} 2.900 2.900 0 0 0 7 ${y}z" fill="${c}" stroke="${c}"/>`, GOTA = '<path d="M8.500 17.500 7.500 21M12.500 17.500l-1 3.500M16.500 17.500l-1 3.500" stroke="#3f94e0"/>';
const IC = { busca: I('<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/>'), toca: I('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>'), para: I('<path d="M8 5v14M16 5v14" stroke-width="3.4"/>'), envia: I('<path d="M12 15V4M7.500 8 12 3.500 16.500 8M5 13v6h14v-6"/>', 18), mais: I('<path d="M12 5v14M5 12h14"/>'), menos: I('<path d="M5 12h14"/>'), resumo: I('<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z"/>', 17), colheita: I('<path d="M12 21V9M12 13c0-3-2-5-6-5 0 3 2 5 6 5zM12 9c0-3 2-5 6-5 0 3-2 5-6 5zM12 18c0-2.500 2-4 5-4 0 2.500-2 4-5 4z"/>', 17), clima: I('<path d="M7 15h10a3.700 3.700 0 0 0 .3-7.400A5.200 5.200 0 0 0 7.200 9.300 2.900 2.900 0 0 0 7 15zM9 18l-1 3M13 18l-1 3M17 18l-1 3"/>', 17), sol: I('<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400"/>', 15), lua: I('<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>', 15) };
const TEMPO = { sol: I('<circle cx="12" cy="12" r="4.500" fill="#f0a81c" stroke="#f0a81c"/><g stroke="#f0a81c"><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300 19 19M19 5l-1.700 1.700M6.700 17.300 5 19"/></g>', 26), parcial: I('<circle cx="9" cy="9" r="4" fill="#f0a81c" stroke="#f0a81c"/>' + NUV(19), 26), nuvem: I(NUV(17), 26), neblina: I('<path d="M4 9h16M3 13h18M6 17h12" stroke="#93a5ad"/>', 26), garoa: I(NUV(14) + '<path d="M10 17.500 9 20.500M15 17.500l-1 3" stroke="#3f94e0"/>', 26), chuva: I(NUV(14) + GOTA, 26), trovoada: I(NUV(13, "#7a8b93") + '<path d="m13 14-3 4h3l-1.500 4" stroke="#f0a81c"/>', 26) };
const NT = { sol: "Sol", parcial: "Sol e nuvens", nuvem: "Nublado", neblina: "Neblina", garoa: "Garoa", chuva: "Chuva", trovoada: "Trovoada" };
const icT = k => { const t = B.tempos[k]; return `<i class="ict" title="${NT[t] ?? ""}">${TEMPO[t] ?? TEMPO.nuvem}</i>`; };

const S = { cam: "resumo", reg: -1, dis: null, mun: null, t: 0, dia: -1, toc: false, tudo: false };
let mapa = null, C = null, K = null, tema = "dark"; const extra = {};
const pc = matchMedia("(min-width:1000px)"), calma = matchMedia("(prefers-reduced-motion:reduce)"), R = $("#op");

const cores = t => pc.matches ? { ...CORES[t], fonte: '"Geist","Barlow",system-ui,sans-serif' } : CORES[t];                             // no computador, os nomes do mapa seguem a letra da tela
const rolo = () => pc.matches ? $(".folha") : $(".corpo");                                                                                // quem rola: o card inteiro no computador, o corpo do painel no celular

// ---- recorte atual ----
const rs = () => S.cam === "resumo", cl = () => S.cam === "clima", gr = () => rs() ? Resumo.grupos().map(g => ({ n: g.curto })) : cl() ? GC.map(g => ({ n: g[1] })) : GR, D = () => S.dis != null ? B.dist[S.dis] : null;
const doReg = (g, c = cl()) => B.dist.filter(d => c ? d.cl && (g < 0 || d.gc === g) : d.s && (g < 0 || d.g === g));
const recorte = () => D() ? [D()] : doReg(S.reg);
const nomeRec = () => rs() ? Resumo.grupos()[S.reg]?.n ?? "Brasil" : D() ? D().n : S.reg >= 0 ? gr()[S.reg].n : cl() ? "Brasil" : "Todas as regionais";
const FX7 = [5, 20, 50, 100], FX1 = [1, 5, 15, 30], cChuva = (v, sem, cor = C) => { const i = (sem ? FX7 : FX1).findIndex(x => v < x); return cor.chuva[i < 0 ? 4 : i]; };
const estado = () => { const c = cl(), { reg, dis } = S; return { clima: c, reg, dis, mun: S.mun, t: S.t, dia: S.dia, hj: B.hj, perto: reg >= 0 || dis != null, corChuva: (v, s) => cChuva(v, s), dentro: m => dis != null ? m.d === dis : reg < 0 || (c ? B.dist[m.d].gc === reg : B.dist[m.d].s && B.dist[m.d].g === reg),
  rotulo: c ? `Mapa do clima, ${nomeRec()}: chuva em cor e temperatura junto do nome` : `Mapa da colheita, ${nomeRec()}, semana de ${faixa(Math.min(N() - 1, Math.floor(S.t)))}` }; };
const alvoMapa = () => { const f = D() ? D().mun.filter(m => m.a > 0 && m.b) : doReg(S.reg).flatMap(d => d.mun).filter(m => m.a > (cl() ? 3000 : 1500)); return f.length ? f : B.mun.filter(m => m.a > 3000); };
const soma = m => m.cl ? m.cl.reduce((s, x) => s + x[0], 0) : 0, comSoja = ds => ds.flatMap(d => d.mun).filter(m => m.cl && m.a > 0);
const pesa = (ds, f) => { const v = ds.filter(d => d.cl), A = v.reduce((s, d) => s + d.a, 0) || 1; return v.reduce((s, d) => s + f(d) * d.a, 0) / A; };
const ordIni = (a, b) => (a.ini ?? "9") < (b.ini ?? "9") ? -1 : 1, porNome = (a, b) => a.n.localeCompare(b.n, "pt");
const semD = s => { const [y, m, d] = s.split("-").map(Number); return SEMANA[new Date(y, m - 1, d).getDay()]; }, diaN = i => B.temHoje && i === B.hj ? "hoje" : semD(B.dias[i]);

function vai(m, rota = true) {
  if (m.cam === "colheita" && !B.sat) { location.reload(); return; }
  const antes = [S.cam, S.reg, S.dis], cam = S.cam; Object.assign(S, m);
  if (m.cam && m.cam !== cam && !("reg" in m)) { S.dia = -1; const d = D(); if (rs()) { S.dis = null; S.reg = d ? Resumo.doDis(d) : Resumo.de(cam, antes[1]); } else if (cam === "resumo") S.reg = Resumo.para(S.cam, antes[1]); else S.reg = D() ? (cl() ? D().gc : D().s ? D().g : -1) : cl() ? [0, 1, 4][antes[1]] ?? -1 : { 0: 0, 1: 1, 4: 2 }[antes[1]] ?? -1; }
  if (m.dis !== undefined && m.dis !== antes[2]) S.tudo = false;
  const mudou = antes.join() !== [S.cam, S.reg, S.dis].join(); pinta(mudou); if (mudou && rota) grava();
}
const irDis = (i, mun = null) => { const d = B.dist[i]; vai({ dis: i, mun, reg: cl() ? d.gc : d.s ? d.g : -1 }); };
function tocaMapa(m) {
  if (!m) { if (S.mun != null) vai({ mun: null }); return; } const d = B.dist[m.d];
  if (S.dis === d.i) { vai({ mun: S.mun === m.i ? null : m.i }); if (S.mun != null) { if (!pc.matches && $(".folha").dataset.h === "0") folha(1); $(".det")?.previousElementSibling.scrollIntoView({ block: "nearest" }); } return; }
  if (S.reg < 0 && !D() && (cl() || d.s)) return vai({ reg: cl() ? d.gc : d.g, mun: null });
  irDis(d.i);
}

// ---- endereços: #/colheita, #/colheita/cero, #/clima/d/<id>. Os antigos (#/d/<id>, #/r/<regional>) continuam valendo ----
const CAMS = ["resumo", "colheita", "clima"], RC = ["cero", "goias", "rs"], RK = () => GC.map(g => g[0].toLowerCase() + "_soja");
const rotaAtual = () => "#/" + S.cam + (D() ? "/d/" + D().id : S.reg >= 0 ? "/" + (rs() ? Resumo.grupos()[S.reg].k : (cl() ? RK() : RC)[S.reg]) : "");
function grava() { const h = rotaAtual(); document.title = (D() || S.reg >= 0 ? nomeRec() + ", " : "") + S.cam + " - Boletim agro"; if (location.hash !== h) try { history.pushState(null, "", h); } catch { } }
function leRota() {
  const p = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean), o = { cam: "resumo", reg: -1, dis: null, mun: null }; let v = p;
  if (CAMS.includes(p[0])) { o.cam = p[0]; v = p.slice(1); } else if (p.length) o.cam = "clima";
  if (!B.sat && o.cam === "colheita") o.cam = "clima"; if (o.cam === "resumo") { o.reg = Resumo.grupos().findIndex(g => g.k === v[0]); return o; }
  const k = v[0] === "d" || v[0] === "r" ? v[1] : v[0], d = k && B.dist.find(x => x.id === k);
  if (d) { o.dis = d.i; o.reg = o.cam === "clima" ? d.gc : d.s ? d.g : -1; } else if (k) { const n = RK().indexOf(k), c = RC.indexOf(k); o.reg = o.cam === "clima" ? n : c >= 0 ? c : { 0: 0, 1: 1, 4: 2 }[n] ?? -1; }
  return o;
}

// ---- peças ----
const fReg = () => `<p class="rot">Regional</p><div class="reg" role="group" aria-label="Regional"><button data-reg="-1" aria-pressed="${S.reg < 0}">${rs() ? "Brasil" : "Todas"}</button>${gr().map((g, i) => `<button data-reg="${i}" aria-pressed="${S.reg === i}">${g.n}${rs() ? "" : `<small>${doReg(i).length}</small>`}</button>`).join("")}</div>`;
const fDis = () => `<p class="rot">Distrito<span>${cl() ? "chuva em 7 dias" : "metade colhida"}</span></p><div class="dis" role="group" aria-label="Distrito">${doReg(S.reg).sort(cl() ? porNome : ordIni).map(d => `<button data-dis="${d.i}" aria-pressed="${S.dis === d.i}">${esc(d.n)}<small>${cl() ? nf(d.ch7) + " mm" : dm(d.m)}</small></button>`).join("")}</div>`;
const seg = () => `<div class="seg" role="group" aria-label="O que a tela mostra"><button data-cam="resumo" aria-pressed="${rs()}">${IC.resumo}Resumo</button><button data-cam="colheita" aria-pressed="${!cl() && !rs()}">${IC.colheita}Colheita</button><button data-cam="clima" aria-pressed="${cl()}">${IC.clima}Clima</button></div>`;
const legenda = () => { if (cl()) { const f = S.dia < 0 ? FX7 : FX1; return `<div class="leg faixas"><b>Chuva ${S.dia < 0 ? "em 7 dias" : diaN(S.dia)}, mm <span class="tmp">Temperatura <em class="tmx">máx.</em> <em class="tmn">mín.</em></span></b><p>${C.chuva.map((c, i) => `<i style="background:${c}"></i>`).join("")}</p><p class="cortes">${f.map((v, i) => `<u style="left:${20 * (i + 1)}%">${v}</u>`).join("")}</p></div>`; }
  return `<div class="leg"><span><i style="background:${C.pe}"></i>em pé</span><span><i style="background:${C.perto}"></i>em 4 semanas</span><span><i style="background:${C.sai}"></i>sai na semana</span><span><i style="background:${C.col}"></i>colhido</span>${S.reg < 0 && !D() ? `<span><i class="mi" style="background:${C.pe2}"></i>sem satélite</span>` : ""}</div>`; };
function tempo(k) {
  if (cl()) {                                                                                                                              // temperatura e chuva juntas, dia a dia; tocar num dia muda o mapa
    const ds = recorte(), v = B.dias.map((_, i) => [0, 1, 2].map(j => pesa(ds, d => d.cl[i][j]))), topo = Math.max(8, ...v.map(x => x[0])), i = S.dia < 0 ? B.hj : S.dia, x = v[i], ch = v.reduce((s, z) => s + z[0], 0);
    const cond = j => { const n = {}; ds.forEach(d => d.cl && (n[d.cl[j][4]] = (n[d.cl[j][4]] ?? 0) + d.a)); return +(Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0); };
    return `<div class="tempo"><div class="tx"><button class="play tot" data-dia="-1" aria-pressed="${S.dia < 0}">7 dias</button><p><b>${S.dia < 0 ? nf(ch) : nf(x[0], x[0] < 10 ? 1 : 0)} mm</b><span>${S.dia < 0 ? `de ${dm(B.dias[0])} a ${dm(B.dias.at(-1))}` : `${diaN(i)}, ${dm(B.dias[i])}`}</span></p><p class="dir"><b><em class="tmx">${nf(x[1])}°</em> <em class="tmn">${nf(x[2])}°</em></b><span>máx. e mín. ${S.dia < 0 ? diaN(i) : "do dia"}</span></p></div>
    <div class="dias">${v.map((z, j) => `<button data-dia="${j}" aria-pressed="${S.dia === j}" aria-label="${diaN(j)}, ${dm(B.dias[j])}: máxima ${nf(z[1])} graus, mínima ${nf(z[2])} graus, ${nf(z[0], 1)} milímetros"><span>${diaN(j)}</span>${icT(cond(j))}<b class="tmx">${nf(z[1])}°</b><b class="tmn">${nf(z[2])}°</b><u><i style="height:${Math.max(6, 100 * z[0] / topo)}%;background:${cChuva(z[0], false)}"></i></u><small>${nf(z[0], z[0] < 10 ? 1 : 0)} mm</small></button>`).join("")}</div></div>`; }
  const t = Math.max(...k.ha) || 1, ms = []; B.sem.slice(0, -1).forEach((s, i) => { const m = +s.slice(5, 7); if (ms.at(-1)?.[1] !== m) ms.push([i, m]); });
  return `<div class="tempo"><div class="tx"><button class="play" data-play aria-label="Tocar a safra">${IC.toca}</button><p><b data-v="ha"></b><span data-v="fx"></span></p><p class="dir"><b data-v="pc"></b><span>colhido</span></p></div>
  <div class="barras" role="slider" tabindex="0" aria-label="Semana" aria-valuemin="0" aria-valuemax="${N() - 1}" aria-valuenow="0">${Mudou.barras(k, recorte())}${k.ha.map(x => `<i style="--v:${(100 * x / t).toFixed(1)}%"></i>`).join("")}<u></u></div><div class="meses">${ms.map(([i, m], j) => i || (ms[1]?.[0] ?? 9) > 2 ? `<span style="left:${100 * i / N()}%">${MES[m - 1]}</span>` : "").join("")}</div></div>`;
}
const cel = (a, b, c = "", k = "") => `<div${k && ` class="${k}"`}><dt>${a}</dt><dd>${b}</dd>${c && `<dd class="on">${c}</dd>`}</div>`;
function nums(k) {
  if (cl()) { const ds = recorte(), m = comSoja(ds); if (!m.length) return ""; const h = B.hj, q = m.reduce((a, b) => b.cl[h][1] > a.cl[h][1] ? b : a), f = m.reduce((a, b) => b.cl[h][2] < a.cl[h][2] ? b : a), l = ds.length > 1 ? ds.map(d => [d.n, d.ch7]) : m.map(x => [x.n, soma(x)]); l.sort((a, b) => b[1] - a[1]); const w = B.temHoje ? "hoje" : diaN(h), u = l.at(-1), on = x => esc(x.n) + ", " + x.uf;
    const v = B.dias.map((_, i) => pesa(ds, d => d.cl[i][0])), mx = v.indexOf(Math.max(...v)), mn = v.indexOf(Math.min(...v)), n50 = l.filter(x => x[1] >= 50).length, al = avisosDe(D()).length;                 // os quatro a mais só aparecem no computador
    return `<dl class="nums">${cel("Maior máxima " + w, `<em class="tmx">${nf(q.cl[h][1])}°</em>`, on(q))}${cel("Menor mínima " + w, `<em class="tmn">${nf(f.cl[h][2])}°</em>`, on(f))}${cel("Mais chuva em 7 dias", nf(l[0][1]) + " mm", esc(l[0][0]))}${cel("Menos chuva", nf(u[1]) + " mm", esc(u[0]))}${cel("Dia mais chuvoso", diaN(mx), nf(v[mx], 1) + " mm em " + dm(B.dias[mx]), "m8")}${cel("Dia mais seco", diaN(mn), nf(v[mn], 1) + " mm em " + dm(B.dias[mn]), "m8")}${cel("Com 50 mm ou mais", n50 + " de " + l.length, (ds.length > 1 ? "distritos" : "municípios") + " em 7 dias", "m8")}${cel("Alertas do INMET", al || "nenhum", al ? "ativos agora" : "ativo agora", "m8")}</dl>`; }
  const l = doReg(S.reg).sort(ordIni)[0], q9 = quando(k.c, B.sem, 90), pv = prevDe();
  return `<dl class="nums">${cel("Colhido até " + dm(B.img), pct(k.c[B.H]), D() ? "" : ha(k.a * k.c[B.H] / 100))}${cel("Sai em 7 dias", ha(k.ha[B.H]), D() ? "" : "até " + dm(B.sem[B.H + 1]))}${D() ? cel("Começa (5%)", dm(k.ini)) : cel("Primeiro a começar", dm(l.ini), esc(l.n))}${cel("Metade colhida", dm(k.met), D() ? "" : "pela área")}${cel("Chega a 90%", dm(q9), "colhido", "m8")}${cel("Semana mais cheia", faixa(k.pico), "saem " + ha(k.ha[k.pico]), "m8")}${cel("Área de soja", ha(k.a), D() ? D().uf : doReg(S.reg).length + " distritos com satélite", "m8")}${pv ? cel("Previsão da safra", nf(pv.sc_ha, 1) + " sc/ha", `entre ${pv.de} e ${pv.ate}`, "m8") : cel("Peso em 7 dias", ton(k.t[B.H]), "até " + dm(B.sem[B.H + 1]), "m8")}</dl>`;
}
const corSem = (d, i) => { const a = d.c[i], r = d.c[i + 1] - a; return a >= 95 ? C.col : r >= 11 ? C.sai : r >= 6 ? (tema === "dark" ? "#f09a3a" : "#dd7f1c") : r >= 1.2 ? C.perto : a >= 80 ? C.col : C.pe; };
const fita = d => `<span class="fita" style="background:linear-gradient(90deg,${d.c.slice(0, -1).map((_, i) => `${corSem(d, i)} ${(100 * i / N()).toFixed(2)}% ${(100 * (i + 1) / N()).toFixed(2)}%`).join(",")})"></span>`;
const prova = d => d.s && !d.p ? '<em class="prova">em prova</em>' : "", temp = z => `<span class="tt"><em class="tmx">${nf(z[1])}°</em> <em class="tmn">${nf(z[2])}°</em></span>`;
function lista() {
  if (cl()) { const l = doReg(S.reg).sort((a, b) => b.ch7 - a.ch7), t = l[0]?.ch7 || 1; return `<h2>Clima por distrito</h2><div class="lista cli"><div class="lin cab"><span>Distrito</span><span>${B.temHoje ? "Hoje" : diaN(B.hj)}</span><span>Chuva em 7 dias</span><span></span></div>${l.map(d => `<button data-dis="${d.i}" class="lin"><b>${esc(d.n)}</b>${temp(d.cl[B.hj])}<span class="bar"><i style="width:${100 * d.ch7 / t}%;background:${cChuva(d.ch7, true)}"></i></span><span>${nf(d.ch7)} mm</span></button>`).join("")}</div>`; }
  return `<h2>Quando a soja sai, por distrito</h2><div class="lista col"><div class="lin cab"><span>Distrito</span><span>${MES[+B.sem[0].slice(5, 7) - 1]} a ${MES[+B.sem.at(-1).slice(5, 7) - 1]}</span><span>Metade</span></div>${doReg(S.reg).sort(ordIni).map(d => `<button data-dis="${d.i}" class="lin"><b>${esc(d.n)}${prova(d)}</b>${fita(d)}<span>${dm(d.m)}${Mudou.selo([d])}</span></button>`).join("")}</div>`;
}
const fila = (v, prob) => `<div class="c7">${v.map((x, i) => `<div><span>${diaN(i)}</span>${icT(x[4])}<b class="tmx">${nf(x[1])}°</b><b class="tmn">${nf(x[2])}°</b><small>${x[0] < .5 ? "0 mm" : nf(x[0]) + " mm"}</small>${prob ? `<small class="pb">${x[3] == null ? "–" : Math.round(x[3]) + "%"}</small>` : ""}</div>`).join("")}</div>`;
const CONF = { alta: "alta", media: "média", baixa: "baixa", sem: "sem leitura" };
function detMun(m, d) {
  let h = ""; if (d.s) h += m.c && m.ha ? `<p>Já saíram <b>${ha(m.ha[0])}</b> e saem mais <b>${ha(m.ha[1] - m.ha[0])}</b> em 7 dias. Começa em <b>${dm(m.ini)}</b> e chega à metade em <b>${dm(m.met)}</b>.</p><p>Última imagem limpa: ${dm(m.ult)}. Confiança ${CONF[m.conf] ?? "–"}${m.nota ? ", " + esc(m.nota) : ""}.</p>` : "<p>Sem leitura de satélite neste município.</p>";
  return `<div class="det">${m.cl ? fila(m.cl, true) + `<p class="pe">A última linha é a chance de chuva.</p>` : "<p>Sem previsão do tempo agora.</p>"}${h}</div>`;
}
function munis(d) {
  const c = cl() || !d.s, v = d.mun.filter(m => m.a > 0).sort(c ? (a, b) => soma(b) - soma(a) : (a, b) => (a.met ?? "9") < (b.met ?? "9") ? -1 : a.met === b.met ? b.a - a.a : 1); if (!v.length) return "";
  let L = S.tudo ? v : v.slice(0, 6); const s = v.find(m => m.i === S.mun); if (s && !L.includes(s)) L = [...L, s];
  return `<h2>${v.length} ${v.length > 1 ? "municípios" : "município"} com soja</h2><div class="lista mu"><div class="lin cab"><span>Município</span><span>Área</span><span>${c ? (B.temHoje ? "Hoje" : diaN(B.hj)) : "Colhido"}</span><span>${c ? "7 dias" : "Metade"}</span></div>${L.map(m => `<button data-mun="${m.i}" class="lin" aria-expanded="${S.mun === m.i}"><b>${esc(m.n)}</b><span>${ha(m.a)}</span>${c ? (m.cl ? temp(m.cl[B.hj]) : "<span>–</span>") : `<span>${m.c ? pct(m.c[B.H]) : "sem leitura"}</span>`}<span>${c ? nf(soma(m)) + " mm" : dm(m.met)}</span></button>${S.mun === m.i ? detMun(m, d) : ""}`).join("")}</div>${v.length > L.length ? `<button class="mais" data-tudo>Ver os ${v.length} municípios</button>` : ""}`;
}
const aviso = d => !d.s ? '<p class="aviso">Sem leitura de satélite neste distrito. As cores do mapa seguem o calendário oficial das últimas safras.</p>' : !d.p ? '<p class="aviso">Leitura em prova: neste distrito o satélite ainda não venceu o calendário da Emater.</p>' : "";
const avisosDe = d => { const u = d ? d.uf.split(", ") : null; return B.avisos.filter(a => !u || a.ufs.some(x => u.includes(x))); };
function alertas(d) { const v = avisosDe(d); return v.length ? v.slice(0, 6).map(a => `<p class="aviso al"><b>${esc(a.evento)}</b>${a.severidade ? ", " + esc(a.severidade) : ""}. ${esc(a.ufs.join(", "))}. Fonte: INMET.</p>`).join("") : `<p class="aviso nada">Nenhum alerta do INMET ativo ${d ? "em " + esc(d.uf) : "nos estados do boletim"}.</p>`; }
// previsão da safra: faixa, ponto previsto e traço da média das 5 últimas
const reg90 = v => Math.max(0, Math.min(100, v / 90 * 100)), regua = p => `<span class="regua" role="img" aria-label="${nf(p.sc_ha, 1)} sacas, entre ${p.de} e ${p.ate}"><i style="left:${reg90(p.de)}%;width:${reg90(p.ate) - reg90(p.de)}%"></i>${p.media5 != null ? `<u style="left:${reg90(p.media5)}%"></u>` : ""}<b style="left:${reg90(p.sc_ha)}%"></b></span>`;
const linP = (p, n, at) => `<${at ? "button" : "div"} class="lin" ${at}><b>${esc(n)}</b>${regua(p)}<span>${nf(p.sc_ha, 1)}</span></${at ? "button" : "div"}>`;
const prevDe = () => { const P = B.prev; return !P ? null : D() ? D().prev : S.reg < 0 ? P.brasil : cl() ? P.regionais.find(r => r.nome === GC[S.reg][0] + " SOJA") : S.reg === 1 ? null : P.regionais.find(r => r.nome === (S.reg ? "RS SOJA" : "CERO SOJA")); };
function previsao(d) {
  const P = B.prev; if (!P) return ""; const tx = p => `<p class="prod"><b class="g">${nf(p.sc_ha, 1)} sc/ha</b> previstas, entre ${p.de} e ${p.ate}. Média das 5 últimas safras: ${nf(p.media5, 1)}. São ${nf(p.producao_t / 1e6, 1)} mi t em ${ha(p.area_ha)}.</p>`, hist = '<p class="pe">No RS, TO, PA e RO o número junta o clima desta safra com o histórico do IBGE. No RS a margem é larga: trate como indicação.</p>', pe = `<p class="pe">Clima até ${dm(P.clima_ate)}, calculada em ${dm(P.atualizado_em)}. Na régua: faixa, previsto (ponto) e média (traço).</p>`;
  if (d) { const p = d.prev; return p ? `<h2>Previsão da safra ${esc(P.safra)}</h2>${tx(p)}<div class="soreg">${regua(p)}</div>${p.conta === "com_historico" ? hist : ""}${pe}` : ""; }
  const l = S.reg < 0 ? P.regionais : doReg(S.reg).map(d => d.prev).filter(Boolean).sort((a, b) => b.sc_ha - a.sc_ha), rr = prevDe();
  return `<h2>Previsão da safra ${esc(P.safra)}${S.reg < 0 ? ", Brasil" : ""}</h2>${rr ? tx(rr) : ""}<div class="lista"><div class="lin cab"><span>${S.reg < 0 ? "Regional" : "Distrito"}</span><span></span><span>sc/ha</span></div>${l.map(p => S.reg < 0 ? linP(p, GC.find(g => g[0] + " SOJA" === p.nome)?.[1] ?? p.nome, "") : linP(p, B.dist.find(d => d.id === p.id).n, `data-dis="${B.dist.findIndex(d => d.id === p.id)}"`)).join("")}</div>${l.some(p => p.conta === "com_historico") ? hist : ""}${pe}`;
}
function fontes() {
  const m = B.sat?.metodo, e = B.dist.filter(d => d.s && !d.p).map(d => d.n);
  return `<details><summary>De onde vêm os dados</summary><p><b>Clima:</b> NASA GEOS FP, previsão experimental por município, atualizada em ${esc(new Date(B.gerado).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }))}. No nome do distrito, a temperatura é a média dos municípios. Alertas do INMET.</p>${m ? `<p><b>Colheita:</b> ${esc(m.resumo)} ${esc(B.sat.fonte)}, imagens até ${dm(B.img)}. Não substitui o dado oficial.</p><p><b>Teste:</b> ${esc(m.teste)}</p>${Mudou.regra()}<p><b>Limites:</b> dessecada e colhida ficam iguais na imagem. No MS e em Goiás ainda há só uma safra de comparação com dado oficial, e a do MS foi usada no ajuste.${e.length ? ` No RS, a leitura ainda não venceu o calendário da Emater em ${esc(e.slice(0, -1).join(", ") + (e.length > 1 ? " e " : "") + e.at(-1))}.` : ""}</p>` : ""}</details>`;
}
const acoes = () => { const d = D(), r = d ? (d.s ? d.g : -1) : rs() ? Resumo.para("colheita", S.reg) : cl() ? ({ 0: 0, 1: 1, 4: 2 })[S.reg] ?? -1 : S.reg; return `<div class="acoes"><button data-exporta>PNG ou PDF</button><a href="reporte.html${r >= 0 ? "#" + ["cero", "go", "rs"][r] : ""}">Reporte 3D</a>${B.sat ? '<a href="data/satelite/colheita_distritos.xlsx" download>Planilha</a><button data-csv>CSV</button>' : ""}</div>`; };
function frase() {
  const k = K, l = doReg(S.reg).sort(cl() ? (a, b) => b.ch7 - a.ch7 : ordIni), d = D(); if (cl()) return d ? `${nf(d.ch7)} mm em 7 dias, com ${nf(d.cl[B.hj][1])}° de máxima e ${nf(d.cl[B.hj][2])}° de mínima ${B.temHoje ? "hoje" : diaN(B.hj)}.` : l.length ? `Chove mais em ${esc(l[0].n)}, com ${nf(l[0].ch7)} mm em 7 dias.` : "";
  if (d) return d.s ? Mudou.curta([d]) || `Começa em ${dm(k.ini)} e chega à metade em ${dm(k.met)}.` : esc(d.reg.replace(/ SOJA$/, "")) + ", " + esc(d.uf); return `${S.reg < 0 ? "A colheita começa" : "Começa"} por ${esc(l[0].n)}, em ${dm(l[0].ini)}. ${Mudou.conta(l)}`;
}
// no celular os blocos seguem uma coluna só, na ordem o1 a o5; no computador, duas
const bl = (o, h) => h ? `<section class="o${o}">${h}</section>` : "", EXTRA = '<div class="o3" data-p="extra"></div>';
function numeros() {
  const d = D(); if (d) return (cl() ? alertas(d) : aviso(d)) + (d.s || cl() ? nums(K) : "");
  return (cl() ? alertas(null) : "") + nums(K) + (!cl() && S.reg < 0 ? `<p class="pe">Satélite em ${doReg(S.reg).length} distritos. Os outros aparecem apagados no mapa, pelo calendário oficial.</p>` : "");
}
function corpo() {
  const d = D(), tab = bl(4, d ? munis(d) : lista()), pv = bl(5, previsao(d)), mud = cl() || (d && !d.s) ? "" : bl(1, Mudou.html(K, d ? [d] : doReg(S.reg))), sete = d?.cl && !cl() ? bl(2, `<h2>Clima em 7 dias</h2>${fila(d.cl)}`) : "";
  return `<div class="duas"><div>${cl() ? tab : mud + sete + pv + EXTRA}</div><div>${cl() ? pv + EXTRA : tab}</div></div>` + acoes() + fontes();
}
// preço, resumo do analista e dado oficial do distrito: só aparecem quando estão em dia
const novo = (s, dias) => (Date.now() - Date.parse(s ?? "")) / 864e5 <= dias;
async function htmlExtra(d, escopo) {
  const k = d ? d.id : "_" + escopo, un = u => pega(u).catch(() => null); extra[k] ??= d ? Promise.all([un(`data/out/${d.id}/latest.json`), un(`data/out/${d.id}/resumo.json`)]) : un(`data/out/_escopos/${escopo}.json`).then(r => [null, r]);
  const [j, r] = await extra[k], p = j?.preco, o = j?.colheita?.itens ?? []; let h = r?.texto && novo(r.gerado_em, 15) ? `<h2>Resumo do analista, gerado por IA</h2><p>${esc(r.texto)}</p>${r.pontos?.length ? `<ul>${r.pontos.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}` : "";
  if (p?.valor != null && novo(p.data, 60)) h += `<h2>Preço da saca</h2><p class="prod"><b class="g">R$ ${nf(p.valor, 2)}</b> em ${esc(p.uf)}, ${dm(p.data)}. ${esc(p.fonte)}</p>`;
  if (o.some(x => x.pct_plantado > 0 && (x.pct_colhido == null || x.pct_colhido < 100))) h += `<h2>Dado oficial</h2>${o.map(x => `<p>${esc(x.regiao ?? x.uf)}: ${pct(x.pct_plantado)} plantado e ${pct(x.pct_colhido)} colhido${x.vs_media5anos == null ? "" : `, ${x.vs_media5anos > 0 ? "+" : ""}${nf(x.vs_media5anos, 1)} p.p. contra a média de 5 anos`}.</p>`).join("")}<p class="pe">${esc(j.colheita.fonte)}, ${dm(j.colheita.data_referencia)}.</p>`;
  return h;
}
async function carregaExtra() { const d = D(), g = S.reg, h = await htmlExtra(d, S.reg < 0 ? "nacional" : (cl() ? RK() : ["cero_soja", "cerl_soja", "rs_soja"])[S.reg]), e = $('[data-p="extra"]', R); if (e && d === D() && g === S.reg && e.innerHTML !== h) e.innerHTML = h; }

// ---- desenho ----
const barra = () => { const tp = $(".topo", R); R.style.setProperty("--topo", tp.offsetTop + tp.offsetHeight + "px"); };
function pecas(p) { for (const [n, h] of Object.entries(p)) { const e = $(`[data-p="${n}"]`, R); if (e._h !== h) { const a = $("details", e)?.open; e.innerHTML = h; e._h = h; if (a) $("details", e).open = true; } } }
function pintaResumo(muda) {
  const e = $(".rs", R), x = $(".reg", R)?.scrollLeft ?? 0; pecas({ seg: seg(), reg: fReg(), dis: "", resumo: Resumo.html(S.reg) }); if (muda) e.scrollTop = 0;
  const f = $(".reg", R), a = $('[aria-pressed="true"]', f); f.scrollLeft = x; if (a && (a.offsetLeft < x || a.offsetLeft + a.offsetWidth > x + f.clientWidth)) f.scrollLeft = a.offsetLeft - f.clientWidth / 2 + a.offsetWidth / 2;
  barra(); Resumo.fundo(S.reg, e, tema);
}
// o mapa grande só nasce quando alguém abre Colheita ou Clima, e some no Resumo: são três canvas a menos na memória
const poeMapa = () => { if (!mapa) { mapa = new Mapa($(".mp"), { cor: C, estado, toca: tocaMapa, livre: true, margem, larg: () => pc.matches ? R.clientWidth - cartao() : R.clientWidth }); return true; } };
const tiraMapa = () => { if (mapa) { mapa.fim(); mapa = null; const m = $(".mp"), n = m.cloneNode(false); m.replaceWith(n); } };
function pinta(enquadra) {
  R.dataset.cam = S.cam; if (rs()) { S.toc = false; tiraMapa(); return pintaResumo(enquadra); }
  if ($(".rs", R).firstChild) { Resumo.solta($(".rs", R)); $(".rs", R).innerHTML = ""; $(".rs", R)._h = ""; } if (poeMapa()) enquadra = true;
  K = conta(!cl() && D() && !D().c ? [] : recorte().filter(d => d.c)); 
  const p = { seg: seg(), reg: fReg(), dis: fDis(), leg: legenda(), tempo: tempo(K), cab: `<h1>${esc(nomeRec())}</h1><p class="sub">${frase()}</p>`, nums: numeros(), corpo: corpo() }, rol = $$(".dis,.reg", R).map(e => e.scrollLeft), y = rolo().scrollTop;
  pecas(p);
  rolo().scrollTop = enquadra ? 0 : y;
  $$(".dis,.reg", R).forEach((e, i) => { e.scrollLeft = enquadra ? 0 : rol[i] ?? 0; const a = $('[aria-pressed="true"]', e); if (a && (a.offsetLeft < e.scrollLeft || a.offsetLeft + a.offsetWidth > e.scrollLeft + e.clientWidth)) e.scrollLeft = a.offsetLeft - e.clientWidth / 2 + a.offsetWidth / 2; });
  const cx = $("[data-p=dis]", R), at = $('[aria-pressed="true"]', cx); if (pc.matches && at) { const q = cx.getBoundingClientRect(), z = at.getBoundingClientRect(); if (z.top < q.top + 30 || z.bottom > q.bottom) cx.scrollTop += z.top - q.top - q.height / 2; }
  barra();
  if (enquadra) mapa.enquadra(alvoMapa()); else mapa.pinta(true); vivo(); carregaExtra();
}
function vivo() {                                                                                                                          // só o que muda com o tempo
  if (cl() || rs()) return; const i = Math.max(0, Math.min(N() - 1, Math.floor(S.t + 1e-6))), p = (n, v) => { const e = $(`[data-v="${n}"]`, R); if (e && e.textContent !== v) e.textContent = v; };
  p("ha", ha(K.ha[i])); p("fx", (i < B.H ? "saíram de " : "saem de ") + faixa(i) + (K.t[i] ? ", " + ton(K.t[i]) : "")); p("pc", pct(em(K.c, S.t)));
  const b = $(".barras", R); if (b) { if (b.dataset.i !== String(i)) { b.dataset.i = i; $$(":scope>i", b).forEach((e, j) => e.className = j === i ? "on" : j < i ? "foi" : ""); b.setAttribute("aria-valuenow", i); b.setAttribute("aria-valuetext", "semana de " + faixa(i)); } b.style.setProperty("--x", 100 * (S.t + .5 * !S.toc) / N() + "%"); }
  const pl = $("[data-play]", R); if (pl && pl._t !== S.toc) { pl._t = S.toc; pl.innerHTML = S.toc ? IC.para : IC.toca; pl.setAttribute("aria-label", S.toc ? "Parar" : "Tocar a safra"); }
}
// um quadro por dia de safra, 12 por segundo; para em segundo plano
let ult = 0;
function anda(ts) { if (!S.toc) return; requestAnimationFrame(anda); if (ts - ult < 82 || document.hidden) return; ult = ts; S.t = Math.min(N() - 1, S.t + (calma.matches ? 1 : 1 / 7)); if (calma.matches) ult += 500; if (S.t >= N() - 1) S.toc = false; mapa.pinta(); vivo(); }
function toca(l = !S.toc) { S.toc = l; if (l) { if (S.t >= N() - 1.01) S.t = B.H; requestAnimationFrame(anda); } else S.t = Math.floor(S.t); mapa.pinta(); vivo(); }
function poeTema(t) { tema = t; C = cores(t); const bt = $(".tema", R); if (bt) { bt.setAttribute("aria-checked", t === "dark"); bt.title = "Mudar para o tema " + (t === "dark" ? "claro" : "escuro"); } document.documentElement.dataset.theme = t; $('meta[name="theme-color"]').content = t === "dark" ? "#0d2419" : "#cfe6da"; try { localStorage.setItem("tema_obs", t); } catch { } if (mapa) mapa.o.cor = C; if (B) pinta(!rs()); }

// ---- toques ----
const amplia = () => { const l = R.dataset.mapa !== "1"; R.dataset.mapa = l ? "1" : "0"; $(".amp", R).textContent = l ? "Ampliar números" : "Ampliar mapa"; mapa?.enquadra(alvoMapa()); };
const folha = h => { const f = $(".folha"); f.dataset.h = h; f.style.height = ""; }, arr = { m: false };
document.addEventListener("click", e => {
  const b = e.target.closest("button,a"); if (!b || !B) return; const d = b.dataset;
  if (d.rdis != null) { const x = B.dist[+d.rdis]; vai({ cam: x.s ? "colheita" : "clima", dis: x.i, mun: null, reg: x.s ? x.g : x.gc, dia: -1 }); }
  else if (d.reg != null) vai({ reg: +d.reg, dis: null, mun: null }); else if (d.dis != null) { const i = +d.dis; if (S.dis === i) vai({ dis: null, mun: null }); else irDis(i); }
  else if (d.mun != null) vai({ mun: S.mun === +d.mun ? null : +d.mun }); else if (d.cam) { if (d.cam !== S.cam) { S.toc = false; vai({ cam: d.cam, mun: null }); } } else if (d.dia != null) vai({ dia: +d.dia }); else if ("play" in d) toca(); else if ("tudo" in d) vai({ tudo: true });
  else if (d.z) mapa.zoom(+d.z, pc.matches ? (mapa.w + cartao()) / 2 : mapa.w / 2, pc.matches ? mapa.h / 2 : mapa.h * .42); else if ("busca" in d) { $("#busca").showModal(); $("#q").value = ""; acha(""); $("#q").focus(); }
  else if ("exporta" in d) Exporta.abre(); else if ("tema" in d) poeTema(tema === "dark" ? "light" : "dark"); else if ("csv" in d) csv(); else if ("ampl" in d) amplia(); else if ("fechar" in d) b.closest("dialog").close();
  else if (b.classList.contains("pega") && !arr.m) folha((+$(".folha").dataset.h + 1) % 3);
});
document.addEventListener("pointerdown", e => {
  const b = e.target.closest(".barras"); if (b) { S.toc = false; const Q = b.getBoundingClientRect(), v = x => { S.t = Math.max(0, Math.min(N() - 1, Math.floor((x - Q.left) / Q.width * N()))); mapa.pinta(); vivo(); }; v(e.clientX); const mv = x => v(x.clientX), up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); }; addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up); return; }
  const p = e.target.closest(".pega"); if (p) { const f = $(".folha"), y0 = e.clientY, h0 = f.offsetHeight; arr.m = false; f.style.transition = "none"; const mv = x => { if (Math.abs(x.clientY - y0) > 6) arr.m = true; f.style.height = Math.max(120, Math.min(innerHeight - 60, h0 + y0 - x.clientY)) + "px"; }, up = x => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); f.style.transition = ""; if (arr.m) { const r = f.offsetHeight / innerHeight, d = y0 - x.clientY, a = +f.dataset.h; folha(d > 40 ? (r > .68 ? 2 : Math.max(1, a)) : d < -40 ? (r < .45 ? 0 : Math.min(1, a)) : a); setTimeout(() => arr.m = false, 60); } else f.style.height = ""; }; addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up); }
});
document.addEventListener("keydown", e => { if (e.target.closest?.(".barras")) { const p = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (p) { e.preventDefault(); S.toc = false; S.t = Math.max(0, Math.min(N() - 1, Math.round(S.t) + p)); mapa.pinta(); vivo(); } } });
function acha(q) { q = sem1(q.trim()); const r = [], ini = s => sem1(s).startsWith(q); if (q) { const f = l => l.filter(x => sem1(x.n).includes(q)).sort((a, b) => ini(b.n) - ini(a.n) || b.a - a.a); f(B.dist).slice(0, 6).forEach(d => r.push(`<button data-ir="${d.i}"><b>${esc(d.n)}</b><span>distrito, ${d.s ? GR[d.g].n : GC[d.gc][1]}</span></button>`)); f(B.mun.filter(m => m.a > 0)).slice(0, 10).forEach(m => r.push(`<button data-ir="${m.d}" data-m="${m.i}"><b>${esc(m.n)}, ${m.uf}</b><span>município, ${esc(B.dist[m.d].n)}</span></button>`)); }
  $("#res").innerHTML = r.join("") || `<p>${q ? "Nada com esse nome." : "Digite um distrito ou um município."}</p>`; }
$("#q").addEventListener("input", e => acha(e.target.value)); $("#busca").addEventListener("click", e => { const b = e.target.closest("[data-ir]"); if (b) { $("#busca").close(); if (rs()) { const x = B.dist[+b.dataset.ir]; S.cam = x.s ? "colheita" : "clima"; } irDis(+b.dataset.ir, b.dataset.m ? +b.dataset.m : null); if (S.mun != null && !pc.matches) folha(1); } });
$$("dialog").forEach(x => x.addEventListener("click", e => { if (e.target === x) x.close(); }));

document.addEventListener("change", e => { if (e.target.matches("[data-antes]")) { Mudou.usa(e.target.value); pinta(false); $("[data-antes]", R)?.focus(); } });

// ---- CSV ----
function csv() {
  const cols = [["Distrito", m => B.dist[m.d].n], ["Município", m => m.n], ["UF", m => m.uf], ["Área de soja (ha)", m => m.a], ["% colhido", m => m.c?.[B.H]], ["Colhido (ha)", m => m.ha?.[0]], ["% colhido em 7 dias", m => m.c?.[B.H + 1]], ["Colhido em 7 dias (ha)", m => m.ha?.[1]], ["Início (5%)", m => m.ini], ["Metade", m => m.met], ["Última imagem", m => m.ult], ["Confiança", m => CONF[m.conf]]], c = v => v == null ? "" : typeof v === "number" ? String(v).replace(".", ",") : '"' + String(v).replace(/"/g, '""') + '"';
  const ds = D() ? [D()] : rs() ? (Resumo.grupos()[S.reg]?.ds ?? B.dist).filter(d => d.s) : cl() ? B.dist.filter(d => d.s) : recorte(), txt = "\ufeff" + [cols.map(x => x[0]).join(";"), ...ds.flatMap(d => d.mun).filter(m => m.conf).map(m => cols.map(x => c(x[1](m))).join(";"))].join("\r\n"), a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv;charset=utf-8" })); a.download = `colheita_satelite_${D()?.id ?? (S.reg >= 0 && !cl() ? (rs() ? Resumo.grupos()[S.reg].k : RC[S.reg]) : "todos")}_${B.img}.csv`; document.body.append(a); a.click(); a.remove();
}

// ---- começo ----
try { tema = localStorage.getItem("tema_obs") === "light" ? "light" : "dark"; } catch { }
poeTema(tema);
R.innerHTML = `<div class="mp"></div><div class="rs" data-p="resumo"></div><div class="topo"><div class="l1"><img src="favicon.svg" alt="" width="30" height="30"><strong class="marca">Boletim agro</strong><div data-p="seg"></div><button class="ico png" data-exporta aria-label="Exportar em PNG ou PDF" title="Exportar">${IC.envia}<span>Exportar</span></button><button class="ico" data-busca aria-label="Buscar distrito ou município">${IC.busca}<span>Buscar distrito ou cidade</span></button></div><div data-p="reg"></div><div data-p="dis"></div></div><div class="zz"><button class="ico" data-z="1.500" aria-label="Aproximar">${IC.mais}</button><button class="ico" data-z=".667" aria-label="Afastar">${IC.menos}</button></div><div class="legf" data-p="leg"></div><div class="folha" data-h="0"><button class="pega" aria-label="Abrir ou fechar o painel"><i></i></button><div data-p="tempo"></div><div class="corpo"><div data-p="cab"></div><div data-p="nums"></div><div data-p="corpo"></div></div></div><button class="amp" data-ampl>Ampliar mapa</button><button class="tema" data-tema role="switch" aria-label="Tema escuro"><i></i>${IC.sol}${IC.lua}</button><p id="espera">Carregando o mapa…</p>`;
poeTema(tema); pc.addEventListener("change", () => { C = cores(tema); if (mapa) mapa.o.cor = C; if (B) pinta(true); });
const cartao = () => { const f = $(rs() ? ".rs" : ".folha"); return f.offsetLeft + f.offsetWidth; };                                         // no computador, onde o card termina e o mapa começa
const margem = () => pc.matches ? [70, 26, $(".legf").offsetHeight + 34, cartao() + 26] : [$(".topo").offsetTop + $(".topo").offsetHeight + 10, 12, parseFloat(getComputedStyle($(".legf")).bottom) + $(".legf").offsetHeight + 10, 12];
carrega().then(() => {
  Object.assign(S, leRota(), { t: B.H }); $("#espera").remove(); pinta(true); document.fonts?.ready.then(() => mapa ? mapa.v && mapa.monta() : (barra(), Resumo.fundo(S.reg, $(".rs", R), tema)));
  let lg = 0; new ResizeObserver(() => { const w = R.clientWidth; if (w !== lg) { lg = w; barra(); if (rs()) Resumo.fundo(S.reg, $(".rs", R), tema); } }).observe(R);
  addEventListener("popstate", () => { S.toc = false; vai({ ...leRota(), dia: -1 }, false); document.title = (D() || S.reg >= 0 ? nomeRec() + ", " : "") + S.cam + " - Boletim agro"; });
}).catch(e => { console.error(e); $("#espera").innerHTML = 'Não consegui carregar os dados. <button onclick="location.reload()">Tentar de novo</button>'; });
window.Boletim = { S, vai, irDis, toca, CORES, TEMPO, FX7, cChuva, diaN, htmlExtra, alertas, acoes, fontes, cores: () => C, get mapa() { return mapa; } };
}
