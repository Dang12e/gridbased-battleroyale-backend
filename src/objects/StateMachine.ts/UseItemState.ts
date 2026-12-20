
import { ActionFlag, hasAction } from "../../rooms/schema/PlayerInput.js";
import { ItemLogicRegistery } from "../../items/ItemLogicRegistery.js";
import { nullItemState } from "../../rooms/schema/ItemState.js";
import { DashState } from "./DashState.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { StaminaSettings, StateCode } from "../../rooms/schema/PlayerState.js";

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
       if(context.timer>=timeline.active&&!context.itemActivated)
       {
         const itemLogic = ItemLogicRegistery.getItemLogic(context.selectedItem.code);
        
         
         itemLogic.use(context,context.selectedItem);
         context.itemActivated=true;
       }
       if(context.timer>=timeline.end) stateMachine.exitState();
       

    }

    public Enter(context: Context, stateMachine: StateMachine): void {
        
        const input = context.input;
        const playerdata = context.playerdata;
        const player=playerdata.playerstate;
        playerdata.playerstate.stateTimer=0;
        context.selectedSlot = input.selectedSlot;
        context.selectedDir= (!player.dir)? {x:1,y:0} :{x:-1,y:0};
        
        const item = playerdata.attributes.inventory[context.selectedSlot];
        if (!item || !item.itemId || item === nullItemState) {
            playerdata.client.send("error", { message: "invalid item" });
            stateMachine.exitState();
            return;
        }
        const itemLogic = ItemLogicRegistery.getItemLogic(item.code);
        if (playerdata.playerstate.stamina < itemLogic.staminaCost||item.durability<itemLogic.durabilityCost) {
            
            stateMachine.exitState();
            return;
        }
        context.playerdata.playerstate.stamina -= itemLogic.staminaCost;
        context.selectedItem=item;
        context.timeline=itemLogic.timeLine;
        context.timer=0;
        context.itemActivated=false;
        
        playerdata.playerstate.state=StateCode.useItem;
        playerdata.playerstate.itemcode=item.code;
        playerdata.playerstate.stateTimer=itemLogic.timeLine.end;
        
    }

    public Exit(context: Context, stateMachine: StateMachine): void {
       
    }
}