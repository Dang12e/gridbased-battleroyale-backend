import { InventoryEnum } from "../../Enums/InventoryEnum.js";
import { DLEventEnum } from "../../Enums/DLEventEnum.js";
import { StatsEnum } from "../../Enums/StatsEnum.js";
import { Player } from "../../objects/Player.js";
import { Context } from "../../objects/StateMachine.ts/StateMachine.js";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { ItemState, nullItemState } from "../../rooms/schema/ItemState.js";
import { BaseItemLogic, Timeline } from "../BaseItemLogic.js";

/**
 * Trang bị cộng chỉ số thụ động khi nằm trong HotBar/Inventory:
 * - Boots (Giày): tăng tốc chạy
 * - Necklace (Vòng cổ): tăng Stamina tối đa
 * - Ring (Nhẫn): tăng HP tối đa
 * - Armor (Giáp): giảm sát thương nhận vào
 */
export class StatGear extends BaseItemLogic {
  constructor(
    id: string,
    durabilityCost: number,
    maxDurability: number,
    durabilityLossEvent: DLEventEnum,
    category: string,
    timeLine: Timeline,
    statBonuses: Partial<Record<StatsEnum, number>>,
    hpRegenPerSecond = 0,
    staminaRegenPerSecond = 0
  ) {
    super(
      id,
      durabilityCost,
      maxDurability,
      durabilityLossEvent,
      category,
      timeLine,
      0,
      statBonuses,
      undefined,
      hpRegenPerSecond,
      staminaRegenPerSecond
    );
  }

  public use(context: Context, item: ItemState): void {
    context.playerdata.recalculateEquipmentModifiers();
    context.playerdata.client.send("equip", {
      index: context.selectedSlot,
      itemType: item.itemTypeId,
    });
  }

  public onBroken(playerdata: Player, item: ItemState): void {
    BaseItemLogic.removeRef(item, nullItemState);
    playerdata.recalculateEquipmentModifiers();
    playerdata.client.send("unequip");
  }

  public onDrop(playerdata: Player, _blackBoard: BlackBoard, _index: InventoryEnum): void {
    playerdata.recalculateEquipmentModifiers();
    playerdata.client.send("unequip");
  }

  public onPickup(playerdata: Player, _blackBoard: BlackBoard, index: InventoryEnum): void {
    playerdata.recalculateEquipmentModifiers();
    playerdata.client.send("equip", {
      index,
      itemType: this.id,
    });
  }
}
