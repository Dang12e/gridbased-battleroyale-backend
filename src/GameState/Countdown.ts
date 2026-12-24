import { BlackBoard } from "../roomdata/BlackBoard.js";
import { GameStateCode } from "../rooms/schema/MyRoomState.js";
import { GameState, GameStatemachine } from "./GameStatemachine.js";

export class Countdown extends GameState{
    private readonly tickGap:number=1;
    constructor(statemachine:GameStatemachine,
            statecode:number,
            blackBoard:BlackBoard,
            private countdownTime:number,
            private tickTimer:number=0)
    {
     super(statemachine,statecode,blackBoard);
    }
    public update(delta: number): void {
        this.countdownTime-=delta;
        if(this.countdownTime<=0)
        {
            this.statemachine.change(GameStateCode.PLAYING);
        }
    }
    public enter(): void {
        this.blackBoard.room.state.gamestate=this.statecode;
        console.log('gamestate: countdown');
    }
    public exit(): void {
        
    }
    private handleTick(delta:number)
    {
        this.tickTimer+delta;
        if(this.tickTimer>=this.tickGap)
        {
            this.tickTimer=0;
            this.blackBoard.broadcast('countdown',{timeleft:Math.floor(this.tickTimer)});
        }
    }

}