import { Client, InputAPI } from "colyseus";
import { Player } from "../objects/Player.js";
import { GameMap } from "./GameMap.js";
import { ArraySchema, MapSchema } from "@colyseus/schema";
import { PlayerState } from "../rooms/schema/PlayerState.js";
import { ItemState } from "../rooms/schema/ItemState.js";
import { ActiveObjsManager } from "../objects/InteractiveObjects/ActiveObjsManager.js";
import { collisionCache } from "../mapCollisionData/CollisionGrid.js";
import { MyRoom } from "../rooms/MyRoom.js";
import { SafeZone } from "../rooms/schema/SafeZone.js";
import { SafeZoneLogic } from "../objects/Safezone/Safezonelogic.js";
import { MatchRecord } from "../MatchDataRecord/MatchRecord.js";
import { UniqueIdGenerator } from "../helpers/UniqueIdGenerator.js";


export class BlackBoard
{
    public safeZone:SafeZoneLogic
   
    constructor(
    
    public room:MyRoom,
    public players:ArraySchema<PlayerState>,
    public droppedItems:MapSchema<ItemState>,
    public inputs:InputAPI,
    public broadcast:(type:string,payload:object)=>void,
    public activeObjsManager:ActiveObjsManager=new ActiveObjsManager(),
    public map:GameMap=new GameMap(collisionCache.get('collision')),
    public playersdata:Array<Player>=new Array<Player>(),
    public winner:Player=null,
    public matchRecords:MatchRecord=new MatchRecord(UniqueIdGenerator.generate('m'))
    
    )
    {
        this.safeZone=new SafeZoneLogic(room.state.safeZone,1,this,this.map);

    }
   
}