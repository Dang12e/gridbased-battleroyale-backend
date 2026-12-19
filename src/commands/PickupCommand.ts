import { Client } from "colyseus";
import { Command } from "./Command.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Player } from "../objects/Player.js";
import { BaseItemLogic } from "../items/BaseItemLogic.js";
import { nullItemState } from "../rooms/schema/ItemState.js";
import { Vector2Helper } from "../helpers/Vector2Helper.js";
import { InventorySlotValidator } from "../helpers/InventorySlotValidator.js";

const PICKUP_RANGE_TILES = 2.0;

export class PickupCommand extends Command<PickupPayload> {
  public execute(client: Client, blackBoard: BlackBoard, payload: PickupPayload): void {
    const playerdata = blackBoard.getPlayerBySessionId(client.sessionId);
    if (!playerdata) return;

    const player = playerdata.playerstate;
    const droppedItem = blackBoard.droppedItems.get(payload.itemId);
    if (!droppedItem) {
      playerdata.client.send("command_error:invalid_item", { message: "Vật phẩm không tồn tại" });
      return;
    }

    if (!Vector2Helper.isInRange(player.x, player.y, droppedItem.x, droppedItem.y, PICKUP_RANGE_TILES)) {
      playerdata.client.send("command_error:invalid_position", { message: "Đứng quá xa để nhặt" });
      return;
    }

    // Kiểm tra quy tắc loại ô: Ô 1 = Vũ khí, Ô 2 = Giáp, Ô 3..7 = mọi item
    if (
      !InventorySlotValidator.canPlaceItemInSlot(
        payload.index,
        droppedItem.itemTypeId,
        droppedItem.category
      )
    ) {
      playerdata.client.send("command_error:invalid_slot", {
        message: InventorySlotValidator.getSlotErrorMessage(payload.index),
      });
      return;
    }

    // Nếu ô đích đang có đồ -> thả món cũ ra đất TRƯỚC khi nhặt món mới vào ô đó
    this.dropItemAtSlot(payload.index, playerdata, blackBoard);

    const typeId = droppedItem.itemTypeId;
    BaseItemLogic.toInventory(droppedItem, playerdata, payload.index, blackBoard);
    if (ItemLogicRegistery.hasItemLogic(typeId)) {
      ItemLogicRegistery.getItemLogic(typeId).onPickup(playerdata, blackBoard, payload.index);
    }
    playerdata.recalculateEquipmentModifiers();
  }

  private dropItemAtSlot(index: number, playerdata: Player, blackBoard: BlackBoard) {
    const item = playerdata.attributes.inventory[index];
    if (item && item.itemId && item.itemId !== "none" && item !== nullItemState) {
      const oldTypeId = item.itemTypeId;
      BaseItemLogic.drop(index, playerdata, blackBoard);
      if (ItemLogicRegistery.hasItemLogic(oldTypeId)) {
        ItemLogicRegistery.getItemLogic(oldTypeId).onDrop(playerdata, blackBoard, index);
      }
    }
  }
}

export interface PickupPayload {
  index: number;
  itemId: string;
}
