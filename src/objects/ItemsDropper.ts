import { MapSchema } from "@colyseus/schema";
import { GameMap } from "../roomdata/GameMap.js";
import { ItemState } from "../rooms/schema/ItemState.js";
import { generateId } from "colyseus";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";

export class ItemDropper
{
    public static dropItems(map:GameMap,itemrequirements:ItemRequirement[],droppedItems:MapSchema<ItemState>)
    {
        const walkableCells = map.grid.flatMap((row) =>
            row.filter((cell) => cell.walkable)
        );
        if (walkableCells.length === 0 && itemrequirements.some((requirement) => requirement.quantity > 0)) {
            throw new Error("[ItemDropper] Cannot drop items: map has no walkable cells.");
        }

        itemrequirements.forEach(itemrequirement=>
            {
                for(let i=0;i<itemrequirement.quantity;i++)
                {
                const cell = walkableCells[Math.floor(Math.random() * walkableCells.length)];
                const itemID=generateId()
                cell.itemIds.push(itemID);
                const itemstate=new ItemState();
                const itemlogic=ItemLogicRegistery.getItemLogic(itemrequirement.type);
                itemstate.x=cell.col;itemstate.y=cell.row;
                itemstate.itemId=itemID;
                itemstate.code=itemrequirement.type;
                itemstate.durability=itemlogic.maxDurability;
                itemstate.category=itemlogic.category;
                droppedItems.set(itemID,itemstate);
                

                }

            }
        )
       

    }
}

export interface ItemRequirement
{
  type:number
  quantity:number
}