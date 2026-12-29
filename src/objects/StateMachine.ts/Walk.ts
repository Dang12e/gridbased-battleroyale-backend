import { Context, State, StateMachine } from "./StateMachine.js";
import { DefaultPlayerStats, PlayerState, StateCode } from "../../rooms/schema/PlayerState.js";
import { StatsEnum } from "../../Enums/StatsEnum.js";
import { PlayerInputType } from "../../rooms/schema/PlayerInput.js";
import { ActionFlag, hasAction } from "../../rooms/schema/PlayerInput.js";
import { StaminaSettings } from "../../rooms/schema/PlayerState.js";
import { UsteItemState } from "./UseItemState.js";
import { IdleState } from "./IdleState.js";
import { Run } from "./Run.js";
import { DashState } from "./DashState.js";
import { ItemCode } from "../../items/ItemLogicRegistery.js";
import { Player } from "../Player.js";
import { CollisionLogic } from "../../SimpleCollision/SimpleCollisionLogic.js";

interface Position {
    x: number;
    y: number;
}

export interface PlayerMoveStep {
    sessionId: string;
    from: Position;
    to: Position;
    durationMs: number;
}

export interface PlayerMoveStepCancelled {
    sessionId: string;
    position: Position;
    durationMs: number;
}

export class Walk extends State {
    public handleTransition(context: Context, stateMachine: StateMachine): void {
        const actions = context.input.actions;
        if (hasAction(actions, ActionFlag.USE_ITEM)) {
            stateMachine.changeState(UsteItemState.instance);
        } else if (
            hasAction(actions, ActionFlag.ROLL) &&
            context.playerdata.playerstate.stamina >= StaminaSettings.rollCost
        ) {
            stateMachine.changeState(DashState.instance);
        } else if (
            hasAction(actions, ActionFlag.RUN) &&
            context.playerdata.playerstate.stamina > 20
        ) {
            stateMachine.changeState(Run.instance);
        } else if (!hasAction(actions, ActionFlag.WALK)) {
            stateMachine.changeState(IdleState.instance);
        }
    }
    public static readonly instance = new Walk(1);

   
    public Update(context: Context, stateMachine: StateMachine,delta:number): void {
     const input=context.input;
     const {x,y}={x:input.moveX,y:input.moveY};
     this.handledir(context.playerdata.playerstate,x);
     this.checkMovementInput(x,y,stateMachine);
     const playerdata=context.playerdata;
     const playerstate=playerdata.playerstate;
     this.handleStamina(playerdata,delta);
     const speed=DefaultPlayerStats.stats[StatsEnum.speed]+playerstate.modifiers[StatsEnum.speed];
     CollisionLogic.movePlayerWithCollisionCheck(x,y,speed,playerstate,playerdata,context.blackBoard.map,delta);
    }

    public Enter(context: Context, _stateMachine: StateMachine): void {
        
        context.playerdata.playerstate.state=StateCode.walk;
        context.playerdata.playerstate.itemcode=ItemCode.none;
        context.playerdata.playerstate.stateTimer=1.2;
        
    }

    public Exit(context: Context, _stateMachine: StateMachine): void {
        
    }
   
    private handledir(playerstate:PlayerState,moveX:number)
    {
        if(moveX>0) playerstate.dir=false;
        else if(moveX<0) playerstate.dir=true;
    }
    private handleStamina(playerdata:Player,delta:number)
    {
        playerdata.playerstate.stamina=Math.min(
        StaminaSettings.max,
        playerdata.playerstate.stamina+StaminaSettings.walkRecoveryPerSecond*delta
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
