import { Room, Client, CloseCode, InputAPI } from "colyseus";
import { MyRoomState } from "./schema/MyRoomState.js";
import { Player } from "../objects/Player.js";
import { ArraySchema, MapSchema } from "@colyseus/schema";
import { ItemState } from "./schema/ItemState.js";
import { PlayerState } from "./schema/PlayerState.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";

import { BlackBoard } from "../roomdata/BlackBoard.js";
import { SERVER_TICK_INTERVAL_MS } from "../roomdata/GameTiming.js";
import { MyRoomMessages } from "./MyRoomMessages.js";
import { PlayerInput, PlayerInputType, VALID_ACTION_MASK } from "./schema/PlayerInput.js";
import { ItemDropper, ItemRequirement } from "../objects/ItemsDropper.js";
import { ItemCode } from "../items/ItemLogicRegistery.js";

export class MyRoom extends Room<{ state: MyRoomState ,input: PlayerInputType}> {
  testitemid:number;
  maxClients = 4;
  state = new MyRoomState({
   droppedItems: new MapSchema<ItemState>(),
   players: new ArraySchema<PlayerState>()
  });
  
  
  private blackBoard: BlackBoard;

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
      this.state.players,
      this.state.droppedItems,
      this.inputs,
      (type,payload)=>this.broadcast(type,payload)
    );
   
    this.patchRate = SERVER_TICK_INTERVAL_MS;
    this.setTickrate();
     const itemRequirements:ItemRequirement[]=[
       {type:ItemCode.armor,quantity:10
     },{type:ItemCode.sword,quantity:10},
   {type:ItemCode.medkit,quantity:10},
];
  
   ItemDropper.dropItems(this.blackBoard.map,itemRequirements,this.state.droppedItems);
 
    
    
  }

  update(delta:number){
        this.updatePlayers(delta);
        this.blackBoard.activeObjsManager.update(this.blackBoard,delta);
      
  }

  onJoin(client: Client, options: any) {
    console.log(`Client kết nối: ${client.sessionId}`);
    const playerdata=new Player(client,this.blackBoard.playersdata.length,0,this.inputs.get(client.sessionId));
    
    playerdata.instantiate(this.blackBoard.playersdata,this.blackBoard.players,client);
    playerdata.playerstate.x=Math.floor(Math.random()*this.blackBoard.map.width*this.blackBoard.map.cellsize);
    playerdata.playerstate.y=Math.floor(Math.random()*this.blackBoard.map.height*this.blackBoard.map.cellsize);
    playerdata.gridPos = {
      x: Math.floor(playerdata.playerstate.x / this.blackBoard.map.cellsize),
      y: Math.floor(playerdata.playerstate.y / this.blackBoard.map.cellsize),
    };
    this.blackBoard.map.getCellbyPos(playerdata.playerstate.x,playerdata.playerstate.y).player_id.push(playerdata.Id);
    console.log(this.blackBoard.map.height);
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

 
  private updatePlayers(delta:number)
  {
    this.blackBoard.playersdata.forEach(p=>{
      p.update(this.blackBoard,delta);
    })
  }
  private setTickrate()
  {
    this.setFixedTimestep((context) => {
      this.update(context.dt);
    }, 1000 / SERVER_TICK_INTERVAL_MS);

  }

  
  

}


