import { Client } from "colyseus";
import { BlackBoard } from "../../roomdata/BlackBoard.js";

export abstract class BaseObject<TData>{
 constructor(
 public owner:Client,
 public data:TData,
 public timer: number=0,
 public x:number=0,
 public y:number=0
 
 ){}
 public abstract update(blackBoard:BlackBoard):void;
 public abstract onDestroyed(blackBoard:BlackBoard):void;
 public abstract onStarted(blackBoard:BlackBoard):void;
 public setData(data:TData)
 {
    this.data=data;
 }

}