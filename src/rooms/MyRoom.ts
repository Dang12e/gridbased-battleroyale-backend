import { Room, Client, CloseCode, ServerError } from "colyseus";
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
import jwt, { JwtPayload } from "jsonwebtoken";
import { redis } from "../redis/redis.js";
import { RedisPlayerIdGuard } from "../helpers/RedisPlayerIdGuard.js";


interface TicketPayload extends JwtPayload {
  id: string;
  fullname: string;
  expiresIn:number
}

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
  private readonly playerIdGuard = new RedisPlayerIdGuard(redis);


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

  async onAuth(client: Client, options: any, context: any) {
  const token = context?.token || options?.token;
  if (!token) {
    throw new ServerError(401, "Thiếu auth token");
  }

  let payload: { id: string; fullname: string };
  try {
    const decoded = jwt.verify(token, process.env.JWT_TICKET_SECRET!);
    payload = decoded as { id: string; fullname: string };
  } catch {
    throw new ServerError(401, "Token không hợp lệ hoặc đã hết hạn");
  }

  const key = `lock:user:${payload.id}`;
  const lockValue = `${this.roomId}:${client.sessionId}`;
  const lockTimeout = parseInt(process.env.LOCKTIMEOUT || "600", 10);
  const acquired = await redis.set(key, lockValue, "EX", lockTimeout, "NX");
  if (!acquired) {
    throw new ServerError(409, "Account is already in another room");
  }
  this.playerIdGuard.track(payload.id, lockValue);

  const authData = {
    id: payload.id,
    fullname: payload.fullname,
    lockKey: key,
    lockValue,
  };


  return authData;
}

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
      2
    );
    const countdown =new Countdown(this.gameStatemachine,GameStateCode.COUNT_DOWN,this.blackBoard,5);
    const playing =new Playing(this.gameStatemachine,GameStateCode.PLAYING,this.blackBoard,false

    );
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
  onDrop(client: Client, code?: number) {
  const consented = code === CloseCode.CONSENTED; 

  if (!consented) {
    this.allowReconnection(client, 120);
  }

  
}
  onJoin(client: Client, options: any,auth?: TicketPayload) {
    const { id, fullname } = auth;
    
    client.userData = { ready: false,id:id,fullname:fullname };
    console.log(`Client ${client.sessionId} joined with id: ${id}, fullname: ${fullname}`);
    client.send("welcome", { message: "Chào mừng bạn vào game!" });
  }

onReconnect(client: Client) {
  const player = this.blackBoard.playersdata.find(p => p.client.sessionId === client.sessionId);
  if (!player) return;

  const newInputStream = this.inputs.get(client.sessionId);
  if (!newInputStream) return;

  player.rebindConnection(client, newInputStream);
}

  async onLeave(client: Client, code: CloseCode) {
    
    await this.playerIdGuard.release(client.userData.id);
    console.log("unlock " + client.userData.id);
  }

  async onDispose() {
    console.log("room", this.roomId, "disposing...");
    await this.playerIdGuard.dispose();
  }

 
 
  private setTickrate()
  {
    this.setFixedTimestep((context) => {
      this.update(context.dt);
    }, 1000 / SERVER_TICK_INTERVAL_MS);

  }

  
  

}


