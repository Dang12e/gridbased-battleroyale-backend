import { Room, Client, CloseCode, validate } from "colyseus";
import { MyRoomState } from "./schema/MyRoomState.js";
import { InputBuffer, Player } from "../objects/Player.js";
import { ArraySchema, MapSchema } from "@colyseus/schema";
import { ItemState } from "./schema/ItemState.js";
import { PlayerState } from "./schema/PlayerState.js";

import { PickupPayload } from "../commands/PickupCommand.js";
import { GlobalMessages } from "./schema/Messageschema.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { ItemDropper, ItemRequirement } from "../objects/ItemsDropper.js";
import { SERVER_TICK_INTERVAL_MS } from "../roomdata/GameTiming.js";

export class MyRoom extends Room<{ state: MyRoomState }> {
  testitemid:number;
  maxClients = 4;
  state = new MyRoomState({
   droppedItems: new MapSchema<ItemState>(),
   players: new ArraySchema<PlayerState>()
  });
  
  
  private blackBoard: BlackBoard;








  

  messages = {
    //thêm lệnh tại đây
    

    "drop": validate(GlobalMessages.index, (client,index) => {
      console.log("drop index: "+index.index);
            this.blackBoard.playersdata[client.userData.slotId].pushCommand(
              {command_id:"drop",payload:index.index}
            );
            client.send("drop_command_queued");
        }),
    "pickup": validate(GlobalMessages.pickup, (client,pickup) => {
            this.blackBoard.playersdata[client.userData.slotId].pushCommand(
              {command_id:"pickup",payload:{index:pickup.index,itemId:pickup.id}}
            );
            client.send("pickup_command_queued");
        }),
    "input": validate(GlobalMessages.input,(client,input)=>{
          const tinput:InputBuffer={move_x:input.move_x,
            move_y:input.move_y,
            action:input.action,
            selectedSlot:input.selectedSlotId,
            target:{x:input.target_x,y:input.target_y}
          }
          this.blackBoard.playersdata[client.userData.slotId].pushInput(tinput);
      })
    

    
  };

  onCreate(options: any) {
    this.blackBoard=new BlackBoard(
      this.state.players,
      this.state.droppedItems,
      (type,payload)=>this.broadcast(type,payload)
    );
   
    this.patchRate = SERVER_TICK_INTERVAL_MS;
    this.setTickrate();
//     const itemRequirements:ItemRequirement[]=[
//       {type:"Kelvet",quantity:10
//     },{type:"AK67",quantity:10},
//   {type:"Medkit",quantity:10},
// {type:"Grenade",quantity:10}];
  
//   ItemDropper.dropItems(this.blackBoard.map,itemRequirements,this.state.droppedItems);
 
    
    
  }

  update(delta:number){
        this.updatePlayers(delta);
        this.blackBoard.activeObjsManager.update(this.blackBoard,delta);
      
  }

  onJoin(client: Client, options: any) {
    console.log(`Client kết nối: ${client.sessionId}`);
    const playerdata=new Player(client,this.blackBoard.playersdata.length,0);
    
    playerdata.instantiate(this.blackBoard.playersdata,this.blackBoard.players,client);
    playerdata.playerstate.x=Math.floor(Math.random()*this.blackBoard.map.width);
    playerdata.playerstate.y=Math.floor(Math.random()*this.blackBoard.map.height);
    this.blackBoard.map.getCell(playerdata.playerstate.x,playerdata.playerstate.y).player_id.push(playerdata.Id);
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

 
  private updatePlayers(delta:number)
  {
    this.blackBoard.playersdata.forEach(p=>{
      p.update(this.blackBoard,delta);
    })
  }
  private setTickrate()
  {
    this.setTimestep((deltaTime) => {
      const delta=deltaTime/1000;
  this.update(delta);
}, SERVER_TICK_INTERVAL_MS);

  }

  
  

}


