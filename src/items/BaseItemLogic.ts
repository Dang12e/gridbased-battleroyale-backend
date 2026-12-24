import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { ItemState, nullItemState } from "../rooms/schema/ItemState.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Player, PlayerAttributes } from "../objects/Player.js";
import { Context, StateMachine } from "../objects/StateMachine.ts/StateMachine.js";

export abstract class BaseItemLogic{


   constructor(
      public readonly code:number,
      public readonly id:string,
      public readonly durabilityCost:number,
      public readonly maxDurability:number,
      public readonly durabilityLossEvent:DLEventEnum,
      public readonly category:string,
      public readonly timeLine:Timeline,
      public readonly staminaCost:number=0
   ){}
   public abstract use(context:Context,item:ItemState):void;
   public abstract onBroken(playerdata:Player,item:ItemState):void;
   public abstract onDrop(playerdata:Player,blackBoard:BlackBoard,index:InventoryEnum):void;
   public abstract onPickup(playerdata:Player,blackBoard:BlackBoard,index:InventoryEnum):void;
   protected unsubEvent(attributes:PlayerAttributes)
   {
      attributes.dlEvent-1;

   }
   protected subEvent(attributes:PlayerAttributes)
   {
      attributes.dlEvent=this.durabilityLossEvent;
   }
   public static toInventory(item:ItemState,playerdata:Player,index:InventoryEnum,blackBoard:BlackBoard)
   {
     blackBoard.map.getCellbyPos(item.x,item.y)?.removeItemById(item.itemId);
     blackBoard.droppedItems.delete(item.itemId);
     playerdata.attributes.inventory[index]=item;
     playerdata.updateInventory(index);
   }
   public static drop(index:InventoryEnum,playerdata:Player,blackBoard:BlackBoard)
   {
     
     const item=playerdata.attributes.inventory[index];
     const temp=new ItemState({
      itemId:item.itemId,
      code:item.code,
      category:item.category,
      durability:item.durability,
      x:playerdata.gridPos.x,
      y:playerdata.gridPos.y,
     });
     blackBoard.map.getCellbyPos(temp.x,temp.y).itemIds.push(item.itemId);
     blackBoard.droppedItems.set(item.itemId,temp);
     this.removeRef(item,nullItemState);
     playerdata.updateInventory(index);
     


   }
   protected static removeRef(itemslot:ItemState,nullitem:ItemState)
   {
      itemslot.assign(nullitem);

   }
   protected submodifier(modifiers:StatModifier[],playermodifiers:number[])
   {
      modifiers.forEach((m,index)=>
      {
         playermodifiers[index]=m.value;
      })

   }
   protected unsubmodifier(modifiers:StatModifier[],playermodifiers:number[])
   {
      modifiers.forEach((m,index)=>
      {
         playermodifiers[index]=0;
      })
   }

   
  
}
export interface StatModifier{
   statsIndex:number
   value:number
}

export interface Timeline
{
   active:number,
   end:number,
}