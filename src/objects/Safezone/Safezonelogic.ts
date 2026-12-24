import { DamageApplier } from "../../helpers/DamageApplier.js";
import { Vector2Helper } from "../../helpers/Vector2Helper.js";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { GameMap } from "../../roomdata/GameMap.js";
import { SafeZone } from "../../rooms/schema/SafeZone.js";

export interface SafeZonePhase {
  waitDuration: number;
  shrinkingTime: number;
  damage: number;
  damageTickGap: number;
  targetRadius: number;
}

interface ZoneSnapshot {
  x: number;
  y: number;
  radius: number;
}

type ZoneState = "WAITING" | "SHRINKING" | "FINISHED";

export class SafeZoneLogic {
  private readonly phases: ReadonlyArray<SafeZonePhase>;
  private phaseIndex = 0;
  private phaseElapsed = 0;
  private damageTimer = 0;
  private state: ZoneState = "FINISHED";
  private active = true;

  private startZone: ZoneSnapshot;
  private targetZone: ZoneSnapshot;

  constructor(
    public readonly safeZoneState: SafeZone,
    private readonly defaultTickGap: number,
    private readonly blackBoard: BlackBoard,
    gameMap: GameMap,
    private readonly rng: () => number = Math.random
  ) {
    const initPosX = gameMap.widthBound / 2;
    const initPosY = gameMap.heightBound / 2;
    const initRadius = Math.hypot(gameMap.widthBound, gameMap.heightBound) / 2;
    this.phases = [
      { waitDuration: 60, shrinkingTime: 15, damage: 1, damageTickGap: 1, targetRadius: initRadius * 0.5 },
      { waitDuration: 60, shrinkingTime: 10, damage: 2, damageTickGap: 1, targetRadius: initRadius * 0.25 },
      { waitDuration: 60, shrinkingTime: 8, damage: 3, damageTickGap: 0.5, targetRadius: initRadius * 0.0625 },
      { waitDuration: 60, shrinkingTime: 5, damage: 5, damageTickGap: 0.5, targetRadius: 0 },
    ];

    this.safeZoneState.x = initPosX;
    this.safeZoneState.y = initPosY;
    this.safeZoneState.nextX = initPosX;
    this.safeZoneState.nextY = initPosY;
    this.safeZoneState.Radius = initRadius;
    this.safeZoneState.targetRadius = initRadius;
    this.safeZoneState.timer = 0;

    this.startZone = { x: initPosX, y: initPosY, radius: initRadius };
    this.targetZone = { x: initPosX, y: initPosY, radius: initRadius };

    if (this.phases.length > 0) {
      this.enterWaitPhase(0);
    } else {
      this.safeZoneState.timer = 0;
    }
  }

  public setActive(active = true): void {
    this.active = active;
  }

  public update(delta: number): void {
    const dt = Math.max(0, delta);
    if (!this.active || dt === 0) return;

    this.updateDamageTick(dt);

    if (this.state === "FINISHED") {
      this.safeZoneState.timer = 0;
      return;
    }

    const phase = this.phases[this.phaseIndex];
    this.phaseElapsed += dt;

    if (this.state === "WAITING") {
      const remaining = Math.max(0, phase.waitDuration - this.phaseElapsed);
      this.safeZoneState.timer = remaining;

      if (this.phaseElapsed >= phase.waitDuration) {
        this.enterShrinkPhase(phase);
      }
      return;
    }

    if (this.state === "SHRINKING") {
      const duration = Math.max(0.0001, phase.shrinkingTime);
      const rawT = Math.min(1, this.phaseElapsed / duration);
      const t = this.smoothstep(rawT);

      this.safeZoneState.x = this.lerp(this.startZone.x, this.targetZone.x, t);
      this.safeZoneState.y = this.lerp(this.startZone.y, this.targetZone.y, t);
      this.safeZoneState.Radius = this.lerp(this.startZone.radius, this.targetZone.radius, t);
      this.safeZoneState.timer = Math.max(0, phase.shrinkingTime - this.phaseElapsed);

      if (rawT >= 1) {
        const nextIndex = this.phaseIndex + 1;
        if (nextIndex < this.phases.length) {
          this.enterWaitPhase(nextIndex);
        } else {
          this.state = "FINISHED";
          this.safeZoneState.timer = 0;
          this.safeZoneState.nextX = this.safeZoneState.x;
          this.safeZoneState.nextY = this.safeZoneState.y;
          this.safeZoneState.targetRadius = this.safeZoneState.Radius;
        }
      }
    }
  }

  private enterWaitPhase(index: number): void {
    this.phaseIndex = index;
    this.phaseElapsed = 0;
    this.state = "WAITING";

    const phase = this.phases[index];
    this.safeZoneState.timer = phase.waitDuration;
    this.targetZone = this.computeNextTarget(phase.targetRadius);
    this.updateTargetState();
  }

  private enterShrinkPhase(phase: SafeZonePhase): void {
    this.phaseElapsed = 0;
    this.state = "SHRINKING";

    this.startZone = {
      x: this.safeZoneState.x,
      y: this.safeZoneState.y,
      radius: this.safeZoneState.Radius,
    };

    // Đảm bảo targetZone vẫn hợp lệ nếu bán kính hiện tại đã đổi
    if (this.targetZone.radius > this.startZone.radius) {
      this.targetZone = this.computeNextTarget(phase.targetRadius);
      this.updateTargetState();
    }

    this.safeZoneState.timer = phase.shrinkingTime;
  }

  private updateTargetState(): void {
    this.safeZoneState.nextX = this.targetZone.x;
    this.safeZoneState.nextY = this.targetZone.y;
    this.safeZoneState.targetRadius = this.targetZone.radius;
  }

  private computeNextTarget(targetRadius: number): ZoneSnapshot {
    const curRadius = Math.max(0, this.safeZoneState.Radius);
    const nextRadius = Math.max(0, Math.min(curRadius, targetRadius));
    const maxOffset = Math.max(0, curRadius - nextRadius);

    const theta = this.rng() * Math.PI * 2;
    const dist = this.rng() * maxOffset;

    return {
      x: this.safeZoneState.x + Math.cos(theta) * dist,
      y: this.safeZoneState.y + Math.sin(theta) * dist,
      radius: nextRadius,
    };
  }

  private updateDamageTick(dt: number): void {
    const phase = this.phases[this.phaseIndex];
    if (!phase) return;

    const tickGap = phase.damageTickGap > 0 ? phase.damageTickGap : this.defaultTickGap;
    if (tickGap <= 0) return;

    this.damageTimer += dt;
    if (this.damageTimer >= tickGap) {
      this.damageTimer %= tickGap;
      this.applyZoneDamage(phase.damage);
    }
  }

  private applyZoneDamage(damage: number): void {
    if (damage <= 0) return;

    const players = this.blackBoard.playersdata;
    const { x, y, Radius: radius } = this.safeZoneState;

    players.forEach((player) => {
      const pState = player.playerstate;
      if (!Vector2Helper.isInRange(x, y, pState.x, pState.y, radius)) {
        DamageApplier.takeZoneDamage(player, damage,this.blackBoard);
      }
    });
  }

  private lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }

  private smoothstep(t: number): number {
    return t * t * (3 - 2 * t);
  }
}