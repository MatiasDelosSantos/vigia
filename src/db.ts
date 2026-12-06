import pg from 'pg';
import { config } from './config.js';

// Los bigint de Postgres (ids, seq) llegan como string; los convertimos a number (caben en 2^53).
pg.types.setTypeParser(20, (v) => Number(v));

// Conexiones persistentes: con el cierre por inactividad por defecto (10 s) se abrían y cerraban todo el tiempo.
export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10, idleTimeoutMillis: 0, keepAlive: true });
// Si la base corta una conexión inactiva (reinicio, failover), el pool emite 'error'; sin este listener Node se cae.
// El pool descarta esa conexión y abre otra en el próximo pedido.
pool.on('error', (err) => {
  console.error(`pool: conexión inactiva perdida (${(err as { code?: string }).code ?? err.message})`);
});

export type Queryable = Pick<pg.Pool, 'query'> | pg.PoolClient;

export async function tx<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
