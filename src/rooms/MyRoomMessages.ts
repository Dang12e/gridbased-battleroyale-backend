import { Client, validate } from "colyseus";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { GlobalMessages } from "./schema/Messageschema.js";

export class MyRoomMessages {
  constructor(private readonly getBlackBoard: () => BlackBoard) {}

  readonly messages = {
    drop: validate(GlobalMessages.index, (client, index) => {
      console.log("drop index: " + index.index);
      this.getBlackBoard().playersdata[client.userData.slotId].pushCommand({
        command_id: "drop",
        payload: index.index,
      });
      client.send("drop_command_queued");
    }),
    pickup: validate(GlobalMessages.pickup, (client, pickup) => {
      this.getBlackBoard().playersdata[client.userData.slotId].pushCommand({
        command_id: "pickup",
        payload: { index: pickup.index, itemId: pickup.id },
      });
      client.send("pickup_command_queued");
    }),
    ready:(client:Client)=>
    {
      if(client.userData&&!client.userData.ready)
      {
        client.userData.ready=true;
      }

    }
  };
}
