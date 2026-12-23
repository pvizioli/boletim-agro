// Busca no site de previsão, que é fechado, só os números finais por distrito e regional.
// A entrada lá é pela identidade que a Vercel assina para este projeto; não há senha nem chave aqui.
const ORIGEM = process.env.VERCEL_ENV === "production"
  ? "https://safra-previsao.vercel.app"
  : "https://safra-previsao-git-previsao-distritos-pviziolis-projects.vercel.app";

module.exports = async (req, res) => {
  if (req.method !== "GET") return res.status(405).end();
  try {
    const r = await fetch(ORIGEM + "/api/distritos", {
      headers: { "x-vercel-trusted-oidc-idp-token": req.headers["x-vercel-oidc-token"] || "" },
      redirect: "manual", signal: AbortSignal.timeout(12000),
    });
    if (r.status !== 200 || !/json/.test(r.headers.get("content-type") || "")) throw new Error("origem respondeu " + r.status);
    const j = await r.json();
    res.setHeader("Cache-Control", "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json(j);
  } catch (e) {
    console.error("previsao:", e.message);
    res.setHeader("Cache-Control", "no-store");
    res.status(503).json({ erro: "Previsão fora do ar agora." });
  }
};
