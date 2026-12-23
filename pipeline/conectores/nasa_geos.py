"""
Conector NASA GEOS FP - boletim-agro
====================================

Previsao diaria (7 dias) por municipio a partir do modelo GEOS FP da NASA (GMAO),
rodada das 00 UTC, grade de 0,25 x 0,3125 grau, lida pelo servidor OPeNDAP do NCCS.
Sem chave e sem cota por municipio: baixa uma vez o recorte da area de soja e
interpola para todas as cidades.

Aviso da propria NASA: a previsao do GEOS e experimental, feita para pesquisa.
O NASA POWER, usado na previsao de produtividade, so tem dado passado.

Diferencas em relacao ao servico anterior:
  - prob_chuva: chance de 1 mm ou mais no dia, tirada da chuva media prevista nas 25
    celulas em volta (cerca de 60 km) e de quantas vezes choveu de fato com aquele
    previsto (MERGE/INPE, 341 municipios, 5 rodadas de 7 a 13/12/2026). Tabela em
    CHANCE; refazer com mais datas quando houver.
  - tempo/weathercode: calculado da chuva do dia e da nuvem (nao separa trovoada).
  - rajada_kmh: o modelo nao publica; fica vazio.
  - et0_mm: Penman-Monteith FAO-56 com radiacao, vento, umidade e pressao do modelo.

Interface: buscar_clima(municipios) -> {ibge: bloco_clima}. Falha devolve {} e o
main.py mantem a ultima versao valida, marcada como antiga.
"""

import array
import math
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

BASE = "https://opendap.nccs.nasa.gov/dods/GEOS-5/fp/0.25_deg/fcast/"
LAT0, LAT1, LON0, LON1 = -34.5, 4.0, -65.0, -34.5     # todos os municipios do catalogo, com margem
I0, I1 = int((LAT0 + 90) / 0.25), int((LAT1 + 90) / 0.25)
J0, J1 = int((LON0 + 180) / 0.3125), int((LON1 + 180) / 0.3125)
NI, NJ = I1 - I0 + 1, J1 - J0 + 1
DIAS_PREVISAO = 7
TENTATIVAS = 4
PRAZO_S = 600         # servidor lento: depois disso desiste e o boletim mantem a versao anterior
_inicio = time.monotonic()
# variavel: (colecao, passo em horas)
VARS = {"prectot": ("tavg1_2d_flx_Nx", 1), "t2m": ("tavg1_2d_slv_Nx", 1),
        "u10m": ("tavg1_2d_slv_Nx", 1), "v10m": ("tavg1_2d_slv_Nx", 1),
        "qv2m": ("tavg1_2d_slv_Nx", 3), "ps": ("tavg1_2d_slv_Nx", 3),
        "swgdn": ("tavg1_2d_rad_Nx", 1), "cldtot": ("tavg1_2d_rad_Nx", 3)}
# chuva media prevista na vizinhanca (mm/dia) -> % das vezes em que choveu 1 mm ou mais
CHANCE = ((0, 0), (0.6, 7), (1.5, 25), (3, 43), (6, 59), (12, 70), (24, 72))
_cache = {}
_falha = []          # se a rodada falhou uma vez, nao tenta de novo em cada distrito


def _ler(url, timeout=90):
    for k in range(TENTATIVAS):
        if time.monotonic() - _inicio > PRAZO_S:
            raise RuntimeError("prazo de " + str(PRAZO_S) + " s esgotado")
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "boletim-agro/3.0"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception:
            if k == TENTATIVAS - 1:
                raise
            time.sleep(3 * 2 ** k)


def _bloco(rodada, var, h0, h1):
    """Horas h0..h1 (inclusive) da variavel; devolve array('f') hora x lat x lon."""
    col, passo = VARS[var]
    n = (h1 - h0) // passo + 1
    url = (BASE + col + "/" + col + "." + rodada + ".dods?" + var + "." + var +
           "[%d:%d:%d][%d:%d][%d:%d]" % (h0, passo, h1, I0, I1, J0, J1))
    total = n * NI * NJ
    for k in range(TENTATIVAS):
        dados = _ler(url)
        p = dados.find(b"Data:\n")
        if p >= 0 and len(dados) >= p + 6 + 8 + 4 * total:
            a = array.array("f")
            a.frombytes(dados[p + 14:p + 14 + 4 * total])
            if sys.byteorder == "little":
                a.byteswap()
            return a
        time.sleep(3 * 2 ** k)
    raise RuntimeError("resposta incompleta: " + var + " " + rodada)


