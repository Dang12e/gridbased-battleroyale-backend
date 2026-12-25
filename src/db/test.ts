import 'dotenv/config';
import { pool, query } from './db.js';


async function testConnection() {
  const start = Date.now();

  try {
    const res = await query<{
      db: string;
      user: string;
      version: string;
      server_time: Date;
    }>(
      'SELECT current_database() AS db, current_user AS user, version(), NOW() AS server_time'
    );

    const row = res.rows[0];
    console.log('Kết nối PostgreSQL thành công!');
    console.log(`- DB: ${row.db} | User: ${row.user} | Latency: ${Date.now() - start}ms`);
    console.log(`- Server time: ${row.server_time.toISOString()}`);
    console.log(`- Version: ${row.version.split(',')[0]}`);
  } catch (err) {
    console.error('Kết nối PostgreSQL thất bại:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

testConnection();