/* Previsão de produtividade da soja por regional e distrito. Os números chegam prontos de /api/previsao. */
(function(){
  var dado=null, pedido=null;
  function n1(v){ return v==null?"-":Number(v).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}); }
  function n0(v){ return Math.round(v).toLocaleString("pt-BR"); }
  function dia(s){ return s?s.slice(8,10)+"/"+s.slice(5,7):"-"; }
  function dif(x){ if(x.media5==null) return "-"; var d=x.sc_ha-x.media5; return (d>=0?"+":"\u2212")+n1(Math.abs(d)); }
  function esc(s){ return String(s).replace(/[&<>"']/g,function(c){ return "&#"+c.charCodeAt(0)+";"; }); }
  function barra(x){
    var W=300, e=function(v){ return Math.max(0,Math.min(W,v/90*W)); };
    return '<svg viewBox="0 0 '+W+' 18" preserveAspectRatio="none" role="img" aria-label="'+n1(x.sc_ha)+' sacas, entre '+x.de+' e '+x.ate+'">'
      +'<rect class="fx" x="'+e(x.de)+'" y="5" width="'+(e(x.ate)-e(x.de))+'" height="8" rx="4"/>'
      +(x.media5!=null?'<line class="md" x1="'+e(x.media5)+'" x2="'+e(x.media5)+'" y1="1" y2="17"/>':"")
      +'<circle class="pt" cx="'+e(x.sc_ha)+'" cy="9" r="5"/></svg>';
  }
  function tabela(L,rotulo,clique){
    var h='<table><thead><tr><th>'+rotulo+'</th><th>sc/ha</th><th>Entre</th><th>M&eacute;dia 5 safras</th><th class="op">Diferen&ccedil;a</th><th class="bx"></th></tr></thead><tbody>';
    L.forEach(function(x){
      h+='<tr'+(x.conta==="com_historico"?' class="h"':"")+'><td><button data-prev="'+esc(clique(x))+'">'+esc(x.nome)+'</button></td><td><b>'+n1(x.sc_ha)+'</b></td><td>'+x.de+' a '+x.ate+'</td><td>'+n1(x.media5)+'</td><td class="op">'+dif(x)+'</td><td class="bx">'+barra(x)+'</td></tr>';
    });
    return h+'</tbody></table>';
  }
  function bloco(){
    var x,L=null,rot="",cl=null;
    if(nav.distrito){ x=dado.distritos.filter(function(d){ return d.id===nav.distrito; })[0]; }
    else if(nav.regional){ x=dado.regionais.filter(function(r){ return r.nome===nav.regional; })[0]; L=dado.distritos.filter(function(d){ return d.regional===nav.regional; }); rot="Distrito"; cl=function(d){ return "d:"+d.id; }; }
    else { x=dado.brasil; L=dado.regionais; rot="Regional"; cl=function(r){ return "r:"+r.nome; }; }
    if(!x) return "";
    var hist=x.conta==="com_historico"||(L||[]).some(function(y){ return y.conta==="com_historico"; });
    var h='<div class="prev-t"><h3>Previs&atilde;o da soja, safra '+esc(dado.safra)+'</h3><span>Clima at&eacute; '+dia(dado.clima_ate)+', calculada em '+dia(dado.atualizado_em)+'</span></div>';
    h+='<div class="prev-n"><div class="f"><b>'+n1(x.sc_ha)+' sc/ha</b>previsto</div><div><b>'+x.de+' a '+x.ate+'</b>em 8 de 10 safras fica nesta faixa</div><div><b>'+n1(x.media5)+'</b>m&eacute;dia das 5 &uacute;ltimas no IBGE</div><div><b>'+n1(x.producao_t/1e6)+' mi t</b>em '+n1(x.area_ha/1e6)+' mi ha</div></div>';
    if(L) h+=tabela(L,rot,cl)+'<div class="prev-l so"><span class="so"><i></i>Previsto pelo clima</span>'+(hist?'<span class="so"><i class="h"></i>Clima e hist&oacute;rico juntos</span>':"")+'<span class="so"><i class="x"></i>Faixa</span><span class="so"><i class="a"></i>M&eacute;dia de 5 safras</span></div>';
    if(hist) h+='<p>No RS, em TO, no PA e em RO o n&uacute;mero junta o clima desta safra com o hist&oacute;rico do IBGE, porque ali a soma dos dois errou menos nas safras testadas. No RS a margem &eacute; larga: trate como indica&ccedil;&atilde;o.</p>';
    return h;
  }
  function pintar(){
    var v=document.getElementById("view"); if(!v||typeof nav==="undefined") return;
    var el=document.getElementById("previsao-bloco");
    if(!el){
      var ref=nav.distrito?v.querySelector(".tabs"):v.querySelector(".resumo-kpis"); if(!ref) return;
      el=document.createElement("section"); el.id="previsao-bloco"; el.className="prev"; el.hidden=true;
      ref.parentNode.insertBefore(el,nav.distrito?ref:ref.nextSibling);
    }
    if(!dado) return;
    var h=bloco(); el.innerHTML=h; el.hidden=!h;
  }
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-prev]"); if(!b) return;
    var k=b.getAttribute("data-prev"); if(k[0]==="d") selDistrito(k.slice(2)); else selRegional(k.slice(2));
  });
  function carregar(){
    if(dado||pedido) return;
    pedido=fetch("/api/previsao").then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ dado=j; pintar(); }).catch(function(){ pedido=null; });
  }
  var alvo=document.getElementById("view");
  if(alvo) new MutationObserver(function(){ if(!document.getElementById("previsao-bloco")) pintar(); }).observe(alvo,{childList:true});
  carregar(); pintar();
})();