def _existe(rodada):
    try:
        for col in ("tavg1_2d_flx_Nx", "tavg1_2d_slv_Nx", "tavg1_2d_rad_Nx"):
            t = urllib.request.urlopen(BASE + col + "/" + col + "." + rodada + ".dds", timeout=40).read(400)
            if not t.lstrip().startswith(b"Dataset"):
                return False
        return True
    except Exception:
        return False


def carregar(rodada=None, dia_final=None):
    """Baixa o recorte de uma rodada AAAAMMDD_00 (a mais nova, se vazio)."""
    agora = datetime.now(timezone.utc)
    if rodada is None:
        for atras in range(3):
            r = (agora - timedelta(days=atras)).strftime("%Y%m%d") + "_00"
            if _existe(r):
                rodada = r
                break
        else:
            raise RuntimeError("nenhuma rodada do GEOS FP nos ultimos 3 dias")
    if rodada in _cache:
        return _cache[rodada]
    ini = datetime.strptime(rodada, "%Y%m%d_00").replace(tzinfo=timezone.utc)
    fim = dia_final or (agora + timedelta(days=DIAS_PREVISAO + 1))
    horas = min(240, int((fim - ini).total_seconds() // 3600) + 6)
    horas -= horas % 24
    pedidos = [(v, h, h + 24 - p) for v, (_, p) in VARS.items() for h in range(0, horas, 24)]
    with ThreadPoolExecutor(6) as ex:
        partes = list(ex.map(lambda q: _bloco(rodada, *q), pedidos))
    G = {v: array.array("f") for v in VARS}
    for (v, _, _), a in zip(pedidos, partes):
        G[v].extend(a)
    print("[nasa_geos] rodada " + rodada + ": " + str(horas) + " h, " + str(len(pedidos)) + " blocos")
    _cache[rodada] = (ini, horas, G)
    return _cache[rodada]


def _fuso(uf):
    return -5 if uf == "AC" else -4 if uf in ("MT", "MS", "RO", "RR", "AM") else -3


def _pesos(lat, lon):
    y, x = (lat + 90) / 0.25 - I0, (lon + 180) / 0.3125 - J0
    i, j = int(y), int(x)
    if not (2 <= i < NI - 3 and 2 <= j < NJ - 3):
        return None
    a, b = y - i, x - j
    return i, j, ((i * NJ + j, (1 - a) * (1 - b)), (i * NJ + j + 1, (1 - a) * b),
                  ((i + 1) * NJ + j, a * (1 - b)), ((i + 1) * NJ + j + 1, a * b))


def chance(mm):
    for (a, pa), (b, pb) in zip(CHANCE, CHANCE[1:]):
        if mm <= b:
            return round(pa + (pb - pa) * (mm - a) / (b - a))
    return CHANCE[-1][1]


def categoria(mm, nuvem):
    """(weathercode, tempo) pela chuva do dia e pela fracao de nuvem de dia."""
    if mm >= 20:
        return 65, "chuva"
    if mm >= 5:
        return 63, "chuva"
    if mm >= 1:
        return 51, "garoa"
    if nuvem is None:
        return None, "indef"
    return (0, "sol") if nuvem < 0.25 else (2, "parcial") if nuvem < 0.7 else (3, "nuvem")


def _et0(tx, tn, q, ps, u10, rs, lat, doy):
    """FAO-56 diaria. rs em MJ/m2/dia, ps em Pa, q em kg/kg, vento a 10 m em m/s."""
    es_ = lambda t: 0.6108 * math.exp(17.27 * t / (t + 237.3))
    t, p, u2 = (tx + tn) / 2, ps / 1000, u10 * 0.748
    es, ea = (es_(tx) + es_(tn)) / 2, q * p / (0.622 + 0.378 * q)
    ea = min(ea, es)
    d = 4098 * es_(t) / (t + 237.3) ** 2
    g = 0.000665 * p
    fi, dr = math.radians(lat), 1 + 0.033 * math.cos(2 * math.pi * doy / 365)
    de = 0.409 * math.sin(2 * math.pi * doy / 365 - 1.39)
    ws = math.acos(max(-1, min(1, -math.tan(fi) * math.tan(de))))
    ra = 24 * 60 / math.pi * 0.082 * dr * (ws * math.sin(fi) * math.sin(de) + math.cos(fi) * math.cos(de) * math.sin(ws))
    rso = 0.75 * ra
    rel = max(0.3, min(1.0, rs / rso)) if rso > 0 else 0.5
    rnl = 4.903e-9 * (((tx + 273.16) ** 4 + (tn + 273.16) ** 4) / 2) * (0.34 - 0.14 * math.sqrt(max(ea, 0))) * (1.35 * rel - 0.35)
    rn = 0.77 * rs - rnl
    return max(0.0, (0.408 * d * rn + g * 900 / (t + 273) * u2 * (es - ea)) / (d + g * (1 + 0.34 * u2)))


def dias_municipio(mun, grade, dia0):
    ini, horas, G = grade
    w = _pesos(float(mun["lat"]), float(mun["lon"]))
    if w is None:
        return None
    i, j, ps4 = w
    n2 = NI * NJ
    val = lambda v, k: sum(G[v][k * n2 + c] * p for c, p in ps4)
    fuso, out = _fuso(mun.get("uf")), []
    for d in range(DIAS_PREVISAO):
        dia = dia0 + timedelta(days=d)
        h0 = int((datetime(dia.year, dia.month, dia.day, tzinfo=timezone.utc) - ini).total_seconds() // 3600) - fuso
        hs = [h for h in range(h0, h0 + 24) if 0 <= h < horas]
        if len(hs) < 18:                       # dia incompleto na rodada
            continue
        h3 = [h // 3 for h in hs if h % 3 == 0]
        t = [val("t2m", h) - 273.15 for h in hs]
        mm = sum(max(0.0, val("prectot", h)) for h in hs) * 3600
        us, vs = [val("u10m", h) for h in hs], [val("v10m", h) for h in hs]
        vel = [math.hypot(a, b) for a, b in zip(us, vs)]
        mu, mv = sum(us) / len(us), sum(vs) / len(vs)
        diurnas = [h // 3 for h in hs if h % 3 == 0 and 7 <= h - h0 <= 18]
        nuvem = sum(val("cldtot", k) for k in diurnas) / len(diurnas) if diurnas else None
        viz = 0.0
        for a in range(i - 2, i + 3):
            for b in range(j - 2, j + 3):
                c = a * NJ + b
                viz += sum(max(0.0, G["prectot"][h * n2 + c]) for h in hs) * 3600 / 25
        cod, tempo = categoria(mm, nuvem)
        med3 = lambda v: sum(val(v, k) for k in h3) / len(h3)
        rs = sum(max(0.0, val("swgdn", h)) for h in hs) / len(hs) * 0.0864
        out.append({"data": dia.isoformat(), "tmax": round(max(t), 1), "tmin": round(min(t), 1),
                    "precip_mm": round(mm, 1), "prob_chuva": chance(viz), "weathercode": cod, "tempo": tempo,
                    "vento_kmh": round(max(vel) * 3.6, 1), "rajada_kmh": None,
                    "vento_dir_graus": round(math.degrees(math.atan2(-mu, -mv)) % 360),
                    "et0_mm": round(_et0(max(t), min(t), med3("qv2m"), med3("ps"), sum(vel) / len(vel), rs,
                                         float(mun["lat"]), dia.timetuple().tm_yday), 2)})
    return out


def buscar_clima(municipios):
    agora = datetime.now(timezone.utc)
    if _falha:
        return {}
    if "ok" in _cache:
        return _montar(municipios, _cache["ok"], agora)
    try:
        try:
            grade = carregar()
        except Exception as e:          # rodada do dia ainda subindo: usa a de ontem
            print("[nasa_geos] rodada mais nova incompleta, tentando a anterior: " + str(e))
            grade = carregar((agora - timedelta(days=1)).strftime("%Y%m%d") + "_00")
        _cache["ok"] = grade
    except Exception as e:
        _falha.append(str(e))
        print("[nasa_geos] falhou, mantendo a versao anterior: " + str(e))
        return {}
    return _montar(municipios, grade, agora)


def _montar(municipios, grade, agora):
    res = {}
    for m in municipios:
        dias = dias_municipio(m, grade, (agora + timedelta(hours=_fuso(m.get("uf")))).date())
        if not dias:
            continue
        a = dias[0]
        res[m["ibge"]] = {"ibge": m["ibge"], "nome": m.get("nome"), "uf": m.get("uf"), "lat": m["lat"], "lon": m["lon"],
                          "atual": {k: a[k] for k in ("tmax", "tmin", "precip_mm", "prob_chuva", "weathercode", "tempo")},
                          "previsao_7d": dias, "fonte": "NASA GEOS FP", "rodada": grade[0].strftime("%Y-%m-%dT%HZ"),
                          "atualizado_em": agora.strftime("%Y-%m-%dT%H:%M:%SZ")}
    print("[nasa_geos] ok para " + str(len(res)) + "/" + str(len(municipios)) + " municipios")
    return res
