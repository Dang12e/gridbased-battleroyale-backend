import { Client } from "colyseus";
import { DLEventEnum } from "../../Enums/DLEventEnum.js";
import { GameMap } from "../../roomdata/GameMap.js";
import { MyRoomState } from "../../rooms/schema/MyRoomState.js";
import { PlayerState } from "../../rooms/schema/PlayerState.js";
import { BaseItemLogic } from "../BaseItemLogic.js"
import { InventoryEnum } from "../../Enums/InventoryEnum.js";
import { ItemState, nullItemState } from "../../rooms/schema/ItemState.js";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { Player } from "../../objects/Player.js";
import { useItemPayload } from "../../commands/UseItemCommand.js";

export class Gear extends BaseItemLogic<useItemPayload>{
    public use(blackBoard: BlackBoard, payload: useItemPayload, playerdata: Player, item: ItemState): void {
        
        const gear=playerdata.getInventory()[payload.index];
        if(!gear) {playerdata.client.send('invalid index'); return;};
        playerdata.setGear({data:gear,index:payload.index});
        playerdata.setDlEvents(this.durabilityLossEvent);
        this.subModifiers(playerdata);
        playerdata.client.send(`equip gear : ${gear.itemTypeId} playergear: ${playerdata.getGear().data} index:${playerdata.getGear().index}` );
    }
    public onPickup(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void {
        
    }
    public onBroken(playerdata: Player,item:ItemState): void {
        this.removeRef(item,nullItemState);
        playerdata.setGear({data:nullItemState,index:-1});
        playerdata.setDlEvents(DLEventEnum.none);
        this.unsubEvent(playerdata.getDlEvents());
       this.unsubModifiers(playerdata);
    }
    
    
     
    public onDrop(playerdata:Player,blackBoard:BlackBoard,index:InventoryEnum): void {
       this.drop(index,playerdata,blackBoard);
        playerdata.setGear({data:nullItemState,index:-1});
        playerdata.client.send('unequip gear '+ this.id);
        playerdata.setDlEvents(DLEventEnum.none);
       this.unsubEvent(playerdata.getDlEvents());
       this.unsubModifiers(playerdata);
    }

    constructor(public stats:GearStat[],id:string,durabilityCost:number,maxDurability:number,dllossevent:DLEventEnum,category:string)
    {
        super(id,durabilityCost,maxDurability,dllossevent,category);
    }

    protected unsubModifiers(playerdata:Player)
    {
        const playerstat=playerdata.getModifiers();
        this.stats.forEach(stat=>{
            playerstat[stat.index]=0
        })

    }
    protected subModifiers(playerdata:Player)
    {
        const playerstat=playerdata.getModifiers();
        this.stats.forEach(stat=>{
            playerstat[stat.index]=stat.value
        })

    }
    
    

}
export class GearStat{
    constructor(public index:number,public value:number)
    {

    }
}