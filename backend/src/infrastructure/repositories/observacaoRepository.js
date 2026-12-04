export class ObservacaoRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async listarPorReserva(idReserva) {
    const [rows] = await this.pool.query(
      "SELECT id_observacao, id_reserva, data_hora, momento, texto FROM observacao WHERE id_reserva = ? ORDER BY data_hora",
      [idReserva]
    );
    return rows.map((row) => ({
      id_observacao: Number(row.id_observacao),
      id_reserva: Number(row.id_reserva),
      data_hora: row.data_hora,
      momento: row.momento,
      texto: row.texto,
    }));
  }

  async criar(idReserva, momento, texto, executor = this.pool) {
    await executor.query(
      "INSERT INTO observacao (id_reserva, momento, texto) VALUES (?, ?, ?)",
      [idReserva, momento, texto]
    );
  }
}
