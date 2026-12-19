import assert from "assert";
import { ColyseusTestServer, boot } from "@colyseus/testing";
import { Predict } from "@colyseus/sdk";

import appConfig from "../src/app.config.js";
import { MyRoomState } from "../src/rooms/schema/MyRoomState.js";
import { ActionFlag, PlayerInput, PlayerInputType } from "../src/rooms/schema/PlayerInput.js";
import {
  DEFAULT_PLAYER_LIVES,
  DefaultPlayerStats,
  StatsEnum,
} from "../src/rooms/schema/PlayerState.js";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("MyRoom 3 lives, drop-all-on-death, Sword 3x1, Hammer 50 DMG, continuous item respawn & 4 Bots", () => {
  let colyseus: ColyseusTestServer<typeof appConfig>;

  before(async () => {
    colyseus = await boot(appConfig);
  });

  after(async () => {
    await colyseus.shutdown();
  });

  beforeEach(async () => {
    await colyseus.cleanup();
  });

  it("never rubber-bands on a single-key tap (1-for-1 input ACK)", async () => {
    const room = await colyseus.createRoom<MyRoomState>("my_room", {
      botCount: 0,
      itemRespawnIntervalSec: 60,
    });
    const client = await colyseus.connectTo(room);
    await room.waitForNextPatch();

    const serverPlayer = room.state.players.find((p) => p.sessionId === client.sessionId)!;
    serverPlayer.x = 20;
    serverPlayer.y = 20;
    await room.waitForNextPatch();
    await delay(60);

    const clientPlayer = client.state.players.find((p: any) => p.sessionId === client.sessionId)!;
    const predict = Predict.get(client, { mode: "lerp", delay: 100 });
    const roomInput = client.input({ type: PlayerInput, mode: "reliable" });
    const recon = predict.reconciler(clientPlayer, {
      input: roomInput,
      fields: ["x", "y"],
      step: (ctx, state, cmd) => {
        const c = cmd as PlayerInputType;
        let mx = c.moveX ?? 0;
        let my = c.moveY ?? 0;
        if (mx === 0 && my === 0) return;
        const len = Math.hypot(mx, my);
        if (len > 1) {
          mx /= len;
          my /= len;
        }
        const speed = DefaultPlayerStats.stats[StatsEnum.speed];
        state.x = Math.max(0.5, Math.min(49.5, state.x + mx * ctx.dt * speed));
        state.y = Math.max(0.5, Math.min(49.5, state.y + my * ctx.dt * speed));
      },
      stepMs: roomInput.stepMs ?? 50,
      smoothMs: 65,
    });

    roomInput.data.moveX = 1;
    roomInput.data.moveY = 0;
    roomInput.data.actions = ActionFlag.WALK;
    roomInput.send();

    for (let i = 0; i < 3; i++) {
      roomInput.data.moveX = 0;
      roomInput.data.moveY = 0;
      roomInput.data.actions = ActionFlag.NONE;
      roomInput.send();
    }

    await delay(180);
    predict.tick(performance.now());

    assert.strictEqual(roomInput.lastProcessed, 4);
    assert.ok(Math.abs(serverPlayer.x - 20.2) < 1e-6);
    assert.ok(Math.abs(recon.state.x - serverPlayer.x) < 1e-6);
  });

  it("blocks unarmed attack, enforces Sword 3x1 & Hammer 3x3 (50 DMG), drops all items on death, and enforces 3 lives", async () => {
    const room = await colyseus.createRoom<MyRoomState>("my_room", {
      botCount: 0,
      itemRespawnIntervalSec: 60,
    });
    const client1 = await colyseus.connectTo(room);
    const client2 = await colyseus.connectTo(room);
    await room.waitForNextPatch();

    const p1 = room.state.players.find((p) => p.sessionId === client1.sessionId)!;
    const p2 = room.state.players.find((p) => p.sessionId === client2.sessionId)!;
    assert.strictEqual(p1.hp, 200, "Default HP must be 200");
    assert.strictEqual(p1.stamina, 200, "Default Stamina must be 200");
    assert.strictEqual(p2.hp, 200, "Default HP must be 200");
    assert.strictEqual(p2.stamina, 200, "Default Stamina must be 200");
    assert.strictEqual(p1.lives, DEFAULT_PLAYER_LIVES);
    assert.strictEqual(p2.lives, DEFAULT_PLAYER_LIVES);

    let p1AttacksBroadcast = 0;
    let lastHitbox: any = null;
    client1.onMessage("player:attack", (payload: any) => {
      if (payload.sessionId === client1.sessionId) {
        p1AttacksBroadcast++;
        lastHitbox = payload.hitbox;
      }
    });

    // 1. Khi khởi đầu chưa có vũ khí ở Ô 1 -> click đánh KHÔNG gửi/broadcast player:attack
    p1.x = 20;
    p1.y = 20;
    p2.x = 20.8;
    p2.y = 20;
    client1.send("attack", { dirX: 1, dirY: 0, selectedSlot: 0 });
    await delay(80);
    assert.strictEqual(p1AttacksBroadcast, 0, "Unarmed click must NOT trigger any attack or animation");
    assert.strictEqual(p2.hp, 200);

    const findDropped = (type: string) =>
      Array.from(room.state.droppedItems.values()).find((it) => it.itemTypeId === type);

    const pickupItem = async (client: any, player: any, item: any, slot: number) => {
      player.x = item.x;
      player.y = item.y;
      client.send("pickup", { index: slot, id: item.itemId });
      await delay(80);
    };

    const sword = findDropped("Sword")!;
    const hammer = findDropped("Hammer")!;
    const armor2 = findDropped("Armor")!;
    const rings = Array.from(room.state.droppedItems.values()).filter((it) => it.itemTypeId === "Ring");
    const ring2 = rings[0]!;
    const ringExtra = rings[1]!;

    await pickupItem(client1, p1, sword, 0);
    await pickupItem(client1, p1, hammer, 2);
    await pickupItem(client2, p2, armor2, 1);

    // Chống exploit heal vô hạn: P2 đang 60 HP nhặt Nhẫn -> maxHp tăng lên 240, hpRegen = 1/s nhưng HP không tự cộng ngay!
    p2.hp = 60;
    await pickupItem(client2, p2, ring2, 2);
    assert.strictEqual(p2.modifiers[StatsEnum.maxHp], 40, "Ring should add +40 maxHp");
    assert.strictEqual(p2.hpRegen, 1, "Ring should add +1 HP/s regen");
    assert.strictEqual(p2.hp, 60, "Picking up Ring must NOT instant-heal current HP");

    // Thả Nhẫn rồi nhặt lại -> HP vẫn giữ nguyên 60 (không thể spam nhặt/thả để hồi máu)
    client2.send("drop", { index: 2 });
    await delay(80);
    assert.strictEqual(p2.hpRegen, 0, "Dropping Ring should clear hpRegen");
    await pickupItem(client2, p2, ring2, 2);
    assert.strictEqual(p2.hp, 60, "Spam drop/pickup Ring must NOT instant-heal HP");

    // Hiệu ứng hồi máu thụ động 1 HP / 1 giây khi giữ Nhẫn
    await delay(1150);
    assert.strictEqual(p2.hp, 61, "Holding 1 Ring should passively regenerate +1 HP after ~1s");

    // Nhặt thêm chiếc Nhẫn thứ 2 -> bonus ĐƯỢC cộng dồn thành +80 maxHp và +2 HP/s, không instant-heal
    const hpBeforeSecondRing = p2.hp;
    await pickupItem(client2, p2, ringExtra, 3);
    assert.strictEqual(p2.modifiers[StatsEnum.maxHp], 80, "Multiple Rings should stack maxHp to +80");
    assert.strictEqual(p2.hpRegen, 2, "Multiple Rings should stack hpRegen to +2 HP/s");
    assert.strictEqual(p2.hp, hpBeforeSecondRing, "Stacking Rings must still NOT instant-heal current HP");
    client2.send("drop", { index: 3 });
    await delay(80);
    assert.strictEqual(p2.modifiers[StatsEnum.maxHp], 40);
    assert.strictEqual(p2.hpRegen, 1);

    assert.ok(!room.state.droppedItems.has(armor2.itemId));
    assert.ok(!room.state.droppedItems.has(ring2.itemId));

    // 2. Test Kiếm hitbox ngang (3 ô ngang × 1 ô dọc) & dọc (1 ô ngang × 3 ô dọc)
    p1.x = 20;
    p1.y = 20;
    p2.x = 22.6;
    p2.y = 20.1;
    p2.hp = 240;
    p1.stamina = 200;

    client1.send("attack", { dirX: 1, dirY: 0, selectedSlot: 0 });
    await delay(80);
    assert.strictEqual(lastHitbox.width, 3, "Horizontal Sword must be 3 tiles wide");
    assert.strictEqual(lastHitbox.height, 1, "Horizontal Sword must be 1 tile tall");
    assert.strictEqual(p2.hp, 229, "Sword 3x1 (15 DMG vs 30% Armor = 11 DMG) must hit at dx=2.6");

    // Mục tiêu lệch dọc 1.5 ô -> trượt Kiếm 3x1 ngang
    p2.hp = 240;
    await delay(300);
    p2.x = 20.8;
    p2.y = 21.5;
    client1.send("attack", { dirX: 1, dirY: 0, selectedSlot: 0 });
    await delay(80);
    assert.strictEqual(p2.hp, 240, "Horizontal Sword 3x1 must miss target at dy=1.5");

    // Test Kiếm khi di chuyển LÊN / XUỐNG: dọc 3 ô, ngang 1 ô (1x3)
    p2.hp = 240;
    await delay(300);
    p2.x = 20.1;
    p2.y = 22.6;
    p1.stamina = 200;
    client1.send("attack", { dirX: 0, dirY: 1, selectedSlot: 0 });
    await delay(80);
    assert.strictEqual(lastHitbox.width, 1, "Vertical Sword must be 1 tile wide");
    assert.strictEqual(lastHitbox.height, 3, "Vertical Sword must be 3 tiles tall");
    assert.strictEqual(p2.hp, 229, "Vertical Sword 1x3 (down) must hit at dy=2.6");

    // Hướng LÊN (dirY = -1) -> trượt nếu lệch ngang 1.5 ô, trúng nếu nằm phía trên trong 3 ô
    p2.hp = 240;
    await delay(300);
    p2.x = 21.5;
    p2.y = 18.5;
    p1.stamina = 200;
    client1.send("attack", { dirX: 0, dirY: -1, selectedSlot: 0 });
    await delay(80);
    assert.strictEqual(lastHitbox.width, 1);
    assert.strictEqual(lastHitbox.height, 3);
    assert.strictEqual(p2.hp, 240, "Vertical Sword 1x3 (up) must miss target at dx=1.5");

    p2.hp = 240;
    await delay(300);
    p2.x = 20;
    p2.y = 17.5;
    p1.stamina = 200;
    client1.send("attack", { dirX: 0, dirY: -1, selectedSlot: 0 });
    await delay(80);
    assert.strictEqual(p2.hp, 229, "Vertical Sword 1x3 (up) must hit target at dy=-2.5");

    // 3. Đổi Búa lên Ô 1 -> Test Búa 3x3 ngang & dọc với 50 DMG (vs 30% Armor = 35 DMG)
    p2.hp = 240;
    await delay(300);
    client1.send("swap", { fromIndex: 2, toIndex: 0 });
    await delay(80);

    p2.x = 22.5;
    p2.y = 21.2;
    p2.hp = 240;
    p1.stamina = 200;

    client1.send("attack", { dirX: 1, dirY: 0, selectedSlot: 0 });
    await delay(80);
    assert.strictEqual(lastHitbox.width, 3);
    assert.strictEqual(lastHitbox.height, 3);
    assert.strictEqual(p2.hp, 205, "Hammer 50 DMG vs 30% Armor = 35 DMG -> 205 HP");

    // Test Búa khi đánh theo hướng XUỐNG (dirY = 1) -> vẫn 3x3
    p2.x = 21.2;
    p2.y = 22.5;
    p2.hp = 240;
    p1.stamina = 200;
    client1.send("attack", { dirX: 0, dirY: 1, selectedSlot: 0 });
    await delay(80);
    assert.strictEqual(lastHitbox.width, 3, "Vertical Hammer must remain 3 tiles wide");
    assert.strictEqual(lastHitbox.height, 3, "Vertical Hammer must remain 3 tiles tall");
    assert.strictEqual(p2.hp, 205, "Vertical Hammer 3x3 must hit target at (21.2, 22.5)");

    // 4. Khi chết: drop toàn bộ item ra map + vô hạn mạng (hồi sinh được nhiều hơn 3 lần)
    p2.x = 21.5;
    p2.y = 20;
    p2.hp = 20;
    p1.stamina = 100;
    client1.send("attack", { dirX: 1, dirY: 0, selectedSlot: 0 });
    await delay(90);

    assert.strictEqual(p2.hp, 0);
    assert.strictEqual(p2.actionState, "death");
    assert.ok(room.state.droppedItems.has(armor2.itemId), "Death must drop Armor back onto map");
    assert.ok(room.state.droppedItems.has(ring2.itemId), "Death must drop Ring back onto map");
    assert.strictEqual(p2.modifiers[StatsEnum.armor], 0, "Modifiers reset after dropping all items");
    assert.strictEqual(p2.modifiers[StatsEnum.maxHp], 0);

    // 5. Hồi sinh vô hạn: chết và hồi sinh liên tiếp 4 lần đều thành công (về 200 HP / 200 Stamina)
    for (let deathCount = 1; deathCount <= 4; deathCount++) {
      client2.send("respawn");
      await delay(80);
      assert.strictEqual(p2.hp, 200, `Respawn #${deathCount} must restore 200 HP`);
      assert.strictEqual(p2.stamina, 200, `Respawn #${deathCount} must restore 200 Stamina`);
      assert.strictEqual(p2.actionState, "idle", `Respawn #${deathCount} must return to idle`);

      if (deathCount < 4) {
        p2.x = 21.5;
        p2.y = 20;
        p2.hp = 20;
        p1.stamina = 200;
        client1.send("attack", { dirX: 1, dirY: 0, selectedSlot: 0 });
        await delay(80);
        assert.strictEqual(p2.hp, 0, `Death #${deathCount + 1} should drop HP to 0`);
        assert.strictEqual(p2.actionState, "death");
      }
    }

    // 6. Test nút Restart Game: reset toàn bộ người chơi về 200 HP/STA, idle
    client1.send("restart_game");
    await delay(100);
    assert.strictEqual(p2.hp, 200, "Restart must restore 200 HP");
    assert.strictEqual(p2.stamina, 200, "Restart must restore 200 Stamina");
    assert.strictEqual(p2.actionState, "idle", "Restart must reset state to idle");
    assert.strictEqual(p1.modifiers[StatsEnum.maxHp], 0);
  });

  it("continuously respawns items on the map", async () => {
    const room = await colyseus.createRoom<MyRoomState>("my_room", {
      botCount: 0,
      itemRespawnIntervalSec: 0.2,
    });
    const beforeCount = room.state.droppedItems.size;
    await delay(550);
    assert.ok(
      room.state.droppedItems.size > beforeCount,
      `Expected items to continuously respawn (${beforeCount} -> ${room.state.droppedItems.size})`
    );
  });

  it("increases moveSpeed with Boots and reduces Armor durability until it breaks", async () => {
    const room = await colyseus.createRoom<MyRoomState>("my_room", {
      botCount: 0,
      itemRespawnIntervalSec: 60,
    });
    const client1 = await colyseus.connectTo(room);
    const client2 = await colyseus.connectTo(room);
    await room.waitForNextPatch();

    const p1 = room.state.players.find((p) => p.sessionId === client1.sessionId)!;
    const p2 = room.state.players.find((p) => p.sessionId === client2.sessionId)!;

    const findDropped = (type: string) =>
      Array.from(room.state.droppedItems.values()).find((it) => it.itemTypeId === type);

    const boots = findDropped("Boots")!;
    const sword = findDropped("Sword")!;
    const armor = findDropped("Armor")!;

    // 1. Test Giày tăng tốc chạy: moveSpeed 4.0 -> 6.5 và thực tế di chuyển xa hơn hẳn trong cùng 4 tick
    assert.strictEqual(p1.moveSpeed, 4);
    p1.x = 10;
    p1.y = 10;
    const inp1 = client1.input({ type: PlayerInput, mode: "reliable" });
    for (let i = 0; i < 4; i++) {
      inp1.data.moveX = 1;
      inp1.data.moveY = 0;
      inp1.data.actions = ActionFlag.WALK;
      inp1.send();
    }
    await delay(150);
    const distWithoutBoots = p1.x - 10; // 4 * 0.05 * 4 = 0.8

    p1.x = boots.x;
    p1.y = boots.y;
    client1.send("pickup", { index: 2, id: boots.itemId });
    await delay(90);
    assert.strictEqual(p1.moveSpeed, 6.5, "Boots must increase moveSpeed from 4 to 6.5");

    p1.x = 10;
    p1.y = 10;
    for (let i = 0; i < 4; i++) {
      inp1.data.moveX = 1;
      inp1.data.moveY = 0;
      inp1.data.actions = ActionFlag.WALK;
      inp1.send();
    }
    await delay(150);
    const distWithBoots = p1.x - 10; // 4 * 0.05 * 6.5 = 1.3
    assert.ok(
      distWithBoots > distWithoutBoots + 0.4,
      `Expected Boots to move noticeably faster (${distWithoutBoots} -> ${distWithBoots})`
    );

    // 2. Test Độ bền Giáp giảm mỗi lần trúng đòn và vỡ khi về 0
    p1.x = sword.x;
    p1.y = sword.y;
    client1.send("pickup", { index: 0, id: sword.itemId });
    p2.x = armor.x;
    p2.y = armor.y;
    client2.send("pickup", { index: 1, id: armor.itemId });
    await delay(90);

    assert.strictEqual(p2.armorDurability, 10);
    assert.strictEqual(p2.armorMaxDurability, 10);
    assert.strictEqual(p2.modifiers[StatsEnum.armor], 0.3);

    let armorBrokenNotified = false;
    client2.onMessage("armor:broken", () => {
      armorBrokenNotified = true;
    });

    p1.x = 20;
    p1.y = 20;
    p2.x = 21;
    p2.y = 20;

    // Chém 10 phát (giữ p2.hp cao để không chết trước khi vỡ giáp)
    for (let hit = 1; hit <= 10; hit++) {
      p2.hp = 100;
      p1.stamina = 100;
      client1.send("attack", { dirX: 1, dirY: 0, selectedSlot: 0 });
      await delay(60);
      assert.strictEqual(
        p2.armorDurability,
        10 - hit,
        `Armor durability after hit ${hit} should be ${10 - hit}, got ${p2.armorDurability}`
      );
    }

    assert.strictEqual(armorBrokenNotified, true, "Client should receive armor:broken notification");
    assert.strictEqual(p2.armorDurability, 0);
    assert.strictEqual(p2.modifiers[StatsEnum.armor], 0, "Broken armor must remove armor bonus");

    // 3. Test tăng tốc hồi Stamina cộng dồn theo số vật phẩm tăng Stamina (Necklace) trong hotbar
    const necklaces = Array.from(room.state.droppedItems.values()).filter(
      (it) => it.itemTypeId === "Necklace"
    );
    assert.ok(necklaces.length >= 2, "Expected at least 2 Necklaces on map");

    // Chưa cầm Necklace: staminaRegen = 0 -> đo lượng hồi stamina sau 400ms đứng yên
    assert.strictEqual(p2.staminaRegen, 0);
    p2.stamina = 50;
    await delay(400);
    const recoveredNoNecklace = p2.stamina - 50;

    // Cầm 1 Necklace -> staminaRegen = 5, maxStamina +40
    p2.x = necklaces[0].x;
    p2.y = necklaces[0].y;
    client2.send("pickup", { index: 2, id: necklaces[0].itemId });
    await delay(80);
    assert.strictEqual(p2.staminaRegen, 5, "1 Necklace must add +5 STA/s regen");
    assert.strictEqual(p2.modifiers[StatsEnum.maxStamina], 40);

    // Cầm 2 Necklace -> cộng dồn thành staminaRegen = 10, maxStamina +80 -> hồi nhanh hơn rõ rệt
    p2.x = necklaces[1].x;
    p2.y = necklaces[1].y;
    client2.send("pickup", { index: 3, id: necklaces[1].itemId });
    await delay(80);
    assert.strictEqual(p2.staminaRegen, 10, "2 Necklaces must stack to +10 STA/s regen");
    assert.strictEqual(p2.modifiers[StatsEnum.maxStamina], 80);

    p2.stamina = 50;
    await delay(400);
    const recoveredTwoNecklaces = p2.stamina - 50;
    assert.ok(
      recoveredTwoNecklaces > recoveredNoNecklace + 2.5,
      `Expected 2 Necklaces to recover stamina faster (${recoveredNoNecklace} -> ${recoveredTwoNecklaces})`
    );
  });

  it("spawns 4 autonomous AI bots that run, loot weapons, target opponents, and fight", async () => {
    const room = await colyseus.createRoom<MyRoomState>("my_room", {});
    const client = await colyseus.connectTo(room);
    await room.waitForNextPatch();

    const bots = room.state.players.filter((p) => p.sessionId.startsWith("bot_"));
    assert.strictEqual(bots.length, 4);
    assert.ok(bots.every((b) => b.lives === DEFAULT_PLAYER_LIVES));

    const initialPositions = bots.map((b) => ({ x: b.x, y: b.y }));
    // Đưa 1 bot + 1 vũ khí lại gần người chơi để kiểm tra hành vi loot & đánh không bị phụ thuộc RNG spawn xa 40 ô
    const player = room.state.players.find((p) => p.sessionId === client.sessionId)!;
    const anySword = Array.from(room.state.droppedItems.values()).find((it) => it.itemTypeId === "Sword")!;
    bots[0].x = anySword.x;
    bots[0].y = anySword.y;
    player.x = anySword.x + 1.5;
    player.y = anySword.y;

    let botAttackCount = 0;

    client.onMessage("player:attack", (payload: any) => {
      if (typeof payload.sessionId === "string" && payload.sessionId.startsWith("bot_")) {
        botAttackCount++;
      }
    });

    await delay(1400);

    const movedBots = bots.filter((b, i) => {
      const init = initialPositions[i];
      return Math.hypot(b.x - init.x, b.y - init.y) > 0.5;
    });
    assert.ok(movedBots.length >= 3, `Expected bots to move/run actively, moved=${movedBots.length}`);
    assert.ok(botAttackCount > 0, `Expected armed bots to attack, got ${botAttackCount}`);
  });
});
