import { ArraySchema, schema, t, type SchemaType } from "@colyseus/schema";
import { ItemState } from "./ItemState.js";
import { UniqueIdGenerator } from "../../helpers/UniqueIdGenerator.js";
import { ItemCode } from "../../items/ItemLogicRegistery.js";
import { boolean } from "zod";
export enum StateCode{
 idle=0,
 walk=1,
 run=2,
 useItem=3,
 dash=4,
 death=5
}
export const StaminaSettings = {
  max: 100,
  idleRecoveryPerSecond: 40,
  walkRecoveryPerSecond: 40,
  rollCost: 40,
  runDrainPerSecond: 15,
} as const;

export const PlayerState = schema({

  sessionId:t.string(),
  name:t.string().default(UniqueIdGenerator.generate("player")),
 
  dir:t.boolean().default(false),
  state:t.int8().default(StateCode.idle),
  itemcode:t.int8().default(ItemCode.none),
  stateTimer:t.number().default(0),
  x:t.number().default(0),
  y:t.number().default(0),
  hp:t.number().default(100),
  selectedSlot:t.number().default(0),
  stamina:t.number().default(StaminaSettings.max),
  modifiers:t.array('number'),

});
export type PlayerState = SchemaType<typeof PlayerState>;
//CHỈ SỐ MẶC ĐỊNH
export class DefaultPlayerStats{
  public static stats=new Array<number>(0,50,3,100);
    
}

export enum StatsEnum{
    armor=0,
    speed=1,
    vision=2,
    maxHp=3
  }
export const speedModifier={
   run:1.7,
   dash:2.5
}
export const timming={
  dash:0.6
}
