/**
 * Aplica política CORS restritiva baseada em lista de origens permitidas.
 */
export function aplicarPoliticaCors(req, res, corsOrigins, isProduction) {
  const origemRequisicao = req.headers.origin;

  if (corsOrigins.length > 0) {
    if (origemRequisicao && corsOrigins.includes(origemRequisicao)) {
      res.setHeader("Access-Control-Allow-Origin", origemRequisicao);
      res.setHeader("Vary", "Origin");
    }
  } else if (!isProduction) {
    let origemPadrao = "*";
    if (origemRequisicao) {
      origemPadrao = origemRequisicao;
      res.setHeader("Vary", "Origin");
    }
    res.setHeader("Access-Control-Allow-Origin", origemPadrao);
  }

  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}
