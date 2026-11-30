import { Client } from "colyseus";
import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { MyRoomState } from "../rooms/schema/MyRoomState.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";
import { PlayerState } from "../rooms/schema/PlayerState.js";
import { Player } from "./Player.js";
import { ItemState, nullItemState } from "../rooms/schema/ItemState.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";

export class DurabilityHandler{
    public static handleGearDurability(event:DLEventEnum, playerdata:Player)
    {
        if(event!=playerdata.getDlEvents()) return;
        const gear=playerdata.getGear();
        if(gear.index==-1||gear.data==nullItemState) return;
        const itemlogic=ItemLogicRegistery.getItemLogic(gear.data.itemTypeId);
        gear.data.durability-=itemlogic.durabilityCost;
        if(gear.data.durability<=0)
        {
            itemlogic.onBroken(playerdata,gear.data);
        }
        playerdata.updateInventory(gear.index);
        

    }

    public static handleItemDub(item:ItemState,playerdata:Player,index:InventoryEnum):boolean
    {
        if(item.durability<=0) return false;
        const itemlogic=ItemLogicRegistery.getItemLogic(item.itemTypeId);
        item.durability-=itemlogic.durabilityCost;
        if(item.durability<=0)
        {
         item.durability=0;
         if(item.category=='consummable')
         this.deleteItem(item);
        }
        playerdata.updateInventory(index);
        return true;

    }
    private static deleteItem(item:ItemState)
    {
       item=nullItemState;
    }
}