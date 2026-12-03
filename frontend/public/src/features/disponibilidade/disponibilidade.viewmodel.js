import { hojeSql, sqlData } from "../../shared/utils/dateUtils.js";

export class DisponibilidadeViewModel {
  constructor(model) {
    this.model = model;
    this.soLivres = false;
    this.ultimoResultado = null;
  }

  async consultar(inicio, fim) {
    if (fim <= inicio) {
      throw new Error("A devolução precisa ser depois da retirada.");
    }
    this.ultimoResultado = await this.model.consultarPeriodo(inicio, fim);
    return this.ultimoResultado;
  }

  filtrarPecas() {
    if (!this.ultimoResultado) {
      return [];
    }
    if (this.soLivres) {
      return this.ultimoResultado.pecas.filter((p) => p.livre > 0);
    }
    return this.ultimoResultado.pecas;
  }

  montarRascunhoParaPeriodo(retData, retHora, devData, devHora) {
    const meio = new Date(new Date(`${retData}T12:00`).getTime() + 864e5);
    const meioSql = sqlData(meio);
    let festaSugerida = retData;
    if (meioSql <= devData) {
      festaSugerida = meioSql;
    }

    const hoje = hojeSql();
    const periodoValido =
      festaSugerida >= hoje && festaSugerida >= retData && festaSugerida <= devData;

    let etapa = 1;
    let festa = "";
    if (periodoValido) {
      etapa = 2;
      festa = festaSugerida;
    }

    return {
      etapa,
      festa,
      retData,
      retHora,
      devData,
      devHora,
      periodoValido,
    };
  }
}
