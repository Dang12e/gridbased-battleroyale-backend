
import { ActionEnum } from "../../Enums/ActionEnum.js";
import { ItemLogicRegistery } from "../../items/ItemLogicRegistery.js";
import { nullItemState } from "../../rooms/schema/ItemState.js";
import { DashState } from "./DashState.js";
import { Context, State, StateMachine } from "./StateMachine.js";

export class UsteItemState extends State {
    public static readonly instance = new UsteItemState(1);

    public handleTransition(context: Context, stateMachine: StateMachine): void {
        if (context.input.action === ActionEnum.dash && !context.usedItem) {
            stateMachine.changeState(DashState.instance);
        }
    }

    public Update(context: Context, stateMachine: StateMachine, delta: number): void {
       const timeline=context.timeline;
       context.timer+=delta;
       if(!context.usedItem&& context.timer>=timeline.active)
       {
         ItemLogicRegistery.getItemLogic(context.selectedItem.itemTypeId).use(context,context.selectedItem);
         context.usedItem=true;
       }
       if(context.timer>=timeline.end) stateMachine.exitState();
       

    }

    public Enter(context: Context, stateMachine: StateMachine): void {
        const input = context.input;
        const playerdata = context.playerdata;
        context.selectedSlot = input.selectedSlot;
        context.selectedTarget = input.target;
        
        const item = playerdata.getInventory()[context.selectedSlot];
        if (!item || !item.itemId || item === nullItemState) {
            playerdata.client.send("error", { message: "invalid item" });
            stateMachine.exitState();
            return;
        }
        context.selectedItem=item;
        context.timeline=ItemLogicRegistery.getItemLogic(item.itemTypeId).timeLine;
        context.timer=0;
        context.usedItem=false;
        playerdata.client.send('state_entered:useItem')
        
        
    }

    public Exit(context: Context, stateMachine: StateMachine): void {
       
    }
}