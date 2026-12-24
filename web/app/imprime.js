/* PDF do distrito e do panorama, pela impressão do navegador. As folhas são as mesmas do boletim anterior. */
(function(){
"use strict";
var BASE="data/out", INDEX=null, cacheDistrito={}, cacheResumo={}, cacheEscopo={}, muniSel={}, nav={regional:null,distrito:null}, RESUMO_MAX_DIAS=15, PRECO_MAX_DIAS=60;
function sai(){ fontes().then(function(){ window.print(); }); }
function fontes(){ return window.PNG ? PNG.fontes() : Promise.resolve(); }
function svgWrap(inner, size){ return '<svg viewBox="0 0 48 48" width="'+size+'" height="'+size+'" fill="none" xmlns="http://www.w3.org/2000/svg">'+inner+'</svg>'; }
function iconeSol(size, cor){
  cor = cor || "#f59e0b";
  var r='<circle cx="24" cy="24" r="9" fill="'+cor+'"/>';
  for(var i=0;i<8;i++){ var a=i*Math.PI/4,x1=24+Math.cos(a)*14,y1=24+Math.sin(a)*14,x2=24+Math.cos(a)*19,y2=24+Math.sin(a)*19;
    r+='<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="'+cor+'" stroke-width="2.5" stroke-linecap="round"/>'; }
  return svgWrap(r,size);
}
function iconeNuvem(size, cor){ cor = cor || "#94a3b8"; return svgWrap('<path d="M14 34h20a7 7 0 0 0 .5-14A10 10 0 0 0 15 22a7 7 0 0 0-1 12z" fill="'+cor+'"/>',size); }
function iconeSolNuvem(size){
  var r='<circle cx="18" cy="18" r="6.5" fill="#f59e0b"/>';
  for(var i=0;i<8;i++){ var a=i*Math.PI/4,x1=18+Math.cos(a)*9.5,y1=18+Math.sin(a)*9.5,x2=18+Math.cos(a)*13,y2=18+Math.sin(a)*13; r+='<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>'; }
  r+='<path d="M16 36h20a7 7 0 0 0 .5-14A10 10 0 0 0 17 24a7 7 0 0 0-1 12z" fill="#94a3b8"/>';
  return svgWrap(r,size);
}
function iconeChuva(size){
  var r='<path d="M14 28h20a7 7 0 0 0 .5-14A10 10 0 0 0 15 16a7 7 0 0 0-1 12z" fill="#94a3b8"/>';
  r+='<line x1="18" y1="34" x2="16" y2="40" stroke="#0ea5e9" stroke-width="2.5" stroke-linecap="round"/>';
  r+='<line x1="25" y1="34" x2="23" y2="41" stroke="#0ea5e9" stroke-width="2.5" stroke-linecap="round"/>';
  r+='<line x1="32" y1="34" x2="30" y2="40" stroke="#0ea5e9" stroke-width="2.5" stroke-linecap="round"/>';
  return svgWrap(r,size);
}
function iconeGaroa(size){
  var r='<path d="M14 28h20a7 7 0 0 0 .5-14A10 10 0 0 0 15 16a7 7 0 0 0-1 12z" fill="#94a3b8"/>';
  r+='<line x1="20" y1="34" x2="19" y2="38" stroke="#67e8f9" stroke-width="2.5" stroke-linecap="round"/>';
  r+='<line x1="29" y1="34" x2="28" y2="38" stroke="#67e8f9" stroke-width="2.5" stroke-linecap="round"/>';
  return svgWrap(r,size);
}
function icoMapa(s,c){ return svgWrap('<path d="M24 6c-7 0-12 5-12 12 0 9 12 24 12 24s12-15 12-24c0-7-5-12-12-12z" stroke="'+(c||"#67e8f9")+'" stroke-width="2.5" fill="none"/><circle cx="24" cy="18" r="4" fill="'+(c||"#67e8f9")+'"/>',s); }
function icoCheck(s,c){ return svgWrap('<circle cx="24" cy="24" r="18" stroke="'+(c||"#10b981")+'" stroke-width="2.5" fill="none"/><path d="M16 24l6 6 11-12" stroke="'+(c||"#10b981")+'" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',s); }
function icoBroto(s,c){ return svgWrap('<path d="M24 40V22" stroke="'+(c||"#10b981")+'" stroke-width="2.5" stroke-linecap="round"/><path d="M24 26c-6 0-10-4-10-10 6 0 10 4 10 10z" fill="'+(c||"#10b981")+'"/><path d="M24 22c5 0 9-3 9-9-5 0-9 3-9 9z" fill="'+(c||"#10b981")+'" opacity=".7"/>',s); }
function fmtData(iso){ try{ return new Date(iso).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}); }catch(e){ return iso||"-"; } }
function diaSemana(iso){ try{ return new Date(iso+"T12:00").toLocaleDateString("pt-BR",{weekday:"short"}).replace(".","").toUpperCase(); }catch(e){ return ""; } }
function ddmm(iso){ return iso?iso.slice(8,10)+"/"+iso.slice(5,7):""; }
function escX(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function carregaJSON(url){ return fetch(url,{cache:"no-store"}).then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); }); }
function slugReg(nome){
  var s=String(nome).toUpperCase();
  s=s.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  return s.toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
}
function idadeDias(s){ var t=Date.parse(s||""); return isNaN(t)?Infinity:(Date.now()-t)/86400000; }
function resumoValido(r){ return !!(r&&r.texto&&idadeDias(r.gerado_em)<=RESUMO_MAX_DIAS); }
function precoValido(p){ return !!(p&&p.valor!=null&&idadeDias(p.data)<=PRECO_MAX_DIAS); }
function fonteClima(d){ var ms=(d&&d.municipios)||[]; for(var i=0;i<ms.length;i++){ if(ms[i].clima&&ms[i].clima.fonte) return ms[i].clima.fonte; } return "NASA GEOS FP"; }
function fmtArea(ha){
  if(ha==null||ha==="") return "-";
  if(ha>=1000000) return (ha/1000000).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})+" mi ha";
  if(ha>=1000) return Math.round(ha/1000).toLocaleString("pt-BR")+" mil ha";
  return Number(ha).toLocaleString("pt-BR")+" ha";
}
function emSafra(pp,pc){ return pp!=null && pp>0 && (pc==null || pc<100); }
function algumEmSafra(its){ for(var i=0;i<(its||[]).length;i++){ if(emSafra(its[i].pct_plantado,its[i].pct_colhido)) return true; } return false; }
function iconePorTempo(t,s){
  if(t==="sol") return iconeSol(s);
  if(t==="parcial") return iconeSolNuvem(s);
  if(t==="garoa") return iconeGaroa(s);
  if(t==="chuva"||t==="trovoada") return iconeChuva(s);
  return iconeNuvem(s);
}
function fmtMil(n){ return (n==null||n==="")?"-":Number(n).toLocaleString("pt-BR"); }
function fmtDia(s){ var m=String(s||"").match(/^(\d{4})-(\d{2})-(\d{2})/); return m?(m[3]+"/"+m[2]+"/"+m[1]):escX(String(s||"")); }
function imprimirEscopo(){
  var R=INDEX&&INDEX.resumo, hoje=new Date().toLocaleDateString("pt-BR");
  var regionais=((INDEX&&INDEX.regionais)||[]).map(function(x){return x.nome;});
  var soReg=nav.regional;
  var alvos=soReg?[soReg]:regionais, ids=[]; if(!soReg) ids.push("nacional");
  alvos.forEach(function(n){ ids.push(slugReg(n)); });
  var proms=ids.map(function(id){
    if(cacheEscopo[id]!==undefined) return Promise.resolve({id:id,r:cacheEscopo[id]});
    return carregaJSON(BASE+"/_escopos/"+id+".json?t="+Date.now())
      .then(function(r){cacheEscopo[id]=r; return {id:id,r:r};})
      .catch(function(){cacheEscopo[id]=null; return {id:id,r:null};});
  });
  Promise.all(proms).then(function(res){
    var by={}; res.forEach(function(x){by[x.id]=x.r;});
    function dados(sc){ if(!sc) return "";
      var s='<div class="pr-esc-data">&Aacute;rea de soja: <b>'+fmtArea(sc.area_soja_ha)+'</b>';
      if(emSafra(sc.pct_plantado,sc.pct_colhido)){ s+=' &middot; plantado '+(sc.pct_plantado!=null?sc.pct_plantado+"%":"-")+' &middot; colhido '+(sc.pct_colhido!=null?sc.pct_colhido+"%":"-"); }
      return s+'</div>';
    }
    function ria(r){ if(!resumoValido(r)) return "";
      var s='<div class="pr-ria"><p class="pr-txt">'+escX(r.texto)+'</p>';
      for(var i=0;i<(r.pontos||[]).length;i++){ s+='<div class="pr-pt"><span class="pr-dot"></span><span>'+escX(r.pontos[i])+'</span></div>'; }
      return s+'<div class="pr-meta">'+escX(r.modelo||"")+' &middot; '+fmtData(r.gerado_em||"")+'</div></div>';
    }
    var titulo=soReg?escX(soReg):"Brasil &middot; panorama por regional";
    var h='<div class="pr-head"><div><div class="pr-eyerow"><div class="pr-bar"></div><span class="pr-eyebrow">Boletim de Clima &amp; Colheita</span></div>'
      +'<div class="pr-title">'+titulo+'</div></div><div class="pr-sub">emitido em '+hoje+'</div></div>';
    if(soReg){
      h+='<div class="pr-sec">'+icoBroto(13,"#2f7d54")+' Panorama regional'+(resumoValido(by[slugReg(soReg)])?' (gerado por IA)':'')+'</div>'+ria(by[slugReg(soReg)]);
      h+=dados(R&&R.por_regional&&R.por_regional[soReg]);
    } else {
      h+='<div class="pr-sec">'+icoBroto(13,"#2f7d54")+' Panorama nacional'+(resumoValido(by["nacional"])?' (gerado por IA)':'')+'</div>'+ria(by["nacional"]);
      h+=dados(R&&R.nacional);
      for(var g=0;g<regionais.length;g++){ var reg=regionais[g];
        h+='<div class="pr-esc-reg"><div class="pr-sec">'+escX(reg)+'</div>'+dados(R&&R.por_regional&&R.por_regional[reg])+ria(by[slugReg(reg)])+'</div>';
      }
    }
    h+=tabelaTela;
    h+='<div class="pr-foot">Gerado em '+hoje+' &middot; boletim-agro.vercel.app &middot; Clima: NASA GEOS FP. Colheita: estimativa pr&oacute;pria por sat&eacute;lite, n&atilde;o substitui o dado oficial.</div>';
    var pa=document.getElementById("print-area");
    if(!pa){ pa=document.createElement("div"); pa.id="print-area"; document.body.appendChild(pa); }
    pa.innerHTML=h; sai();
  });
}
var tabelaTela="";
function imprimirBoletim(){
  var d=cacheDistrito[nav.distrito]; if(!d) return;
  var sel=selDoDistrito(d), r=cacheResumo[nav.distrito];
  var hoje=new Date().toLocaleDateString("pt-BR");
  var h='<div class="pr-head"><div><div class="pr-eyerow"><div class="pr-bar"></div><span class="pr-eyebrow">Boletim de Clima &amp; Colheita</span></div>'
    +'<div class="pr-title">'+escX(d.distrito.nome||"")+'</div></div>'
    +'<div class="pr-sub">'+escX(d.distrito.regional||"")+'<br>UF: '+escX((d.distrito.ufs||[]).join(", "))+'<br>emitido em '+hoje+'</div></div>';
  if(resumoValido(r)){
    h+='<div class="pr-sec">'+icoBroto(13,"#2f7d54")+' Resumo do analista (gerado por IA)</div>';
    h+='<div class="pr-ria"><p class="pr-txt">'+escX(r.texto)+'</p>';
    for(var i=0;i<(r.pontos||[]).length;i++){ h+='<div class="pr-pt"><span class="pr-dot"></span><span>'+escX(r.pontos[i])+'</span></div>'; }
    h+='<div class="pr-meta">'+escX(r.modelo||"")+' &middot; '+fmtData(r.gerado_em||"")+' &middot; a partir dos dados do boletim</div></div>';
  }
  var p=d.preco;
  if(precoValido(p)){
    h+='<div class="pr-sec">'+icoCheck(13,"#2f7d54")+' Pre&ccedil;o da saca</div>'
      +'<div class="pr-preco"><span class="v">R$ '+Number(p.valor).toLocaleString("pt-BR",{minimumFractionDigits:2})+'</span><span class="u">/sc 60kg &middot; '+escX(p.uf||"")+'</span>'
      +'<span class="m">'+fmtDia(p.data||"")+' &middot; '+escX(p.fonte||"")+'</span></div>';
  }
  var c=d.colheita;
  if(c&&c.itens&&c.itens.length&&algumEmSafra(c.itens)){
    h+='<div class="pr-sec">'+icoBroto(13,"#2f7d54")+' Colheita &amp; plantio</div><table class="pr-tab"><thead><tr><th>Regi&atilde;o</th><th>Plantado</th><th>Colhido</th><th>Produtividade</th><th>Fonte</th></tr></thead><tbody>';
    for(var j=0;j<c.itens.length;j++){ var it=c.itens[j];
      var pl=(it.pct_plantado!=null)?('<span class="pr-prog"><i style="width:'+Math.min(100,it.pct_plantado)+'%"></i></span>'+it.pct_plantado+"%"):"-";
      var co=(it.pct_colhido!=null)?('<span class="pr-prog"><i style="width:'+Math.min(100,it.pct_colhido)+'%"></i></span>'+it.pct_colhido+"%"):"-";
      h+='<tr><td>'+escX(it.regiao||it.uf||"")+'</td><td>'+pl+'</td><td>'+co+'</td>'
        +'<td>'+(it.produtividade_kg_ha?(Math.round(it.produtividade_kg_ha/60)+" sc/ha"):"-")+'</td>'
        +'<td>'+escX(it.fonte||"")+(it.data_referencia?(" ("+fmtDia(it.data_referencia)+")"):"")+'</td></tr>';
    }
    h+='</tbody></table>';
  }
  var ms=(d.municipios||[]).filter(function(m){ return m.clima && sel[m.id]; });
  var totalCl=(d.municipios||[]).filter(function(m){ return m.clima; }).length;
  h+='<div class="pr-sec">'+icoMapa(13,"#2f7d54")+' Previs&atilde;o 7 dias - '+ms.length+' de '+totalCl+' munic&iacute;pios (sele&ccedil;&atilde;o da tela)</div>';
  for(var k=0;k<ms.length;k++){ var m=ms[k], prev=(m.clima.previsao_7d||[]).slice(0,7);
    h+='<div class="pr-mun"><div class="pr-mun-h">'+escX(m.nome)+(m.area_soja_ha?('<span class="pr-mun-a">'+fmtMil(m.area_soja_ha)+' ha de soja</span>'):'')+'</div>';
    if(m.colheita && emSafra(m.colheita.pct_plantado,m.colheita.pct_colhido)){ var mc=m.colheita;
      h+='<div class="pr-mun-c">Colheita: '+(mc.pct_plantado!=null?("plantado "+mc.pct_plantado+"%"):"")+(mc.pct_colhido!=null?(" &middot; colhido "+mc.pct_colhido+"%"):"")+(mc.regiao?(" &middot; regi&atilde;o "+escX(mc.regiao)):"")+' <span style="color:#7c8a81">(estimativa derivada)</span></div>';
    }
    h+='<div class="pr-week">';
    var rajMax=null, etSoma=0, etN=0;
    for(var q=0;q<prev.length;q++){ var dd=prev[q];
      if(dd.rajada_kmh!=null && (rajMax===null||dd.rajada_kmh>rajMax)) rajMax=dd.rajada_kmh;
      if(dd.et0_mm!=null){ etSoma+=dd.et0_mm; etN++; }
      h+='<div class="pr-wday"><div class="d">'+diaSemana(dd.data)+' '+ddmm(dd.data)+'</div>'
        +'<div class="i">'+iconePorTempo(dd.tempo,22)+'</div>'
        +'<div class="mx">'+(dd.tmax!=null?Math.round(dd.tmax)+"\u00b0":"-")+'</div>'
        +'<div class="mn">'+(dd.tmin!=null?Math.round(dd.tmin)+"\u00b0":"-")+'</div>'
        +'<div class="ch">'+((dd.precip_mm||0)>0?(dd.precip_mm+" mm"):"&mdash;")+'</div></div>';
    }
    h+='</div>';
    var extra=[];
    if(rajMax!=null) extra.push("rajada m\u00e1x "+Math.round(rajMax)+" km/h");
    if(etN) extra.push("ET0 m\u00e9dia "+(etSoma/etN).toFixed(1)+" mm/dia");
    if(extra.length) h+='<div class="pr-mun-x">'+extra.join(" &middot; ")+'</div>';
    h+='</div>';
  }
  h+='<div class="pr-foot">Gerado em '+hoje+' &middot; boletim-agro.vercel.app &middot; Dados: '+fonteClima(d)+' (previs&atilde;o experimental), INMET (alertas), Conab e &oacute;rg&atilde;os estaduais (colheita), fontes de pre&ccedil;o citadas &middot; Estimativas municipais s&atilde;o derivadas e rotuladas.</div>';
  var pa=document.getElementById("print-area");
  if(!pa){ pa=document.createElement("div"); pa.id="print-area"; document.body.appendChild(pa); }
  pa.innerHTML=h; sai();
}
function selDoDistrito(d){
  var id=d.distrito.id;
  if(!muniSel[id]){
    var salvo=null;
    try{ salvo=JSON.parse(localStorage.getItem("muniSel_"+id)||"null"); }catch(e){}
    muniSel[id]={};
    var ms=d.municipios||[];
    for(var i=0;i<ms.length;i++){
      if(!ms[i].clima) continue;
      var mid=ms[i].id;
      muniSel[id][mid] = (salvo && salvo[mid]!==undefined) ? !!salvo[mid] : true;
    }
  }
  return muniSel[id];
}
function salvaSel(id){ try{ localStorage.setItem("muniSel_"+id, JSON.stringify(muniSel[id]||{})); }catch(e){} }
window.Imprime={
  distrito:function(d,resumo){ nav.distrito=d.distrito.id; cacheDistrito[nav.distrito]=d; cacheResumo[nav.distrito]=resumo; imprimirBoletim(); },
  escopo:function(idx,reg,tabela){ INDEX=idx; tabelaTela=tabela||""; nav={regional:reg||null,distrito:null}; imprimirEscopo(); },
  selecao:function(d){ return selDoDistrito(d); }, salva:salvaSel, resumoValido:resumoValido, precoValido:precoValido, emSafra:algumEmSafra
};
})();
