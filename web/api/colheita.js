// Os arquivos da colheita por satélite chegam prontos do lado fechado, nos mesmos endereços de antes (web/vercel.json).
const ORIGEM = process.env.VERCEL_ENV === "production"
  ? "https://safra-previsao.vercel.app"
  : "https://safra-previsao-git-colheita-privada-pviziolis-projects.vercel.app";
const ACEITO = /^(colheita|resumo)\.json$|^colheita_distritos\.(csv|xlsx)$|^historico\/(index|\d{4}-\d\d-\d\d)\.json$/;

module.exports = async (req, res) => {
  const f = String((req.query || {}).f || "");
  if (req.method !== "GET" || !ACEITO.test(f)) return res.status(404).end();
  res.setHeader("Access-Control-Allow-Origin", "*");
  try {
    const r = await fetch(ORIGEM + "/api/colheita?f=" + encodeURIComponent(f), {
      headers: { "x-vercel-trusted-oidc-idp-token": req.headers["x-vercel-oidc-token"] || "" },
      redirect: "manual", signal: AbortSignal.timeout(12000),
    });
    if (r.status === 404) return res.status(404).end();
    if (r.status !== 200 || /html/.test(r.headers.get("content-type") || "")) throw new Error("origem respondeu " + r.status);
    res.setHeader("Content-Type", r.headers.get("content-type"));
    res.setHeader("Cache-Control", "public, max-age=300, s-maxage=1800, stale-while-revalidate=604800");
    res.status(200).send(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    console.error("colheita:", f, e.message);
    res.setHeader("Cache-Control", "no-store");
    res.status(503).end();
  }
};
