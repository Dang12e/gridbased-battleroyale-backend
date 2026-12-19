import { MapSchema } from "@colyseus/schema";
import { GameMap } from "../roomdata/GameMap.js";
import { ItemState } from "../rooms/schema/ItemState.js";
import { generateId } from "colyseus";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";

export class ItemDropper {
  public static spawnItemAt(
    map: GameMap,
    droppedItems: MapSchema<ItemState>,
    type: string,
    x: number,
    y: number
  ): ItemState {
    const clampedX = Math.max(0.5, Math.min(map.width - 0.5, x));
    const clampedY = Math.max(0.5, Math.min(map.height - 0.5, y));
    const itemID = generateId();
    const itemlogic = ItemLogicRegistery.getItemLogic(type);

    const itemstate = new ItemState({
      itemId: itemID,
      itemTypeId: type,
      category: itemlogic.category,
      durability: itemlogic.maxDurability,
      x: clampedX,
      y: clampedY,
    });

    map.getCellbyPos(clampedX, clampedY)?.itemIds.push(itemID);
    droppedItems.set(itemID, itemstate);
    return itemstate;
  }

  public static dropItems(
    map: GameMap,
    itemrequirements: ItemRequirement[],
    droppedItems: MapSchema<ItemState>
  ) {
    const rows = map.height;
    const cols = map.width;
    itemrequirements.forEach((itemrequirement) => {
      for (let i = 0; i < itemrequirement.quantity; i++) {
        const r = 2 + Math.floor(Math.random() * Math.max(1, rows - 4)) + 0.5;
        const c = 2 + Math.floor(Math.random() * Math.max(1, cols - 4)) + 0.5;
        this.spawnItemAt(map, droppedItems, itemrequirement.type, c, r);
      }
    });
  }
}

export interface ItemRequirement {
  type: string;
  quantity: number;
}
