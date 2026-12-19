import { Client } from "colyseus";
import { Command } from "./Command.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { InventorySlotValidator } from "../helpers/InventorySlotValidator.js";

export interface SwapPayload {
  fromIndex: number;
  toIndex: number;
}

/**
 * Đổi chỗ 2 ô trong HotBar (ví dụ nhấn Z để chuyển vũ khí ở ô 3..7 lên ô 1, hoặc chuyển Giáp lên ô 2).
 */
export class SwapCommand extends Command<SwapPayload> {
  public execute(client: Client, blackBoard: BlackBoard, payload: SwapPayload): void {
    const playerdata = blackBoard.getPlayerBySessionId(client.sessionId);
    if (!playerdata) return;

    const { fromIndex, toIndex } = payload;
    if (fromIndex === toIndex) return;

    const inv = playerdata.attributes.inventory;
    const fromItem = inv[fromIndex];
    const toItem = inv[toIndex];

    const fromHasItem = !!(fromItem && fromItem.itemId && fromItem.itemId !== "none");
    const toHasItem = !!(toItem && toItem.itemId && toItem.itemId !== "none");

    if (!fromHasItem && !toHasItem) return;

    if (
      fromHasItem &&
      !InventorySlotValidator.canPlaceItemInSlot(toIndex, fromItem.itemTypeId, fromItem.category)
    ) {
      client.send("command_error:invalid_slot", {
        message: InventorySlotValidator.getSlotErrorMessage(toIndex),
      });
      return;
    }

    if (
      toHasItem &&
      !InventorySlotValidator.canPlaceItemInSlot(fromIndex, toItem.itemTypeId, toItem.category)
    ) {
      client.send("command_error:invalid_slot", {
        message: InventorySlotValidator.getSlotErrorMessage(fromIndex),
      });
      return;
    }

    inv[fromIndex] = toItem;
    inv[toIndex] = fromItem;

    playerdata.recalculateEquipmentModifiers();
    playerdata.updateInventory(fromIndex);
    playerdata.updateInventory(toIndex);

    client.send("swap_completed", { fromIndex, toIndex });
  }
}
