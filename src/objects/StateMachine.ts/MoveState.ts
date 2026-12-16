import { Context, State, StateMachine } from "./StateMachine.js";
import { DefaultPlayerStats } from "../../rooms/schema/PlayerState.js";
import { StatsEnum } from "../../Enums/StatsEnum.js";
import { InputBuffer } from "../Player.js";
import { ActionEnum } from "../../Enums/ActionEnum.js";
import { UsteItemState } from "./UseItemState.js";
import { IdleState } from "./IdleState.js";
import { Run } from "./Run.js";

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
        switch(context.input.action)
        {
            case ActionEnum.idle: {stateMachine.changeState(IdleState.instance);break;};
            case ActionEnum.useItem: {stateMachine.changeState(UsteItemState.instance);break;};
            case ActionEnum.run: {stateMachine.changeState(Run.instance);break;};
            default: break;
        }
    }
    public static readonly instance = new MoveState(1);

   
    public Update(context: Context, stateMachine: StateMachine,delta:number): void {
     const input=context.input;
     const playerdata=context.playerdata;
     const speed=DefaultPlayerStats.stats[StatsEnum.speed]+playerdata.getModifiers()[StatsEnum.speed];
     this.movePlayer(context,speed,delta,input);
    }

    public Enter(context: Context, _stateMachine: StateMachine): void {
        context.playerdata.client.send("state_entered:move");
        
    }

    public Exit(context: Context, _stateMachine: StateMachine): void {
        context.playerdata.client.send("state_exited:move");
    }
    private movePlayer(context: Context, speed:number, delta:number,input:InputBuffer)
    {
        const player = context.playerdata.playerstate;
        const fromX = player.x;
        const fromY = player.y;
        player.x += input.move_x*speed*delta;
        player.y += input.move_y*speed*delta;
        context.blackBoard.map.updatePlayerCell(context.playerdata.Id, fromX, fromY, player.x, player.y);
    }
    

    

    

    
}
