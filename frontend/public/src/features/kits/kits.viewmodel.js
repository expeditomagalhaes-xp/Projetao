export class KitsViewModel {
  constructor(model) {
    this.model = model;
    this.kits = [];
    this.pecas = [];
  }

  async carregar() {
    const { kits, pecas } = await this.model.carregarDados();
    this.kits = kits;
    this.pecas = pecas;
    return { kits, pecas };
  }

  async salvar(kitExistente, nome, composicao) {
    const body = { nome, pecas: composicao };
    if (kitExistente) {
      return this.model.atualizar(kitExistente.id_kit, body);
    }
    return this.model.criar(body);
  }
}
