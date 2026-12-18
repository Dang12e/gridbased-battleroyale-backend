import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { StatsEnum } from "../Enums/StatsEnum.js";
import { DurabilityHandler } from "../objects/DurabilityHandler.js";
import { Player } from "../objects/Player.js";
import { DefaultPlayerStats } from "../rooms/schema/PlayerState.js";

export class DamageApplier{

    public static takeDamage(playerdata:Player, damagepoint:number,numberofhit:number)
    {
       const rawdamage=damagepoint*numberofhit;
       const finaldamage=rawdamage-rawdamage*(playerdata.playerstate.modifiers[StatsEnum.armor]+DefaultPlayerStats.stats[StatsEnum.armor]);
       console.log('modifier: '+playerdata.playerstate.modifiers[StatsEnum.armor]+" "+'final: '+finaldamage);
       const playerstate=playerdata.playerstate;
       playerstate.hp-=finaldamage;
       DurabilityHandler.handleGearDurability(DLEventEnum.onHit,playerdata);
       playerdata.client.send('gun shot');
       if(playerstate.hp<=0)
       {
        playerdata.client.send('eliminated!');
       }
            
    }
}