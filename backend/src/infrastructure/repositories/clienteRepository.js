export class ClienteRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async listarComTotalReservas() {
    const [rows] = await this.pool.query(`
      SELECT c.*, COUNT(r.id_reserva) AS reservas
      FROM cliente c
      LEFT JOIN reserva r ON r.id_cliente = c.id_cliente
      GROUP BY c.id_cliente
      ORDER BY c.nome
    `);

    return rows.map((row) => ({
      id_cliente: Number(row.id_cliente),
      nome: row.nome,
      telefone: row.telefone,
      instagram: row.instagram,
      reservas: Number(row.reservas),
    }));
  }

  async buscarPorId(idCliente, executor = this.pool) {
    const [rows] = await executor.query(
      "SELECT id_cliente, nome, telefone, instagram FROM cliente WHERE id_cliente = ?",
      [idCliente]
    );
    if (rows.length === 0) {
      return null;
    }
    return {
      id_cliente: Number(rows[0].id_cliente),
      nome: rows[0].nome,
      telefone: rows[0].telefone,
      instagram: rows[0].instagram,
    };
  }

  async buscarNomePorDigitosTelefone(digitosTelefone, ignorarId = 0) {
    const [rows] = await this.pool.query(
      "SELECT nome FROM cliente WHERE REGEXP_REPLACE(telefone, '[^0-9]', '') = ? AND id_cliente <> ? LIMIT 1",
      [digitosTelefone, ignorarId]
    );
    if (rows.length === 0) {
      return null;
    }
    return rows[0].nome;
  }

  async criar({ nome, telefone, instagram }) {
    const [result] = await this.pool.query(
      "INSERT INTO cliente (nome, telefone, instagram) VALUES (?, ?, ?)",
      [nome, telefone, instagram]
    );
    return Number(result.insertId);
  }

  async atualizar(idCliente, { nome, telefone, instagram }) {
    const [result] = await this.pool.query(
      "UPDATE cliente SET nome = ?, telefone = ?, instagram = ? WHERE id_cliente = ?",
      [nome, telefone, instagram, idCliente]
    );
    return result.affectedRows > 0;
  }
}
