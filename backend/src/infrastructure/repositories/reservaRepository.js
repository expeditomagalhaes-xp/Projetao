export class ReservaRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async obterContagemPorStatus() {
    const [rows] = await this.pool.query("SELECT status, COUNT(*) AS qtd FROM reserva GROUP BY status");
    return rows.map((row) => ({
      status: row.status,
      qtd: Number(row.qtd),
    }));
  }

  async listarProximasRetiradas(limite = 5) {
    const [rows] = await this.pool.query(
      `
      SELECT r.id_reserva, c.nome, r.data_hora_retirada, r.status
      FROM reserva r
      JOIN cliente c ON c.id_cliente = r.id_cliente
      WHERE r.status = 'RESERVADA'
      ORDER BY r.data_hora_retirada
      LIMIT ?
      `,
      [limite]
    );
    return rows.map((row) => ({
      id_reserva: Number(row.id_reserva),
      nome: row.nome,
      data_hora_retirada: row.data_hora_retirada,
      status: row.status,
    }));
  }

  async listarProximasDevolucoes(limite = 5) {
    const [rows] = await this.pool.query(
      `
      SELECT r.id_reserva, c.nome, r.data_hora_devolucao
      FROM reserva r
      JOIN cliente c ON c.id_cliente = r.id_cliente
      WHERE r.status = 'RETIRADA'
      ORDER BY r.data_hora_devolucao
      LIMIT ?
      `,
      [limite]
    );
    return rows.map((row) => ({
      id_reserva: Number(row.id_reserva),
      nome: row.nome,
      data_hora_devolucao: row.data_hora_devolucao,
    }));
  }

  async listar({ status, idCliente, cliente, inicio, fim }) {
    const filtros = [];
    const argumentos = [];

    if (status) {
      filtros.push("r.status = ?");
      argumentos.push(status);
    }
    if (idCliente) {
      filtros.push("r.id_cliente = ?");
      argumentos.push(idCliente);
    }
    if (cliente) {
      filtros.push("c.nome LIKE ?");
      argumentos.push(`%${cliente}%`);
    }
    if (inicio) {
      filtros.push("r.data_festa >= ?");
      argumentos.push(inicio);
    }
    if (fim) {
      filtros.push("r.data_festa <= ?");
      argumentos.push(fim);
    }

    let clausulaWhere = "";
    if (filtros.length > 0) {
      clausulaWhere = `WHERE ${filtros.join(" AND ")}`;
    }

    const [rows] = await this.pool.query(
      `
      SELECT r.*, c.nome AS cliente, c.telefone,
             (SELECT COALESCE(SUM(ir.quantidade), 0) FROM item_reserva ir WHERE ir.id_reserva = r.id_reserva) AS total_pecas,
             (SELECT GROUP_CONCAT(DISTINCT k.nome SEPARATOR ', ') FROM item_reserva ir JOIN kit k ON k.id_kit = ir.id_kit
              WHERE ir.id_reserva = r.id_reserva) AS kits,
             (SELECT COUNT(*) FROM item_reserva ir WHERE ir.id_reserva = r.id_reserva AND ir.id_kit IS NULL) AS avulsas
      FROM reserva r
      JOIN cliente c ON c.id_cliente = r.id_cliente
      ${clausulaWhere}
      ORDER BY r.data_hora_retirada DESC
      `,
      argumentos
    );

    return rows.map((row) => ({
      id_reserva: Number(row.id_reserva),
      id_cliente: Number(row.id_cliente),
      data_pedido: row.data_pedido,
      data_festa: row.data_festa,
      data_hora_retirada: row.data_hora_retirada,
      data_hora_devolucao: row.data_hora_devolucao,
      status: row.status,
      cliente: row.cliente,
      telefone: row.telefone,
      kits: row.kits,
      total_pecas: Number(row.total_pecas),
      avulsas: Number(row.avulsas),
    }));
  }

  async buscarCabecalhoPorId(idReserva) {
    const [rows] = await this.pool.query(
      `
      SELECT r.*, c.nome AS cliente, c.telefone
      FROM reserva r
      JOIN cliente c ON c.id_cliente = r.id_cliente
      WHERE r.id_reserva = ?
      `,
      [idReserva]
    );
    if (rows.length === 0) {
      return null;
    }
    const row = rows[0];
    return {
      id_reserva: Number(row.id_reserva),
      id_cliente: Number(row.id_cliente),
      data_pedido: row.data_pedido,
      data_festa: row.data_festa,
      data_hora_retirada: row.data_hora_retirada,
      data_hora_devolucao: row.data_hora_devolucao,
      status: row.status,
      cliente: row.cliente,
      telefone: row.telefone,
    };
  }

  async listarItensDaReserva(idReserva) {
    const [rows] = await this.pool.query(
      `
      SELECT ir.id_peca, p.descricao, COALESCE(k.nome, 'Avulsa') AS origem, ir.quantidade
      FROM item_reserva ir
      JOIN peca p ON p.id_peca = ir.id_peca
      LEFT JOIN kit k ON k.id_kit = ir.id_kit
      WHERE ir.id_reserva = ?
      ORDER BY origem, p.descricao
      `,
      [idReserva]
    );
    return rows.map((row) => ({
      id_peca: Number(row.id_peca),
      descricao: row.descricao,
      origem: row.origem,
      quantidade: Number(row.quantidade),
    }));
  }

  async buscarStatus(idReserva) {
    const [rows] = await this.pool.query("SELECT status FROM reserva WHERE id_reserva = ?", [idReserva]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0].status;
  }

  async buscarStatusParaAtualizacao(idReserva, conn) {
    const [rows] = await conn.query(
      "SELECT status FROM reserva WHERE id_reserva = ? FOR UPDATE",
      [idReserva]
    );
    if (rows.length === 0) {
      return null;
    }
    return rows[0].status;
  }

  async somarQuantidadesPorPeca(idReserva, conn) {
    const [rows] = await conn.query(
      "SELECT id_peca, SUM(quantidade) AS qtd FROM item_reserva WHERE id_reserva = ? GROUP BY id_peca",
      [idReserva]
    );
    const mapa = new Map();
    for (const row of rows) {
      mapa.set(Number(row.id_peca), Number(row.qtd));
    }
    return mapa;
  }

  async obterDataAtualBanco(conn) {
    const [rows] = await conn.query("SELECT CURDATE() AS hoje");
    return String(rows[0].hoje);
  }

  async criarReservaComItens({ idCliente, dataFesta, retirada, devolucao, itens }, conn) {
    const [result] = await conn.query(
      `
      INSERT INTO reserva (id_cliente, data_pedido, data_festa, data_hora_retirada, data_hora_devolucao)
      VALUES (?, CURDATE(), ?, ?, ?)
      `,
      [idCliente, dataFesta, retirada, devolucao]
    );
    const idReserva = Number(result.insertId);

    for (const item of itens) {
      await conn.query(
        "INSERT INTO item_reserva (id_reserva, id_peca, id_kit, quantidade) VALUES (?, ?, ?, ?)",
        [idReserva, item.id_peca, item.id_kit, item.quantidade]
      );
    }

    return idReserva;
  }

  async atualizarStatus(idReserva, novoStatus, conn) {
    await conn.query("UPDATE reserva SET status = ? WHERE id_reserva = ?", [novoStatus, idReserva]);
  }
}
