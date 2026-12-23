/* Página do reporte (modelo C, semana a semana). */
{
const R = Rep, { S, st, set, on, nf, ha, dia, esc, CL, DATAS, WCONF } = R;
R.controles(document.getElementById('ctl'));
const host = document.getElementById('mapa');
// aparelho sem 3D (WebGL desligado): a página segue com curva e tabelas, só sem o mapa
let mp = null;
try { mp = R.mapa(host); } catch (e) { host.replaceChildren(); const av = document.createElement('p'); av.className = 'nota'; av.style.cssText = 'padding:24px;margin:0'; av.textContent = 'Este aparelho não abre o mapa 3D. A curva e as tabelas abaixo têm os mesmos números.'; host.appendChild(av); }
R.curva(document.getElementById('curva'), { distritos: true });
document.getElementById('leg').innerHTML = R.legenda();
document.getElementById('rod').textContent = 'Estimativa por satélite (Sentinel-2): não substitui o dado oficial. Altura do município: quanto do território é soja.';
const tk = document.getElementById('ticks'); tk.style.gridTemplateColumns = `repeat(${DATAS.length},minmax(0,1fr))`;
tk.innerHTML = DATAS.map((d, i) => `<button type="button" data-w="${i}" class="${i <= WCONF ? 'conf' : ''}" aria-label="Semana de ${dia(d)}">${i % Math.ceil(DATAS.length / 8) ? '' : dia(d)}</button>`).join('');
tk.onclick = e => { const b = e.target.closest('[data-w]'); if (b) set({ w: +b.dataset.w }); };
let tm = null; const play = document.getElementById('play');
play.onclick = () => { if (tm) { clearInterval(tm); tm = null; play.textContent = '▶'; return; } if (st.w >= DATAS.length - 1) set({ w: 0 }); play.textContent = '❚❚'; tm = setInterval(() => { if (st.w >= DATAS.length - 1) { play.click(); return; } set({ w: st.w + 1 }); }, 1100); };
// impressão: quatro fotos do mapa em semanas diferentes
const p4 = document.getElementById('print4');
addEventListener('beforeprint', () => {
  if (!mp) return;
  const w0 = st.w, ws = [WCONF, WCONF + 3, WCONF + 6, WCONF + 9].map(w => Math.min(w, DATAS.length - 1));
  p4.innerHTML = ws.map(w => { set({ w }); const A = R.agg(); return `<figure><img src="${mp.foto('#eef3ee', '#0c1311')}" alt=""><figcaption>${esc(R.rotuloSemana(w))}${A.curva ? ' · ' + nf(A.curva[w], 1) + '% colhido' : ''}</figcaption></figure>`; }).join('');
  set({ w: w0 });
});
document.getElementById('imp').onclick = () => { try { print(); } catch (e) { } };
const bx = document.getElementById('baixar');
if (bx) bx.onclick = () => { bx.disabled = true; bx.textContent = 'Montando…'; R.exportar(st).catch(e => alert('Não foi possível baixar: ' + e.message)).finally(() => { bx.disabled = false; bx.textContent = 'Baixar HTML'; }); };
function mini() {
  document.getElementById('mini').innerHTML = R.distritosSel().map(d => {
    if (!d.sat) return `<div data-d="${d.id}"><b>${esc(d.nome)}</b><small>RS · ${ha(d.area)} · satélite no fim de janeiro</small><svg viewBox="0 0 100 30"></svg></div>`;
    const pts = d.c.map((p, i) => `${(i / (DATAS.length - 1) * 100).toFixed(1)},${(28 - p * .26).toFixed(1)}`).join(' '), xw = st.w / (DATAS.length - 1) * 100;
    return `<div data-d="${d.id}"><b>${esc(d.nome)}</b><small>${nf(d.c[st.w], 0)}% em ${dia(DATAS[st.w])} · metade ${dia(d.m)}</small><svg viewBox="0 0 100 30" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${CL[R.classe({ c: d.c }, st.w)].c}" stroke-width="2" vector-effect="non-scaling-stroke"/><line x1="${xw}" x2="${xw}" y1="0" y2="30" stroke="currentColor" stroke-dasharray="1 2" vector-effect="non-scaling-stroke" opacity=".6"/></svg></div>`;
  }).join('');
}
document.getElementById('mini').onclick = e => { const b = e.target.closest('[data-d]'); if (b) set({ dist: b.dataset.d === st.dist ? '' : b.dataset.d }); };
function render() {
  const A = R.agg(), M = R.manchete(), w = st.w;
  document.getElementById('mt').textContent = M.t; document.getElementById('ms').textContent = M.s;
  tk.querySelectorAll('[data-w]').forEach(b => b.classList.toggle('on', +b.dataset.w === w));
  document.getElementById('hw').textContent = `${R.nomeSel()} · ${R.rotuloSemana(w)}`;
  document.getElementById('hp').textContent = A.curva ? nf(A.curva[w], 1) + '%' : '–';
  document.getElementById('hs').textContent = A.curva ? `${ha(A.haW[w])} colhidos de ${ha(A.areaSat)}` + (w < DATAS.length - 1 ? `; ${ha(A.haW[w + 1] - A.haW[w])} na semana seguinte` : '') : 'RS sem leitura do satélite até a calibração';
  document.getElementById('ss').innerHTML = A.curva ? `<thead><tr><th>Semana</th><th class="n">Previsto</th><th class="n">Satélite</th><th class="n">Na semana</th></tr></thead><tbody>` +
    DATAS.map((d, i) => `<tr class="${i === w ? 'on' : ''}"><td>${dia(d)}</td><td class="n">${i <= WCONF ? (A.previa[i] == null ? '–' : nf(A.previa[i], 1) + '%') : nf(A.curva[i], 1) + '%'}</td><td class="n">${i <= WCONF ? nf(A.curva[i], 1) + '%' : '<span class="nota">a confirmar</span>'}</td><td class="n">${i ? ha(A.haW[i] - A.haW[i - 1]) : '–'}</td></tr>`).join('') + '</tbody>'
    : '<tbody><tr><td class="nota">Sem curva por satélite para o RS ainda.</td></tr></tbody>';
  const rb = document.getElementById('rsbox'); rb.hidden = !A.rs.length;
  rb.innerHTML = `<h2>Rio Grande do Sul</h2><p class="nota" style="margin:0">Satélite ainda não calibrado no Sul (soja depois de trigo e aveia, colheita de março a maio). Até o fim de janeiro o RS aparece com a área de soja e sem número de satélite. ${esc(S.meta.rs_oficial)}</p>`;
  mini();
}
on(render); render();
}
