"""Pipeline principal — boletim-agro (schema 2.0, com escalonamento)

Fonte única: config/municipios.csv. Agrupa por distrito, coleta clima EM LOTE
por distrito (NASA GEOS FP) e grava data/out/{distrito_id}/latest.json + snapshot
em historico/ + data/out/index.json (árvore Regional → Distrito).

Modos de uso:
    python pipeline/main.py                 # TODOS os distritos
    python pipeline/main.py sao_gabriel_soja # apenas UM (teste)
    python pipeline/main.py 3/24             # SLOT 3 de 24 (escalonamento)

Escalonamento: com "k/n", processa só os distritos cujo índice no catálogo
satisfaz indice % n == k. Rodando o workflow de hora em hora com k = hora % n,
cada rodada toca poucos distritos (rápida) e nunca tudo num bloco só.
O index.json é SEMPRE reconstruído do CSV completo (é metadado, custo zero de
API), então nunca encolhe mesmo em rodada parcial.

Princípios: falha de fonte não derruba o boletim (clima reaproveitado como
_obsoleto; INMET vazio em falha); colheita validada não regride.
"""
import csv
import datetime
import json
import os
import re
import sys
import unicodedata
from collections import Counter, OrderedDict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from conectores import inmet, nasa_geos, colheita_csv, colheita_regional  # noqa: E402

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_PATH = os.path.join(BASE, "config", "municipios.csv")
COLHEITA_CSV = os.path.join(BASE, "data", "colheita", "colheita.csv")
COLHEITA_REGIONAL_CSV = os.path.join(BASE, "data", "colheita", "colheita_regional.csv")
CROSSWALK_CSV = os.path.join(BASE, "config", "crosswalk_regioes.csv")
OUT_DIR = os.path.join(BASE, "web", "data", "out")
RETENCAO_HISTORICO_DIAS = 45   # snapshots mais antigos que isso são podados
# o snapshot datado do historico e gravado na primeira rodada de cada dia UTC (1x/dia), pra nao
# inchar o git; antes dependia da hora exata, e o atraso do agendador fazia o dia ficar sem snapshot


def _slug(s):
    s = str(s).upper().strip()
    s = "".join(c for c in unicodedata.normalize("NFD", s)
                if unicodedata.category(c) != "Mn")
    s = s.lower().replace("'", " ").replace("-", " ").replace(" ", "_")
    return re.sub(r"_+", "_", s).strip("_")


