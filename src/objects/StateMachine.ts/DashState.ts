import { StatsEnum } from "../../Enums/StatsEnum.js";
import { DefaultPlayerStats } from "../../rooms/schema/PlayerState.js";
import { InputBuffer } from "../Player.js";
import { Context, State, StateMachine } from "./StateMachine.js";

export class DashState extends State{
    public static readonly instance=new DashState(1);
    private readonly bonusSpeed=1.5;
    private readonly dashTime=0.5;
    public handleTransition(context: Context, stateMachine: StateMachine): void {
        
    }
    public Update(context: Context, stateMachine: StateMachine, delta: number): void {
        const input=context.input;
        const playerdata=context.playerdata;
        const speed=DefaultPlayerStats.stats[StatsEnum.speed]+playerdata.getModifiers()[StatsEnum.speed]*this.bonusSpeed;
        this.movePlayer(context,speed,delta,input);
        context.timer-=delta;
        if(context.timer<=0)
        {
            stateMachine.exitState();
        }
    }
    public Enter(context: Context, stateMachine: StateMachine): void {
        context.playerdata.client.send("state_entered:dash");
        context.timer=this.dashTime;
    }
    public Exit(context: Context, stateMachine: StateMachine): void {
        context.playerdata.client.send("state_exited:dash");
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