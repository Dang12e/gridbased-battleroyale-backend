import { insertMatchRecordsBatch, MatchRecordInput, savePlayerMatchResult, upsertPlayer, UpsertPlayerInput } from "../db/model/MatchRecorder.js";
import { Isdone } from "../GameState/EndGame.js";

export class MatchRecord{
    
    private matchRecords:MatchRecordInput[];
    private players:UpsertPlayerInput[];

    constructor(private readonly id:string)
    {

    }

    public getRecord(index:number) :MatchRecordInput|undefined
    {
        return this.matchRecords[index];
    }
    public createRecord(playerId:string)
    {
        const record:MatchRecordInput={
            playerId:playerId,
            kills:0,
            damage:0,
            placement:99,
            isWin:false,
            matchId:this.id
        }
        this.matchRecords.push(record);

    }
    public async flush(isdone:Isdone)
    {
        for(let i=0;i<this.players.length;i++)
        {
            await upsertPlayer(this.players[i]);
        }
        await insertMatchRecordsBatch(this.matchRecords);
        
        isdone.value=true;
    }


    
}
