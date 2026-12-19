import { InventoryEnum } from "../Enums/InventoryEnum.js";

/**
 * Quy tắc 7 ô HotBar:
 * - Ô 1 (index 0): chỉ chứa Vũ khí (Sword, Hammer) mới dùng để tấn công được.
 * - Ô 2 (index 1): chỉ chứa Giáp (Armor).
 * - Ô 3..7 (index 2..6): chứa mọi loại item (Boots, Necklace, Ring, Medkit, hoặc vũ khí/giáp dự phòng).
 */
export class InventorySlotValidator {
  public static canPlaceItemInSlot(
    slotIndex: number,
    itemTypeId: string,
    category: string
  ): boolean {
    if (slotIndex < 0 || slotIndex > InventoryEnum.maxValue) {
      return false;
    }

    if (slotIndex === InventoryEnum.weapon) {
      return category === "weapon";
    }

    if (slotIndex === InventoryEnum.gear) {
      return itemTypeId === "Armor";
    }

    // Ô 3..7 (index 2..6) chứa được mọi loại item
    return true;
  }

  public static getSlotErrorMessage(slotIndex: number): string {
    if (slotIndex === InventoryEnum.weapon) {
      return "Ô 1 chỉ dành cho vũ khí (Kiếm / Búa)!";
    }
    if (slotIndex === InventoryEnum.gear) {
      return "Ô 2 chỉ dành cho Giáp!";
    }
    return "Ô không hợp lệ!";
  }
}
