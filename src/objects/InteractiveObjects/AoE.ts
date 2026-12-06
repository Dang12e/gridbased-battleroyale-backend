import { Client } from "colyseus";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { Cell } from "../Cell.js";
import { BaseObject } from "./BaseObject.js";
import { GameMap } from "../../roomdata/GameMap.js";
import { DamageApplier } from "../../helpers/DamageApplier.js";

export class AoE extends BaseObject<AoEData>{
    constructor(private cells:Cell[],client:Client,data:AoEData){
        super(client,data);
    }
    
    public update(blackBoard: BlackBoard): void {
        if(this.timer>0)
        {
            this.timer--;
            if(this.timer>0) return;
        }
        if(this.data.numberofHit<=0)
        {
            blackBoard.activeObjectsManager?.remove(this,blackBoard);
            return;
        }
        this.cells.forEach((cell)=>
        {
            if(cell.player_id!==null&&blackBoard.playersdata[cell.player_id])
            {
                DamageApplier.takeDamage(blackBoard.playersdata[cell.player_id],this.data.damage,1);
            }
        });
        this.data.numberofHit--;
        if(this.data.numberofHit>0)
        {
            this.timer=this.data.hitTimeGap;
        }
        else
        {
            blackBoard.activeObjectsManager?.remove(this,blackBoard);
        }
    }
    public onDestroyed(blackBoard: BlackBoard): void {
        
    }
    public onStarted(blackBoard: BlackBoard): void {
        this.cells=this.getDiamondTiles(this.x,this.y,this.data.range,blackBoard.map);
        if(this.cells.length<=0)
        {

        }
        this.timer=this.data.startupTick;
    }

    private getDiamondTiles(centerX: number, centerY: number, range: number,map:GameMap): Cell[] {
  const cells: Cell[] = [];

  for (let dy = -range; dy <= range; dy++) {
    const maxDx = range - Math.abs(dy);
    for (let dx = -maxDx; dx <= maxDx; dx++) {
        const cell=map.getCell(centerX+dx,centerY+dy);
        if(cell)
      cells.push( cell);
    }
  }

  return cells;
}
   

    
}
export interface AoEData{
    range:number,
    numberofHit:number,
    hitTimeGap:number,
    startupTick:number,
    damage:number,
    armorDamage:number,
}