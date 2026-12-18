
import { ActionFlag, hasAction } from "../../rooms/schema/PlayerInput.js";
import { ItemLogicRegistery } from "../../items/ItemLogicRegistery.js";
import { nullItemState } from "../../rooms/schema/ItemState.js";
import { DashState } from "./DashState.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { StaminaSettings } from "../../rooms/schema/PlayerState.js";

export class UsteItemState extends State {
    public static readonly instance = new UsteItemState(1);

    public handleTransition(context: Context, stateMachine: StateMachine): void {
        if (
            hasAction(context.input.actions, ActionFlag.ROLL) &&
            context.playerdata.playerstate.stamina >= StaminaSettings.rollCost
        ) {
            stateMachine.changeState(DashState.instance);
        }
    }

    public Update(context: Context, stateMachine: StateMachine, delta: number): void {
       const timeline=context.timeline;
       context.timer+=delta;
       if(context.timer>=timeline.active)
       {
         const itemLogic = ItemLogicRegistery.getItemLogic(context.selectedItem.itemTypeId);
         if (context.playerdata.playerstate.stamina < itemLogic.staminaCost) {
            context.playerdata.client.send("error", { message: "not enough stamina" });
            stateMachine.exitState();
            return;
         }
         context.playerdata.playerstate.stamina -= itemLogic.staminaCost;
         itemLogic.use(context,context.selectedItem);
       }
       if(context.timer>=timeline.end) stateMachine.exitState();
       

    }

    public Enter(context: Context, stateMachine: StateMachine): void {
        const input = context.input;
        const playerdata = context.playerdata;
        context.selectedSlot = input.selectedSlot;
        context.selectedTarget = { x: input.targetX, y: input.targetY };
        
        const item = playerdata.attributes.inventory[context.selectedSlot];
        if (!item || !item.itemId || item === nullItemState) {
            playerdata.client.send("error", { message: "invalid item" });
            stateMachine.exitState();
            return;
        }
        const itemLogic = ItemLogicRegistery.getItemLogic(item.itemTypeId);
        if (playerdata.playerstate.stamina < itemLogic.staminaCost) {
            playerdata.client.send("error", { message: "not enough stamina" });
            stateMachine.exitState();
            return;
        }
        context.selectedItem=item;
        context.timeline=itemLogic.timeLine;
        context.timer=0;
        
        playerdata.client.send('state_entered:useItem')
        
        
    }

    public Exit(context: Context, stateMachine: StateMachine): void {
       
    }
}