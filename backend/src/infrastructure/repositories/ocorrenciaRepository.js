export class OcorrenciaRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async contarAbertas() {
    const [rows] = await this.pool.query(
      "SELECT COUNT(*) AS qtd FROM ocorrencia WHERE resolvida = FALSE"
    );
    return Number(rows[0].qtd);
  }

  async listar({ situacao, cliente, peca }) {
    const filtros = [];
    const argumentos = [];

    if (situacao === "abertas") {
      filtros.push("o.resolvida = FALSE");
    } else if (situacao === "resolvidas") {
      filtros.push("o.resolvida = TRUE");
    }

    if (cliente) {
      filtros.push("c.nome LIKE ?");
      argumentos.push(`%${cliente}%`);
    }

    if (peca) {
      filtros.push("p.descricao LIKE ?");
      argumentos.push(`%${peca}%`);
    }

    let clausulaWhere = "";
    if (filtros.length > 0) {
      clausulaWhere = `WHERE ${filtros.join(" AND ")}`;
    }

    const [rows] = await this.pool.query(
      `
      SELECT o.*, p.descricao, c.nome AS cliente
      FROM ocorrencia o
      JOIN peca p ON p.id_peca = o.id_peca
      JOIN reserva r ON r.id_reserva = o.id_reserva
      JOIN cliente c ON c.id_cliente = r.id_cliente
      ${clausulaWhere}
      ORDER BY o.resolvida, o.data_registro DESC
      `,
      argumentos
    );

    return rows.map((row) => ({
      id_ocorrencia: Number(row.id_ocorrencia),
      id_reserva: Number(row.id_reserva),
      id_peca: Number(row.id_peca),
      quantidade: Number(row.quantidade),
      tipo: row.tipo,
      valor_informado: Number(row.valor_informado),
      data_registro: row.data_registro,
      resolvida: Boolean(row.resolvida),
      data_resolucao: row.data_resolucao,
      forma_resolucao: row.forma_resolucao,
      descricao: row.descricao,
      cliente: row.cliente,
    }));
  }

  async listarPorReserva(idReserva) {
    const [rows] = await this.pool.query(
      `
      SELECT o.*, p.descricao
      FROM ocorrencia o
      JOIN peca p ON p.id_peca = o.id_peca
      WHERE o.id_reserva = ?
      `,
      [idReserva]
    );
    return rows.map((row) => ({
      id_ocorrencia: Number(row.id_ocorrencia),
      id_reserva: Number(row.id_reserva),
      id_peca: Number(row.id_peca),
      quantidade: Number(row.quantidade),
      tipo: row.tipo,
      valor_informado: Number(row.valor_informado),
      data_registro: row.data_registro,
      resolvida: Boolean(row.resolvida),
      data_resolucao: row.data_resolucao,
      forma_resolucao: row.forma_resolucao,
      descricao: row.descricao,
    }));
  }

  async criar(idReserva, ocorrencia, conn) {
    await conn.query(
      `
      INSERT INTO ocorrencia (id_reserva, id_peca, quantidade, tipo, valor_informado, data_registro)
      VALUES (?, ?, ?, ?, ?, CURDATE())
      `,
      [idReserva, ocorrencia.id_peca, ocorrencia.quantidade, ocorrencia.tipo, ocorrencia.valor]
    );
  }

  async buscarPorIdParaAtualizacao(idOcorrencia, conn) {
    const [rows] = await conn.query(
      "SELECT id_ocorrencia, tipo, resolvida FROM ocorrencia WHERE id_ocorrencia = ? FOR UPDATE",
      [idOcorrencia]
    );
    if (rows.length === 0) {
      return null;
    }
    return {
      id_ocorrencia: Number(rows[0].id_ocorrencia),
      tipo: rows[0].tipo,
      resolvida: Boolean(rows[0].resolvida),
    };
  }

  async marcarComoResolvida(idOcorrencia, formaResolucao, conn) {
    await conn.query(
      "UPDATE ocorrencia SET resolvida = TRUE, data_resolucao = CURDATE(), forma_resolucao = ? WHERE id_ocorrencia = ?",
      [formaResolucao, idOcorrencia]
    );
  }
}
