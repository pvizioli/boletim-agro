// Aba Resumo: Brasil e cada regional lado a lado, com clima e colheita. Usa as contas de motor.js; aqui só junta e desenha.
"use strict";
{
const X = () => window.Boletim, soma = (l, f) => l.reduce((s, x) => s + f(x), 0);
// cada distrito entra num grupo só, como no PDF. Sem satélite, ficam as cinco regionais do clima
const GRP = [["cero", "CERO", "CERO", d => d.s && d.g === 0], ["goias", "CERL-GO", "CERL-GO", d => d.s && d.g === 1], ["rs", "RSSO", "RSSO", d => d.s && d.g === 2], ["cerl", "CERL, fora de Goiás", "CERL fora de GO", d => !d.s && d.gc === 1], ["centro", "Centro, sem Catalão", "Centro", d => !d.s && d.gc === 2], ["prsc", "PR e SC", "PR e SC", d => !d.s && d.gc === 3]];
const KC = ["cero", "cerl", "centro", "prsc", "rs"], KS = ["cero", "goias", "rs"];
let lista = null; const grupos = () => lista ??= (B.sat ? GRP : GC.map((g, i) => [KC[i], g[1], g[1], d => d.gc === i])).map(([k, n, c, f]) => ({ k, n, curto: c, ds: B.dist.filter(f) })).filter(g => g.ds.length);
const de = (cam, reg) => reg < 0 ? -1 : grupos().findIndex(g => g.k === (cam === "clima" ? KC : KS)[reg]);                               // regional das outras abas para cá
const para = (cam, i) => i < 0 ? -1 : cam === "clima" ? { cero: 0, goias: 1, cerl: 1, centro: 2, prsc: 3, rs: 4 }[grupos()[i].k] : KS.indexOf(grupos()[i].k);
const doDis = d => grupos().findIndex(g => g.ds.includes(d));

function junta(n, ds, x) {
  const v = ds.filter(d => d.cl), A = soma(v, d => d.a) || 1, sat = ds.filter(d => d.s), o = { n, ds, sat, a: soma(ds, d => d.a), ...x };
  if (v.length) { o.cl = B.dias.map((_, i) => { const t = {}; v.forEach(d => t[d.cl[i][4]] = (t[d.cl[i][4]] ?? 0) + d.a); return [0, 1, 2].map(j => soma(v, d => d.cl[i][j] * d.a) / A).concat(+Object.entries(t).sort((a, b) => b[1] - a[1])[0][0]); }); o.ch = soma(o.cl, z => z[0]); }
  if (sat.length) { o.K = conta(sat); o.pri = sat.slice().sort((a, b) => a.ini < b.ini ? -1 : 1)[0]; }
  return o;
}
const mm = v => nf(v) + " mm", cor = v => X().cChuva(v, false), alt = (v, t) => Math.max(6, 100 * v / t).toFixed(0);
const barra = K => { const c = X().cores(), a = K.c[B.H], b = K.c[B.H + 1] - a; return `<span class="pg" role="img" aria-label="${pct(a)} colhido" style="background:${c.pe}">${a > 0 ? `<i style="width:${a}%;background:${c.col}"></i>` : ""}${b > 0 ? `<i style="width:${b}%;background:${c.sai}"></i>` : ""}</span>`; };
const anda = x => { const p = x.K.c[B.H]; return p >= 99.5 ? "colheita encerrada" : `${x.K.ha[B.H] > 0 ? "saem " + ha(x.K.ha[B.H]) : "começa " + dm(x.pri.ini)}<br>metade ${dm(x.K.met)}${Mudou.selo(x.sat)}`; };
function frase(x, L) {
  const m = L.filter(l => l.cl).sort((a, b) => b.ch - a.ch)[0], p = x.K?.c[B.H], q = x.pri, h = hojeISO();
  return (m ? `Chove mais em ${esc(m.n)}, ${mm(m.ch)} em 7 dias. ` : "") + (!x.K ? (B.sat ? "Aqui o boletim ainda não lê a colheita por satélite." : "A leitura da colheita está fora do ar agora.") : p >= 95 ? "A colheita está no fim." : p >= 50 ? "A colheita já passou da metade da área." : p >= 5 || q.ini <= h ? `A metade da área sai até ${dm(x.K.met)}.` : `A colheita começa por ${esc(q.n)}, em ${dm(q.ini)}.`);
}
function linha(x, alto) {
  const h = x.cl?.[B.hj], hj = B.temHoje ? "hoje" : X().diaN(B.hj), em = x.d && !x.d.p ? ' <em class="prova">em prova</em>' : "";
  return `<button ${x.d ? `data-rdis="${x.d.i}"` : `data-reg="${x.i}"`}><span class="nm"><span${x.d ? ' class="dn"' : ""}>${esc(x.n)}${em}</span><small>${ha(x.a)}</small></span>${x.cl ? `<span class="cx"><b>${mm(x.ch)}</b><span class="b7" role="img" aria-label="Chuva por dia: ${x.cl.map((z, i) => X().diaN(i) + " " + mm(z[0])).join(", ")}">${x.cl.map(z => `<i style="height:${alt(z[0], alto)}%;background:${cor(z[0])}"></i>`).join("")}</span><span>${hj} <em class="tmx">${nf(h[1])}°</em> <em class="tmn">${nf(h[2])}°</em></span></span>` : '<span class="cx so">Sem previsão do tempo agora</span>'}${x.K ? `<span class="cx"><b>${pct(x.K.c[B.H])}</b>${barra(x.K)}<span>${anda(x)}</span></span>` : '<span class="cx so">Sem leitura de colheita</span>'}</button>`;
}
function html(reg) {
  const g = grupos()[reg], x = junta(g?.n ?? "Brasil", g?.ds ?? B.dist), c = X().cores(), H = B.H;
  const L = g ? g.ds.map(d => junta(d.n, [d], { d })).sort((a, b) => a.K ? (a.pri.ini < b.pri.ini ? -1 : 1) : (b.ch ?? 0) - (a.ch ?? 0)) : grupos().map((v, i) => junta(v.n, v.ds, { i }));
  const alto = Math.max(15, ...L.flatMap(l => l.cl?.map(z => z[0]) ?? [])), topo = x.cl && Math.max(8, ...x.cl.map(z => z[0])), uf = g && { uf: [...new Set(g.ds.flatMap(d => d.uf.split(", ")))].join(", ") };
  const kp = x.K && `<section><p class="tt2">Colheita até ${dm(B.img)}</p><div class="kpi"><div><b class="g">${pct(x.K.c[H])}</b><span>colhido</span></div>${x.K.ha[H] > 0 ? `<div><b>${ha(x.K.ha[H])}</b><span>saem de ${faixa(H)}</span></div>` : x.K.c[H] < 5 ? `<div><b>${dm(x.pri.ini)}</b><span>começa</span></div>` : ""}<div><b>${dm(x.K.met)}</b><span>metade</span>${Mudou.selo(x.sat)}</div></div>${barra(x.K)}<div class="kpi m8"><div><b>${faixa(x.K.pico)}</b><span>semana mais cheia</span></div><div><b>${dm(quando(x.K.c, B.sem, 90))}</b><span>chega a 90%</span></div></div></section>`;
  const cl = x.cl && `<section><p class="tt2">Clima de ${dm(B.dias[0])} a ${dm(B.dias.at(-1))}: ${mm(x.ch)} de chuva</p><div class="s7">${x.cl.map((z, i) => `<div><span${i === B.hj && B.temHoje ? ' class="hj"' : ""}>${X().diaN(i)}</span>${X().TEMPO[B.tempos[z[3]]] ?? X().TEMPO.nuvem}<b class="tmx">${nf(z[1])}°</b><b class="tmn">${nf(z[2])}°</b><u><i style="height:${alt(z[0], topo)}%;background:${cor(z[0])}"></i></u><small>${nf(z[0], z[0] < 9.95 ? 1 : 0)} mm</small></div>`).join("")}</div></section>`;
  return `<div class="palco"><canvas aria-hidden="true"></canvas><div class="hc"><h1>${esc(x.n)}</h1><p class="sub">${frase(x, L)}</p>${B.avisos.length ? X().alertas(uf) : ""}<div class="blocos">${kp || ""}${cl || ""}</div></div></div>
  <div class="cp"><h2>${g ? "Por distrito" : "Por regional"}</h2>${x.K ? `<div class="legr"><span><i style="background:${c.col}"></i>colhido</span><span><i style="background:${c.sai}"></i>sai na semana</span><span><i style="background:${c.pe}"></i>em pé</span></div>` : ""}<div class="pl">${L.map(l => linha(l, alto)).join("")}</div>
  <p class="pe">${x.K && x.sat.length < x.ds.length ? `A colheita soma os ${x.sat.length} distritos com satélite, ${ha(x.K.a)} de soja. ` : ""}Temperatura e chuva são médias pesadas pela área de soja.${B.avisos.length ? "" : " Nenhum alerta do INMET ativo nos estados do boletim."}</p>${X().acoes()}${X().fontes()}</div>`;
}
// o mapa de fundo é um desenho parado: chuva em 7 dias, com os vizinhos apagados
let feito = "", pede = 0;
function fundo(reg, el, tema) {
  cancelAnimationFrame(pede); pede = requestAnimationFrame(() => {
    // no computador o mapa fica parado atrás, à direita do card; no celular, no alto da página, atrás do destaque
    const pc = matchMedia("(min-width:1000px)").matches, p = pc ? $(".mp") : $(".palco", el), hc = $(".hc", el); let cv = $("canvas", p); if (pc && !cv) p.append(cv = document.createElement("canvas")); if (!pc) $(".mp").textContent = "";
    if (!cv || !p.clientWidth) return; const w = p.clientWidth, h = p.offsetHeight, y = hc.offsetTop, dir = el.offsetLeft + el.offsetWidth, chave = [reg, tema, w, h, dir].join(); if (feito === chave && cv.width > 1) return; feito = chave;
    const t0 = $(".topo").offsetTop + $(".topo").offsetHeight, g = grupos()[reg], ids = new Set((g?.ds ?? B.dist).map(d => d.i)), meu = m => ids.has(m.d), alvo = B.mun.filter(m => m.b && m.a > 3000 && meu(m));
    const mg = pc ? [70, 26, 40, dir + 26] : g ? [t0 + 8, 16, h - y + 8, 16] : [t0 - 22, 8, Math.max(60, h - y - 210), 8], C = X().cores(), dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.8e6 / (w * h)));
    const off = document.createElement("div"); off.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px`; document.body.append(off);
    const faz = dentro => { const m = new Mapa(off, { cor: C, dpr, larg: () => pc ? w - dir : w, margem: () => mg, estado: () => ({ clima: true, reg: g ? 0 : -1, dis: null, mun: null, t: 0, dia: -1, hj: B.hj, perto: false, corChuva: (v, s) => X().cChuva(v, s, C), dentro }) }); m.enquadra(alvo); m.rot = []; m.pinta(true); return m; };
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const q = cv.getContext("2d");
    if (g) { const o = faz(m => !meu(m)); q.drawImage(o.fundo, 0, 0); q.globalAlpha = .3; q.drawImage(o.cv, 0, 0); q.globalAlpha = 1; o.fim(); const m = faz(meu); q.drawImage(m.cv, 0, 0); m.fim(); } else { const m = faz(() => true); q.drawImage(m.fundo, 0, 0); q.drawImage(m.cv, 0, 0); m.fim(); }
    off.remove();
  });
}
const solta = el => { cancelAnimationFrame(pede); for (const c of [$("canvas", el), $(".mp canvas")]) if (c) c.width = c.height = 0; feito = ""; };                      // devolve a memória ao sair da aba
window.Resumo = { grupos, de, para, doDis, html, fundo, solta };
}
