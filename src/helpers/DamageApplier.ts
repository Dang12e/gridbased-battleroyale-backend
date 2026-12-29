import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { StatsEnum } from "../Enums/StatsEnum.js";
import { DurabilityHandler } from "../objects/DurabilityHandler.js";
import { Player } from "../objects/Player.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { DefaultPlayerStats, StateCode } from "../rooms/schema/PlayerState.js";

export class DamageApplier{

    public static takeDamage(player:Player,victim:Player, damagepoint:number,numberofhit:number,from:string,blackBoard:BlackBoard)
    {
    if(blackBoard.winner||victim.playerstate.state==StateCode.death) return;
       const rawdamage=damagepoint*numberofhit;
       const finaldamage=rawdamage-rawdamage*(victim.playerstate.modifiers[StatsEnum.armor]+DefaultPlayerStats.stats[StatsEnum.armor]);
       const playerstate=victim.playerstate;
       playerstate.hp-=finaldamage;
       DurabilityHandler.handleGearDurability(DLEventEnum.onHit,victim);
       const match_records=blackBoard.matchRecords;
        const record= match_records.getRecord(player.Id);
        if(record)
        {
            record.damage+=finaldamage;
        }
       if(playerstate.hp<=0)
       {
        victim.onEliminated();
        blackBoard.room.state.alive--;
        this.checkWinCondition(blackBoard);
        blackBoard.broadcast('eliminate',{playerid:player.playerstate.sessionId,player:player.playerstate.name,victimid:playerstate.sessionId,victim:playerstate.name,by:from}
        );
        
        if(record)
        {
            record.kills++;

        }
        const victim_record=match_records.getRecord(victim.Id);
        if(victim_record)
        {
            victim_record.placement=blackBoard.room.state.alive+1;
        }

       }
    
            
    }
    public static takeZoneDamage(playerdata:Player,damagepoint:number,blackBoard:BlackBoard)
    {   if(blackBoard.winner||playerdata.playerstate.state==StateCode.death) return;
        const playerstate=playerdata.playerstate;
        playerstate.hp-=damagepoint;
        if(playerstate.hp<=0)
       {
        playerdata.onEliminated();
        blackBoard.room.state.alive--;
        this.checkWinCondition(blackBoard);
        blackBoard.broadcast('eliminate',{playerid:null,player:null,victimid:playerdata.playerstate.sessionId,victim:playerstate.name,by:'the zone'});
        const match_records=blackBoard.matchRecords;
         const victim_record=match_records.getRecord(playerdata.Id);
        if(victim_record)
        {
            victim_record.placement=blackBoard.room.state.alive+1;
        }
       }
    }
    private static checkWinCondition(blackBoard:BlackBoard)
    {
        const state=blackBoard.room.state;
      if(state.alive<=0)
      {
          for(let i=0;i<blackBoard.players.length;i++)
          {
            const p=blackBoard.playersdata[i];
            if(p)
            {
                if(p.playerstate.state!=StateCode.death)
                {
                    const match_records=blackBoard.matchRecords;
                    const record= match_records.getRecord(p.Id);
                    if(record)
                     {
                      record.isWinner=true;
                      record.placement=1;
                     }
                    blackBoard.winner=p;
                    
                    break;
                }
            }
          }
      }
    }
}