import { BlackBoard } from "../roomdata/BlackBoard.js";
import { GameState, GameStatemachine } from "./GameStatemachine.js";
import { GameStateCode } from "../rooms/schema/MyRoomState.js";

export class Matchmaking extends GameState{
    private finalizingTimer = 0;

    constructor(
        statemachine:GameStatemachine,
        statecode:number,
        blackBoard:BlackBoard,
        private readonly MAX_PLAYER:number=4,
        private readonly MIN_PLAYER:number=1,
        private readonly MATCHING_TIMEOUT:number=60,
        private readonly FINALIZING_TIME:number=10,
        private numberofConnection:number=0,
        private timer:number=0)
        {
            super(statemachine,statecode,blackBoard);
        }
    public update(delta: number): void {
        const connectedPlayers = this.blackBoard.room.clients.length;
        const elapsed = Math.max(0, delta);
        this.numberofConnection = connectedPlayers;
        this.blackBoard.room.state.playernumber=connectedPlayers;
        if (connectedPlayers === 0) {
            this.timer = 0;
            this.finalizingTimer = 0;
            return;
        }

        this.timer += elapsed;

        if (connectedPlayers < this.MIN_PLAYER) {
            this.finalizingTimer = 0;
            return;
        }

        this.finalizingTimer += elapsed;

        if (
            connectedPlayers >= this.MAX_PLAYER ||
            this.finalizingTimer >= this.FINALIZING_TIME ||
            this.timer >= this.MATCHING_TIMEOUT
        ) {
            this.blackBoard.room.lock();
            this.statemachine.change(GameStateCode.WAITING_CLIENT);
            
        }
    }
    public enter(): void {
       this.timer = 0;
       this.finalizingTimer = 0;
       this.numberofConnection = this.blackBoard.room.clients.length;
       this.blackBoard.room.state.gamestate=this.statecode;
        console.log('gamestate:matchmaking');
    }
    public exit(): void {
        
    }

}