import 'dotenv/config';
import fs from 'fs';
import { Pool, QueryResultRow } from 'pg';

const rawUrl = process.env.DATABASE_URL;
if (!rawUrl) {
  throw new Error('Missing DATABASE_URL environment variable');
}

// Bỏ sslmode/sslrootcert trong URL nếu bạn tự quản lý ssl object bằng code
const url = new URL(rawUrl);
url.searchParams.delete('sslmode');
url.searchParams.delete('sslrootcert');
url.searchParams.delete('uselibpqcompat');

const caPath = process.env.PG_CA_PATH || 'src/db/certs/ca.pem';
const ca = fs.existsSync(caPath) ? fs.readFileSync(caPath, 'utf8') : undefined;

export const pool = new Pool({
  connectionString: url.toString(),
  ssl: ca
    ? { rejectUnauthorized: true, ca }
    : { rejectUnauthorized: true },
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
) {
  return pool.query<T>(text, params);
}