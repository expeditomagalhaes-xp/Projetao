import { apiRequest } from "../../shared/api/httpClient.js";

export class AgendaModel {
  async carregarDados() {
    const [resumo, reservas] = await Promise.all([
      apiRequest("/resumo"),
      apiRequest("/reservas"),
    ]);
    return { resumo, reservas };
  }
}
