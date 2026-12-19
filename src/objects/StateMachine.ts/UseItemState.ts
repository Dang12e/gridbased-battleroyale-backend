import { ActionFlag, hasAction } from "../../rooms/schema/PlayerInput.js";
import { ItemLogicRegistery } from "../../items/ItemLogicRegistery.js";
import { nullItemState } from "../../rooms/schema/ItemState.js";
import { DashState } from "./DashState.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { StaminaSettings } from "../../rooms/schema/PlayerState.js";

export class UsteItemState extends State {
  public static readonly instance = new UsteItemState(1);

  public handleTransition(context: Context, stateMachine: StateMachine): void {
    if (
      context.input &&
      hasAction(context.input.actions, ActionFlag.ROLL) &&
      context.playerdata.hasStamina(StaminaSettings.rollCost)
    ) {
      stateMachine.changeState(DashState.instance);
    }
  }

  public Update(context: Context, stateMachine: StateMachine, delta: number): void {
    const timeline = context.timeline;
    if (!timeline) {
      stateMachine.exitState();
      return;
    }

    context.timer += delta;
    if (!context.hasActivatedItem && context.timer >= timeline.active) {
      context.hasActivatedItem = true;
      const itemLogic = ItemLogicRegistery.getItemLogic(context.selectedItem.itemTypeId);
      if (!context.playerdata.consumeStamina(itemLogic.staminaCost)) {
        context.playerdata.client.send("error", { message: "not enough stamina" });
        stateMachine.exitState();
        return;
      }
      itemLogic.use(context, context.selectedItem);
    }
    if (context.timer >= timeline.end) {
      stateMachine.exitState();
    }
  }

  public Enter(context: Context, stateMachine: StateMachine): void {
    const input = context.input;
    const playerdata = context.playerdata;
    context.selectedSlot = input.selectedSlot;
    context.selectedTarget = { x: input.targetX, y: input.targetY };

    const item = playerdata.attributes.inventory[context.selectedSlot];
    if (!item || !item.itemId || item === nullItemState) {
      playerdata.client.send("error", { message: "invalid item" });
      stateMachine.exitState();
      return;
    }
    const itemLogic = ItemLogicRegistery.getItemLogic(item.itemTypeId);
    if (!playerdata.hasStamina(itemLogic.staminaCost)) {
      playerdata.client.send("error", { message: "not enough stamina" });
      stateMachine.exitState();
      return;
    }

    context.selectedItem = item;
    context.timeline = itemLogic.timeLine;
    context.timer = 0;
    context.hasActivatedItem = false;

    playerdata.playerstate.actionState = "useItem";
    playerdata.client.send("state_entered:useItem");
  }

  public Exit(_context: Context, _stateMachine: StateMachine): void {}
}
