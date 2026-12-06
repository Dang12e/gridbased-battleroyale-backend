import { Client } from "colyseus";
import { BaseObject } from "./BaseObject.js";
import { da } from "zod/locales";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { DamageApplier } from "../../helpers/DamageApplier.js";

export class Bullet extends BaseObject<BulletData>{
    
    public update(blackBoard:BlackBoard): void {
       if(this.data.travelTime>0)
       {
        this.data.travelTime--;
        if(this.data.travelTime>0) return;
       }
       const cell=blackBoard.map.getCell(this.x,this.y);
       if(cell&&(cell.player_id||cell.player_id===0))
       {
         DamageApplier.takeDamage(blackBoard.playersdata[cell.player_id],this.data.damage,this.data.numberofHit);
       }
       blackBoard.activeObjectsManager?.remove(this,blackBoard);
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