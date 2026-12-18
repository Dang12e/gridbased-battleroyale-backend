import { ActionFlag, hasAction } from "../../rooms/schema/PlayerInput.js";
import { StatsEnum } from "../../Enums/StatsEnum.js";
import { DefaultPlayerStats } from "../../rooms/schema/PlayerState.js";
import { PlayerInputType } from "../../rooms/schema/PlayerInput.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { DashState } from "./DashState.js";
import { IdleState } from "./IdleState.js";
import { MoveState } from "./MoveState.js";
import { UsteItemState } from "./UseItemState.js";
import { StaminaSettings } from "../../rooms/schema/PlayerState.js";

export class Run extends State {
    public static readonly instance = new Run(1);
    

    public handleTransition(context: Context, stateMachine: StateMachine): void {
        const actions = context.input.actions;
        if (context.playerdata.playerstate.stamina <= 0) {
            stateMachine.changeState(
                hasAction(actions, ActionFlag.WALK) ? MoveState.instance : IdleState.instance
            );
        } else if (hasAction(actions, ActionFlag.USE_ITEM)) {
            stateMachine.changeState(UsteItemState.instance);
        } else if (
            hasAction(actions, ActionFlag.ROLL) &&
            context.playerdata.playerstate.stamina >= StaminaSettings.rollCost
        ) {
            stateMachine.changeState(DashState.instance);
        } else if (!hasAction(actions, ActionFlag.RUN)) {
            stateMachine.changeState(
                hasAction(actions, ActionFlag.WALK) ? MoveState.instance : IdleState.instance
            );
        }
    }

    public Update(context: Context, stateMachine: StateMachine, delta: number): void {
        const playerData = context.playerdata;
        playerData.playerstate.stamina = Math.max(
            0,
            playerData.playerstate.stamina - StaminaSettings.runDrainPerSecond * delta
        );
        const speed =
            (DefaultPlayerStats.stats[StatsEnum.speed] +
                playerData.playerstate.modifiers[StatsEnum.speed]) *
            DefaultPlayerStats.speedModifier.run;

        const {x,y}={x:context.input.moveX,y:context.input.moveY};
        if(!x && !y)
     {
        stateMachine.exitState();
        return;}
        this.movePlayer(context, speed, delta, context.input);
    }

    public Enter(context: Context, stateMachine: StateMachine): void {
        context.playerdata.client.send("state_entered:run");
    }

    public Exit(context: Context, stateMachine: StateMachine): void {
        context.playerdata.client.send("state_exited:run");
    }

    private movePlayer(context: Context, speed: number, delta: number, input: PlayerInputType): void {
        const player = context.playerdata.playerstate;
        const fromX = player.x;
        const fromY = player.y;
        player.x += input.moveX * speed * delta;
        player.y += input.moveY * speed * delta;
        context.blackBoard.map.updatePlayerCell(context.playerdata.Id, fromX, fromY, player.x, player.y);
    }
}