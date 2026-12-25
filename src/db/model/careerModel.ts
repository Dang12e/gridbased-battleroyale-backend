import { pool } from "../db.js";


export type MatchStatus = 'running' | 'finished' | 'cancelled';

export interface PlayerInput {
  id: string | number; // BIGINT từ Postgres -> dùng string hoặc number (khuyên dùng string nếu sợ vượt MAX_SAFE_INTEGER)
  name: string;
}

export interface MatchInput {
  id: string; // UUID
  beginAt: Date | string;
  endAt?: Date | string | null;
  status?: MatchStatus;
}

export interface MatchRecordInput {
  matchId: string; // UUID (nếu bỏ trống có thể fallback về match.id)
  playerId: string | number;
  damage: number;
  kills: number;
  placement: number;
  isWinner: boolean;
  createdAt?: Date | string;
}

export interface SaveMatchCareerPayload {
  match: MatchInput;
  players: PlayerInput[];
  matchRecords: MatchRecordInput[];
}

export interface SaveMatchCareerResult {
  matchId: string;
  playersUpserted: number;
  recordsUpserted: number;
}

function dedupeBy<T, K>(items: T[], keyFn: (item: T) => K): T[] {
  const map = new Map<K, T>();
  for (const item of items) {
    map.set(keyFn(item), item);
  }
  return Array.from(map.values());
}

export const careerModel = {
  /**
   * Lưu trọn gói 1 trận đấu + danh sách player (tạo nếu chưa có) + danh sách match_records
   * trong cùng 1 transaction.
   */
  async saveMatchCareer(payload: SaveMatchCareerPayload): Promise<SaveMatchCareerResult> {
    const { match } = payload;
    const players = dedupeBy(payload.players, (p) => String(p.id));
    const records = dedupeBy(
      payload.matchRecords.map((r) => ({ ...r, matchId: r.matchId || match.id })),
      (r) => `${r.matchId}:${String(r.playerId)}`
    );

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Upsert match
      await client.query(
        `
        INSERT INTO matches (id, begin_at, end_at, status)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (id) DO UPDATE SET
          begin_at = EXCLUDED.begin_at,
          end_at   = COALESCE(EXCLUDED.end_at, matches.end_at),
          status   = EXCLUDED.status
        `,
        [
          match.id,
          new Date(match.beginAt).toISOString(),
          match.endAt ? new Date(match.endAt).toISOString() : null,
          match.status ?? 'finished',
        ]
      );

      // 2. Bulk upsert players (tạo mới nếu chưa có, đồng bộ name nếu đổi)
      if (players.length > 0) {
        const playerIds = players.map((p) => String(p.id));
        const playerNames = players.map((p) => p.name);

        await client.query(
          `
          INSERT INTO players (id, name)
          SELECT u.id::BIGINT, u.name
          FROM UNNEST($1::TEXT[], $2::TEXT[]) AS u(id, name)
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name
          `,
          [playerIds, playerNames]
        );
      }

      // 3. Bulk upsert match_records
      if (records.length > 0) {
        const matchIds = records.map((r) => r.matchId);
        const playerIds = records.map((r) => String(r.playerId));
        const damages = records.map((r) => r.damage);
        const kills = records.map((r) => r.kills);
        const placements = records.map((r) => r.placement);
        const isWinners = records.map((r) => r.isWinner);
        const createdAts = records.map((r) =>
          new Date(r.createdAt ?? match.endAt ?? Date.now()).toISOString()
        );

        await client.query(
          `
          INSERT INTO match_records (
            match_id,
            player_id,
            damage,
            kills,
            placement,
            is_winner,
            created_at
          )
          SELECT
            u.match_id::UUID,
            u.player_id::BIGINT,
            u.damage::INTEGER,
            u.kills::SMALLINT,
            u.placement::SMALLINT,
            u.is_winner::BOOLEAN,
            u.created_at::TIMESTAMPTZ
          FROM UNNEST(
            $1::UUID[],
            $2::TEXT[],
            $3::INTEGER[],
            $4::SMALLINT[],
            $5::SMALLINT[],
            $6::BOOLEAN[],
            $7::TIMESTAMPTZ[]
          ) AS u(match_id, player_id, damage, kills, placement, is_winner, created_at)
          ON CONFLICT (match_id, player_id) DO UPDATE SET
            damage     = EXCLUDED.damage,
            kills      = EXCLUDED.kills,
            placement  = EXCLUDED.placement,
            is_winner  = EXCLUDED.is_winner,
            created_at = EXCLUDED.created_at
          `,
          [matchIds, playerIds, damages, kills, placements, isWinners, createdAts]
        );
      }

      await client.query('COMMIT');

      return {
        matchId: match.id,
        playersUpserted: players.length,
        recordsUpserted: records.length,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};
