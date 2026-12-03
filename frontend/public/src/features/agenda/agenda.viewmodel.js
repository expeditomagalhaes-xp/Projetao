import { dataCurta, dataHora, hojeSql, paraData, sqlData } from "../../shared/utils/dateUtils.js";

export class AgendaViewModel {
  constructor(model) {
    this.model = model;
    this.filtro = "todos";
    this.dadosCarregados = null;
  }

  async carregar(agora = new Date()) {
    const { resumo, reservas } = await this.model.carregarDados();

    const statusMap = {};
    for (const item of resumo.status || []) {
      statusMap[item.status] = Number(item.qtd);
    }

    const eventosRetirada = reservas
      .filter((r) => r.status === "RESERVADA")
      .map((r) => ({ r, quando: r.data_hora_retirada, tipo: "retirada" }));

    const eventosDevolucao = reservas
      .filter((r) => r.status === "RETIRADA")
      .map((r) => ({ r, quando: r.data_hora_devolucao, tipo: "devolucao" }));

    const todosEventos = [...eventosRetirada, ...eventosDevolucao].sort((a, b) =>
      a.quando.localeCompare(b.quando)
    );

    const atrasados = todosEventos.filter((evento) => paraData(evento.quando) < agora).length;

    this.dadosCarregados = {
      qtdReservadas: statusMap.RESERVADA || 0,
      qtdRetiradas: statusMap.RETIRADA || 0,
      qtdAbertas: Number(resumo.ocorrenciasAbertas || 0),
      atrasados,
      todosEventos,
      qtdRetiradasEventos: eventosRetirada.length,
      qtdDevolucoesEventos: eventosDevolucao.length,
    };

    return this.dadosCarregados;
  }

  definirFiltro(filtro) {
    this.filtro = filtro;
  }

  obterEventosAgrupados(agora = new Date()) {
    if (!this.dadosCarregados) {
      return [];
    }

    const filtrados = this.dadosCarregados.todosEventos.filter((evento) => {
      if (this.filtro === "todos") {
        return true;
      }
      return evento.tipo === this.filtro;
    });

    const grupos = {};
    for (const evento of filtrados) {
      let chave = evento.quando.slice(0, 10);
      if (paraData(evento.quando) < agora) {
        chave = "0000-atrasadas";
      }
      if (!grupos[chave]) {
        grupos[chave] = [];
      }
      grupos[chave].push(evento);
    }

    const amanha = sqlData(new Date(agora.getTime() + 864e5));
    const hoje = hojeSql();

    return Object.entries(grupos).map(([dia, eventos]) => {
      let rotuloDia = dataCurta(dia);
      if (dia === "0000-atrasadas") {
        rotuloDia = "Em atraso";
      } else if (dia === hoje) {
        rotuloDia = "Hoje";
      } else if (dia === amanha) {
        rotuloDia = "Amanhã";
      }

      const itens = eventos.map(({ r, quando, tipo }) => {
        const atrasado = paraData(quando) < agora;
        const primeiroNome = r.cliente.split(" ")[0];
        let mensagemZap = `Olá, ${primeiroNome}! Sobre a devolução da reserva nº ${r.id_reserva} (${dataHora(r.data_hora_devolucao)}).`;
        let rota = `devolucao-${r.id_reserva}`;
        let subAcao = "Devolve";
        let rotuloTag = "Devolução";
        let classeTag = "RETIRADA";

        if (tipo === "retirada") {
          mensagemZap = `Olá, ${primeiroNome}! Lembrando da retirada da sua reserva nº ${r.id_reserva} (${dataHora(r.data_hora_retirada)}).`;
          rota = `retirada-${r.id_reserva}`;
          subAcao = "Retira";
          rotuloTag = "Retirada";
          classeTag = "RESERVADA";
        }

        if (atrasado) {
          subAcao = dataCurta(quando);
          classeTag = "erro";
        }

        let resumoItens = r.kits || "Peças avulsas";
        if (r.kits && r.avulsas) {
          resumoItens = `${r.kits} + avulsas`;
        }

        return {
          reserva: r,
          quando,
          tipo,
          atrasado,
          mensagemZap,
          rota,
          subAcao,
          rotuloTag,
          classeTag,
          resumoItens,
        };
      });

      return {
        dia,
        ehAtrasado: dia === "0000-atrasadas",
        rotuloDia,
        itens,
      };
    });
  }
}
