import { BlackBoard } from "../roomdata/BlackBoard.js";
import { GameStateCode } from "../rooms/schema/MyRoomState.js";
import { StateCode } from "../rooms/schema/PlayerState.js";
import { GameState, GameStatemachine } from "./GameStatemachine.js";

export class Playing extends GameState{

     constructor(
            statemachine: GameStatemachine,
            statecode: number,
            blackBoard: BlackBoard,
            private readonly devMode:boolean
        ) {
            super(statemachine, statecode, blackBoard);
        }

    public update(delta: number): void {
        this.blackBoard.playersdata.forEach((player)=>
        {
            player.update(this.blackBoard,delta);
        })
        this.blackBoard.activeObjsManager.update(this.blackBoard,delta);
        this.blackBoard.safeZone.update(delta);
       if(this.blackBoard.winner||this.blackBoard.room.state.alive<=1)
       {
        console.log('endgame');
        this.statemachine.change(GameStateCode.GAME_END);
       }

    }
    public enter(): void {
        this.blackBoard.room.state.gamestate=this.statecode;
        this.blackBoard.safeZone.setActive(true);
        this.blackBoard.broadcast('playing',{});
        console.log('gamestate:playing');
        
    }
    public exit(): void {
        this.blackBoard.safeZone.setActive(false);
    }
    
}