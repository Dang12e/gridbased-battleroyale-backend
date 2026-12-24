import { Client } from "colyseus";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { Player } from "../Player.js";
import { BaseItemLogic } from "../../items/BaseItemLogic.js";

export abstract class BaseObject<TData>{
 constructor(
 
 
 public typeKey:string,
 public timer: number=0,
 public x:number=0,
 public y:number=0,
 public isActive:boolean=false,
 public data?:TData,
 public owner?:Player,
 public from?:BaseItemLogic,
 
 ){}
 public abstract update(blackBoard:BlackBoard,delta:number):void;
 public abstract onDestroyed(blackBoard:BlackBoard):void;
 public abstract onStarted(blackBoard:BlackBoard):void;
 public setData(data:TData)
 {
    this.data=data;
 }
 public setOwner(owner:Player)
 {
   this.owner=owner;
 }

}