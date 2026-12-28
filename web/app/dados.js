// Junta os arquivos do boletim no formato que o mapa usa. Nada aqui calcula colheita: só lê o que já vem pronto.
"use strict";
const NOMES = { querencia_soja_ics: "Querência", cuiaba_soja: "Cuiabá", rondonopolis_soja_ics: "Rondonópolis", goiania_soja_ics: "Goiânia", jatai_soja: "Jataí", catalao_soja_ics: "Catalão", ijui_soja: "Ijuí", ibiruba_soja: "Ibirubá", santo_angelo_soja: "Santo Ângelo", sao_gabriel_soja: "São Gabriel", julio_de_castilhos_soja: "Júlio de Castilhos", chapeco_soja: "Chapecó", maringa_soja: "Maringá", sao_paulo_soja_ics: "São Paulo", uberlandia_soja_ics: "Uberlândia", cornelio_procop_soja: "Cornélio Procópio", luis_e_mag_soja_ics: "Luís Eduardo", campo_mourao_soja: "Campo Mourão" };
const cap = s => String(s ?? "").toLowerCase().replace(/(^|[\s/(\-'])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/ (De|Do|Da|Dos|Das|E) /g, m => m.toLowerCase());
const dnome = (id, n) => NOMES[id] ?? cap(String(n).replace(/[-\s]*SOJA.*$/i, "").replace(/\s*&.*$/, ""));
const pega = u => fetch(u, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
const hojeISO = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

async function carrega() {
  const tenta = u => pega(u).catch(e => { console.warn(u, e.message); return null; });
  const [malha, idx, cm, brasil, sat, prev, cal, hi] = await Promise.all([pega("data/malha.json"), pega("data/out/index.json"), pega("data/out/clima_municipios.json"), tenta("data/out/clima_brasil.json"), tenta("data/satelite/colheita.json"), tenta("api/previsao").then(p => p?.regionais && p.distritos ? p : null), tenta("data/calendario.json"), tenta("data/satelite/historico/index.json")]);
  // semanas já vistas entram antes de hoje, uma por semana, como no reporte
  let sem = sat?.datas_curva ?? [], hs = [], ant = [];
  if (sat) {
    ant = (await Promise.all((hi?.datas ?? []).filter(d => d >= sat.safra.slice(0, 4) + "-09-01" && d < sat.data_imagens).sort().map(d => tenta("data/satelite/historico/" + d + ".json").then(j => j && { d, j })))).filter(Boolean);
    let prox = Date.parse(sat.data_imagens); for (const h of ant.slice().reverse()) if (h.d >= sat.safra.slice(0, 4) + "-12-01" && prox - Date.parse(h.d) >= 5 * 864e5) { hs.unshift(h); prox = Date.parse(h.d); }
    sem = hs.map(h => h.d).concat(sem);
  } else if (cal) sem = Array.from({ length: 24 }, (_, i) => new Date(Date.parse(cal.inicio) + i * 7 * 864e5).toISOString().slice(0, 10));
  const H = hs.length, antes = (k, id) => { let u = 0; return hs.map(h => u = h.j[k]?.[id] ?? u); };                                       // semana sem leitura repete a anterior
  const curva = (x, k, id) => { if (!x?.curva || x.pct_colhido == null) return null; const c = x.curva.map(v => v ?? 0); c[0] = x.pct_colhido; c[1] = x.pct_7d; return antes(k, id).map(v => Math.min(v, c[0])).concat(c); };
  const doCal = id => { const c = cal?.distritos[id]; if (!c) return null; const z = Date.parse(cal.inicio); return sem.map(s => { const x = Math.max(0, (Date.parse(s) - z) / 6048e5), i = Math.floor(x); return i >= c.length - 1 ? c.at(-1) : c[i] + (c[i + 1] - c[i]) * (x - i); }); };
  const S = new Map((sat?.distritos ?? []).map(d => [d.id, d])), P = new Map((prev?.distritos ?? []).map(d => [d.id, d])), M = new Map((sat?.municipios ?? []).map(m => [String(m.ibge) + m.distrito_id, m]));
  const porId = new Map(idx.regionais.flatMap(r => r.distritos.map(d => [d.id, { ...d, reg: r.nome }])));
  const dist = cm.distritos.map((id, i) => {
    const b = porId.get(id), s = S.get(id), p = P.get(id), reg = b?.reg ?? "", c = s ? curva(s, "distritos", id) : doCal(id);
    return { i, id, n: dnome(id, b?.nome ?? id), reg, gc: Math.max(0, GC.findIndex(g => g[0] === reg.replace(/ SOJA$/, ""))), g: reg === "CERO SOJA" ? 0 : reg === "RS SOJA" ? 2 : 1, uf: (b?.ufs ?? []).join(", "), s: !!(s && c), p: s?.teste?.provado !== false, c, ini: s?.inicio, m: s?.metade, h: s && c ? [s.ha_colhido, s.ha_7d] : null, sat: s, prev: p, a: 0, mun: [] };
  });
  const mun = cm.municipios.map((x, i) => {
    const d = dist[x[3]], s = M.get(x[0] + d.id), m = { i, id: x[0], n: cap(x[1]), uf: x[2], d: x[3], a: s?.area_ha || x[4] || 0, c: curva(s, "municipios", x[0]), ini: s?.inicio, met: s?.metade, conf: s?.confianca, nota: s?.confianca_nota, ult: s?.ultima_imagem, ha: s && [s.ha_colhido, s.ha_7d], cl: x[5]?.every(z => z[1] != null && z[2] != null) ? x[5] : null };
    d.mun.push(m); return m;
  });
  for (const d of dist) {
    d.a = d.sat?.area_ha || d.prev?.area_ha || d.mun.reduce((s, m) => s + m.a, 0); d.sc = d.prev?.sc_ha ?? null;
    const v = d.mun.filter(m => m.cl); d.cl = v.length ? cm.dias.map((_, k) => { const o = [0, 1, 2, 3].map(j => v.reduce((s, m) => s + (m.cl[k][j] ?? 0), 0) / v.length), t = {}; v.forEach(m => t[m.cl[k][4]] = (t[m.cl[k][4]] ?? 0) + 1); o[4] = +Object.entries(t).sort((a, b) => b[1] - a[1])[0][0]; return o; }) : null;   // média simples dos municípios, como no PNG
    d.ch7 = d.cl ? d.cl.reduce((s, x) => s + x[0], 0) : 0;
  }
  const hj = cm.dias.indexOf(hojeISO());
  abre({ dist, mun, sem, H, ant, dias: cm.dias, tempos: cm.tempos, hj: Math.max(0, hj), temHoje: hj >= 0, img: sat?.data_imagens, sat, prev, idx, avisos: brasil?.avisos ?? [], gerado: cm.gerado_em }, malha);
}
