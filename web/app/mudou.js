// O que mudou na previsão da colheita: compara a leitura nova com uma anterior do histórico. As curvas chegam prontas; aqui só se comparam datas.
"use strict";
{
const DIAS = 3;                                                                                                                            // régua: medida em 1.065 semanas de três safras. 1 dia: rumo confirmado em 65%, 2 dias: 75%, 3 dias: 81%, desfeito na semana seguinte em 4%
// só se compara leitura feita com a mesma conta. As de antes da marca valem pela hora em que foram geradas
const ATUAL = { desde: "2026-12-24T11:00:00Z", geral: "d6cd2e61", rs: "f7b41029" };
const marca = (x, g) => (x.conta ?? (x.gerado_em >= ATUAL.desde ? ATUAL : null))?.[g === 2 ? "rs" : "geral"] ?? "antiga";
const longe = h => Date.parse(B.img) - Date.parse(h.d) >= 5 * 864e5, tem = (h, ds) => ds.length > 0 && ds.every(d => h.j.previsao?.distritos?.[d.id]);
const igual = (h, ds) => ds.every(d => marca(h.j, d.g) === marca(B.sat, d.g));
let escolha = null; const usa = d => escolha = d;
const opcoes = ds => B.ant.filter(h => tem(h, ds)).reverse(), padrao = ds => { const l = opcoes(ds); return l.find(h => h.d === escolha) ?? l.find(h => longe(h) && igual(h, ds)) ?? l.find(longe) ?? l[0] ?? null; };
const noDia = (c, ds, s) => { const t = Date.parse(s), n = ds.length - 1; if (t <= Date.parse(ds[0])) return c[0]; if (t >= Date.parse(ds[n])) return c[n]; const i = ds.findIndex(x => Date.parse(x) > t) - 1, a = Date.parse(ds[i]); return c[i] + (c[i + 1] - c[i]) * (t - a) / (Date.parse(ds[i + 1]) - a); };
function compara(ds, h = padrao(ds)) {
  if (!h || !B.sat || !ds.length) return null; const p = h.j.previsao, A = ds.reduce((s, d) => s + d.a, 0) || 1, c = p.datas.map((_, k) => ds.reduce((s, d) => s + p.distritos[d.id][k] * d.a, 0) / A), um = ds.length === 1 ? ds[0].id : null;
  const K = conta(ds), q = K.c[B.H] < 50 ? 50 : 90, novo = q === 50 ? K.met : quando(K.c, B.sem, 90), velho = (q === 50 && h.j.metade?.[um]) || quando(c, p.datas, q), n = novo && velho && K.c[B.H] < 90 ? Math.round((Date.parse(novo) - Date.parse(velho)) / 864e5) : null;
  return { h, q, novo, velho, n, c, datas: p.datas, mesma: igual(h, ds), est: n == null ? "" : n <= -DIAS ? "adiantou" : n >= DIAS ? "atrasou" : "manteve" };
}
const dias = n => Math.abs(n) + (Math.abs(n) === 1 ? " dia" : " dias"), marco = q => q === 50 ? "metade da colheita" : "marca de 90% colhido", mudado = x => x?.mesma && x.est && x.est !== "manteve";
const selo = ds => { const x = compara(ds); return mudado(x) ? `<em class="mv ${x.est}">${x.est} ${dias(x.n)}</em>` : ""; };
const frase = ds => { const x = compara(ds); return mudado(x) ? `<em class="mv ${x.est}">${x.est[0].toUpperCase() + x.est.slice(1)} ${dias(x.n)}</em>: a ${marco(x.q)} foi de ${dm(x.velho)} para ${dm(x.novo)}.` : ""; };
const curta = ds => { const x = compara(ds); return !x?.mesma || !x.est ? "" : mudado(x) ? `<em class="mv ${x.est}">${x.est[0].toUpperCase() + x.est.slice(1)} ${dias(x.n)}</em> desde ${dm(x.h.d)}.` : `Manteve a data desde ${dm(x.h.d)}.`; };
const lista = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " e " + l.at(-1);
function contagem(l) {                                                                                                                     // quantos distritos adiantaram, atrasaram e mantiveram
  const v = l.map(d => [d, compara([d])]).filter(([, x]) => x?.mesma && x.est); if (!v.length) return null; const de = e => v.filter(([, x]) => x.est === e).map(([d]) => d.n);
  return { h: v[0][1].h, adiantou: de("adiantou"), atrasou: de("atrasou"), manteve: de("manteve") };
}
const quantos = (n, a, b) => n ? [`${n} ${n > 1 ? b : a}`] : [];
const contaTxt = l => { const r = contagem(l); if (!r) return ""; const v = [["adiantou", "adiantou", "adiantaram"], ["atrasou", "atrasou", "atrasaram"], ["manteve", "manteve a data", "mantiveram a data"]].filter(([e]) => r[e].length).map(([e, a, b], i) => { const n = r[e].length; return `${n} ${i ? "" : n > 1 ? "distritos " : "distrito "}${n > 1 ? b : a}`; }); return `Desde ${dm(r.h.d)}, ${lista(v)}.`; };

// previsão anterior por semana, pontilhada atrás das barras
function barras(k, ds) {
  const x = compara(ds); if (!x) return ""; const c = B.sem.map(s => noDia(x.c, x.datas, s)), t = Math.max(...k.ha) || 1, i0 = Math.max(0, B.sem.findIndex(s => s >= x.h.d));
  const y = k.ha.map((_, i) => 100 - Math.min(104, 100 * k.a * (c[i + 1] - c[i]) / 100 / t)), p = y.map((v, i) => i < i0 ? "" : `${i === i0 ? "M" : "L"}${i + .5} ${v.toFixed(1)}`).join("");
  return `<svg class="ant" viewBox="0 0 ${N()} 100" preserveAspectRatio="none" aria-hidden="true"><path d="${p}"/></svg><span class="la${k.pico < N() / 2 ? " dir" : ""}"><i class="tr"></i>previsão de ${dm(x.h.d)}</span>`;
}

// curva: a nova na frente, a anterior pontilhada atrás
const W = 360, HT = 178, X0 = 34, X1 = 352, Y0 = 12, Y1 = 150;
function curva(K, x) {
  const ini = B.sem.find((s, i) => (K.c[i + 1] ?? 100) >= 1 || noDia(x.c, x.datas, B.sem[i + 1] ?? s) >= 1) ?? B.sem[0], f = B.sem.findIndex((s, i) => K.c[i] >= 99 && noDia(x.c, x.datas, s) >= 99), fim = B.sem[f < 0 ? N() : f], a = Date.parse(ini), b = Date.parse(fim);
  const px = s => X0 + (Date.parse(s) - a) / (b - a) * (X1 - X0), py = v => Y1 - v / 100 * (Y1 - Y0), so = B.sem.filter(s => s >= ini && s <= fim), va = so.filter(s => s >= x.datas[0]), cam = (l, g) => l.map((s, i) => (i ? "L" : "M") + px(s).toFixed(1) + " " + py(g(s)).toFixed(1)).join("");
  const nova = s => noDia(K.c, B.sem, s), velha = s => noDia(x.c, x.datas, s), ms = []; for (let d = new Date(a); +d <= b; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) if (d.getUTCDate() === 1 || +d === a) ms.push(d.toISOString().slice(0, 10));
  const mk = (s, g, c) => s && s >= ini && s <= fim ? `<circle class="${c}" cx="${px(s).toFixed(1)}" cy="${py(g).toFixed(1)}" r="4.500"/>` : "", rot = ms.filter((s, i) => i || (ms[1] ? px(ms[1]) - px(s) > 34 : true));
  return `<svg class="cv" viewBox="0 0 ${W} ${HT}" role="img" aria-label="Porcentagem colhida, semana a semana. ${x.novo && x.velho ? `A leitura nova chega à ${marco(x.q)} em ${dm(x.novo)}; a de ${dm(x.h.d)}, em ${dm(x.velho)}.` : ""}" data-a="${ini}" data-b="${fim}">
  ${[0, 50, 100].map(v => `<path class="gr" d="M${X0} ${py(v)}H${X1}"/><text x="${X0 - 6}" y="${py(v) + 4}" text-anchor="end">${v}%</text>`).join("")}${rot.map(s => `<text x="${px(s).toFixed(1)}" y="${HT - 8}" text-anchor="${px(s) < X0 + 12 ? "start" : px(s) > X1 - 14 ? "end" : "middle"}">${MES[+s.slice(5, 7) - 1]}</text>`).join("")}
  <path class="velha" d="${cam(va, velha)}"/><path class="nova" d="${cam(so, nova)}"/>${mk(x.velho, x.q, "pv")}${mk(x.novo, x.q, "pn")}<path class="mira" d=""/></svg>`;
}
let vivo = null;
function html(K, ds) {
  const l = opcoes(ds), x = compara(ds); vivo = null;
  if (!x) return `<section class="mud"><h2>O que mudou na previsão</h2><p>A comparação começa na próxima leitura, na quarta-feira.</p></section>`;
  const r = ds.length > 1 ? contagem(ds) : null, nomes = (e, v) => v.length ? `<p><em class="mv ${e}">${e === "adiantou" ? (v.length > 1 ? "Adiantaram" : "Adiantou") : v.length > 1 ? "Atrasaram" : "Atrasou"}</em> ${esc(lista(v))}.</p>` : "";
  const v = !x.mesma ? `<p>${r ? "Em parte dos distritos, a" : "A"} leitura de ${dm(x.h.d)} foi feita com outra conta. A diferença entre as curvas ${r ? "da soma " : ""}não quer dizer que a lavoura adiantou ou atrasou.</p>`
    : !x.est ? "<p>A colheita está no fim: não há mais data para comparar.</p>" : x.est === "manteve" ? `<p><b>Manteve.</b> A ${marco(x.q)} segue em ${dm(x.novo)}${x.n ? `. Era ${dm(x.velho)}, e ${dias(x.n)} é a variação normal da conta` : ""}.</p>` : `<p>${frase(ds)}</p>`;
  vivo = { K, x };
  return `<section class="mud"><h2>O que mudou na previsão</h2>${v}${r ? nomes("adiantou", r.adiantou) + nomes("atrasou", r.atrasou) + (r.manteve.length ? `<p class="pe">${r.manteve.length === ds.length && ds.length > 1 ? "Todos os distritos mantiveram a data" : quantos(r.manteve.length, "distrito manteve a data", "distritos mantiveram a data")}.</p>` : "") : ""}
  <div class="lgm"><span><i class="ch"></i>Nova, ${dm(B.img)}</span><label><i class="tr"></i>Anterior, <select data-antes${x.mesma ? "" : ' class="lg"'} aria-label="Leitura anterior para comparar">${l.map(h => `<option value="${h.d}"${h === x.h ? " selected" : ""}>${dm(h.d)}${igual(h, ds) ? "" : ", outra conta"}</option>`).join("")}</select></label></div>${curva(K, x)}<p class="pe lei" aria-live="polite">Toque no gráfico para ler uma data.</p></section>`;
}
const regra = () => B.ant.length ? `<p><b>Adiantou, atrasou ou manteve:</b> compara a data da metade da colheita com a da leitura anterior e só conta quando ela anda ${DIAS} dias ou mais. Nas três últimas safras, mudança desse tamanho apareceu em 8% das semanas, e em 8 de cada 10 vezes o próprio satélite confirmou o rumo até a metade da colheita. Abaixo disso a data vai e volta. Depois que a metade sai, vale a data dos 90%. Leitura feita com outra conta fica no histórico, mas não diz se adiantou ou atrasou.</p>` : "";
function le(e) {                                                                                                                           // toque ou mouse na curva: lê as duas previsões no dia
  const s = e.target.closest?.(".cv"); if (!s || !vivo) return; const r = s.getBoundingClientRect(), a = Date.parse(s.dataset.a), b = Date.parse(s.dataset.b), u = Math.max(0, Math.min(1, ((e.clientX - r.left) / r.width * W - X0) / (X1 - X0))), t = a + Math.round(u * (b - a) / 864e5) * 864e5, d = new Date(t).toISOString().slice(0, 10), { K, x } = vivo, px = X0 + (t - a) / (b - a) * (X1 - X0);
  $(".mira", s).setAttribute("d", `M${px.toFixed(1)} ${Y0}V${Y1}`); const o = s.parentNode.querySelector(".lei"); o.innerHTML = `Em ${dm(d)}: <b>${pct(noDia(K.c, B.sem, d))}</b> na nova${d >= x.datas[0] ? ` e <b>${pct(noDia(x.c, x.datas, d))}</b> na anterior` : ""}.`;
}
document.addEventListener("pointerdown", le); document.addEventListener("pointermove", le);
window.Mudou = { DIAS, compara, selo, curta, conta: contaTxt, contagem, barras, html, regra, usa, marca };
}
