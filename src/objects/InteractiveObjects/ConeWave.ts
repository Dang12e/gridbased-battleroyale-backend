import { DamageApplier } from "../../helpers/DamageApplier.js";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { BaseObject } from "./BaseObject.js";
import type { WaveData } from "./Wave.js";

export class ConeWave extends BaseObject<WaveData> {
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

    this.distance++;
    const { x: dx, y: dy } = this.data.direction;
    this.x += dx;
    this.y += dy;

    for (let offset = -(this.distance - 1); offset <= this.distance - 1; offset++) {
      const cellX = this.x - dy * offset;
      const cellY = this.y + dx * offset;
      const cell = blackBoard.map.getCellbyPos(cellX, cellY);
      if (!cell) continue;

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
    blackBoard.broadcast("vfx:conewave", {
      ownerSessionId: this.owner.client.sessionId,
      x: this.x,
      y: this.y,
      direction: this.data.direction,
    });
  }
}
