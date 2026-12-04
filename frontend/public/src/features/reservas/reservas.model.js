import { apiRequest } from "../../shared/api/httpClient.js";

export class ReservasModel {
  async listar() {
    return apiRequest("/reservas");
  }

  async buscarDetalhe(idReserva) {
    return apiRequest(`/reservas/${idReserva}`);
  }

  async criar(payload) {
    return apiRequest("/reservas", { method: "POST", body: payload });
  }

  async adicionarObservacao(idReserva, payload) {
    return apiRequest(`/reservas/${idReserva}/observacoes`, {
      method: "POST",
      body: payload,
    });
  }

  async registrarRetirada(idReserva, payload) {
    return apiRequest(`/reservas/${idReserva}/retirada`, {
      method: "POST",
      body: payload,
    });
  }

  async registrarDevolucao(idReserva, payload) {
    return apiRequest(`/reservas/${idReserva}/devolucao`, {
      method: "POST",
      body: payload,
    });
  }

  async carregarDadosSelecaoItens(inicio, fim) {
    const [disponibilidade, kits] = await Promise.all([
      apiRequest(
        `/disponibilidade?inicio=${encodeURIComponent(inicio)}&fim=${encodeURIComponent(fim)}`
      ),
      apiRequest("/kits"),
    ]);
    return { disponibilidade, kits };
  }

  async carregarClientes() {
    return apiRequest("/clientes");
  }

  async carregarRevisao() {
    const [kits, clientes] = await Promise.all([
      apiRequest("/kits"),
      apiRequest("/clientes"),
    ]);
    return { kits, clientes };
  }
}
