// server/scripts/verify/_preflight.mjs
// Shared pre-flight check run at the start of verify scripts.
// Verifies that required services (MySQL, server, mock-sources, client) are
// reachable and prints ONE clear message and exits(1) if anything is down.

export async function preflight({
  checkDb = true,
  checkServer = true,
  checkMock = true,
  checkClient = true,
  serverUrl = 'http://localhost:5000',
  mockUrl = 'http://localhost:5001',
  clientUrl = 'http://localhost:5173',
} = {}) {
  const down = [];

  if (checkDb) {
    let conn;
    try {
      const mysql = (await import('mysql2/promise')).default;
      const { env } = await import('../../src/config/env.js');
      conn = await mysql.createConnection({
        host: env.db.host,
        port: env.db.port,
        user: env.db.user,
        password: env.db.password,
        database: env.db.name,
        connectTimeout: 2500,
      });
      await conn.query('SELECT 1');
    } catch {
      down.push('MySQL (:3306)');
    } finally {
      if (conn) await conn.end().catch(() => {});
    }
  }

  const httpCheck = async (name, url) => {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
      if (!res.ok && res.status >= 500) down.push(name);
    } catch {
      down.push(name);
    }
  };

  await Promise.all([
    checkServer ? httpCheck('API Server (:5000)', `${serverUrl}/api/v1/health`) : null,
    checkMock ? httpCheck('Mock-Sources (:5001)', `${mockUrl}/health`) : null,
    checkClient ? httpCheck('React Client (:5173)', clientUrl) : null,
  ]);

  if (down.length > 0) {
    console.error(
      `\n❌ Cannot run verification — unreachable service(s): ${down.join(', ')}.\n` +
        '   Make sure MySQL is running and start all apps with `npm run dev` from the project root.\n'
    );
    process.exit(1);
  }
}
