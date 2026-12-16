import { ActionEnum } from "../../Enums/ActionEnum.js";
import { StatsEnum } from "../../Enums/StatsEnum.js";
import { DefaultPlayerStats } from "../../rooms/schema/PlayerState.js";
import { InputBuffer } from "../Player.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { DashState } from "./DashState.js";
import { IdleState } from "./IdleState.js";
import { MoveState } from "./MoveState.js";
import { UsteItemState } from "./UseItemState.js";

export class Run extends State {
    public static readonly instance = new Run(1);
    private readonly speedMultiplier = 1.5;

    public handleTransition(context: Context, stateMachine: StateMachine): void {
        switch (context.input.action) {
            case ActionEnum.idle:
                stateMachine.changeState(IdleState.instance);
                break;
            case ActionEnum.move:
                stateMachine.changeState(MoveState.instance);
                break;
            case ActionEnum.useItem:
                stateMachine.changeState(UsteItemState.instance);
                break;
            case ActionEnum.dash:
                stateMachine.changeState(DashState.instance);
                break;
        }
    }

    public Update(context: Context, stateMachine: StateMachine, delta: number): void {
        const playerData = context.playerdata;
        const speed =
            (DefaultPlayerStats.stats[StatsEnum.speed] +
                playerData.getModifiers()[StatsEnum.speed]) *
            this.speedMultiplier;
        this.movePlayer(context, speed, delta, context.input);
    }

    public Enter(context: Context, stateMachine: StateMachine): void {
        context.playerdata.client.send("state_entered:run");
    }

    public Exit(context: Context, stateMachine: StateMachine): void {
        context.playerdata.client.send("state_exited:run");
    }

    private movePlayer(context: Context, speed: number, delta: number, input: InputBuffer): void {
        const player = context.playerdata.playerstate;
        const fromX = player.x;
        const fromY = player.y;
        player.x += input.move_x * speed * delta;
        player.y += input.move_y * speed * delta;
        context.blackBoard.map.updatePlayerCell(context.playerdata.Id, fromX, fromY, player.x, player.y);
    }
}