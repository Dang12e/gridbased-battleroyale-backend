import { Client } from "colyseus";
import { AoE } from "./AoE.js";
import { BaseObject } from "./BaseObject.js";
import { Bullet, BulletData } from "./Bullet.js";
import { AoEData } from "./AoE.js";
import { BlackBoard } from "../../roomdata/BlackBoard.js";

export class ActiveObjectsManager {
  private bulletsPool: Array<Bullet> = new Array<Bullet>();
  private aoEPool: Array<AoE> = new Array<AoE>();
  private registeredObjs: Array<BaseObject<any>> = new Array<BaseObject<any>>();

  public swapRemove<T>(arr: T[], index: number): T | undefined {
    if (index < 0 || index >= arr.length) return undefined;
    const removed = arr[index];
    const last = arr.pop()!;
    if (index < arr.length) {
      arr[index] = last;
    }
    return removed;
  }

  public spawnBullet(
    owner: Client,
    x: number,
    y: number,
    bulletData: BulletData,
    blackBoard: BlackBoard
  ): Bullet {
    const bullet = this.bulletsPool.pop() ?? new Bullet(owner, bulletData);
    bullet.owner = owner;
    bullet.x = x;
    bullet.y = y;
    bullet.setData(bulletData);
    this.registeredObjs.push(bullet);
    bullet.onStarted(blackBoard);
    return bullet;
  }

  public spawnAoE(
    owner: Client,
    x: number,
    y: number,
    aoEData: AoEData,
    blackBoard: BlackBoard
  ): AoE {
    const aoE = this.aoEPool.pop() ?? new AoE([], owner, aoEData);
    aoE.owner = owner;
    aoE.x = x;
    aoE.y = y;
    aoE.setData(aoEData);
    this.registeredObjs.push(aoE);
    aoE.onStarted(blackBoard);
    return aoE;
  }

  public remove(obj: BaseObject<any>, blackBoard: BlackBoard): void {
    const index = this.registeredObjs.indexOf(obj);
    if (index === -1) return;

    this.swapRemove(this.registeredObjs, index);
    obj.onDestroyed(blackBoard);

    if (obj instanceof Bullet) {
      this.bulletsPool.push(obj);
    } else if (obj instanceof AoE) {
      this.aoEPool.push(obj);
    }
  }

  public update(blackBoard: BlackBoard): void {
    for (let index = this.registeredObjs.length - 1; index >= 0; index--) {
      this.registeredObjs[index].update(blackBoard);
    }
  }
}
