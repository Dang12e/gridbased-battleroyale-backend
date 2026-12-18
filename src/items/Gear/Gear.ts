import { InventoryEnum } from "../../Enums/InventoryEnum.js";
import { DurabilityHandler } from "../../objects/DurabilityHandler.js";
import { Player } from "../../objects/Player.js";
import { Context } from "../../objects/StateMachine.ts/StateMachine.js";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { ItemState, nullItemState } from "../../rooms/schema/ItemState.js";
import { BaseItemLogic } from "../BaseItemLogic.js";

export class Gear extends BaseItemLogic
{
    public use(context: Context, item: ItemState): void {
        this.subEvent(context.playerdata.attributes.dlEvent);
        const playerdata=context.playerdata;
        this.equip(playerdata,item,context.selectedSlot);
    }
    public onBroken(playerdata: Player, item: ItemState): void {
        this.unsubEvent(playerdata.attributes.dlEvent);
        this.unequip(playerdata);
        BaseItemLogic.removeRef(item,nullItemState);
    }
    public onDrop(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void {
        this.unsubEvent(playerdata.attributes.dlEvent);
        this.unequip(playerdata);
        
    }
    public onPickup(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void {
        
    }
    private unequip(playerdata:Player)
    {
        playerdata.attributes.gear={data:nullItemState,index:-1};
        playerdata.client.send(`unequip`);
    }
    private equip(playerdata:Player,item:ItemState,index:number)
    {
     playerdata.attributes.gear={data:item,index:index};
     playerdata.client.send(`equip`,{index:index,itemType:item.itemTypeId});
    }

}
