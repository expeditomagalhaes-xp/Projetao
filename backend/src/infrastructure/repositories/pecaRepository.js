import { calcularSaldoLivre } from "../../domain/rules/disponibilidadeRules.js";

const SQL_SALDO_PERIODO = `
  SELECT p.id_peca, p.descricao, p.quantidade_estoque AS estoque,
         COALESCE((SELECT SUM(ir.quantidade)
                   FROM item_reserva ir
                   JOIN reserva r ON r.id_reserva = ir.id_reserva
                   WHERE ir.id_peca = p.id_peca
                     AND r.status IN ('RESERVADA', 'RETIRADA')
                     AND r.data_hora_retirada < ?
                     AND r.data_hora_devolucao > ?), 0) AS reservada,
         COALESCE(v.qtd_em_ocorrencia, 0) AS em_ocorrencia
  FROM peca p
  LEFT JOIN vw_peca_indisponivel v ON v.id_peca = p.id_peca
  ORDER BY p.descricao
`;

export class PecaRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async listarTodasComOcorrencia() {
    const [rows] = await this.pool.query(`
      SELECT p.*, COALESCE(v.qtd_em_ocorrencia, 0) AS em_ocorrencia
      FROM peca p
      LEFT JOIN vw_peca_indisponivel v ON v.id_peca = p.id_peca
      ORDER BY p.descricao
    `);

    return rows.map((row) => ({
      id_peca: Number(row.id_peca),
      descricao: row.descricao,
      quantidade_estoque: Number(row.quantidade_estoque),
      em_ocorrencia: Number(row.em_ocorrencia),
    }));
  }

  async calcularSaldoPeriodo(inicio, fim, executor = this.pool) {
    const [rows] = await executor.query(SQL_SALDO_PERIODO, [fim, inicio]);
    return rows.map((row) => {
      const estoque = Number(row.estoque);
      const reservada = Number(row.reservada);
      const emOcorrencia = Number(row.em_ocorrencia);
      return {
        id_peca: Number(row.id_peca),
        descricao: row.descricao,
        estoque,
        reservada,
        em_ocorrencia: emOcorrencia,
        livre: calcularSaldoLivre(estoque, reservada, emOcorrencia),
      };
    });
  }

  async calcularPicoReservado(idPeca) {
    const [rows] = await this.pool.query(
      `
      SELECT COALESCE(MAX(t.total), 0) AS pico FROM (
        SELECT r1.id_reserva, SUM(ir2.quantidade) AS total
        FROM reserva r1
        JOIN reserva r2 ON r2.status IN ('RESERVADA', 'RETIRADA')
                       AND r2.data_hora_retirada <= r1.data_hora_retirada
                       AND r2.data_hora_devolucao > r1.data_hora_retirada
        JOIN item_reserva ir2 ON ir2.id_reserva = r2.id_reserva AND ir2.id_peca = ?
        WHERE r1.status IN ('RESERVADA', 'RETIRADA')
          AND EXISTS (SELECT 1 FROM item_reserva ir1 WHERE ir1.id_reserva = r1.id_reserva AND ir1.id_peca = ?)
        GROUP BY r1.id_reserva
      ) AS t
      `,
      [idPeca, idPeca]
    );
    return Number(rows[0].pico);
  }

  async somarOcorrenciasAbertas(idPeca) {
    const [rows] = await this.pool.query(
      "SELECT COALESCE(SUM(quantidade), 0) AS qtd FROM ocorrencia WHERE id_peca = ? AND resolvida = FALSE",
      [idPeca]
    );
    return Number(rows[0].qtd);
  }

  async travarPecasParaAtualizacao(idsPecas, conn) {
    const [rows] = await conn.query(
      "SELECT id_peca FROM peca WHERE id_peca IN (?) FOR UPDATE",
      [idsPecas]
    );
    return rows.map((row) => Number(row.id_peca));
  }

  async criar({ descricao, quantidade_estoque }) {
    const [result] = await this.pool.query(
      "INSERT INTO peca (descricao, quantidade_estoque) VALUES (?, ?)",
      [descricao, quantidade_estoque]
    );
    return Number(result.insertId);
  }

  async atualizar(idPeca, { descricao, quantidade_estoque }) {
    const [result] = await this.pool.query(
      "UPDATE peca SET descricao = ?, quantidade_estoque = ? WHERE id_peca = ?",
      [descricao, quantidade_estoque, idPeca]
    );
    return result.affectedRows > 0;
  }
}
