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
    this.distance++;

    const cell = blackBoard.map.getCellbyPos(this.x, this.y);
    if (!cell) {
      this.isActive = false;
      return;
    }

    for (const playerId of cell.player_id) {
      const player = blackBoard.playersdata[playerId];
      if (player && player !== this.owner) {
        DamageApplier.takeDamage(
          player,
          this.data.damage,
          this.data.numberOfHit,
          blackBoard,
          this.owner?.client.sessionId
        );
      }
    }

    if (this.distance >= this.maxDistance) {
      this.isActive = false;
    } else {
      this.timer = this.data.hitTimeGap;
    }
  }

  public onDestroyed(_blackBoard: BlackBoard): void {}

  public onStarted(blackBoard: BlackBoard): void {
    this.distance = 0;
    this.timer = 0;
    this.isActive = true;
    blackBoard.broadcast("vfx:wave", {
      ownerSessionId: this.owner.client.sessionId,
      x: this.x,
      y: this.y,
      direction: this.data.direction,
    });
  }
}
