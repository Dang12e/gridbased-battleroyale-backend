import { Client } from "colyseus";
import { Command } from "./Command.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { nullItemState } from "../rooms/schema/ItemState.js";
import { BaseItemLogic } from "../items/BaseItemLogic.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";

export class DropCommand extends Command<number> {
  public execute(client: Client, blackBoard: BlackBoard, payload: number): void {
    const playerdata = blackBoard.getPlayerBySessionId(client.sessionId);
    if (!playerdata) return;

    const item = playerdata.attributes.inventory[payload];
    if (item && item.itemId && item.itemId !== "none" && item !== nullItemState) {
      const typeId = item.itemTypeId;
      BaseItemLogic.drop(payload, playerdata, blackBoard);
      if (ItemLogicRegistery.hasItemLogic(typeId)) {
        ItemLogicRegistery.getItemLogic(typeId).onDrop(playerdata, blackBoard, payload);
      }
      playerdata.recalculateEquipmentModifiers();
    }
  }
}
