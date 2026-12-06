import { Client } from "colyseus";
import { Player } from "../objects/Player.js";
import { GameMap } from "./GameMap.js";
import { ArraySchema, MapSchema } from "@colyseus/schema";
import { PlayerState } from "../rooms/schema/PlayerState.js";
import { ItemState } from "../rooms/schema/ItemState.js";
import type { ActiveObjectsManager } from "../objects/InteractiveObjects/ActiveObjectsManager.js";

export class BlackBoard
{
   
    constructor(
    public players:ArraySchema<PlayerState>,
    public droppedItems:MapSchema<ItemState>,
    public map:GameMap=new GameMap(90,90),
    public playersdata:Array<Player>=new Array<Player>(),
    )
    {
        

    }

    public activeObjectsManager?: ActiveObjectsManager;
}