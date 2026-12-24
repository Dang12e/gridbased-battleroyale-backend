import { BlackBoard } from "../roomdata/BlackBoard.js";
import { GameStateCode } from "../rooms/schema/MyRoomState.js";
import { GameState, GameStatemachine } from "./GameStatemachine.js";

export class WaitingClients extends GameState{

    constructor(statemachine:GameStatemachine,statecode:number,blackBoard:BlackBoard,
        private readonly MIN_PLAYER:number,
        
    )
    {
        super(statemachine,statecode,blackBoard);
    }
    public update(_delta: number): void {
       const clients = this.blackBoard.room.clients;
       if (clients.length < this.MIN_PLAYER || !clients.every((client) => {
           return client.userData && client.userData.ready;
       })) {
        return;
       }

       this.statemachine.change(GameStateCode.DATA_LOADING);
    }
    public enter(): void {
        this.blackBoard.room.state.gamestate=GameStateCode.WAITING_CLIENT;
        console.log('gamestate:waiting for players')
    }
    public exit(): void {
        
    }
}