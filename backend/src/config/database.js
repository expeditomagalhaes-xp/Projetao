import mysql from "mysql2/promise";

/**
 * Cria o pool de conexões MySQL 8 com suporte opcional a TLS.
 */
export function createDatabasePool(dbConfig) {
  const poolOptions = {
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    password: dbConfig.password,
    database: dbConfig.database,
    dateStrings: true,
    connectionLimit: 10,
    waitForConnections: true,
    queueLimit: 0,
  };

  if (dbConfig.ssl) {
    poolOptions.ssl = { rejectUnauthorized: true };
  }

  return mysql.createPool(poolOptions);
}

/**
 * Executa um bloco transacional ACID garantindo rollback e liberação da conexão.
 */
export async function withTransaction(pool, work, isolationLevel = null) {
  const conn = await pool.getConnection();
  try {
    if (isolationLevel) {
      await conn.query(`SET TRANSACTION ISOLATION LEVEL ${isolationLevel}`);
    }
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
