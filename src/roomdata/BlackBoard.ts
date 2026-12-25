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
import { randomUUID } from 'node:crypto';
import { UniqueIdGenerator } from "../helpers/UniqueIdGenerator.js";
import { MatchRecorder } from "../MatchDataRecord/MatchRecord.js";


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
    public matchRecords:MatchRecorder=new MatchRecorder(randomUUID())
    
    )
    {
        this.safeZone=new SafeZoneLogic(room.state.safeZone,1,this,this.map);

    }
   
}
