import { Client } from "colyseus";
import { Command } from "./Command.js";
import { MoveCommand } from "./MoveCommand.js";
import { UseItemCommand } from "./UseItemCommand.js";
import { PickupCommand } from "./PickupCommand.js";
import { DropCommand } from "./DropCommand.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";

export class CommandRegistery
{
    public static commands = new Map<string, Command<any>>([
        //Khai báo command tại đây
  ["move", new MoveCommand("move")],
  ["useItem", new UseItemCommand("useItem")],
  ["pickup",new PickupCommand("pickup")],
  ["drop",new DropCommand("drop")],

    ]);
  constructor()
  {
    
  }
    public static exacuteCommand<TPayload=any>(command_id:string,client:Client,
          blackBoard:BlackBoard,
          payload:TPayload)
    {
        const command= this.commands.get(command_id);
        if(!command)
        {
            throw new Error(`Command "${command_id}" is not registered.`);
        }
        command.execute(client,blackBoard,payload);
    }
}