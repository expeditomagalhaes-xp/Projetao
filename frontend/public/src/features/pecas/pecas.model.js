import { apiRequest } from "../../shared/api/httpClient.js";

export class PecasModel {
  async listar() {
    return apiRequest("/pecas");
  }

  async criar(dados) {
    return apiRequest("/pecas", { method: "POST", body: dados });
  }

  async atualizar(idPeca, dados) {
    return apiRequest(`/pecas/${idPeca}`, { method: "PUT", body: dados });
  }
}
