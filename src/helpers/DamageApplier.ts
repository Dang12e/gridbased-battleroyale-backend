import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { StatsEnum } from "../Enums/StatsEnum.js";
import { DurabilityHandler } from "../objects/DurabilityHandler.js";
import { Player } from "../objects/Player.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { DefaultPlayerStats, StateCode } from "../rooms/schema/PlayerState.js";

export class DamageApplier{

    public static takeDamage(player:Player,victim:Player, damagepoint:number,numberofhit:number,from:string,blackBoard:BlackBoard)
    {
    if(blackBoard.winner) return;
       const rawdamage=damagepoint*numberofhit;
       const finaldamage=rawdamage-rawdamage*(victim.playerstate.modifiers[StatsEnum.armor]+DefaultPlayerStats.stats[StatsEnum.armor]);
       console.log('modifier: '+victim.playerstate.modifiers[StatsEnum.armor]+" "+'final: '+finaldamage);
       const playerstate=victim.playerstate;
       playerstate.hp-=finaldamage;
       DurabilityHandler.handleGearDurability(DLEventEnum.onHit,victim);
       if(playerstate.hp<=0)
       {
        victim.onEliminated();
        blackBoard.room.state.alive--;
        this.checkWinCondition(blackBoard);
        blackBoard.broadcast('eliminate',{player:player.playerstate.name,victim:playerstate.name,by:from})
       }
    
            
    }
    public static takeZoneDamage(playerdata:Player,damagepoint:number,blackBoard:BlackBoard)
    {   if(blackBoard.winner) return;
        const playerstate=playerdata.playerstate;
        playerstate.hp-=damagepoint;
        if(playerstate.hp<=0)
       {
        playerdata.onEliminated();
        blackBoard.room.state.alive--;
        this.checkWinCondition(blackBoard);
        blackBoard.broadcast('eliminate',{player:playerdata.playerstate.name,victim:playerstate.name,by:'the zone'})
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
                    blackBoard.winner=p;
                    p.client.send('victory');
                    break;
                }
            }
          }
      }
    }
}