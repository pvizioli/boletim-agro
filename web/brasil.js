/* Resumo do Brasil em Clima e em Colheita, para quem ainda não escolheu distrito.
   Clima: data/out/clima_brasil.json. Colheita: data/satelite/resumo.json (satélite, só parte dos distritos). */
(function () {
  'use strict';
  var guarda = {};
  function busca(k, url) {
    if (!guarda[k]) guarda[k] = carregaJSON(url + '?t=' + Math.floor(Date.now() / 60000)).catch(function (e) { delete guarda[k]; throw e; });
    return guarda[k];
  }
  function n(v, c) { return v == null ? '-' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c || 0, maximumFractionDigits: c || 0 }); }
  function pct(v) { return v == null ? '-' : (v > 0 && v < 0.1 ? '&lt;0,1%' : n(v, v < 10 ? 1 : 0) + '%'); }
  function dia(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '-'; }
  function ha(v) { return v >= 1e6 ? n(v / 1e6, 1) + ' mi ha' : (v >= 1e3 ? n(v / 1e3) + ' mil ha' : n(v) + ' ha'); }
  function soma(L, f) { return L.reduce(function (s, x) { return s + (f(x) || 0); }, 0); }
  function nome(d) { return escX(window.Movel ? Movel.nome(d.nome) : d.nome); }
  function reg(r) { return escX(String(r || '').replace(/ SOJA$/, '')); }
  function grupos(L) { var g = {}, o = []; L.forEach(function (d) { if (!g[d.regional]) { g[d.regional] = []; o.push(d.regional); } g[d.regional].push(d); }); return o.map(function (k) { return { nome: k, ds: g[k] }; }); }
  function cab(t, s) { return '<div class="maptitle serif br-t">' + t + '</div><p class="br-s">' + s + '</p>'; }
  function linha(d, a, b, c) { return '<button class="br-l" onclick="selDistrito(\'' + d.id + '\')"><span class="nm">' + nome(d) + '</span><span>' + a + '</span><span>' + b + '</span><span>' + c + '</span></button>'; }
  function tabela(tit, cols, corpo) { return '<div class="panel br-p"><div class="stitle">' + tit + '</div><div class="br-h"><span>' + cols.join('</span><span>') + '</span></div>' + corpo + '</div>'; }
  function grupo(t, a, b, c, ls) { return '<details class="br-g"><summary class="br-l"><span class="nm">' + t + '</span><span>' + a + '</span><span>' + b + '</span><span>' + c + '</span></summary>' + ls + '</details>'; }

  function clima(j) {
    var L = j.distritos || []; if (!L.length) throw new Error('sem dado de clima');
    var ar = soma(L, function (d) { return d.area_ha; });
    var med = function (X) { var a = soma(X, function (d) { return d.area_ha; }); return a ? soma(X, function (d) { return d.chuva7 * d.area_ha; }) / a : soma(X, function (d) { return d.chuva7; }) / X.length; };
    var ext = function (X, k, s) { return X.filter(function (d) { return d[k]; }).map(function (d) { return d[k]; }).sort(function (a, b) { return s * (a.v - b.v); })[0] || {}; };
    var q = ext(L, 'tmax', -1), f = ext(L, 'tmin', 1), ord = L.slice().sort(function (a, b) { return b.chuva7 - a.chuva7; });
    var onde = function (x) { return x.mun ? escX(Movel.nome(x.mun)) + ', ' + escX(x.uf) : ''; };
    var gr = function (x) { return x && x.v != null ? Math.round(x.v) + '&deg;' : '-'; };
    var lin = function (d) { return linha(d, n(d.chuva7) + ' mm', gr(d.tmax), gr(d.tmin)); };
    var h = cab('Clima no Brasil', 'Previs&atilde;o de ' + dia(L[0].de) + ' a ' + dia(L[0].ate) + ' nos ' + L.length + ' distritos de soja. Toque num distrito para abrir o clima dele.');
    h += '<div class="kpis">' + kpi('sky', icoGota(18), 'Chuva pr&oacute;x. 7 dias', n(med(L)) + ' mm', 'm&eacute;dia dos distritos, pela &aacute;rea de soja')
      + kpi('brand', icoGota(18), 'Mais seco', n(ord[ord.length - 1].chuva7) + ' mm', nome(ord[ord.length - 1]) + ', em 7 dias')
      + kpi('tmax', icoTermo(18, 'currentColor'), 'Maior m&aacute;xima hoje', gr(q), onde(q)) + kpi('tmin', icoTermo(18, 'currentColor'), 'Menor m&iacute;nima hoje', gr(f), onde(f)) + '</div>';
    var av = j.avisos || [];
    if (av.length) av.slice(0, 6).forEach(function (a) { h += '<div class="alert"><div class="ico">' + icoAviso(20) + '</div><div><span class="t">' + escX(a.evento) + '</span>' + (a.severidade ? ' - ' + escX(a.severidade) : '') + '<div class="d">' + escX((a.ufs || []).join(', ')) + '</div></div></div>'; });
    else h += '<div class="alert empty"><div class="ico">' + icoCheck(20) + '</div><div><span class="t">Sem alertas ativos</span><div class="d">Nenhum aviso do INMET vigente nos estados do boletim.</div></div></div>';
    var cols = ['Distrito', 'Chuva 7 dias', 'M&aacute;x. hoje', 'M&iacute;n. hoje'];
    h += tabela('Onde chove mais', cols, ord.slice(0, 5).map(lin).join(''));
    h += tabela('Onde chove menos', cols, ord.slice(-5).reverse().map(lin).join(''));
    h += tabela('Por regional', ['Regional'].concat(cols.slice(1)), grupos(L).map(function (g) {
      return grupo(reg(g.nome), n(med(g.ds)) + ' mm', gr(ext(g.ds, 'tmax', -1)), gr(ext(g.ds, 'tmin', 1)), g.ds.slice().sort(function (a, b) { return b.chuva7 - a.chuva7; }).map(lin).join(''));
    }).join(''));
    return h + '<p class="br-n">M&aacute;xima e m&iacute;nima: extremos entre os munic&iacute;pios. Fonte: NASA GEOS FP, previs&atilde;o experimental. Atualizado em ' + fmtData(j.gerado_em) + '.</p>';
  }

  var ROT = { 'CERL SOJA': 'CERL Goi&aacute;s', 'CENTRO SOJA': 'Catal&atilde;o' };
  function colheita(j) {
    var L = j.distritos || []; if (!L.length) throw new Error('sem leitura do satélite');
    var R = INDEX && INDEX.resumo && INDEX.resumo.nacional, tot = R && R.area_soja_ha, A = function (X) { return soma(X, function (d) { return d.area_ha; }); };
    var c = function (X) { return 100 * soma(X, function (d) { return d.ha_colhido; }) / A(X); }, c7 = function (X) { return 100 * soma(X, function (d) { return d.ha_7d; }) / A(X); };
    var lin = function (d) { return linha(d, pct(d.pct_colhido), pct(d.pct_7d), dia(d.metade)); };
    // metade da regional: curva dos distritos somada pela área, com a data interpolada entre duas semanas
    var meio = function (X) {
      var D = j.datas_curva || [], C = D.map(function (_, i) { return soma(X, function (d) { return (d.curva || [])[i] * d.area_ha; }) / A(X); });
      for (var i = 1; i < C.length; i++) if (C[i] >= 50 && C[i - 1] < 50) { var t0 = Date.parse(D[i - 1]), t1 = Date.parse(D[i]); return new Date(Math.ceil((t0 + (t1 - t0) * (50 - C[i - 1]) / (C[i] - C[i - 1])) / 864e5) * 864e5).toISOString(); }
      return '';
    };
    var h = cab('Colheita da soja ' + escX(String(j.safra || '').replace(/^20/, '')), 'N&atilde;o &eacute; o Brasil todo: o sat&eacute;lite l&ecirc; os distritos do CERO, de Goi&aacute;s, de Catal&atilde;o e do RS' + (tot ? ', ' + n(A(L) / 1e6, 1) + ' dos ' + n(tot / 1e6, 1) + ' mi ha de soja do boletim' : '') + '. Toque num distrito para abrir a colheita dele.');
    var prox = L.slice().sort(function (a, b) { return a.inicio < b.inicio ? -1 : 1; })[0];
    h += '<div class="kpis">' + kpi('emerald', icoBroto(18, 'currentColor'), 'Colhido at&eacute; ' + dia(j.data_imagens), pct(c(L)), ha(soma(L, function (d) { return d.ha_colhido; })) + ' na &aacute;rea lida')
      + kpi('sky', icoBroto(18, 'currentColor'), 'Pr&oacute;ximos 7 dias', ha(soma(L, function (d) { return d.ha_a_colher_7d; })), 'a colher, previsto')
      + kpi('brand', icoMapa(18, 'currentColor'), 'Primeiro a chegar a 5%', dia(prox.inicio), nome(prox) + ', previsto')
      + kpi('brand', icoMapa(18, 'currentColor'), 'Distritos com leitura', L.length + '<span class="br-de"> de ' + (INDEX.total_distritos || '-') + '</span>', 'os demais ainda sem sat&eacute;lite') + '</div>';
    h += tabela('Por regional', ['Regional', 'Colhido', 'Em 7 dias', 'Metade'], grupos(L).map(function (g) {
      return grupo(ROT[g.nome] || reg(g.nome), pct(c(g.ds)), pct(c7(g.ds)), dia(meio(g.ds)), g.ds.slice().sort(function (a, b) { return b.pct_colhido - a.pct_colhido; }).map(lin).join(''));
    }).join(''));
    return h + '<p class="br-n">Em 7 dias: total j&aacute; colhido daqui a uma semana, previsto. Metade: data prevista para 50% colhido. Estimativa por sat&eacute;lite (Sentinel-2), n&atilde;o substitui o dado oficial.</p><a class="btn-print br-b" href="colheita.html">Ver por munic&iacute;pio</a>';
  }

  // cartão da tela inicial e aba Colheita do distrito: a safra atual vem do satélite, onde ele já lê
  function preenche() {
    var v = document.getElementById('fase-v'), s = document.getElementById('fase-s'), c = document.getElementById('colh-sat'); if (!v && !c && !document.getElementById('colh-fonte')) return;
    window.Brasil.dados.satelite().then(function (j) {
      if (v) {
        var L = (j.distritos || []).filter(function (d) { return !nav.regional || d.regional === nav.regional; }), a = soma(L, function (d) { return d.area_ha; });
        v.innerHTML = a ? pct(100 * soma(L, function (d) { return d.ha_colhido; }) / a) : 'Sem leitura';
        s.innerHTML = a ? 'colhido at&eacute; ' + dia(j.data_imagens) + ', s&oacute; nos ' + L.length + ' distritos com sat&eacute;lite' : 'o sat&eacute;lite ainda n&atilde;o l&ecirc; esta regional';
      }
      if (c) {
        var d = (j.distritos || []).filter(function (x) { return x.id === c.getAttribute('data-id'); })[0];
        c.innerHTML = d ? '<div class="kpis">' + kpi('emerald', icoBroto(18, 'currentColor'), 'Colhido at&eacute; ' + dia(j.data_imagens), pct(d.pct_colhido), ha(d.ha_colhido) + ' de ' + ha(d.area_ha))
          + kpi('sky', icoBroto(18, 'currentColor'), 'Pr&oacute;ximos 7 dias', ha(d.ha_a_colher_7d), 'a colher, previsto') + kpi('brand', icoMapa(18, 'currentColor'), 'Chega a 5%', dia(d.inicio), 'previsto')
          + kpi('brand', icoMapa(18, 'currentColor'), 'Chega &agrave; metade', dia(d.metade), 'previsto') + '</div><p class="br-n">Safra 26/27. Estimativa por sat&eacute;lite (Sentinel-2), n&atilde;o substitui o dado oficial.</p><a class="btn-print br-b" href="colheita.html#/d/' + d.id + '">Ver por munic&iacute;pio</a>'
          : '<div class="soon"><div class="tag">Safra 26/27</div><div style="font-family:Fraunces,serif;font-size:21px;color:var(--mut);margin-bottom:8px">Sem leitura da colheita ainda</div><p style="max-width:560px;margin:0 auto;font-size:14px;line-height:1.6">O sat&eacute;lite ainda n&atilde;o l&ecirc; este distrito, e n&atilde;o h&aacute; dado oficial da 26/27 aqui no boletim.</p></div>';
      }
      var fo = document.getElementById('colh-fonte');
      if (fo && (j.distritos || []).some(function (x) { return x.id === fo.getAttribute('data-id'); }))
        fo.innerHTML = '<div class="fonte-row"><span class="fl">Colheita</span><span class="ff">Sentinel-2</span><span class="fe">sat&eacute;lite, safra 26/27</span><span class="fd">' + dia(j.data_imagens) + '</span></div>';
    }).catch(function () {
      if (s) s.innerHTML = 'leitura do sat&eacute;lite indispon&iacute;vel agora';
      if (c) c.innerHTML = '<div class="soon">A leitura do sat&eacute;lite n&atilde;o carregou. Tente de novo em alguns minutos.</div>';
    });
  }

  window.Brasil = {
    preenche: preenche,
    dados: { satelite: function () { return busca('sat', 'data/satelite/resumo.json'); } },
    mostra: function (v, k) {
      v.innerHTML = '<div class="loading">Carregando o resumo do Brasil...</div>';
      (k === 'clima' ? busca('clima', 'data/out/clima_brasil.json').then(clima) : this.dados.satelite().then(colheita)).then(function (h) {
        if (visao !== k || nav.distrito) return;
        v.innerHTML = '<div class="br">' + h + '</div>';
      }).catch(function () {
        if (visao === k && !nav.distrito) v.innerHTML = '<div class="soon"><div class="tag">Sem dado agora</div><p style="margin:0;font-size:14px">N&atilde;o consegui carregar o resumo do Brasil. Escolha um distrito em Distritos ou tente de novo em alguns minutos.</p></div>';
      });
    }
  };
})();
