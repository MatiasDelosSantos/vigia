import { npmTopDownloads } from 'npm-high-impact';
import { pool } from './db.js';
import { config } from './config.js';
import { intervalFor } from './connectors/index.js';
import { canonicalName, httpGet, type Ecosystem } from './util.js';

const TOP_PYPI_URL = 'https://hugovk.github.io/top-pypi-packages/top-pypi-packages.min.json';

async function insertPackages(eco: Ecosystem, names: string[]): Promise<number> {
  const rows = names
    .map((raw, i) => ({ name: canonicalName(eco, raw), rank: i + 1 }))
    .filter((r): r is { name: string; rank: number } => r.name !== null);
  if (rows.length === 0) return 0;
  // Los más populares quedan primeros en la cola (desfase de 50 ms por puesto).
  const r = await pool.query(
    `INSERT INTO entity (type, ecosystem, name, key, popularity_rank, origin, check_interval_s, next_check_at)
     SELECT 'package', $1, n, $1 || ':' || n, rk, 'seed', iv, now() + (rk * interval '50 milliseconds')
     FROM unnest($2::text[], $3::int[], $4::int[]) AS t(n, rk, iv)
     ON CONFLICT (key) DO UPDATE SET popularity_rank = EXCLUDED.popularity_rank, check_interval_s = EXCLUDED.check_interval_s,
       origin = CASE WHEN entity.origin = 'demand' THEN 'seed' ELSE entity.origin END, tracked = true
     WHERE (entity.popularity_rank, entity.check_interval_s, entity.origin, entity.tracked)
       IS DISTINCT FROM (EXCLUDED.popularity_rank, EXCLUDED.check_interval_s, 'seed', true)`,
    [eco, rows.map((r) => r.name), rows.map((r) => r.rank), rows.map((r) => intervalFor(eco, r.rank, 'seed'))],
  );
  return r.rowCount ?? 0;
}

/** Crates más descargados según crates.io (100 por página, 1 request/segundo). */
async function seedCrates(): Promise<void> {
  const names: string[] = [];
  for (let page = 1; names.length < config.seedCratesLimit && page <= 60; page++) {
    const r = await httpGet(`https://crates.io/api/v1/crates?sort=downloads&per_page=100&page=${page}`, { timeoutMs: 30_000 });
    if (r.status !== 200) throw new Error(`status ${r.status}`);
    const rows: Array<{ name: string }> = JSON.parse(r.body).crates ?? [];
    if (rows.length === 0) break;
    names.push(...rows.map((x) => x.name));
  }
  const n = await insertPackages('crates', names.slice(0, config.seedCratesLimit));
  console.log(`seed crates: ${n} paquetes`);
}

/** Paquetes más descargados de Packagist (100 por página). */
async function seedPackagist(): Promise<void> {
  const names: string[] = [];
  for (let page = 1; names.length < config.seedPackagistLimit && page <= 60; page++) {
    const r = await httpGet(`https://packagist.org/explore/popular.json?per_page=100&page=${page}`, { timeoutMs: 30_000 });
    if (r.status !== 200) throw new Error(`status ${r.status}`);
    const rows: Array<{ name: string }> = JSON.parse(r.body).packages ?? [];
    if (rows.length === 0) break;
    names.push(...rows.map((x) => x.name));
  }
  const n = await insertPackages('packagist', names.slice(0, config.seedPackagistLimit));
  console.log(`seed packagist: ${n} paquetes`);
}

/** Productos de endoflife.date (~480): lenguajes, runtimes, frameworks, bases de datos y sistemas operativos. */
async function seedEol(): Promise<void> {
  const r = await httpGet('https://endoflife.date/api/v1/products/', { timeoutMs: 30_000 });
  if (r.status !== 200) throw new Error(`status ${r.status}`);
  const names: string[] = (JSON.parse(r.body).result ?? []).map((x: { name: string }) => x.name).filter((n: unknown) => typeof n === 'string' && /^[a-z0-9][a-z0-9._-]{0,80}$/.test(n));
  if (names.length === 0) return;
  const res = await pool.query(
    `INSERT INTO entity (type, ecosystem, name, key, popularity_rank, origin, check_interval_s, next_check_at)
     SELECT 'product', 'eol', n, 'eol:' || n, rk, 'seed', 43200, now() + (rk * interval '200 milliseconds')
     FROM unnest($1::text[], $2::int[]) AS t(n, rk)
     ON CONFLICT (key) DO UPDATE SET tracked = true`,
    [names, names.map((_, i) => i + 1)],
  );
  console.log(`seed eol: ${res.rowCount ?? 0} productos`);
}

/** Idempotente: se ejecuta en cada arranque del worker y respeta los límites configurados. */
export async function seed(): Promise<void> {
  await pool.query(
    `INSERT INTO entity (type, ecosystem, name, key, origin, check_interval_s) VALUES
       ('feed', 'system', 'pypi-rss', 'feed:pypi-rss', 'feed', 60),
       ('feed', 'system', 'openrouter-models', 'feed:openrouter-models', 'feed', 900)
     ON CONFLICT (key) DO NOTHING`,
  );
  // En segundo plano: respeta el ritmo de crates.io y no demora el arranque del worker.
  void seedCrates().catch((err) => console.error('seed crates falló (se reintenta en el próximo arranque):', err));
  void seedEol().catch((err) => console.error('seed eol falló (se reintenta en el próximo arranque):', err));
  void seedPackagist().catch((err) => console.error('seed packagist falló (se reintenta en el próximo arranque):', err));
  const npm = await insertPackages('npm', npmTopDownloads.slice(0, config.seedNpmLimit));
  console.log(`seed npm: ${npm} paquetes`);
  try {
    const r = await httpGet(TOP_PYPI_URL, { timeoutMs: 30_000 });
    if (r.status !== 200) throw new Error(`status ${r.status}`);
    const rows: Array<{ project: string }> = JSON.parse(r.body).rows ?? [];
    const pypi = await insertPackages('pypi', rows.slice(0, config.seedPypiLimit).map((x) => x.project));
    console.log(`seed pypi: ${pypi} paquetes`);
  } catch (err) {
    console.error('seed pypi falló (se reintenta en el próximo arranque):', err);
  }
}
