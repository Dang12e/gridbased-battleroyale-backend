import { careerModel, MatchStatus, SaveMatchCareerPayload, SaveMatchCareerResult } from "../db/model/careerModel.js";


export interface MatchRecord {
  matchId: string;
  playerId: number;
  name: string;
  kills: number;
  placement: number;
  damage: number;
  isWinner: boolean;
}

export interface Isdone {
  value: boolean;
}

export interface FlushOptions {
  status?: Extract<MatchStatus, 'finished' | 'cancelled'>; // mặc định 'finished'
  onError?: (err: unknown) => void;
}

export class MatchRecorder {
  private matchRecords: MatchRecord[] = [];
  private readonly beginAt: Date;
  private isFlushing = false;

  constructor(
    private readonly id: string,
    beginAt: Date | string = new Date()
  ) {
    this.beginAt = new Date(beginAt);
  }

  public getRecord(index: number): MatchRecord | undefined {

    const record=this.matchRecords[index];
    console.log('find record : '+ record +"search index : "+index);
    return record;
  }

 

  public createRecord(playerid: number, name: string): MatchRecord {

    const record: MatchRecord = {
      matchId: this.id,
      playerId: playerid,
      name,
      kills: 0,
      damage: 0,
      placement: 99,
      isWinner: false,
    };

    this.matchRecords.push(record);
    console.log("create record at index: "+ this.matchRecords.indexOf(record));
    return record;
  }

  public async flush(
    isdone: Isdone,
    options: FlushOptions = {}
  ): Promise<SaveMatchCareerResult | undefined> {
    if (this.isFlushing) return undefined;
    this.isFlushing = true;

    const now = new Date();
    const status: MatchStatus = options.status ?? 'finished';

    const payload: SaveMatchCareerPayload = {
      match: {
        id: this.id,
        beginAt: this.beginAt,
        endAt: now,
        status,
      },
      players: this.matchRecords.map((r) => ({
        id: r.playerId,
        name: r.name,
      })),
      matchRecords: this.matchRecords.map((r) => ({
        matchId: r.matchId || this.id,
        playerId: r.playerId,
        damage: r.damage,
        kills: r.kills,
        placement: r.placement,
        isWinner: r.isWinner,
        createdAt: now,
      })),
    };

    try {
      const result = await careerModel.saveMatchCareer(payload);
      isdone.value = true;
      return result;
    } catch (err) {
      options.onError?.(err);
      throw err;
    } finally {
      this.isFlushing = false;
    }
  }
}