/* Controles comuns: chips de regional, distrito, semana. */
(function () {
  const R = window.Rep, { S, st, set, on, esc, dia, DATAS, WCONF } = R;
  R.controles = function (box) {
    const chips = box.querySelector('[data-chips]'), sel = box.querySelector('[data-dist]'), rng = box.querySelector('[data-sem]'), out = box.querySelector('[data-semout]');
    if (chips) {
      chips.innerHTML = [['all', 'Todas'], ...S.reg.map(r => [r.id, r.nome])].map(([id, n]) => `<button type="button" class="chip" data-r="${id}" aria-pressed="${st.reg === id}">${esc(n)}</button>`).join('');
      chips.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) set({ reg: b.dataset.r }); });
    }
    const fillSel = () => {
      if (!sel) return;
      const ds = S.dist.filter(d => st.reg === 'all' || d.reg === st.reg).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
      sel.innerHTML = `<option value="">Todos os distritos</option>` + ds.map(d => `<option value="${d.id}"${st.dist === d.id ? ' selected' : ''}>${esc(d.nome)}</option>`).join('');
    };
    if (sel) sel.addEventListener('change', () => set({ dist: sel.value }));
    if (rng) { rng.max = DATAS.length - 1; rng.value = st.w; rng.addEventListener('input', () => set({ w: +rng.value })); }
    const upd = (s, old) => {
      if (chips) chips.querySelectorAll('[data-r]').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === s.reg));
      if (!old || s.reg !== old.reg) fillSel();
      if (rng) rng.value = s.w;
      if (out) out.textContent = R.rotuloSemana(s.w);
    };
    on(upd); upd(st);
  };
  R.rotuloSemana = w => `${dia(DATAS[w])} · ${w <= WCONF ? 'visto no satélite' : 'previsto'}`;
  R.manchete = function () {
    const A = R.agg(), n = R.nomeSel();
    if (!A.curva) return { t: `${n}: sem leitura do satélite nesta semana`, s: `São ${R.nf(A.nMun)} municípios e ${R.ha(A.area)} de soja. A colheita no RS costuma ir de março a maio; por enquanto o mapa mostra só a área.` };
    const p = A.curva[WCONF];
    let s = `Início (5%) previsto em ${dia(A.ini)} e metade em ${dia(A.me)}, com erro de cerca de ${R.nf(A.mae || S.meta.erro_ini, 0)} dias contra ${A.sat.every(d => d.reg === 'rs') ? 'a Emater/RS' : A.sat.some(d => d.reg === 'rs') ? 'o Imea no MT e a Emater/RS' : 'o Imea no MT'}.`;
    const semProva = A.sat.filter(d => !d.prova);
    if (semProva.length) s += semProva.length === 1 && A.sat.length === 1 ? ' Neste distrito a leitura ainda não venceu o calendário da Emater.' : ` Leitura ainda em prova em ${semProva.map(d => d.nome).join(', ')}.`;
    if (A.rs.length) s += ` O RS (${R.ha(A.rs.reduce((a, d) => a + d.area, 0))}) sem leitura nesta semana fica fora das contas.`;
    return { t: `${n}: ${R.nf(p, 1)}% colhido até ${dia(S.meta.imagens)}`, s };
  };
})();
(function () {
  const R = window.Rep, { st, DATAS, WCONF, dia, nf, ha } = R;
  // fatos automáticos para o texto do relatório
  R.fatos = function () {
    const A = R.agg(), L = R.linhas().filter(l => l.sat), f = [];
    if (!A.curva) return f;
    const sem = A.haW.slice(1).map((x, i) => x - A.haW[i]); const ip = sem.indexOf(Math.max(...sem));
    f.push(`A semana mais pesada deve ser a que termina em ${dia(DATAS[ip + 1])}, com ${ha(sem[ip])} colhidos.`);
    if (L.length > 1) {
      const o = [...L].sort((a, b) => a.ini.localeCompare(b.ini));
      f.push(`${o[0].nome} começa primeiro (${dia(o[0].ini)}); ${o[o.length - 1].nome} por último (${dia(o[o.length - 1].ini)}).`);
    }
    const w = st.w; if (w < DATAS.length - 1) f.push(`Entre ${dia(DATAS[w])} e ${dia(DATAS[w + 1])} a previsão é colher ${ha(A.haW[w + 1] - A.haW[w])}.`);
    return f;
  };
  // municípios que mais colhem na semana seguinte à selecionada
  R.proxMun = function (n = 12) {
    const w = Math.min(st.w, DATAS.length - 2);
    return R.munSel().filter(m => m.c).map(m => ({ m, ha: (m.c[w + 1] - m.c[w]) / 100 * m.a, p: m.c[w + 1] }))
      .filter(x => x.ha > 0).sort((a, b) => b.ha - a.ha).slice(0, n);
  };
})();

window.Rep.exportar = st => window.exportarReporte ? window.exportarReporte(st) : Promise.reject(new Error('disponível só no portal'));
