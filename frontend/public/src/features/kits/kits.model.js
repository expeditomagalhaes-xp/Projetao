import { apiRequest } from "../../shared/api/httpClient.js";

export class KitsModel {
  async carregarDados() {
    const [kits, pecas] = await Promise.all([apiRequest("/kits"), apiRequest("/pecas")]);
    return { kits, pecas };
  }

  async criar(dados) {
    return apiRequest("/kits", { method: "POST", body: dados });
  }

  async atualizar(idKit, dados) {
    return apiRequest(`/kits/${idKit}`, { method: "PUT", body: dados });
  }
}
