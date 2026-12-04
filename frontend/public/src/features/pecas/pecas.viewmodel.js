export class PecasViewModel {
  constructor(model) {
    this.model = model;
    this.lista = [];
    this.filtro = "";
    this.soComOcorrencia = false;
  }

  async carregar() {
    this.lista = await this.model.listar();
    return {
      total: this.lista.length,
      qtdComOcorrencia: this.lista.filter((p) => p.em_ocorrencia > 0).length,
    };
  }

  filtrar() {
    const termo = this.filtro.trim().toLowerCase();
    return this.lista.filter((peca) => {
      const bateTexto = !termo || peca.descricao.toLowerCase().includes(termo);
      const bateOcorrencia = !this.soComOcorrencia || peca.em_ocorrencia > 0;
      return bateTexto && bateOcorrencia;
    });
  }

  async salvar(pecaExistente, dados) {
    if (pecaExistente) {
      return this.model.atualizar(pecaExistente.id_peca, dados);
    }
    return this.model.criar(dados);
  }
}
