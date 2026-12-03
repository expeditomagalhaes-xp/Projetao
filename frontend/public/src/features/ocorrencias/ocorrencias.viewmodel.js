export class OcorrenciasViewModel {
  constructor(model) {
    this.model = model;
    this.situacao = "abertas";
    this.busca = "";
    this.todas = [];
  }

  async carregar() {
    this.todas = await this.model.listar();
    return {
      total: this.todas.length,
      qtdAbertas: this.todas.filter((o) => !o.resolvida).length,
      qtdResolvidas: this.todas.filter((o) => o.resolvida).length,
    };
  }

  filtrar() {
    const termo = this.busca.trim().toLowerCase();
    return this.todas.filter((ocorrencia) => {
      if (this.situacao === "abertas" && ocorrencia.resolvida) {
        return false;
      }
      if (this.situacao === "resolvidas" && !ocorrencia.resolvida) {
        return false;
      }
      if (!termo) {
        return true;
      }
      return (
        ocorrencia.cliente.toLowerCase().includes(termo) ||
        ocorrencia.descricao.toLowerCase().includes(termo)
      );
    });
  }

  async resolver(idOcorrencia, forma) {
    return this.model.resolver(idOcorrencia, forma);
  }
}
