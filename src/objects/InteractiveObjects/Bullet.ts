import { Client } from "colyseus";
import { BaseObject } from "./BaseObject.js";
import { da } from "zod/locales";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { DurabilityHandler } from "../DurabilityHandler.js";
import { DamageApplier } from "../../helpers/DamageApplier.js";

export class Bullet extends BaseObject<BulletData>{
    
    public update(blackBoard:BlackBoard): void {
       if(--this.data.travelTime<=0)
       {
        this.data.travelTime=0;
        const cell=blackBoard.map.getCell(this.x,this.y);
        if(cell.player_id||cell.player_id===0)
        {
          DamageApplier.takeDamage(blackBoard.playersdata[cell.player_id],this.data.damage,this.data.numberofHit);
        }
       }
    }
    public onDestroyed(blackBoard:BlackBoard): void {
       
    }
    public onStarted(blackBoard:BlackBoard): void {
       
    }

    
}
export interface BulletData{
    travelTime:number
    damage:number
    armorDamage:number
    numberofHit:number
}