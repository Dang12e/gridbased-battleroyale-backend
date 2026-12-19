import { InventoryEnum } from "../../Enums/InventoryEnum.js";
import { DLEventEnum } from "../../Enums/DLEventEnum.js";
import { DurabilityHandler } from "../../objects/DurabilityHandler.js";
import { Wave, WaveData } from "../../objects/InteractiveObjects/Wave.js";
import { Player } from "../../objects/Player.js";
import { Context } from "../../objects/StateMachine.ts/StateMachine.js";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { ItemState } from "../../rooms/schema/ItemState.js";
import { BaseItemLogic, Timeline } from "../BaseItemLogic.js";

export class Sword extends BaseItemLogic {
  constructor(
    id = "Sword",
    durabilityCost = 1,
    maxDurability = 30,
    durabilityLossEvent = DLEventEnum.none,
    category = "weapon",
    timeLine: Timeline = { active: 0.15, end: 0.35 },
    staminaCost = 12
  ) {
    super(id, durabilityCost, maxDurability, durabilityLossEvent, category, timeLine, staminaCost, undefined, {
      rangeTiles: 3,
      widthTiles: 1,
      damage: 15,
    });
  }

  public use(context: Context, item: ItemState): void {
    const blackBoard = context.blackBoard;
    const manager = blackBoard.activeObjsManager;
    const wave = blackBoard.activeObjsManager.acquireObj<Wave>("wave");
    const data: WaveData = {
      numberOfHit: 1,
      damage: this.weaponSpec?.damage ?? 15,
      direction: context.selectedTarget,
      hitTimeGap: 0.5,
    };
    manager.spawn<WaveData>(wave, context.playerdata, data, blackBoard);
    DurabilityHandler.handleItemDub(item, context.playerdata, context.selectedSlot);
  }

  public onBroken(_playerdata: Player, _item: ItemState): void {}
  public onDrop(_playerdata: Player, _blackBoard: BlackBoard, _index: InventoryEnum): void {}
  public onPickup(_playerdata: Player, _blackBoard: BlackBoard, _index: InventoryEnum): void {}
}
