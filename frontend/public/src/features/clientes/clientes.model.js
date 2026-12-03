import { apiRequest } from "../../shared/api/httpClient.js";

export class ClientesModel {
  async listar() {
    return apiRequest("/clientes");
  }

  async criar(dados) {
    return apiRequest("/clientes", { method: "POST", body: dados });
  }

  async atualizar(idCliente, dados) {
    return apiRequest(`/clientes/${idCliente}`, { method: "PUT", body: dados });
  }

  async carregarDetalhe(idCliente) {
    const [lista, reservas, ocorrencias] = await Promise.all([
      apiRequest("/clientes"),
      apiRequest(`/reservas?id_cliente=${idCliente}`),
      apiRequest("/ocorrencias"),
    ]);
    return { lista, reservas, ocorrencias };
  }
}
