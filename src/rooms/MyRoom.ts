import { Room, Client, CloseCode, validate } from "colyseus";
import { MyRoomState } from "./schema/MyRoomState.js";
import { Player } from "../objects/Player.js";
import { ArraySchema, MapSchema } from "@colyseus/schema";
import { ItemState } from "./schema/ItemState.js";
import { PlayerState } from "./schema/PlayerState.js";
import { Movepayload } from "../commands/MoveCommand.js";
import { PickupPayload } from "../commands/PickupCommand.js";
import { GlobalMessages } from "./schema/Messageschema.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { ItemDropper, ItemRequirement } from "../objects/ItemsDropper.js";
import { ActiveObjectsManager } from "../objects/InteractiveObjects/ActiveObjectsManager.js";
type MessageHandler = (client: Client, data: any) => void;
export class MyRoom extends Room<{ state: MyRoomState }> {
  testitemid:number;
  maxClients = 4;
  state = new MyRoomState({
   droppedItems: new MapSchema<ItemState>(),
   players: new ArraySchema<PlayerState>()
  });
  
  
  private blackBoard: BlackBoard;
  private objsManager: ActiveObjectsManager;







  

  messages = {
    //thêm lệnh tại đây
    
   "move": validate(GlobalMessages.vector2, (client,goal) => {
            this.blackBoard.playersdata[client.userData.slotId].pushCommand(
              {command_id: 'move',payload:new Movepayload(goal.x,goal.y)}
            );
            client.send("move_command_queued");
        }),

    "useItem": validate(GlobalMessages.useItem, (client,useItem) => {
            this.blackBoard.playersdata[client.userData.slotId].pushCommand(
              {command_id:"useItem",payload:useItem}
            );
            client.send("useItem_command_queued");
        }),
    "drop": validate(GlobalMessages.index, (client,index) => {
      console.log("drop index: "+index.index);
            this.blackBoard.playersdata[client.userData.slotId].pushCommand(
              {command_id:"drop",payload:index.index}
            );
            client.send("drop_command_queued");
        }),
    "pickup": validate(GlobalMessages.pickup, (client,pickup) => {
            this.blackBoard.playersdata[client.userData.slotId].pushCommand(
              {command_id:"pickup",payload:new PickupPayload(pickup.index,pickup.id)}
            );
            client.send("pickup_command_queued");
        })
    

    
  };

  onCreate(options: any) {
    this.blackBoard=new BlackBoard(this.state.players,this.state.droppedItems);
    this.objsManager=new ActiveObjectsManager();
    this.blackBoard.activeObjectsManager=this.objsManager;
    this.patchRate = 200;
    this.clock.setInterval(() => {
      this.update();
    }, 200);
    const itemRequirements:ItemRequirement[]=[
      {type:"Kelvet",quantity:10
    },{type:"AK67",quantity:10},
  {type:"Medkit",quantity:10},
{type:"Grenade",quantity:10}];
  
  ItemDropper.dropItems(this.blackBoard.map,itemRequirements,this.state.droppedItems);
 
    
    
  }

  update(){
        this.updatePlayers();
        this.objsManager.update(this.blackBoard);
      
  }

  onJoin(client: Client, options: any) {
    console.log(`Client kết nối: ${client.sessionId}`);
    const playerdata=new Player(client,this.blackBoard.playersdata.length,0);
    
    playerdata.instantiate(this.blackBoard.playersdata,this.blackBoard.players,client);
    playerdata.playerstate.x=Math.floor(Math.random()*this.blackBoard.map.width);
    playerdata.playerstate.y=Math.floor(Math.random()*this.blackBoard.map.height);
    this.blackBoard.map.getCell(playerdata.playerstate.x,playerdata.playerstate.y).player_id=playerdata.Id;
    console.log(this.blackBoard.map.height);
    this.blackBoard.playersdata.push(playerdata);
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

 
  private updatePlayers()
  {
    this.blackBoard.playersdata.forEach(p=>{
      p.update(this.blackBoard);
    })
  }

  public findClientByID(sessionID: string):Client
  {
    return this.clients.find(client=>{client.sessionId==sessionID});
  }
  

}


