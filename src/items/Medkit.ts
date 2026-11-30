import { Client } from "colyseus";
import { GameMap } from "../roomdata/GameMap.js";
import { MyRoomState } from "../rooms/schema/MyRoomState.js";
import { DefaultPlayerStats, PlayerState } from "../rooms/schema/PlayerState.js";
import { BaseItemLogic } from "./BaseItemLogic.js";
import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { StatsEnum } from "../Enums/StatsEnum.js";
import { DurabilityHandler } from "../objects/DurabilityHandler.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { ItemState } from "../rooms/schema/ItemState.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Player } from "../objects/Player.js";
import { Playerdata } from "../roomdata/Playerdata.js";
import {useItemPayload } from "../commands/UseItemCommand.js";

export class Medkit extends BaseItemLogic<useItemPayload>
{
    public use(blackBoard: BlackBoard, payload: useItemPayload, playerdata: Player, item: ItemState): void {
        const player=playerdata.playerstate;
        if(player.hp>=DefaultPlayerStats.stats[StatsEnum.maxHp])
        {
            playerdata.client.send('full health');
            return;
        }
        DurabilityHandler.handleItemDub(item,playerdata,payload.index);
        console.log(item.durability);
        let temp= player.hp+this.healValue;
        const maxHp=DefaultPlayerStats.stats[StatsEnum.maxHp];
        if(temp>maxHp) temp=maxHp;
        player.hp=temp;
    }
    public onPickup(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void {
        
    }
    public onBroken(playerdata: Player): void {
        
    }
    
    
    public onDrop(playerdata:Player,blackBoard:BlackBoard, index: InventoryEnum): void {
        
    }
    
   

    constructor(public healValue:number,id:string,durabilityCost:number,maxDurability:number,dllossevent:DLEventEnum,category:string)
        {
          super(id,durabilityCost,maxDurability,dllossevent,category);
        }

     
        
    
    

    
}