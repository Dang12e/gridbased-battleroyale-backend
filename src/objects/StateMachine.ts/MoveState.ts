import { Context, State, StateMachine } from "./StateMachine.js";
import { DefaultPlayerStats } from "../../rooms/schema/PlayerState.js";
import { StatsEnum } from "../../Enums/StatsEnum.js";
import { PlayerInputType } from "../../rooms/schema/PlayerInput.js";
import { ActionFlag, hasAction } from "../../rooms/schema/PlayerInput.js";
import { StaminaSettings } from "../../rooms/schema/PlayerState.js";
import { UsteItemState } from "./UseItemState.js";
import { IdleState } from "./IdleState.js";
import { Run } from "./Run.js";
import { DashState } from "./DashState.js";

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

export class MoveState extends State {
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
            context.playerdata.playerstate.stamina > 0
        ) {
            stateMachine.changeState(Run.instance);
        } else if (!hasAction(actions, ActionFlag.WALK)) {
            stateMachine.changeState(IdleState.instance);
        }
    }
    public static readonly instance = new MoveState(1);

   
    public Update(context: Context, stateMachine: StateMachine,delta:number): void {
     const input=context.input;
     const {x,y}={x:input.moveX,y:input.moveY};
     if(!x && !y)
     {
        stateMachine.exitState();
        return;
     }
     const playerdata=context.playerdata;
     const speed=DefaultPlayerStats.stats[StatsEnum.speed]+playerdata.playerstate.modifiers[StatsEnum.speed];
     playerdata.playerstate.stamina=Math.min(
        StaminaSettings.max,
        playerdata.playerstate.stamina+StaminaSettings.walkRecoveryPerSecond*delta
     );
     this.movePlayer(context,speed,delta,input);
    }

    public Enter(context: Context, _stateMachine: StateMachine): void {
        context.playerdata.client.send("state_entered:move");
        
    }

    public Exit(context: Context, _stateMachine: StateMachine): void {
        context.playerdata.client.send("state_exited:move");
    }
    private movePlayer(context: Context, speed:number, delta:number,input:PlayerInputType)
    {
        const player = context.playerdata.playerstate;
        const fromX = player.x;
        const fromY = player.y;
        player.x += input.moveX*speed*delta;
        player.y += input.moveY*speed*delta;
        context.blackBoard.map.updatePlayerCell(context.playerdata.Id, fromX, fromY, player.x, player.y);
    }
    

    

    

    
}
