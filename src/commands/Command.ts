import { Client } from "colyseus";
import { BlackBoard } from "../roomdata/BlackBoard.js";



export abstract class Command<TPayload=any>{
   readonly id: string;
   
   constructor(id:string)
   {
    this.id=id;
   }
   public abstract execute(
      client:Client,
      blackBoard:BlackBoard,
      payload:TPayload
      ):void;
   
  
}