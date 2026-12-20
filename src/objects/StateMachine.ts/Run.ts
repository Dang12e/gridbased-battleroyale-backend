import { ActionFlag, hasAction } from "../../rooms/schema/PlayerInput.js";
import { StatsEnum } from "../../Enums/StatsEnum.js";
import { DefaultPlayerStats, PlayerState, speedModifier, StateCode } from "../../rooms/schema/PlayerState.js";
import { PlayerInputType } from "../../rooms/schema/PlayerInput.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { DashState } from "./DashState.js";
import { IdleState } from "./IdleState.js";
import { Walk } from "./Walk.js";
import { UsteItemState } from "./UseItemState.js";
import { StaminaSettings } from "../../rooms/schema/PlayerState.js";
import { ItemCode } from "../../items/ItemLogicRegistery.js";
import { Player } from "../Player.js";

export class Run extends State {
    public static readonly instance = new Run(1);
    

    public handleTransition(context: Context, stateMachine: StateMachine): void {
        const actions = context.input.actions;
        if (context.playerdata.playerstate.stamina <= 0) {
            stateMachine.changeState(
                hasAction(actions, ActionFlag.WALK) ? Walk.instance : IdleState.instance
                
            );
            console.log("Transitioning to IdleState due to stamina depletion");
        } else if (hasAction(actions, ActionFlag.USE_ITEM)) {
            stateMachine.changeState(UsteItemState.instance);
        } else if (
            hasAction(actions, ActionFlag.ROLL) &&
            context.playerdata.playerstate.stamina >= StaminaSettings.rollCost
        ) {
            stateMachine.changeState(DashState.instance);
        } else if (!hasAction(actions, ActionFlag.RUN)) {
            stateMachine.changeState(
                hasAction(actions, ActionFlag.WALK) ? Walk.instance : IdleState.instance
            );
        }
    }

    public Update(context: Context, stateMachine: StateMachine, delta: number): void {
        const playerData = context.playerdata;
        
        const speed =
            (DefaultPlayerStats.stats[StatsEnum.speed] +
                playerData.playerstate.modifiers[StatsEnum.speed]) *
           speedModifier.run;
        
        const {x,y}={x:context.input.moveX,y:context.input.moveY};
        this.handledir(playerData.playerstate,x);
       this.checkMovementInput(x,y,stateMachine);
        this.movePlayer(context, speed, delta, context.input);
        this.handleStamina(playerData,delta);
    }

    public Enter(context: Context, stateMachine: StateMachine): void {
        context.playerdata.playerstate.state=StateCode.run;
        context.playerdata.playerstate.itemcode=ItemCode.none;
        context.playerdata.playerstate.stateTimer=0;
    }

    public Exit(context: Context, stateMachine: StateMachine): void {
        
    }

     private movePlayer(context: Context, speed:number, delta:number,input:PlayerInputType)
        {
            const player = context.playerdata.playerstate;
            const fromX = player.x;
            const fromY = player.y;
            const direction=this.normalize(input.moveX,input.moveY);
            player.x += direction.x*speed*delta;
            player.y += direction.y*speed*delta;
            context.blackBoard.map.updatePlayerCell(context.playerdata, fromX, fromY, player.x, player.y);
        }
        private handledir(playerstate:PlayerState,moveX:number)
        {
            if(moveX>0) playerstate.dir=false;
            else if(moveX<0) playerstate.dir=true;
        }
        private handleStamina(playerdata:Player,delta:number)
        {
            playerdata.playerstate.stamina=Math.max(
            0,
            playerdata.playerstate.stamina-StaminaSettings.runDrainPerSecond*delta
         );
    
        }
        private checkMovementInput(moveX:number,moveY:number,stateMachine:StateMachine)
        {
            if(!moveX && !moveY)
         {
            stateMachine.exitState();
            return;
         }
        }
    
}