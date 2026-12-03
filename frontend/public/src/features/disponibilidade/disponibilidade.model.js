import { apiRequest } from "../../shared/api/httpClient.js";

export class DisponibilidadeModel {
  async consultarPeriodo(inicio, fim) {
    return apiRequest(
      `/disponibilidade?inicio=${encodeURIComponent(inicio)}&fim=${encodeURIComponent(fim)}`
    );
  }
}
