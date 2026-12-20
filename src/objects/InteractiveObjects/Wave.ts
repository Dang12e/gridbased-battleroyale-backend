import { Client } from "colyseus";
import { DamageApplier } from "../../helpers/DamageApplier.js";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { BaseObject } from "./BaseObject.js";

export interface WaveData {
  direction: { x: number; y: number };
  damage: number;
  numberOfHit: number;
  hitTimeGap: number;
}

export class Wave extends BaseObject<WaveData> {
  private distance = 0;
  private readonly maxDistance = 3;


  public update(blackBoard: BlackBoard, delta: number): void {
    if (this.timer > 0) {
      this.timer -= delta;
      if (this.timer > 0) return;
    }

    if (this.distance >= this.maxDistance) {
      this.isActive = false;
      return;
    }

    this.x += this.data.direction.x;
    this.y += this.data.direction.y;
    console.log('vfx:wave');
    blackBoard.broadcast("vfx:wave", {
      
      x: this.x,
      y: this.y,
      
    });
    this.distance++;

    const cell = blackBoard.map.getCell(this.x, this.y);
    if (!cell) {
      this.isActive = false;
      return;
    }

    for (const playerId of cell.player_id) {
      const player = blackBoard.playersdata[playerId];
      if (player) {
        DamageApplier.takeDamage(player, this.data.damage, this.data.numberOfHit);
      }
    }

    if (this.distance >= this.maxDistance) {
      this.isActive = false;
    } else {
      this.timer = this.data.hitTimeGap;
    }
  }

  public onDestroyed(_blackBoard: BlackBoard): void {
    this.distance=0;
  }

  public onStarted(blackBoard: BlackBoard): void {
    this.isActive = true;
    this.x=this.owner?.gridPos.x+this.data.direction.x;
    this.y=this.owner?.gridPos.y+this.data.direction.y;
    
  }
}
