import type { ResultSetHeader } from "mysql2/promise";
import { pool } from "../db.js";
import { record } from "zod";


export interface UpsertPlayerInput {
  id: string; // ID từ payload ticket đã verify
  name: string;
}

export interface MatchRecordInput {
  matchId: string;
  playerId: string;
  kills: number;
  damage: number;
  isWin: boolean;
  placement:number;
}

export async function upsertPlayer(input: UpsertPlayerInput): Promise<void> {
  await pool.execute<ResultSetHeader>(
    `
    INSERT INTO players (id, name)
    VALUES (?, ?) AS new_player
    ON DUPLICATE KEY UPDATE
      name = new_player.name;
  `,
    [input.id, input.name]
  );
}

export async function insertMatchRecord(input: MatchRecordInput): Promise<boolean> {
  const [result] = await pool.execute<ResultSetHeader>(
    `
    INSERT IGNORE INTO match_records (
      match_id,
      player_id,
      kills,
      damage,
      is_win,
      placement
    )
    VALUES (?, ?, ?, ?, ?, ?)
    `,
    [
      input.matchId,
      input.playerId,
      Math.max(0, Math.floor(input.kills)),
      Math.max(0, Math.floor(input.damage)),
      input.isWin ? 1 : 0,
      input.placement
    ]
  );

  return result.affectedRows > 0;
}

export async function savePlayerMatchResult(
  player: UpsertPlayerInput,
  record: Omit<MatchRecordInput, "playerId">
): Promise<boolean> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.execute<ResultSetHeader>(
      `
      INSERT INTO players (id, name)
      VALUES (?, ?) as new_player
      ON DUPLICATE KEY UPDATE
        name = new_player.name
      `,
      [player.id, player.name]
    );

    const [result] = await conn.execute<ResultSetHeader>(
      `
      INSERT IGNORE INTO match_records (
        match_id,
        player_id,
        kills,
        damage,
        is_win,
        placement
      )
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        record.matchId,
        player.id,
        Math.max(0, Math.floor(record.kills)),
        Math.max(0, Math.floor(record.damage)),
        record.isWin ? 1 : 0,
        record.placement
      ]
    );

    await conn.commit();
    return result.affectedRows > 0;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function insertMatchRecordsBatch(
  records: MatchRecordInput[]
): Promise<number> {
  if (records.length === 0) return 0;

  const placeholders = records.map(() => "(?, ?, ?, ?, ?)").join(", ");
  const values: Array<string | number> = [];

  for (const r of records) {
    values.push(
      r.matchId,
      r.playerId,
      Math.max(0, Math.floor(r.kills)),
      Math.max(0, Math.floor(r.damage)),
      r.isWin ? 1 : 0
    );
  }

  const [result] = await pool.execute<ResultSetHeader>(
    `
    INSERT IGNORE INTO match_records (
      match_id,
      player_id,
      kills,
      damage,
      is_win
    )
    VALUES ${placeholders}
    `,
    values
  );

  return result.affectedRows;
}