export class ContratoRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async buscarPorReserva(idReserva) {
    const [rows] = await this.pool.query(
      "SELECT id_contrato, id_reserva, data_hora_assinatura, condicoes FROM contrato WHERE id_reserva = ?",
      [idReserva]
    );
    if (rows.length === 0) {
      return null;
    }
    const row = rows[0];
    return {
      id_contrato: Number(row.id_contrato),
      id_reserva: Number(row.id_reserva),
      data_hora_assinatura: row.data_hora_assinatura,
      condicoes: row.condicoes,
    };
  }

  async criar(idReserva, condicoes, conn) {
    await conn.query(
      "INSERT INTO contrato (id_reserva, data_hora_assinatura, condicoes) VALUES (?, NOW(), ?)",
      [idReserva, condicoes]
    );
  }
}
