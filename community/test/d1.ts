import { Database, type SQLQueryBindings } from 'bun:sqlite';
import type { D1Database, D1PreparedStatement, D1Result } from '../src/env';

/** Enough of D1 for the Worker, over bun:sqlite, with the real migrations applied. */
export async function testDatabase(): Promise<D1Database & { raw: Database }> {
  const db = new Database(':memory:');
  const glob = new Bun.Glob('*.sql');
  for (const file of [...glob.scanSync(`${import.meta.dir}/../migrations`)].sort()) {
    db.exec(await Bun.file(`${import.meta.dir}/../migrations/${file}`).text());
  }
  const statement = (sql: string, values: unknown[] = []): D1PreparedStatement => ({
    bind: (...next) => statement(sql, next),
    first: async <T>() => (db.query(sql).get(...(values as SQLQueryBindings[])) as T | null) ?? null,
    all: async <T>() => ({ results: db.query(sql).all(...(values as SQLQueryBindings[])) as T[], meta: { changes: 0 } }),
    run: async () => {
      const result = db.query(sql).run(...(values as SQLQueryBindings[]));
      return { results: [], meta: { changes: result.changes } } as D1Result;
    },
  });
  return {
    raw: db,
    prepare: sql => statement(sql),
    // The statements' bodies run synchronously, so they all execute inside the transaction
    batch: statements => Promise.all(db.transaction(() => statements.map(s => s.run()))()),
  };
}
