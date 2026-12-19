import { InventoryEnum } from "../../Enums/InventoryEnum.js";
import { DLEventEnum } from "../../Enums/DLEventEnum.js";
import { DurabilityHandler } from "../../objects/DurabilityHandler.js";
import { ConeWave } from "../../objects/InteractiveObjects/ConeWave.js";
import { WaveData } from "../../objects/InteractiveObjects/Wave.js";
import { Player } from "../../objects/Player.js";
import { Context } from "../../objects/StateMachine.ts/StateMachine.js";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { ItemState } from "../../rooms/schema/ItemState.js";
import { BaseItemLogic, Timeline } from "../BaseItemLogic.js";

/**
 * Vũ khí Búa: Hitbox 3x3 ô, sát thương 50 DMG, tiêu hao nhiều stamina hơn Kiếm.
 */
export class Hammer extends BaseItemLogic {
  constructor(
    id = "Hammer",
    durabilityCost = 1,
    maxDurability = 25,
    durabilityLossEvent = DLEventEnum.none,
    category = "weapon",
    timeLine: Timeline = { active: 0.35, end: 0.7 },
    staminaCost = 25
  ) {
    super(id, durabilityCost, maxDurability, durabilityLossEvent, category, timeLine, staminaCost, undefined, {
      rangeTiles: 3,
      widthTiles: 3,
      damage: 50,
    });
  }

  public use(context: Context, item: ItemState): void {
    const blackBoard = context.blackBoard;
    const manager = blackBoard.activeObjsManager;
    const cone = manager.acquireObj<ConeWave>("coneWave");
    const data: WaveData = {
      numberOfHit: 1,
      damage: this.weaponSpec?.damage ?? 50,
      direction: context.selectedTarget,
      hitTimeGap: 0.5,
    };
    manager.spawn<WaveData>(cone, context.playerdata, data, blackBoard);
    DurabilityHandler.handleItemDub(item, context.playerdata, context.selectedSlot);
  }

  public onBroken(_playerdata: Player, _item: ItemState): void {}
  public onDrop(_playerdata: Player, _blackBoard: BlackBoard, _index: InventoryEnum): void {}
  public onPickup(_playerdata: Player, _blackBoard: BlackBoard, _index: InventoryEnum): void {}
}
