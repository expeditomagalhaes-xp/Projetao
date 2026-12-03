import { STATUS } from "../../shared/utils/formatters.js";

export const estadoReservas = {
  status: "",
  busca: "",
  inicio: "",
  fim: "",
};

export function definirFiltroStatusReservas(status) {
  estadoReservas.status = status;
}

export class ReservasViewModel {
  constructor(model) {
    this.model = model;
    this.todas = [];
  }

  async carregar() {
    this.todas = await this.model.listar();
    const contagens = { "": this.todas.length };
    for (const chave of Object.keys(STATUS)) {
      contagens[chave] = this.todas.filter((r) => r.status === chave).length;
    }
    return contagens;
  }

  filtrar() {
    const termo = estadoReservas.busca.trim().toLowerCase();
    return this.todas.filter((reserva) => {
      if (estadoReservas.status && reserva.status !== estadoReservas.status) {
        return false;
      }
      if (termo) {
        const bateCliente = reserva.cliente.toLowerCase().includes(termo);
        const bateNumero = String(reserva.id_reserva) === termo;
        if (!bateCliente && !bateNumero) {
          return false;
        }
      }
      if (estadoReservas.inicio && reserva.data_festa < estadoReservas.inicio) {
        return false;
      }
      if (estadoReservas.fim && reserva.data_festa > estadoReservas.fim) {
        return false;
      }
      return true;
    });
  }
}
