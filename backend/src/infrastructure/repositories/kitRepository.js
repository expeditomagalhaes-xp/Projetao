export class KitRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async listarKitsComPecas() {
    const [rows] = await this.pool.query(`
      SELECT k.id_kit, k.nome, p.id_peca, p.descricao, ik.quantidade
      FROM kit k
      LEFT JOIN item_kit ik ON ik.id_kit = k.id_kit
      LEFT JOIN peca p ON p.id_peca = ik.id_peca
      ORDER BY k.nome, p.descricao
    `);

    const mapaKits = new Map();
    for (const row of rows) {
      const idKit = Number(row.id_kit);
      if (!mapaKits.has(idKit)) {
        mapaKits.set(idKit, {
          id_kit: idKit,
          nome: row.nome,
          pecas: [],
        });
      }
      if (row.id_peca) {
        mapaKits.get(idKit).pecas.push({
          id_peca: Number(row.id_peca),
          descricao: row.descricao,
          quantidade: Number(row.quantidade),
        });
      }
    }

    return Array.from(mapaKits.values());
  }

  async listarComposicoesDisponibilidade() {
    const [rows] = await this.pool.query(`
      SELECT k.id_kit, k.nome, ik.id_peca, ik.quantidade
      FROM kit k
      LEFT JOIN item_kit ik ON ik.id_kit = k.id_kit
      ORDER BY k.nome, ik.id_peca
    `);
    return rows;
  }

  async existePorNome(nome, conn) {
    const [rows] = await conn.query("SELECT 1 FROM kit WHERE nome = ?", [nome]);
    return rows.length > 0;
  }

  async buscarPorIdParaAtualizacao(idKit, conn) {
    const [rows] = await conn.query("SELECT id_kit FROM kit WHERE id_kit = ? FOR UPDATE", [idKit]);
    if (rows.length === 0) {
      return null;
    }
    return { id_kit: Number(rows[0].id_kit) };
  }

  async buscarComposicaoPorId(idKit, executor = this.pool) {
    const [kits] = await executor.query("SELECT id_kit FROM kit WHERE id_kit = ?", [idKit]);
    if (kits.length === 0) {
      return null;
    }
    const [itens] = await executor.query(
      "SELECT id_peca, quantidade FROM item_kit WHERE id_kit = ?",
      [idKit]
    );
    return itens.map((item) => ({
      id_peca: Number(item.id_peca),
      quantidade: Number(item.quantidade),
    }));
  }

  async criar(nome, pecas, conn) {
    const [result] = await conn.query("INSERT INTO kit (nome) VALUES (?)", [nome]);
    const idKit = Number(result.insertId);
    for (const item of pecas) {
      await conn.query(
        "INSERT INTO item_kit (id_kit, id_peca, quantidade) VALUES (?, ?, ?)",
        [idKit, item.id_peca, item.quantidade]
      );
    }
    return idKit;
  }

  async atualizar(idKit, nome, pecas, conn) {
    await conn.query("UPDATE kit SET nome = ? WHERE id_kit = ?", [nome, idKit]);
    await conn.query("DELETE FROM item_kit WHERE id_kit = ?", [idKit]);
    for (const item of pecas) {
      await conn.query(
        "INSERT INTO item_kit (id_kit, id_peca, quantidade) VALUES (?, ?, ?)",
        [idKit, item.id_peca, item.quantidade]
      );
    }
  }
}
