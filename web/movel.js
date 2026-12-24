/* Boletim Clima & Colheita — celular: menu inferior + resumo do distrito em PNG.
   Usado por index.html e colheita.html. Sem dependencias. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var PAGINA = 'boletim';            // 'boletim' (index) ou 'satelite' (colheita.html)
  var estado = { distrito: null, tab: 'clima', visao: null };  // visao: resumo do Brasil aberto ('clima' ou 'colheita')

  // ---------- icones (traço 2, 24px) ----------
  var I = {
    inicio: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    busca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    clima: '<circle cx="9" cy="9" r="3.4"/><path d="M9 2.5v1.6M3.6 9H2M4.4 4.4l1.1 1.1M13.6 4.4l-1.1 1.1"/><path d="M8 19h9.5a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.4 1.3A3 3 0 0 0 8 19z"/>',
    colheita: '<path d="M12 21V11"/><path d="M12 13c-4 0-6.5-2.5-6.5-6.5 4 0 6.5 2.5 6.5 6.5zM12 11c3.3 0 5.5-2 5.5-5.5-3.3 0-5.5 2-5.5 5.5z"/><path d="M6 21h12"/>',
    satelite: '<path d="m13.5 6.5 4-4 4 4-4 4zM2.5 17.5l4-4 4 4-4 4z"/><path d="m8.5 11.5 4 4M10.5 9.5l4 4"/><path d="M16 16a3 3 0 0 0 3-3"/><path d="M16 19.5a6.5 6.5 0 0 0 6.5-6.5"/>',
    share: '<path d="M12 3v12"/><path d="m7.5 7.5 4.5-4.5 4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  function ico(k, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 24) + '" height="' + (s || 24) + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg>'; }

  // ---------- acoes ----------
  function noBoletim() { return PAGINA === 'boletim'; }
  function vaiBoletim(hash, abrir) {
    if (abrir) { try { sessionStorage.setItem('movel_abrir', abrir); } catch (e) {} }
    location.href = '/' + (hash || '');
  }
  var A = {
    inicio: function () { if (noBoletim() && window.voltarBrasil) { fechaFolhas(); window.voltarBrasil(); } else vaiBoletim('#/'); },
    distritos: function () {
      if (noBoletim() && window.toggleNav) { fechaFolhas(); var s = $('sidebar'); if (s && !s.classList.contains('aberta')) window.toggleNav(); else if (window.fecharNav) window.fecharNav(); sincroniza(); }
      else vaiBoletim(estado.distrito ? '#/d/' + estado.distrito : '#/', 'distritos');
    },
    clima: function () { abaDistrito('clima'); },
    colheita: function () { abaDistrito('colheita'); },
    satelite: function () { if (PAGINA === 'satelite') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; } location.href = '/colheita.html' + (estado.distrito ? '#/d/' + estado.distrito : ''); },
    png: function () { abreExportar(); }
  };
  function abaDistrito(tab) {
    if (!estado.distrito) {   // sem distrito escolhido: resumo do Brasil na aba tocada
      if (noBoletim() && window.verBrasil) { fechaFolhas(); window.verBrasil(tab); } else vaiBoletim('#/' + tab);
      return;
    }
    if (noBoletim() && window.setTab) { fechaFolhas(); if (window.fecharNav) window.fecharNav(); window.setTab(tab); window.scrollTo(0, 0); }
    else vaiBoletim('#/d/' + estado.distrito, 'tab:' + tab);
  }

  // ---------- menu ----------
  var ITENS = [['inicio', 'Início'], ['distritos', 'Distritos', 'busca'], ['clima', 'Clima'], ['colheita', 'Colheita'], ['satelite', 'Satélite']];
  function ativo(k) {
    var aberta = $('sidebar') && $('sidebar').classList.contains('aberta');
    if (k === 'distritos') return !!aberta;
    if (aberta) return false;
    if (PAGINA === 'satelite') return k === 'satelite';
    var aba = estado.distrito ? estado.tab : estado.visao;
    if (k === 'inicio') return !estado.distrito && !estado.visao;
    if (k === 'clima' || k === 'colheita') return aba === k;
    return false;
  }
  function montaMenu() {

    var nav = $('mnav');
    if (!nav) { nav = document.createElement('nav'); nav.id = 'mnav'; nav.setAttribute('aria-label', 'Menu principal'); document.body.appendChild(nav); }
    nav.className = 'mnav';
    var h = '<div class="mnav-bar">';
    ITENS.forEach(function (it) {
      var k = it[0], on = ativo(k), icone = it[2] || k;
      h += '<button type="button" class="mnav-it' + (on ? ' on' : '') + '" data-a="' + k + '"' + (on ? ' aria-current="page"' : '') + '>' + ico(icone, 22) + '<span>' + esc(it[1]) + '</span></button>';
    });
    h += '</div>';
    nav.innerHTML = h;
  }
  function sincroniza() { if ($('mnav')) montaMenu(); }
  function botaoTopo() {
    if ($('mpng')) return;
    var alvo = document.querySelector('.head-right > div') || document.querySelector('.head-right');
    if (!alvo) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'mpng'; b.className = 'theme-btn mpng'; b.setAttribute('data-a', 'png'); b.title = 'Resumo do distrito em PNG';
    b.innerHTML = ico('share', 16) + '<span>PNG</span>';
    alvo.insertBefore(b, alvo.firstChild);
  }

  // ---------- folhas (bottom sheets) ----------
  function fundo(on) {
    var f = $('mfundo');
    if (!f) { f = document.createElement('div'); f.id = 'mfundo'; f.className = 'mfundo'; f.addEventListener('click', function () { fechaFolhas(); if (window.fecharNav) window.fecharNav(); sincroniza(); }); document.body.appendChild(f); }
    f.classList.toggle('on', !!on);
  }
  function folha(id, html) {
    var s = $(id);
    if (!s) { s = document.createElement('section'); s.id = id; s.className = 'mfolha'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); document.body.appendChild(s); }
    s.innerHTML = '<div class="mfolha-pega"></div>' + html;
    requestAnimationFrame(function () { s.classList.add('on'); fundo(true); });
    return s;
  }
  function fechaFolhas() {
    ['mmais', 'mexp'].forEach(function (id) { var s = $(id); if (s) s.classList.remove('on'); });
    var sb = $('sidebar'); fundo(sb && sb.classList.contains('aberta'));
  }

  // ---------- dados para o PNG ----------
  var cacheJ = {};
  function json(url) {
    if (cacheJ[url]) return cacheJ[url];
    cacheJ[url] = fetch(url + (url.indexOf('?') < 0 ? '?t=' : '&t=') + Math.floor(Date.now() / 60000), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status + ' em ' + url); return r.json(); });
    cacheJ[url].catch(function () { delete cacheJ[url]; });
    return cacheJ[url];
  }
  var ACENTO = { Querencia: 'Querência', Cuiaba: 'Cuiabá', Rondonopolis: 'Rondonópolis', 'Sao Gabriel': 'São Gabriel', Ijui: 'Ijuí', Goiania: 'Goiânia', Jatai: 'Jataí', Chapeco: 'Chapecó', Catalao: 'Catalão', 'Santo Angelo': 'Santo Ângelo', Ibiruba: 'Ibirubá', Maringa: 'Maringá', 'Sao Paulo': 'São Paulo', Uberlandia: 'Uberlândia', 'Cornelio Procop': 'Cornélio Procópio', 'Luis E Mag': 'Luís Eduardo Magalhães', 'Julio De Castilhos': 'Júlio de Castilhos' };
  function cap(s) { return String(s || '').toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, function (m, a, b) { return a + b.toUpperCase(); }).replace(/\b(De|Da|Do|Dos|Das|E)\b/g, function (w) { return w.toLowerCase(); }); }
  function dnome(s) { var n = cap(String(s).replace(/[-\s]*SOJA.*$/i, '').replace(/\s*&.*$/, '').replace(/_/g, ' ')); return ACENTO[n] || ACENTO[n.replace(/\b(de|e)\b/g, function (w) { return w[0].toUpperCase() + w.slice(1); })] || n; }
  function hojeISO() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function dt(iso) { return new Date(iso + 'T12:00:00'); }
  function diaMes(iso) { if (!iso) return '–'; var d = dt(iso); return d.getDate() + ' ' + MES[d.getMonth()]; }
  function num(n, c) { return Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: c || 0, maximumFractionDigits: c || 0 }); }
  function pct(v) { if (v == null) return '–'; if (v <= 0) return '0%'; if (v < 0.1) return '<0,1%'; return num(v, v < 10 ? 1 : 0) + '%'; }
  function area(ha) { if (ha >= 1e6) return num(ha / 1e6, 2) + ' Mha'; if (ha >= 1e3) return num(ha / 1e3, 0) + ' mil ha'; return num(ha) + ' ha'; }
  function moda(a) { var c = {}, b = null; a.forEach(function (x) { c[x] = (c[x] || 0) + 1; if (b == null || c[x] > c[b]) b = x; }); return b; }

  function dadosDistrito(id) {
    return Promise.all([json('data/out/' + id + '/latest.json'), json('data/satelite/colheita.json').catch(function () { return null; })]).then(function (r) {
      var d = r[0], sat = r[1], ms = (d.municipios || []).filter(function (m) { return m.clima && m.clima.previsao_7d && m.clima.previsao_7d.length; });
      var hoje = hojeISO(), datas = [];
      ms.forEach(function (m) { m.clima.previsao_7d.forEach(function (p) { if (p.data >= hoje && datas.indexOf(p.data) < 0) datas.push(p.data); }); });
      datas.sort();
      if (!datas.length && ms.length) datas = ms[0].clima.previsao_7d.map(function (p) { return p.data; });
      var dias = datas.slice(0, 7).map(function (data) {
        var xs = []; ms.forEach(function (m) { m.clima.previsao_7d.forEach(function (p) { if (p.data === data) xs.push(p); }); });
        var med = function (k) { var v = xs.filter(function (p) { return p[k] != null; }); return v.length ? v.reduce(function (s, p) { return s + p[k]; }, 0) / v.length : null; };
        var chuva = med('precip_mm'), prob = med('prob_chuva');
        return { data: data, tmax: med('tmax'), tmin: med('tmin'), chuva: chuva, prob: prob, tempo: moda(xs.map(function (p) { return p.tempo; })), vento: med('vento_kmh'), seco: chuva != null && chuva < 2, n: xs.length };
      });
      var sd = null, smun = [];
      if (sat && sat.distritos) { sd = sat.distritos.filter(function (x) { return x.id === id; })[0] || null; if (sd) smun = (sat.municipios || []).filter(function (m) { return m.distrito_id === id; }); }
      var muni = (d.municipios || []).map(function (m) {
        var f = (m.clima && m.clima.previsao_7d) || [], fu = f.filter(function (p) { return p.data >= (dias[0] ? dias[0].data : ''); });
        var s = smun.filter(function (x) { return String(x.ibge) === String(m.ibge); })[0];
        return { nome: cap(m.nome), uf: m.uf, hoje: fu[0] || null, chuva7: fu.reduce(function (a, p) { return a + (p.precip_mm || 0); }, 0), sat: s || null, area: (s && s.area_ha) || m.area_soja_ha || 0 };
      }).sort(function (a, b) { return (b.area || 0) - (a.area || 0); });
      var c = d.colheita || {}, oficial = (c.itens || [])[0] || null;
      return { id: id, nome: dnome(d.distrito.nome), ufs: (d.distrito.ufs && d.distrito.ufs.length ? d.distrito.ufs : [d.distrito.uf]).join(' · '), regional: d.distrito.regional, gerado: d.gerado_em, nMun: (d.municipios || []).length, dias: dias, muni: muni, sat: sd, satMeta: sat, oficial: oficial, colhFonte: c.fonte };
    });
  }

  // ---------- desenho em canvas ----------
  var PAL = {
    dark: { bg: '#0b1410', panel: '#12211a', panel2: '#0e1b15', border: '#1f3a2c', tx: '#e6efe8', mut: '#9bb3a5', dim: '#6f8a7c', brand: '#46b27a', brandL: '#7dd1a4', amber: '#f2b630', sky: '#38bdf8', skyBar: '#2b8fc4', max: '#e8a48f', min: '#8fbcae', track: '#1a2e24' },
    light: { bg: '#e9eee2', panel: '#ffffff', panel2: '#eef2e8', border: '#d4ddc9', tx: '#13201a', mut: '#39483f', dim: '#53645a', brand: '#2f7d54', brandL: '#236343', amber: '#b3690a', sky: '#0b6ea8', skyBar: '#3a8fc6', max: '#b06b62', min: '#4f897a', track: '#e1e8da' }
  };
  var F = { serif: "Fraunces, Georgia, serif", sans: "'IBM Plex Sans', system-ui, sans-serif", mono: "'IBM Plex Mono', ui-monospace, monospace" };
  function fontes() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(['400 80px Fraunces', '500 80px Fraunces', '400 30px "IBM Plex Sans"', '600 30px "IBM Plex Sans"', '500 24px "IBM Plex Mono"'].map(function (f) { return document.fonts.load(f).catch(function () {}); }));
  }
  var ICT = {
    sol: function (c) { return '<circle cx="24" cy="24" r="9" fill="' + c.amber + '"/><g stroke="' + c.amber + '" stroke-width="3" stroke-linecap="round"><path d="M24 4v5M24 39v5M4 24h5M39 24h5M9.9 9.9l3.5 3.5M34.6 34.6l3.5 3.5M9.9 38.1l3.5-3.5M34.6 13.4l3.5-3.5"/></g>'; },
    nuvem: function (c, x) { return '<path d="M14 36h20a7.5 7.5 0 0 0 .6-15A10.5 10.5 0 0 0 14.6 23 6.6 6.6 0 0 0 14 36z" fill="' + (x || c.mut) + '"/>'; },
    gotas: function (c, n) { var s = ''; for (var i = 0; i < n; i++) s += '<path d="M' + (16 + i * 8) + ' 40l-2.5 5" stroke="' + c.sky + '" stroke-width="3" stroke-linecap="round"/>'; return s; }
  };
  function svgTempo(t, c) {
    var g;
    if (t === 'sol') g = ICT.sol(c);
    else if (t === 'parcial') g = '<g transform="translate(-5 -6) scale(.8)">' + ICT.sol(c) + '</g>' + ICT.nuvem(c, c.mut);
    else if (t === 'chuva' || t === 'garoa') g = '<g transform="translate(0 -5)">' + ICT.nuvem(c) + '</g>' + ICT.gotas(c, t === 'chuva' ? 3 : 2);
    else if (t === 'trovoada') g = '<g transform="translate(0 -5)">' + ICT.nuvem(c, c.dim) + '</g><path d="M25 31l-5 8h5l-3 7 8-10h-5l3-5z" fill="' + c.amber + '"/>';
    else if (t === 'neblina') g = '<g stroke="' + c.mut + '" stroke-width="3" stroke-linecap="round"><path d="M10 18h28M6 25h36M10 32h28M14 39h20"/></g>';
    else g = ICT.nuvem(c);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96">' + g + '</svg>';
  }
  function carregaIcones(c) {
    var ts = ['sol', 'parcial', 'nuvem', 'chuva', 'garoa', 'trovoada', 'neblina'], out = {};
    return Promise.all(ts.map(function (t) {
      return new Promise(function (ok) { var im = new Image(); im.onload = function () { out[t] = im; ok(); }; im.onerror = function () { ok(); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgTempo(t, c)); });
    })).then(function () { return out; });
  }
  function rr(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, h / 2, w / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function tx(g, s, x, y, font, cor, al, base) { g.font = font; g.fillStyle = cor; g.textAlign = al || 'left'; g.textBaseline = base || 'alphabetic'; g.fillText(s, x, y); return g.measureText(s).width; }
  function txEsp(g, s, x, y, font, cor, esp) { g.font = font; g.fillStyle = cor; g.textAlign = 'left'; var cx = x; for (var i = 0; i < s.length; i++) { g.fillText(s[i], cx, y); cx += g.measureText(s[i]).width + esp; } return cx - x; }
  function icone(g, ic, t, x, y, s) { var im = ic[t] || ic.nuvem; if (im) g.drawImage(im, x, y, s, s); }
  function rotTempo(t) { return { sol: 'Sol', parcial: 'Sol e nuvens', nuvem: 'Nublado', neblina: 'Neblina', garoa: 'Garoa', chuva: 'Chuva', trovoada: 'Trovoada' }[t] || '–'; }
  function semana(iso, i) { return i === 0 ? 'hoje' : SEM[dt(iso).getDay()]; }
  function gr(v) { return v == null ? '–' : Math.round(v) + '°'; }
  function mm(v) { return v == null ? '–' : (v < 0.5 ? '0' : num(v, v < 10 ? 1 : 0)) + ' mm'; }

  function cabecalho(g, c, D, W, y, compacto) {
    g.fillStyle = c.brand; g.fillRect(64, y, 6, compacto ? 30 : 36);
    txEsp(g, 'CLIMA & COLHEITA', 90, y + (compacto ? 24 : 28), '500 ' + (compacto ? 22 : 25) + 'px ' + F.mono, c.brand, compacto ? 5 : 6);
    var hd = dt(hojeISO());
    tx(g, hd.getDate() + ' ' + MES[hd.getMonth()] + ' ' + hd.getFullYear(), W - 64, y + (compacto ? 24 : 28), '500 ' + (compacto ? 22 : 25) + 'px ' + F.mono, c.mut, 'right');
    var ty = y + (compacto ? 108 : 132);
    tx(g, D.nome, 60, ty, '400 ' + (compacto ? 84 : 104) + 'px ' + F.serif, c.tx);
    tx(g, D.ufs + ' · ' + D.nMun + ' municípios' + (D.sat ? ' · ' + area(D.sat.area_ha) + ' de soja' : ''), 64, ty + (compacto ? 46 : 56), '400 ' + (compacto ? 26 : 30) + 'px ' + F.sans, c.mut);
    return ty + (compacto ? 46 : 56);
  }
  function rodape(g, c, D, W, H) {
    g.fillStyle = c.border; g.fillRect(64, H - 104, W - 128, 2);
    var f = 'Clima: NASA GEOS FP (experimental), média de ' + D.nMun + ' municípios' + (D.sat ? ' · Colheita: Sentinel-2, erro ±' + num(D.satMeta.metodo.erro_inicio_dias, 0) + ' dias no início' : (D.oficial ? ' · Colheita: ' + (D.colhFonte || 'oficial') : ''));
    var fs = 21; g.font = '400 ' + fs + 'px ' + F.sans; while (g.measureText(f).width > W - 128 && fs > 15) { fs--; g.font = '400 ' + fs + 'px ' + F.sans; }
    tx(g, f, 64, H - 66, g.font, c.dim);
    tx(g, 'boletim-agro.vercel.app', 64, H - 34, '500 21px ' + F.mono, c.brand);
  }
  function blocoColheita(g, c, D, x, y, w, h, comCurva) {
    rr(g, x, y, w, h, 26); g.fillStyle = c.panel; g.fill();
    g.fillStyle = c.amber; rr(g, x, y, 8, h, 4); g.fill();
    if (!D.sat) {
      txEsp(g, 'COLHEITA DE SOJA', x + 44, y + 58, '500 22px ' + F.mono, c.mut, 4);
      var o = D.oficial;
      if (o && (o.pct_plantado > 0 && (o.pct_colhido == null || o.pct_colhido < 100))) {
        tx(g, pct(o.pct_colhido) + ' colhido', x + 44, y + 150, '400 72px ' + F.serif, c.tx);
        tx(g, pct(o.pct_plantado) + ' plantado · ' + (o.regiao || ''), x + 44, y + 200, '400 28px ' + F.sans, c.mut);
      } else {
        tx(g, 'Fora da janela de colheita', x + 44, y + 140, '400 50px ' + F.serif, c.tx);
        tx(g, (o && o.safra ? 'Safra ' + o.safra + ' encerrada' : 'Sem leitura de colheita para este distrito') + '. Satélite só nos distritos do CERO, de Goiás, de Catalão e do RS.', x + 44, y + 192, '400 25px ' + F.sans, c.mut);
      }
      return;
    }
    var s = D.sat, cw = (w - 88) / 3;
    txEsp(g, 'COLHEITA POR SATÉLITE · SAFRA ' + (D.satMeta.safra || ''), x + 44, y + 58, '500 22px ' + F.mono, c.mut, 4);
    var col = [[pct(s.pct_colhido), 'colhido', num(s.ha_colhido) + ' ha'], [num(s.ha_a_colher_7d) + ' ha', 'a colher em 7 dias', pct(s.pct_a_colher_7d) + ' da área'], [diaMes(s.inicio), 'início previsto', 'metade ' + diaMes(s.metade)]];
    col.forEach(function (k, i) {
      var cx = x + 44 + i * cw, big = k[0].length > 9 ? 46 : 58;
      tx(g, k[0], cx, y + 140, '400 ' + big + 'px ' + F.serif, i === 1 ? c.amber : c.tx);
      tx(g, k[1], cx, y + 180, '600 23px ' + F.sans, c.mut);
      tx(g, k[2], cx, y + 212, '400 23px ' + F.sans, c.dim);
    });
    if (!comCurva || !s.curva) return;
    var fim = s.curva.findIndex(function (v) { return v >= 97; }), cv = s.curva.slice(0, Math.max(13, fim < 0 ? s.curva.length : fim + 1));
    var px = x + 44, pw = w - 88, py = y + 262, ph = h - 330, ds = D.satMeta.datas_curva || [], n = cv.length;
    g.strokeStyle = c.border; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py + ph); g.lineTo(px + pw, py + ph); g.stroke();
    [50, 100].forEach(function (v) { var yy = py + ph - ph * v / 100; g.setLineDash([4, 8]); g.beginPath(); g.moveTo(px, yy); g.lineTo(px + pw, yy); g.stroke(); g.setLineDash([]); tx(g, v + '%', px + pw, yy - 8, '500 19px ' + F.mono, c.dim, 'right'); });
    g.beginPath(); cv.forEach(function (v, i) { var xx = px + pw * i / (n - 1), yy = py + ph - ph * v / 100; if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); });
    g.lineTo(px + pw, py + ph); g.lineTo(px, py + ph); g.closePath(); g.fillStyle = c.amber + '33'; g.fill();
    g.beginPath(); cv.forEach(function (v, i) { var xx = px + pw * i / (n - 1), yy = py + ph - ph * v / 100; if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); }); g.strokeStyle = c.amber; g.lineWidth = 4; g.stroke();
    var x7 = px + pw / (n - 1); g.fillStyle = c.brand; g.globalAlpha = .18; g.fillRect(px, py, x7 - px, ph); g.globalAlpha = 1;
    tx(g, 'próx. 7 dias', px + 10, py + 26, '500 19px ' + F.mono, c.brandL);
    [0, Math.round((n - 1) / 2), n - 1].forEach(function (i, k) { if (ds[i]) tx(g, diaMes(ds[i]), px + pw * i / (n - 1), py + ph + 32, '500 20px ' + F.mono, c.dim, k === 0 ? 'left' : (k === 2 ? 'right' : 'center')); });
  }

  // ----- versão B: post 4:5 com colunas -----
  function pngPost(g, c, ic, D) {
    var W = 1080, H = 1350; g.fillStyle = c.bg; g.fillRect(0, 0, W, H);
    var y = cabecalho(g, c, D, W, 56, true) + 36;
    var n = D.dias.length || 1, cw = (W - 120) / n, top = y, ch = 500;
    rr(g, 60, top, W - 120, ch, 26); g.fillStyle = c.panel; g.fill();
    var maxc = Math.max(15, Math.max.apply(null, D.dias.map(function (d) { return d.chuva || 0; })));
    var tmn = Math.min.apply(null, D.dias.map(function (d) { return d.tmin; })), tmx = Math.max.apply(null, D.dias.map(function (d) { return d.tmax; }));
    var ty0 = top + 205, th = 105, ty = function (v) { return ty0 + th - th * (v - tmn) / ((tmx - tmn) || 1); };
    D.dias.forEach(function (d, i) {
      var cx = 60 + cw * i + cw / 2;
      if (i === 0) { g.fillStyle = c.brand; g.globalAlpha = .14; rr(g, 60 + 8, top + 8, cw - 16, ch - 16, 20); g.fill(); g.globalAlpha = 1; }
      tx(g, semana(d.data, i), cx, top + 50, '600 25px ' + F.sans, i === 0 ? c.brandL : c.tx, 'center');
      tx(g, diaMes(d.data), cx, top + 80, '400 19px ' + F.mono, c.dim, 'center');
      icone(g, ic, d.tempo, cx - 30, top + 96, 60);
      tx(g, gr(d.tmax), cx, ty(d.tmax) - 14, '600 27px ' + F.sans, c.tx, 'center');
      tx(g, gr(d.tmin), cx, ty(d.tmin) + 36, '400 24px ' + F.sans, c.min, 'center');
      var bh = 84 * Math.min(1, (d.chuva || 0) / maxc), by = top + ch - 58;
      rr(g, cx - 22, by - 84, 44, 84, 10); g.fillStyle = c.track; g.fill();
      if (bh > 2) { rr(g, cx - 22, by - bh, 44, bh, 10); g.fillStyle = d.seco ? c.brand : c.skyBar; g.fill(); }
      tx(g, mm(d.chuva).replace(' mm', ''), cx, by + 34, '500 23px ' + F.mono, d.seco ? c.brandL : c.sky, 'center');
    });
    g.strokeStyle = c.max; g.lineWidth = 3; g.beginPath(); D.dias.forEach(function (d, i) { var cx = 60 + cw * i + cw / 2; if (i) g.lineTo(cx, ty(d.tmax)); else g.moveTo(cx, ty(d.tmax)); }); g.stroke();
    g.strokeStyle = c.min; g.beginPath(); D.dias.forEach(function (d, i) { var cx = 60 + cw * i + cw / 2; if (i) g.lineTo(cx, ty(d.tmin)); else g.moveTo(cx, ty(d.tmin)); }); g.stroke();
    D.dias.forEach(function (d, i) { var cx = 60 + cw * i + cw / 2; g.fillStyle = c.max; g.beginPath(); g.arc(cx, ty(d.tmax), 6, 0, 7); g.fill(); g.fillStyle = c.min; g.beginPath(); g.arc(cx, ty(d.tmin), 6, 0, 7); g.fill(); });
    y = top + ch + 26;
    tx(g, 'Chuva em mm, média dos municípios. Barra verde = dia seco (menos de 2 mm).', 64, y + 8, '400 23px ' + F.sans, c.dim);
    y += 36;
    blocoColheita(g, c, D, 60, y, W - 120, H - 130 - y, true);
    rodape(g, c, D, W, H);
  }

  var LAYOUTS = {
    post: { nome: 'Post 4:5', w: 1080, h: function () { return 1350; }, fn: pngPost }
  };
  function gera(layout, id) {
    var tema = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark', c = PAL[tema], L = LAYOUTS[layout];
    return Promise.all([dadosDistrito(id), fontes(), carregaIcones(c)]).then(function (r) {
      var D = r[0], ic = r[2], cv = document.createElement('canvas'), H = L.h(D);
      cv.width = L.w; cv.height = H;
      var g = cv.getContext('2d');
      L.fn(g, c, ic, D, H);
      return new Promise(function (ok) { cv.toBlob(function (b) { ok({ blob: b, url: URL.createObjectURL(b), D: D, w: L.w, h: H }); }, 'image/png'); });
    });
  }
  window.MovelPNG = { gera: gera, dados: dadosDistrito, layouts: LAYOUTS };

  // ---------- folha de exportação ----------
  var expAtual = null;
  function listaDistritos() {
    return json('data/out/index.json').then(function (idx) {
      var out = []; (idx.regionais || []).forEach(function (r) { r.distritos.forEach(function (d) { out.push({ id: d.id, nome: dnome(d.nome), reg: r.nome }); }); });
      return out;
    });
  }
  function abreExportar() {
    var id = estado.distrito;
    var h = '<div class="mfolha-cab"><b>Resumo do distrito em PNG</b><button type="button" class="mx" data-fecha aria-label="Fechar">' + ico('x', 20) + '</button></div>';
    h += '<label class="mexp-sel"><span>Distrito</span><select id="mexpDist"><option value="">Carregando…</option></select></label>';
    h += '<div class="mexp-img" id="mexpImg"><div class="mexp-vazio">Escolha um distrito.</div></div>';
    h += '<div class="mexp-acoes"><button type="button" class="mprim" id="mexpShare" disabled>' + ico('share', 20) + '<span>Compartilhar</span></button><a class="msec" id="mexpBaixar" aria-disabled="true">Baixar PNG</a></div>';
    h += '<p class="mnota">No iPhone, toque e segure a imagem para salvar nas Fotos.</p>';
    folha('mexp', h);
    listaDistritos().then(function (ds) {
      var sel = $('mexpDist'); if (!sel) return;
      var grp = {}; ds.forEach(function (d) { (grp[d.reg] = grp[d.reg] || []).push(d); });
      sel.innerHTML = (id ? '' : '<option value="">Escolha…</option>') + Object.keys(grp).map(function (r) { return '<optgroup label="' + esc(r) + '">' + grp[r].map(function (d) { return '<option value="' + esc(d.id) + '"' + (d.id === id ? ' selected' : '') + '>' + esc(d.nome) + '</option>'; }).join('') + '</optgroup>'; }).join('');
      if (id) atualizaExport();
    }).catch(function () { var sel = $('mexpDist'); if (sel) sel.innerHTML = '<option value="">Lista indisponível</option>'; });
  }
  function atualizaExport() {
    var sel = $('mexpDist'), id = sel && sel.value, lay = 'post', box = $('mexpImg');
    if (!id || !box) return;
    box.innerHTML = '<div class="mexp-vazio">Gerando imagem…</div>';
    var pedido = expAtual = id + lay + Date.now();
    gera(lay, id).then(function (r) {
      if (pedido !== expAtual) return;
      var nomeArq = 'clima-colheita-' + r.D.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-') + '-' + hojeISO() + '.png';
      box.innerHTML = '<img alt="Resumo de clima e colheita de ' + esc(r.D.nome) + '" src="' + r.url + '" width="' + r.w + '" height="' + r.h + '">';
      var a = $('mexpBaixar'); a.href = r.url; a.download = nomeArq; a.removeAttribute('aria-disabled');
      var b = $('mexpShare'), file = null;
      try { file = new File([r.blob], nomeArq, { type: 'image/png' }); } catch (e) {}
      var pode = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
      b.disabled = !pode; b.title = pode ? '' : 'Este navegador não compartilha arquivos; use Baixar';
      b.onclick = function () { navigator.share({ files: [file], title: 'Clima & Colheita · ' + r.D.nome }).catch(function () {}); };
    }).catch(function (e) { if (pedido === expAtual) box.innerHTML = '<div class="mexp-vazio">Não consegui gerar: ' + esc(e.message) + '</div>'; });
  }

  // ---------- eventos ----------
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a],[data-fecha]');
    if (!t) return;
    if (PAGINA === 'satelite') estado.distrito = leHash();
    if (t.hasAttribute('data-fecha')) { fechaFolhas(); return; }
    var a = t.getAttribute('data-a'); if (A[a]) { e.preventDefault(); A[a](); }
  });
  document.addEventListener('change', function (e) { if (e.target && e.target.id === 'mexpDist') atualizaExport(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { fechaFolhas(); if (window.fecharNav) { window.fecharNav(); sincroniza(); } } });

  function leHash() { var m = String(location.hash || '').match(/^#\/d\/([\w-]+)/); return m ? m[1] : null; }

  window.Movel = {
    init: function (op) {
      PAGINA = (op && op.pagina) || 'boletim';
      if (PAGINA === 'satelite') { estado.distrito = leHash(); window.addEventListener('hashchange', function () { estado.distrito = leHash(); sincroniza(); }); }
      montaMenu(); botaoTopo();
    },
    // chamado pelo index.html a cada render
    rota: function (distrito, tab, visao) {
      estado.distrito = distrito || null; estado.tab = tab || 'clima'; estado.visao = visao || null;
      var pend = null; try { pend = sessionStorage.getItem('movel_abrir'); sessionStorage.removeItem('movel_abrir'); } catch (e) {}
      if (pend === 'distritos' && window.toggleNav) { var s = $('sidebar'); if (s && !s.classList.contains('aberta')) window.toggleNav(); }
      else if (pend && pend.indexOf('tab:') === 0 && distrito && window.setTab) { setTimeout(function () { window.setTab(pend.slice(4)); }, 0); }
      var sb = $('sidebar'); fundo(sb && sb.classList.contains('aberta'));
      sincroniza();
    },
    nome: dnome,
    exportar: function () { abreExportar(); },
    navMudou: function () { var sb = $('sidebar'); fundo(sb && sb.classList.contains('aberta')); sincroniza(); }
  };
})();
