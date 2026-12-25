import { Room, Client, CloseCode } from "colyseus";
import { GameStateCode, MyRoomState } from "./schema/MyRoomState.js";
import { ArraySchema, MapSchema } from "@colyseus/schema";
import { ItemState } from "./schema/ItemState.js";
import { PlayerState } from "./schema/PlayerState.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";

import { BlackBoard } from "../roomdata/BlackBoard.js";
import { SERVER_TICK_INTERVAL_MS } from "../roomdata/GameTiming.js";
import { MyRoomMessages } from "./MyRoomMessages.js";
import { PlayerInput, PlayerInputType, VALID_ACTION_MASK } from "./schema/PlayerInput.js";
import { SafeZone } from "./schema/SafeZone.js";
import { GameStatemachine } from "../GameState/GameStatemachine.js";
import { Loading } from "../GameState/Loading.js";
import { Matchmaking } from "../GameState/Matchmaking.js";

import { Countdown } from "../GameState/Countdown.js";
import { Playing } from "../GameState/Playing.js";
import { WaitingClients } from "../GameState/WaitingClients.js";
import { EndGame } from "../GameState/EndGame.js";
import { SafeZoneLogic } from "../objects/Safezone/Safezonelogic.js";

export class MyRoom extends Room<{ state: MyRoomState ,input: PlayerInputType}> {
  testitemid:number;
  maxClients = 4;
  state = new MyRoomState({
    alive:0,
    playernumber:0,
    safeZone:new SafeZone(),
   droppedItems: new MapSchema<ItemState>(),
   players: new ArraySchema<PlayerState>(),
   gamestate:GameStateCode.MATCH_MAKING,
  });
  
  
  private blackBoard: BlackBoard;
  private gameStatemachine: GameStatemachine;


 inputs = this.defineInput(PlayerInput, {
    bufferMaxSize: 5,
    sanitize: {
    moveX: [-1, 1],
    moveY: [-1, 1],
    targetX:[0,40],
    targetY:[0,40],
    selectedSlot:[0,InventoryEnum.maxValue],
    actions: [0, VALID_ACTION_MASK],
  },
  });






  

  messages = new MyRoomMessages(() => this.blackBoard).messages;

  onCreate(options: any) {
    
    this.blackBoard=new BlackBoard(
      this,
      this.state.players,
      this.state.droppedItems,
      this.inputs,
      (type,payload)=>this.broadcast(type,payload)
    );

    this.gameStatemachine = new GameStatemachine();
    const loadingState = new Loading(
      this.gameStatemachine,
      GameStateCode.DATA_LOADING,
      this.blackBoard
    );
    const matchmakingState = new Matchmaking(
      this.gameStatemachine,
      GameStateCode.MATCH_MAKING,
      this.blackBoard,
      this.maxClients,
    );
    const countdown =new Countdown(this.gameStatemachine,GameStateCode.COUNT_DOWN,this.blackBoard,5);
    const playing =new Playing(this.gameStatemachine,GameStateCode.PLAYING,this.blackBoard,false);
    const waitingClients=new WaitingClients(this.gameStatemachine,GameStateCode.WAITING_CLIENT,this.blackBoard,1);
    const endgame=new EndGame(this.gameStatemachine,GameStateCode.GAME_END,this.blackBoard);
    this.gameStatemachine.register(GameStateCode.GAME_END,endgame);
    this.gameStatemachine.register(GameStateCode.WAITING_CLIENT,waitingClients);
    this.gameStatemachine.register(GameStateCode.PLAYING,playing);
    this.gameStatemachine.register(GameStateCode.COUNT_DOWN,countdown);
    this.gameStatemachine.register(GameStateCode.MATCH_MAKING, matchmakingState);
    this.gameStatemachine.register(GameStateCode.DATA_LOADING, loadingState);
    this.gameStatemachine.start(GameStateCode.MATCH_MAKING);

    this.patchRate = SERVER_TICK_INTERVAL_MS;
    this.setTickrate();
  }

  update(delta:number){
    this.gameStatemachine.update(delta);
  }

  onJoin(client: Client, options: any) {
    client.userData = { ready: false };
    client.send("welcome", { message: "Chào mừng bạn vào game!" });
  }

  onLeave(client: Client, code: CloseCode) {
    
    console.log(client.sessionId, "left!", code);
    
  }

  onDispose() {
    /**
     * Called when the room is disposed.
     */
    console.log("room", this.roomId, "disposing...");
  }

 
 
  private setTickrate()
  {
    this.setFixedTimestep((context) => {
      this.update(context.dt);
    }, 1000 / SERVER_TICK_INTERVAL_MS);

  }

  
  

}


