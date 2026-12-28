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
       
        if(this.devMode) return;
        if(this.blackBoard.room.state.alive<=1)
        {
           console.log(this.blackBoard.room.state.alive)
           const survivor= this.blackBoard.playersdata.find((v)=>v.playerstate.state!=StateCode.death);
          
           if(survivor&&!this.blackBoard.winner) this.blackBoard.winner=survivor; 
        }
       if(this.blackBoard.winner)
       {
        console.log('endgame');
        this.statemachine.change(GameStateCode.GAME_END);
        this.blackBoard.winner.client.send('victory');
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