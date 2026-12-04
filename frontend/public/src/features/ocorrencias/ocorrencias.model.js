import { apiRequest } from "../../shared/api/httpClient.js";

export class OcorrenciasModel {
  async listar() {
    return apiRequest("/ocorrencias");
  }

  async resolver(idOcorrencia, forma) {
    return apiRequest(`/ocorrencias/${idOcorrencia}/resolver`, {
      method: "POST",
      body: { forma },
    });
  }
}
