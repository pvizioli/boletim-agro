/* Monta window.SAFRA a partir de data/satelite e carrega o reporte. Também gera o HTML exportado (arquivo único, sem internet). */
(function () {
  const BASE = 'reporte/';
  const SCRIPTS = ['../vendor/three-bundle.min.js', 'core.js', 'comum.js', 'pagina.js'];
  const msg = t => { const e = document.getElementById('carga'); if (e) e.textContent = t; };
  const json = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
  const ACENTO = { Querencia: 'Querência', Cuiaba: 'Cuiabá', Rondonopolis: 'Rondonópolis', Goiania: 'Goiânia', Jatai: 'Jataí', Catalao: 'Catalão', Ijui: 'Ijuí', Ibiruba: 'Ibirubá', 'Santo Angelo': 'Santo Ângelo', 'Sao Gabriel': 'São Gabriel', 'Julio De Castilhos': 'Júlio de Castilhos', 'Julio de Castilhos': 'Júlio de Castilhos' };
  const MIN = ['de', 'do', 'da', 'dos', 'das', 'e', "d'oeste"];
  const cap = s => String(s).split(/\s+/).map((w, i) => i && MIN.includes(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  const dnome = s => { const n = cap(String(s).replace(/[-\s]*SOJA.*$/i, '').replace(/\s*&.*$/, '')); return ACENTO[n] || n; };
  const aneis = g => (g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]).map(p => p[0].slice(0, -1).map(([x, y]) => [Math.round(x * 1e3) / 1e3, Math.round(y * 1e3) / 1e3])).filter(r => r.length >= 3);

  // o que a rodada da semana anterior previa para cada data: é isso que se compara com o que o satélite viu depois
  function previa(hs, id, datas) {
    return datas.map((dt, i) => { if (!i || i > hs.length) return null; const p = hs[i - 1].previsao; if (!p || !p.distritos[id]) return null;
      const T = p.datas.map(x => Date.parse(x)), t = Date.parse(dt), c = p.distritos[id]; let k = T.findIndex(x => x >= t); if (k < 0) return null; if (!k) return c[0];
      return c[k - 1] + (c[k] - c[k - 1]) * (t - T[k - 1]) / (T[k] - T[k - 1]); });
  }

  async function montar() {
    msg('Carregando os dados do satélite…');
    const [col, geo, rs, hi] = await Promise.all([json('data/satelite/colheita.json'), json('data/satelite/municipios.geojson'), json('data/satelite/municipios_rs.geojson'), json('data/satelite/historico/index.json').catch(() => ({ datas: [] }))]);
    const inicioSafra = col.safra.slice(0, 4) + '-08-01';
    // um ponto por semana: rodadas extras (testes, reprocessamento) com menos de 5 dias até a seguinte ficam de fora
    const hd = []; let prox = Date.parse(col.data_imagens);
    for (const d of (hi.datas || []).filter(d => d >= inicioSafra && d < col.data_imagens).sort().reverse()) if (prox - Date.parse(d) >= 5 * 864e5) { hd.unshift(d); prox = Date.parse(d); }
    const hs = (await Promise.all(hd.map(d => json('data/satelite/historico/' + d + '.json').catch(() => null)))).filter(Boolean);
    const G = Object.fromEntries(geo.features.concat(rs.features).map(f => [String(f.properties.ibge), f.geometry]));
    const dist = col.distritos.map(d => ({
      id: d.id, nome: dnome(d.nome), reg: d.regional === 'CERO SOJA' ? 'cero' : d.regional === 'RS SOJA' ? 'rs' : 'go', area: d.area_ha,
      ini: d.inicio, q: d.quarto, m: d.metade, c: hs.map(h => h.distritos[d.id] ?? null).concat(d.curva), cp: previa(hs, d.id, hd.concat(col.datas_curva)), mae: d.teste.mae_inicio, maem: d.teste.mae_metade, prova: d.teste.provado !== false, nm: d.n_municipios, sat: 1
    }));
    const mun = [];
    for (const m of col.municipios) {
      const g = G[m.ibge]; if (!g) continue;
      mun.push({ i: m.ibge, n: cap(m.nome), uf: m.uf, d: m.distrito_id, a: m.area_ha, c: m.confianca === 'sem' ? null : hs.map(h => h.municipios[m.ibge] ?? null).concat(m.curva), cf: m.confianca, ini: m.inicio, me: m.metade, p: aneis(g) });
    }
    const drs = {}, lidos = new Set(dist.map(d => d.id));   // distrito do RS sem leitura nesta rodada aparece só com a área
    for (const f of rs.features) {
      const p = f.properties, k = p.distrito_id; if (lidos.has(k)) continue;
      const d = drs[k] || (drs[k] = { id: k, nome: dnome(p.distrito), reg: 'rs', area: 0, nm: 0, sat: 0, c: null });
      d.area += p.area_ha; d.nm++;
      mun.push({ i: p.ibge, n: cap(p.nome), uf: 'RS', d: k, a: p.area_ha, c: null, cf: 'rs', p: aneis(f.geometry) });
    }
    const S = {
      meta: { imagens: col.data_imagens, gerado: col.gerado_em, safra: col.safra, datas: hd.concat(col.datas_curva), erro_ini: col.metodo.erro_inicio_dias, erro_me: col.metodo.erro_metade_dias, semanas_vistas: hs.length + 1, rs_oficial: '' },
      reg: [{ id: 'cero', nome: 'CERO' }, { id: 'go', nome: 'Goiás e Catalão' }, { id: 'rs', nome: 'Rio Grande do Sul' }],
      dist: dist.concat(Object.values(drs).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'))), mun
    };
    // dado oficial do RS (Emater) já publicado pelo boletim
    try {
      const k = (dist.find(d => d.reg === 'rs') || Object.values(drs)[0] || {}).id; const lt = k && await json('data/out/' + k + '/latest.json'); const c = lt && lt.colheita;
      if (c && c.itens && c.itens[0]) { const it = c.itens[0], dr = c.data_referencia || '';
        S.meta.rs_oficial = /^\d{4}-\d\d-\d\d$/.test(dr) && dr >= inicioSafra ? `Emater/RS: ${it.pct_colhido ?? 0}% colhido no estado em ${dr.split('-').reverse().join('/')}.` : `Emater/RS ainda não publicou colheita da safra ${col.safra}${dr ? ' (último dado: ' + dr.split('-').reverse().join('/') + ')' : ''}.`; }
    } catch (e) { }
    return S;
  }
  function carregarScript(src) { return new Promise((ok, erro) => { const s = document.createElement('script'); s.src = BASE + src; s.onload = ok; s.onerror = () => erro(new Error('não carregou ' + src)); document.body.appendChild(s); }); }

  async function iniciar() {
    try {
      const S = await montar(); window.SAFRA_JSON = JSON.stringify(S); window.SAFRA = S;
      const h = location.hash.replace('#', ''); if (['cero', 'go', 'rs'].includes(h)) window.SAFRA_INI = { reg: h };
      msg('Carregando o mapa 3D…');
      document.getElementById('app').innerHTML = document.getElementById('tpl').innerHTML;
      for (const s of SCRIPTS) await carregarScript(s);
      const c = document.getElementById('carga'); if (c) c.remove();
      Rep.on(s => { const k = s.reg === 'all' ? '' : '#' + s.reg; if (location.hash !== k) history.replaceState(null, '', location.pathname + k); });
    } catch (e) { msg('Não foi possível abrir o reporte: ' + e.message); console.error(e); }
  }

  // arquivo único para enviar por e-mail: biblioteca, dados e código embutidos
  window.exportarReporte = async function (st) {
    const txt = u => fetch(BASE + u).then(r => { if (!r.ok) throw new Error(u); return r.text(); });
    const [css, ...js] = await Promise.all(['estilo.css', ...SCRIPTS].map(txt));
    const safe = s => s.replace(/<\/script/gi, '<\\/script');
    const ini = { reg: st.reg, dist: st.dist, w: st.w };
    const dados = window.SAFRA_JSON.replace(/</g, '\\u003c');
    const S = window.SAFRA, nome = st.dist ? 'distrito' : st.reg === 'all' ? 'todas' : st.reg;
    const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Colheita de soja ${S.meta.safra} · imagens até ${S.meta.imagens.split('-').reverse().join('/')}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<style>${css}</style></head><body class="exportado">
${document.getElementById('tpl').innerHTML}
<script>window.SAFRA=${dados};window.SAFRA_INI=${JSON.stringify(ini)};<\/script>
${js.map(j => '<script>' + safe(j) + '<\/script>').join('\n')}
</body></html>`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    a.download = `reporte-colheita-${nome}-${S.meta.imagens}.html`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  iniciar();
})();
