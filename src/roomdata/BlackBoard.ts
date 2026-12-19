import { InputAPI } from "colyseus";
import { Player } from "../objects/Player.js";
import { GameMap } from "./GameMap.js";
import { ArraySchema, MapSchema } from "@colyseus/schema";
import { PlayerState } from "../rooms/schema/PlayerState.js";
import { ItemState } from "../rooms/schema/ItemState.js";
import { ActiveObjsManager } from "../objects/InteractiveObjects/ActiveObjsManager.js";

export class BlackBoard {
  constructor(
    public players: ArraySchema<PlayerState>,
    public droppedItems: MapSchema<ItemState>,
    public inputs: InputAPI,
    public broadcast: (type: string, payload: object) => void,
    public activeObjsManager: ActiveObjsManager = new ActiveObjsManager(),
    public map: GameMap = new GameMap(50, 50),
    public playersdata: Array<Player> = new Array<Player>(),
    public onRestartMatch?: () => void
  ) {}

  public getPlayerBySessionId(sessionId: string): Player | undefined {
    return this.playersdata.find((p) => p.client.sessionId === sessionId);
  }
}
