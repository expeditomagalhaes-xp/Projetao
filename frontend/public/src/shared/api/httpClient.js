import { createDemoAdapter } from "./demoAdapter.js";

const demoAdapter = createDemoAdapter();

export function isModoDemo() {
  if (typeof window === "undefined") {
    return false;
  }
  const params = new URLSearchParams(window.location.search);
  return (
    window.location.hostname.endsWith("github.io") ||
    window.location.protocol === "file:" ||
    params.has("demo")
  );
}

export function resetarDemo() {
  demoAdapter.reset();
}

function obterBaseUrlApi() {
  if (typeof window !== "undefined" && window.APP_CONFIG && window.APP_CONFIG.apiBaseUrl) {
    return String(window.APP_CONFIG.apiBaseUrl).replace(/\/+$/, "");
  }
  return "";
}

export async function apiRequest(caminho, opcoes = {}) {
  if (isModoDemo()) {
    return demoAdapter.request(caminho, opcoes);
  }

  const baseUrl = obterBaseUrlApi();
  const fetchOptions = {
    method: opcoes.method || "GET",
    headers: { "Content-Type": "application/json" },
  };
  if (opcoes.body !== undefined) {
    fetchOptions.body = JSON.stringify(opcoes.body);
  }

  const resposta = await fetch(`${baseUrl}/api${caminho}`, fetchOptions);
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw new Error(dados.erro || "Falha na comunicação com o servidor.");
  }
  return dados;
}
