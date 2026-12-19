import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";
import { Player } from "./Player.js";
import { ItemState, nullItemState } from "../rooms/schema/ItemState.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";

export class DurabilityHandler {
  /**
   * Chỉ trừ độ bền của Giáp đang trang bị ở Ô 2 (InventoryEnum.gear) khi bị trúng đòn (onHit).
   * Khi độ bền về 0 -> Giáp vỡ, tự xóa khỏi Ô 2, mất giảm sát thương và báo về Frontend.
   */
  public static handleGearDurability(event: DLEventEnum, playerdata: Player) {
    const slotIndex = InventoryEnum.gear;
    const item = playerdata.attributes.inventory[slotIndex];
    if (!item || !item.itemId || item.itemId === "none") return;
    if (!ItemLogicRegistery.hasItemLogic(item.itemTypeId)) return;

    const itemlogic = ItemLogicRegistery.getItemLogic(item.itemTypeId);
    if (itemlogic.durabilityLossEvent !== event || itemlogic.durabilityCost <= 0) return;

    item.durability -= itemlogic.durabilityCost;
    if (item.durability <= 0) {
      item.durability = 0;
      itemlogic.onBroken(playerdata, item);
      this.clearSlot(playerdata, slotIndex);
      playerdata.recalculateEquipmentModifiers();
      playerdata.client.send("armor:broken", { message: "Giáp đã vỡ!" });
    } else {
      playerdata.syncArmorDurability();
    }

    playerdata.updateInventory(slotIndex);
  }

  public static handleItemDub(item: ItemState, playerdata: Player, index: InventoryEnum): boolean {
    if (!item || !item.itemId || item.itemId === "none") return false;
    if (item.durability <= 0) return false;
    if (!ItemLogicRegistery.hasItemLogic(item.itemTypeId)) return false;

    const itemlogic = ItemLogicRegistery.getItemLogic(item.itemTypeId);
    if (itemlogic.durabilityCost > 0) {
      item.durability -= itemlogic.durabilityCost;
    }

    if (item.durability <= 0) {
      item.durability = 0;
      itemlogic.onBroken(playerdata, item);
      this.clearSlot(playerdata, index);
      playerdata.recalculateEquipmentModifiers();
    }

    playerdata.updateInventory(index);
    return true;
  }

  private static clearSlot(playerdata: Player, index: InventoryEnum) {
    playerdata.attributes.inventory[index] = new ItemState({
      itemId: nullItemState.itemId,
      itemTypeId: nullItemState.itemTypeId,
      category: nullItemState.category,
      durability: 0,
      x: nullItemState.x,
      y: nullItemState.y,
    });
  }
}