def carregar_distritos():
    if not os.path.exists(CSV_PATH):
        print("[ERRO] não encontrei " + CSV_PATH, file=sys.stderr)
        sys.exit(1)
    grupos = OrderedDict()
    with open(CSV_PATH, encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            grupos.setdefault(row["distrito_id"], []).append(row)
    distritos = []
    for did, linhas in grupos.items():
        municipios = []
        for r in linhas:
            municipios.append({
                "id": _slug(r["cidade"]),
                "nome": r["cidade"],
                "ibge": int(r["codigo_ibge"]),
                "uf": r["uf"].strip(),
                "lat": float(r["latitude"]),
                "lon": float(r["longitude"]),
                "area_soja_ha": (int(float(r["area_soja_ha"]))
                                 if r.get("area_soja_ha") else None),
            })
        ufs = [m["uf"] for m in municipios]
        distritos.append({
            "id": did,
            "nome": linhas[0]["distrito"],
            "regional": linhas[0]["regional"],
            "codigo_regional": linhas[0]["codigo_regional"],
            "uf": Counter(ufs).most_common(1)[0][0],
            "ufs": sorted(set(ufs)),
            "cultura_principal": "soja",
            "municipios": municipios,
        })
    # ordem estável (por id) para o slot ser determinístico
    distritos.sort(key=lambda d: d["id"])
    return distritos


def ler_anterior(distrito_id):
    caminho = os.path.join(OUT_DIR, distrito_id, "latest.json")
    clima_por_ibge, colheita = {}, None
    if os.path.exists(caminho):
        try:
            with open(caminho, encoding="utf-8") as fh:
                ant = json.load(fh)
            for m in ant.get("municipios", []):
                if m.get("ibge") is not None and m.get("clima") is not None:
                    clima_por_ibge[int(m["ibge"])] = m["clima"]
            colheita = ant.get("colheita")
        except Exception as e:
            print("  [aviso] latest anterior ilegível " + distrito_id + ": " + str(e))
    return clima_por_ibge, colheita


def alertas_para_ufs(ufs, cache):
    ativos = []
    for uf in ufs:
        if uf not in cache:
            try:
                cache[uf] = inmet.alertas_uf(uf) or {"ativos": []}
            except Exception as e:
                print("  [inmet] falha UF " + uf + ": " + str(e))
                cache[uf] = {"ativos": []}
        ativos.extend(cache[uf].get("ativos", []))
    return {"ativos": ativos, "ufs": sorted(set(ufs))}


def processar_distrito(d, alertas_cache, colheita_itens, crosswalk=None, colheita_reg=None):
    clima_anterior, colheita_anterior = ler_anterior(d["id"])
    clima_novo = nasa_geos.buscar_clima(d["municipios"])
    municipios_out, reap, semd = [], 0, 0
    for m in d["municipios"]:
        bloco = clima_novo.get(m["ibge"])
        if bloco is None:
            antigo = clima_anterior.get(m["ibge"])
            if antigo is not None:
                bloco = dict(antigo); bloco["_obsoleto"] = True; reap += 1
            else:
                semd += 1
        estado_uf = colheita_itens.get(m["uf"])
        mcol = colheita_regional.colheita_municipio_regional(
            m.get("ibge"), m["uf"], m.get("area_soja_ha"),
            crosswalk or {}, colheita_reg or {},
            safra_uf=(estado_uf or {}).get("safra"))
        if mcol is None:
            mcol = colheita_csv.colheita_municipio(
                estado_uf, m.get("area_soja_ha"))
        municipios_out.append({**m, "clima": bloco, "colheita": mcol})
    alertas = alertas_para_ufs(d["ufs"], alertas_cache)
    colheita = (colheita_csv.bloco_para_distrito(colheita_itens, d["ufs"])
                or colheita_anterior
                or {"status": "pendente", "fonte": None, "itens": []})
    chaves = ("id", "nome", "regional", "codigo_regional", "uf", "ufs", "cultura_principal")
    payload = {
        "distrito": {k: d[k] for k in chaves if k in d},
        "gerado_em": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "municipios": municipios_out,
        "alertas": alertas,
        "colheita": colheita,
        "preco": colheita_csv.preco_para_distrito(colheita_itens, d["ufs"]),
    }
    return payload, reap, semd


def _gravar_json(caminho, obj):
    """Escrita compacta (sem indentação) para reduzir tamanho/churn no repo."""
    with open(caminho, "w", encoding="utf-8") as fh:
        json.dump(obj, fh, ensure_ascii=False, separators=(",", ":"))


def _podar_historico(pasta_hist, manter_dias):
    """Remove snapshots mais antigos que manter_dias (nome AAAA-MM-DD.json)."""
    corte = datetime.date.today() - datetime.timedelta(days=manter_dias)
    if not os.path.isdir(pasta_hist):
        return 0
    removidos = 0
    for nome in os.listdir(pasta_hist):
        if not nome.endswith(".json"):
            continue
        try:
            d = datetime.date.fromisoformat(nome[:-5])
        except ValueError:
            continue
        if d < corte:
            try:
                os.remove(os.path.join(pasta_hist, nome))
                removidos += 1
            except OSError:
                pass
    return removidos


def salvar(distrito_id, payload, escrever_hist=False):
    pasta = os.path.join(OUT_DIR, distrito_id)
    os.makedirs(pasta, exist_ok=True)
    _gravar_json(os.path.join(pasta, "latest.json"), payload)
    hist = os.path.join(pasta, "historico")
    hoje = datetime.date.today().isoformat()
    if escrever_hist or not os.path.exists(os.path.join(hist, hoje + ".json")):
        os.makedirs(hist, exist_ok=True)
        _gravar_json(os.path.join(hist, hoje + ".json"), payload)
        _podar_historico(hist, RETENCAO_HISTORICO_DIAS)


def _resumo(distritos, colheita_itens):
    """Area total de soja + % plantado/colhido ponderado por area (sobre a area
    que tem dado de colheita), nacional e por regional. Alimenta a home e a
    view de regional do site. Agrega SOMENTE a safra mais recente presente no
    colheita.csv, para nao misturar safras na virada (ex.: RS ja em 26/27 e
    MT ainda com a linha 25/26 fechada)."""
    safras = sorted({(it.get("safra") or "") for it in colheita_itens.values()
                     if it.get("pct_plantado") is not None
                     or it.get("pct_colhido") is not None})
    safra_ref = safras[-1] if safras else None

    def agg(muns):
        area = 0
        area_uf = {}
        for m in muns:
            a = m.get("area_soja_ha") or 0
            area += a
            uf = m.get("uf")
            if uf:
                area_uf[uf] = area_uf.get(uf, 0) + a
        np_ = dp = nc = dc = 0.0
        ufs_dado = set()
        for uf, a in area_uf.items():
            it = colheita_itens.get(uf)
            if not it:
                continue
            if safra_ref and (it.get("safra") or "") != safra_ref:
                continue
            pp, pc = it.get("pct_plantado"), it.get("pct_colhido")
            if pp is not None:
                np_ += a * pp; dp += a; ufs_dado.add(uf)
            if pc is not None:
                nc += a * pc; dc += a; ufs_dado.add(uf)
        return {
            "area_soja_ha": int(round(area)),
            "pct_plantado": round(np_ / dp, 1) if dp else None,
            "pct_colhido": round(nc / dc, 1) if dc else None,
            "area_com_dado_ha": int(round(dc or dp or 0)),
            "ufs_com_dado": sorted(ufs_dado),
        }
    nacional = agg([m for d in distritos for m in d.get("municipios", [])])
    por_regional = OrderedDict()
    regs = OrderedDict()
    for d in distritos:
        regs.setdefault(d.get("regional") or "Sem regional", []).extend(
            d.get("municipios", []))
    for reg, muns in regs.items():
        por_regional[reg] = agg(muns)
    return {"safra": safra_ref or None, "nacional": nacional, "por_regional": por_regional}


def salvar_indice(distritos, colheita_itens=None):
    """index.json com a árvore Regional → Distrito. Sempre do catálogo completo."""
    regionais = OrderedDict()
    for d in distritos:
        reg = d.get("regional") or "Sem regional"
        regionais.setdefault(reg, {"nome": reg, "codigo": d.get("codigo_regional"),
                                   "distritos": []})
        regionais[reg]["distritos"].append({
            "id": d["id"], "nome": d.get("nome", d["id"]),
            "uf": d.get("uf"), "ufs": d.get("ufs", []),
            "n_municipios": len(d.get("municipios", [])),
        })
    lista = []
    for reg in sorted(regionais):
        regionais[reg]["distritos"].sort(key=lambda x: x["nome"])
        lista.append(regionais[reg])
    indice = {
        "gerado_em": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "total_distritos": len(distritos),
        "total_municipios": sum(len(d.get("municipios", [])) for d in distritos),
        "resumo": _resumo(distritos, colheita_itens or {}),
        "regionais": lista,
    }
    os.makedirs(OUT_DIR, exist_ok=True)
    _gravar_json(os.path.join(OUT_DIR, "index.json"), indice)


def salvar_clima_brasil(distritos):
    """clima_brasil.json: o clima de cada distrito em poucas linhas (média simples dos
    municípios, igual à tela do distrito), para o resumo do Brasil abrir com um arquivo só."""
    saida, avisos, gerado = [], {}, ""
    for d in distritos:
        try:
            with open(os.path.join(OUT_DIR, d["id"], "latest.json"), encoding="utf-8") as fh:
                p = json.load(fh)
        except (OSError, ValueError):
            continue
        gerado = max(gerado, p.get("gerado_em") or "")
        for a in (p.get("alertas") or {}).get("ativos") or []:
            ev = a.get("evento") or a.get("tipo") or "Aviso"
            avisos.setdefault((ev, a.get("severidade") or ""), set()).add(a.get("uf") or "")
        ms = [m for m in p.get("municipios", []) if (m.get("clima") or {}).get("previsao_7d")]
        if not ms:
            continue
        ch = [sum(x.get("precip_mm") or 0 for x in m["clima"]["previsao_7d"]) for m in ms]
        hoje = [(m, m["clima"]["previsao_7d"][0]) for m in ms]
        quente = max((t for t in hoje if t[1].get("tmax") is not None), key=lambda t: t[1]["tmax"], default=None)
        fria = min((t for t in hoje if t[1].get("tmin") is not None), key=lambda t: t[1]["tmin"], default=None)
        saida.append({
            "id": d["id"], "nome": d.get("nome", d["id"]), "regional": d.get("regional"),
            "area_ha": int(round(sum(m.get("area_soja_ha") or 0 for m in d.get("municipios", [])))),
            "chuva7": round(sum(ch) / len(ch), 1),
            "tmax": quente and {"v": quente[1]["tmax"], "mun": quente[0]["nome"], "uf": quente[0]["uf"]},
            "tmin": fria and {"v": fria[1]["tmin"], "mun": fria[0]["nome"], "uf": fria[0]["uf"]},
            "de": ms[0]["clima"]["previsao_7d"][0]["data"], "ate": ms[0]["clima"]["previsao_7d"][-1]["data"],
        })
    _gravar_json(os.path.join(OUT_DIR, "clima_brasil.json"), {
        "gerado_em": gerado or None,
        "distritos": saida,
        "avisos": [{"evento": k[0], "severidade": k[1], "ufs": sorted(u for u in v if u)} for k, v in sorted(avisos.items())],
    })


def salvar_clima_municipios(distritos):
    """clima_municipios.json: 7 dias de cada município em linhas curtas, para o mapa abrir com um arquivo só.
    municipios: [ibge, nome, uf, posição do distrito, área de soja, dias]; cada dia: [chuva mm, máxima, mínima,
    chance de chuva %, posição em tempos], na ordem de dias. Sem os 7 dias completos, dias vem null."""
    tempos, linhas, gerado, vistos = [], [], "", set()
    lidos, conta = [], {}
    for k, d in enumerate(distritos):
        try:
            with open(os.path.join(OUT_DIR, d["id"], "latest.json"), encoding="utf-8") as fh:
                p = json.load(fh)
        except (OSError, ValueError):
            continue
        gerado = max(gerado, p.get("gerado_em") or "")
        for m in p.get("municipios", []):
            prev = (m.get("clima") or {}).get("previsao_7d") or []
            lidos.append((k, m, prev))
            dias = tuple(x.get("data") for x in prev)
            conta[dias] = conta.get(dias, 0) + (1 if dias else 0)
    dias = list(max(conta, key=conta.get)) if conta else []
    for k, m, prev in lidos:
        chave = str(m.get("ibge"))
        if chave in vistos:                      # dois municípios estão em dois distritos no cadastro
            continue
        vistos.add(chave)
        serie = None
        if dias and [x.get("data") for x in prev] == dias:
            serie = []
            for x in prev:
                t = x.get("tempo") or ""
                if t not in tempos:
                    tempos.append(t)
                serie.append([round(x.get("precip_mm") or 0, 1), x.get("tmax"), x.get("tmin"), x.get("prob_chuva"), tempos.index(t)])
        linhas.append([chave, m.get("nome"), m.get("uf"), k, int(round(m.get("area_soja_ha") or 0)), serie])
    _gravar_json(os.path.join(OUT_DIR, "clima_municipios.json"), {
        "gerado_em": gerado or None, "dias": dias, "tempos": tempos,
        "distritos": [d["id"] for d in distritos], "municipios": linhas,
    })


def selecionar(distritos, arg):
    """Decide quais distritos processar a partir do argumento de linha de comando."""
    if not arg or arg == "todos":
        return distritos, "todos"
    if "/" in arg:                              # slot "k/n"
        k, n = (int(x) for x in arg.split("/", 1))
        sel = [d for i, d in enumerate(distritos) if i % n == k]
        return sel, "slot " + str(k) + "/" + str(n)
    sel = [d for d in distritos if d["id"] == arg]  # um distrito
    if not sel:
        print("[ERRO] distrito '" + arg + "' não existe no CSV", file=sys.stderr)
        sys.exit(1)
    return sel, "distrito " + arg


def main():
    catalogo = carregar_distritos()
    arg = sys.argv[1].strip() if len(sys.argv) > 1 and sys.argv[1].strip() else ""
    selecionados, rotulo = selecionar(catalogo, arg)
    print("[selecao] " + rotulo + " -> " + str(len(selecionados)) + " distrito(s)")

    alertas_cache, erros = {}, 0
    colheita_itens = colheita_csv.carregar(COLHEITA_CSV)
    crosswalk = colheita_regional.carregar_crosswalk(CROSSWALK_CSV)
    colheita_reg = colheita_regional.carregar_regional(COLHEITA_REGIONAL_CSV)
    if colheita_itens:
        print("[colheita] CSV: " + ", ".join(sorted(colheita_itens)))
    escrever_hist = os.environ.get("FORCA_HISTORICO") == "1"   # regrava o de hoje
    for d in selecionados:
        try:
            payload, reap, semd = processar_distrito(d, alertas_cache, colheita_itens, crosswalk, colheita_reg)
            salvar(d["id"], payload, escrever_hist)
            n_al = len(payload["alertas"].get("ativos", []))
            msg = "[ok] " + d["id"] + ": " + str(len(payload["municipios"])) + " mun · " + str(n_al) + " INMET"
            if reap: msg += " · " + str(reap) + " reaproveitado(s)"
            if semd: msg += " · " + str(semd) + " sem dado"
            print(msg)
        except Exception as e:
            erros += 1
            print("[ERRO] " + d["id"] + ": " + str(e), file=sys.stderr)

    salvar_indice(catalogo, colheita_itens)   # sempre do catálogo completo — nunca encolhe
    try:
        salvar_clima_brasil(catalogo)         # resumo do Brasil; falha aqui não para o boletim
    except Exception as e:
        print("[AVISO] clima_brasil: " + str(e), file=sys.stderr)
    try:
        salvar_clima_municipios(catalogo)     # clima do mapa
    except Exception as e:
        print("[AVISO] clima_municipios: " + str(e), file=sys.stderr)
    print("[indice] " + str(len(catalogo)) + " distrito(s) catalogado(s)")
    if erros:
        sys.exit(1)


if __name__ == "__main__":
    main()
