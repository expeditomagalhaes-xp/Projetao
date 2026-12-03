import { soDigitos } from "../../shared/security/sanitizer.js";

export class ClientesViewModel {
  constructor(model) {
    this.model = model;
    this.lista = [];
    this.busca = "";
  }

  async carregar() {
    this.lista = await this.model.listar();
    return this.lista;
  }

  filtrar() {
    const termo = this.busca.trim().toLowerCase();
    const digitos = soDigitos(this.busca);

    return this.lista.filter((cliente) => {
      if (!termo) {
        return true;
      }
      const bateNome = cliente.nome.toLowerCase().includes(termo);
      const bateTelefone = Boolean(digitos) && soDigitos(cliente.telefone).includes(digitos);
      return bateNome || bateTelefone;
    });
  }

  async carregarDetalhe(idCliente) {
    const { lista, reservas, ocorrencias } = await this.model.carregarDetalhe(idCliente);
    const cliente = lista.find((x) => x.id_cliente === idCliente);
    if (!cliente) {
      throw new Error("Cliente não encontrado.");
    }
    const minhasOcorrencias = ocorrencias.filter((o) =>
      reservas.some((r) => r.id_reserva === o.id_reserva)
    );
    const valorOcorrencias = minhasOcorrencias.reduce(
      (soma, o) => soma + Number(o.valor_informado),
      0
    );
    return { cliente, reservas, minhasOcorrencias, valorOcorrencias };
  }

  async salvarCliente(clienteExistente, dados) {
    if (clienteExistente) {
      await this.model.atualizar(clienteExistente.id_cliente, dados);
      return { ...clienteExistente, ...dados };
    }
    const criado = await this.model.criar(dados);
    return { id_cliente: criado.id_cliente, ...dados };
  }
}
