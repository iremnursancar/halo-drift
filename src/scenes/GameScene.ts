import Phaser from 'phaser';
import {
  ARENA,
  ARCS,
  COLORS,
  CSS,
  FEEL,
  FONT,
  GAME_WIDTH,
  ORBS,
  PLAYER,
  SCORE,
  SHARDS,
  level,
  ramp,
} from '../config';
import { sfx } from '../audio/Sfx';
import { Storage } from '../utils/storage';
import { Background } from '../objects/Background';
import { IconButton } from '../objects/Button';
import { t } from '../i18n';

const TAU = Math.PI * 2;
const wrap = (a: number): number => {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
};
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

type Lane = 0 | 1;

interface ArcWall {
  a: number;
  hw: number;
  lane: Lane;
  rMin: number;
  rMax: number;
  age: number;
  life: number;
  near: boolean;
  grazed: boolean;
  solidFlash: number;
}

interface Warning {
  phi: number;
  t: number;
  dur: number;
  speed: number;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phi: number;
  speed: number;
  img: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  near: boolean;
  grazed: boolean;
  lastDist: number;
}

interface Orb {
  a: number;
  r: number;
  x: number;
  y: number;
  age: number;
  life: number;
  img: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
}

export interface RunStats {
  score: number;
  time: number;
  orbs: number;
  maxChain: number;
  novas: number;
  best: number;
  newBest: boolean;
}

export class GameScene extends Phaser.Scene {
  // state
  private t = 0;
  private L = 0;
  private theta = -Math.PI / 2;
  private r: number = ARENA.innerR;
  private angSpeed = 0;
  private drift = 0;
  private holding = false;
  private pointers = new Set<number>();
  private keyHold = false;
  private dead = false;
  private hitStop = 0;
  private timeScale = 1;
  private spawnBlock = 0;

  private arcTimer: number = ARCS.firstSpawn;
  private shardTimer = 0;
  private orbTimer: number = ORBS.firstSpawn;

  private arcs: ArcWall[] = [];
  private warnings: Warning[] = [];
  private shards: Shard[] = [];
  private orbs: Orb[] = [];
  private trail: { x: number; y: number }[] = [];

  // scoring
  private score = 0;
  private displayScore = 0;
  private secAcc = 0;
  private chain = 0;
  private mult = 1;
  private lastOrbT = -99;
  private novaCount = 0;
  private orbsTaken = 0;
  private maxChain = 0;
  private novas = 0;
  private best = 0;
  private recordAnnounced = false;
  private switches = 0;
  private arcsSpawned = 0;

  // display
  private bg!: Background;
  private gfx!: Phaser.GameObjects.Graphics;
  private coreGfx!: Phaser.GameObjects.Graphics;
  private guideInner!: Phaser.GameObjects.Graphics;
  private guideOuter!: Phaser.GameObjects.Graphics;
  private playerGlow!: Phaser.GameObjects.Image;
  private coreGlow!: Phaser.GameObjects.Image;
  private scoreText!: Phaser.GameObjects.Text;
  private bestText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private comboBar!: Phaser.GameObjects.Graphics;
  private hint!: Phaser.GameObjects.Container;
  private hintGone = false;
  private fxCyan!: Phaser.GameObjects.Particles.ParticleEmitter;
  private fxRed!: Phaser.GameObjects.Particles.ParticleEmitter;
  private fxGold!: Phaser.GameObjects.Particles.ParticleEmitter;
  private fxWhite!: Phaser.GameObjects.Particles.ParticleEmitter;
  private trailRed!: Phaser.GameObjects.Particles.ParticleEmitter;
  private corePulse = 0;

  constructor() {
    super('Game');
  }

  init(): void {
    this.t = 0;
    this.L = 0;
    this.theta = -Math.PI / 2;
    this.r = ARENA.innerR;
    this.holding = false;
    this.pointers.clear();
    this.keyHold = false;
    this.dead = false;
    this.hitStop = 0;
    this.timeScale = 1;
    this.spawnBlock = 0;
    this.arcTimer = ARCS.firstSpawn;
    this.shardTimer = SHARDS.startTime;
    this.orbTimer = ORBS.firstSpawn;
    this.arcs = [];
    this.warnings = [];
    this.shards = [];
    this.orbs = [];
    this.trail = [];
    this.score = 0;
    this.displayScore = 0;
    this.secAcc = 0;
    this.chain = 0;
    this.mult = 1;
    this.lastOrbT = -99;
    this.novaCount = 0;
    this.orbsTaken = 0;
    this.maxChain = 0;
    this.novas = 0;
    this.best = Storage.getBest();
    this.recordAnnounced = false;
    this.switches = 0;
    this.arcsSpawned = 0;
    this.hintGone = false;
    this.corePulse = 0;
  }

  create(): void {
    this.cameras.main.fadeIn(FEEL.fadeMs, 11, 16, 48);
    this.bg = new Background(this);

    // Orbit guides (dashed rings)
    this.guideInner = this.makeDashedRing(ARENA.innerR, COLORS.player);
    this.guideOuter = this.makeDashedRing(ARENA.outerR, COLORS.player);

    this.coreGlow = this.add
      .image(ARENA.cx, ARENA.cy, 'glow')
      .setTint(COLORS.core)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2.1)
      .setDepth(1);
    this.coreGfx = this.add.graphics().setDepth(2);
    this.gfx = this.add.graphics().setDepth(5);
    this.playerGlow = this.add
      .image(0, 0, 'glow')
      .setTint(COLORS.player)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.05)
      .setDepth(6);

    // particles
    const burst = (tint: number, depth: number): Phaser.GameObjects.Particles.ParticleEmitter =>
      this.add
        .particles(0, 0, 'dot', {
          lifespan: { min: 350, max: 750 },
          speed: { min: 80, max: 460 },
          scale: { start: 0.7, end: 0 },
          alpha: { start: 1, end: 0 },
          tint,
          blendMode: Phaser.BlendModes.ADD,
          emitting: false,
        })
        .setDepth(depth);
    this.fxCyan = burst(COLORS.player, 8);
    this.fxRed = burst(COLORS.hazard, 8);
    this.fxGold = burst(COLORS.orb, 8);
    this.fxWhite = burst(0xffffff, 9);
    this.trailRed = this.add
      .particles(0, 0, 'dot', {
        lifespan: 320,
        speed: { min: 0, max: 20 },
        scale: { start: 0.55, end: 0 },
        alpha: { start: 0.55, end: 0 },
        tint: COLORS.hazard,
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
      })
      .setDepth(4);

    this.createHud();
    this.createInput();

    sfx.setIntensity(0);
    sfx.startMusic();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, this.releaseAll, this);
      this.game.events.off(Phaser.Core.Events.HIDDEN, this.releaseAll, this);
    });
  }

  // ------------------------------------------------------------------ setup

  private makeDashedRing(radius: number, color: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics().setDepth(0);
    g.lineStyle(3, color, 1);
    const n = 72;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU;
      g.beginPath();
      g.arc(ARENA.cx, ARENA.cy, radius, a0, a0 + (TAU / n) * 0.45);
      g.strokePath();
    }
    g.setAlpha(0.14);
    return g;
  }

  private createHud(): void {
    this.scoreText = this.add
      .text(GAME_WIDTH / 2, 118, '0', {
        fontFamily: FONT,
        fontStyle: '800',
        fontSize: '96px',
        color: CSS.white,
      })
      .setOrigin(0.5)
      .setDepth(50)
      .setShadow(0, 0, CSS.player, 18, false, true);

    this.bestText = this.add
      .text(GAME_WIDTH / 2, 190, this.best > 0 ? `${t('best')}  ${this.best}` : '', {
        fontFamily: FONT,
        fontStyle: '700',
        fontSize: '28px',
        color: CSS.dim,
      })
      .setOrigin(0.5)
      .setDepth(50);

    this.comboText = this.add
      .text(GAME_WIDTH / 2, 250, '', {
        fontFamily: FONT,
        fontStyle: '800',
        fontSize: '40px',
        color: CSS.orb,
      })
      .setOrigin(0.5)
      .setDepth(50)
      .setShadow(0, 0, CSS.orb, 14, false, true)
      .setAlpha(0);
    this.comboBar = this.add.graphics().setDepth(50);

    new IconButton(this, GAME_WIDTH - 66, 66, 'sound', sfx.muted, () => sfx.toggleMuted()).setDepth(55);

    // Tutorial hint
    const mk = (y: number, a: string, b: string, color: string) => {
      const t1 = this.add
        .text(0, y, a, { fontFamily: FONT, fontStyle: '800', fontSize: '34px', color })
        .setOrigin(1, 0.5);
      const t2 = this.add
        .text(16, y, b, { fontFamily: FONT, fontStyle: '600', fontSize: '34px', color: CSS.white })
        .setOrigin(0, 0.5);
      return [t1, t2];
    };
    this.hint = this.add.container(GAME_WIDTH / 2, 1130, [
      ...mk(-28, t('hintHold'), t('hintHoldDesc'), CSS.player),
      ...mk(28, t('hintRelease'), t('hintReleaseDesc'), CSS.orb),
    ]);
    this.hint.setDepth(50).setAlpha(0);
    this.tweens.add({ targets: this.hint, alpha: 1, duration: 500, delay: 250 });
  }

  private createInput(): void {
    this.input.addPointer(2);
    this.input.on(
      Phaser.Input.Events.POINTER_DOWN,
      (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
        if (over.length > 0) return; // UI button
        this.pointers.add(p.id);
      },
    );
    const up = (p: Phaser.Input.Pointer) => this.pointers.delete(p.id);
    this.input.on(Phaser.Input.Events.POINTER_UP, up);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, up);
    this.input.keyboard?.on('keydown-SPACE', () => (this.keyHold = true));
    this.input.keyboard?.on('keyup-SPACE', () => (this.keyHold = false));
    this.game.events.on(Phaser.Core.Events.BLUR, this.releaseAll, this);
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.releaseAll, this);
  }

  private releaseAll(): void {
    this.pointers.clear();
    this.keyHold = false;
  }

  // ------------------------------------------------------------------ loop

  update(_time: number, deltaMs: number): void {
    const realDt = Math.min(deltaMs / 1000, 0.05);
    this.bg.update(realDt);

    if (this.hitStop > 0) {
      this.hitStop -= realDt;
      return;
    }
    const dt = realDt * this.timeScale;

    if (!this.dead) {
      this.t += dt;
      this.L = level(this.t);
      this.angSpeed = ramp(PLAYER.angularSpeed, this.L);
      const ds = ARCS.driftStartLevel;
      this.drift = this.L > ds ? ARCS.driftMax * clamp01((this.L - ds) / (1 - ds)) : 0;
      sfx.setIntensity(this.L);
      this.bg.speedMul = 1 + this.L * 1.5;

      this.updatePlayer(dt);
      this.updateSpawns(dt);
      this.updateScoreTick(dt);
    }

    this.updateArcs(dt);
    this.updateWarnings(dt);
    this.updateShards(dt);
    this.updateOrbs(dt);
    this.updateHud(realDt);
    this.draw();
  }

  private updatePlayer(dt: number): void {
    const wasHolding = this.holding;
    this.holding = this.pointers.size > 0 || this.keyHold;
    if (this.holding !== wasHolding) {
      if (this.holding) sfx.press();
      else sfx.release();
      this.switches++;
      if (!this.hintGone && this.switches >= 4 && this.t > 2.5) this.hideHint();
    }
    if (!this.hintGone && this.t > 7) this.hideHint();

    this.theta += this.angSpeed * dt;
    if (this.theta > Math.PI) this.theta -= TAU;

    const target = this.holding ? ARENA.outerR : ARENA.innerR;
    const diff = target - this.r;
    const step = Math.max(Math.abs(diff) * (1 - Math.exp(-PLAYER.radialK * dt)), PLAYER.radialMinSpeed * dt);
    this.r += Math.sign(diff) * Math.min(Math.abs(diff), step);

    const { x, y } = this.playerPos();
    this.trail.unshift({ x, y });
    if (this.trail.length > PLAYER.trailLength) this.trail.pop();
  }

  private playerPos(): { x: number; y: number } {
    return { x: ARENA.cx + Math.cos(this.theta) * this.r, y: ARENA.cy + Math.sin(this.theta) * this.r };
  }

  private hideHint(): void {
    this.hintGone = true;
    this.tweens.add({ targets: this.hint, alpha: 0, y: this.hint.y + 30, duration: 500, ease: 'Quad.easeIn' });
  }

  // ------------------------------------------------------------------ spawning

  private updateSpawns(dt: number): void {
    if (this.spawnBlock > 0) {
      this.spawnBlock -= dt;
      return;
    }
    this.arcTimer -= dt;
    if (this.arcTimer <= 0) {
      this.spawnArc();
      this.arcTimer = ramp(ARCS.interval, this.L) * Phaser.Math.FloatBetween(0.85, 1.15);
    }

    this.orbTimer -= dt;
    if (this.orbTimer <= 0) {
      if (this.orbs.length < ORBS.max) this.spawnOrb();
      this.orbTimer = ORBS.interval * Phaser.Math.FloatBetween(0.8, 1.2);
    }

    if (this.t >= SHARDS.startTime) {
      this.shardTimer -= dt;
      if (this.shardTimer <= 0) {
        const count = this.t >= SHARDS.doubleStartTime && Math.random() < SHARDS.doubleChance ? 2 : 1;
        for (let i = 0; i < count; i++) this.spawnWarning();
        this.shardTimer = ramp(SHARDS.interval, this.L) * Phaser.Math.FloatBetween(0.8, 1.2);
      }
    } else {
      this.shardTimer = 0;
    }
  }

  private laneRange(lane: Lane): readonly [number, number] {
    return lane === 0 ? ARENA.innerArc : ARENA.outerArc;
  }

  /** Time window (relative to now) during which a shard is crossing the arc band. */
  private shardWindow(distNow: number, speed: number, delay: number): [number, number] {
    const top = ARENA.outerArc[1] + SHARDS.radius + PLAYER.radius;
    const bottom = ARENA.innerArc[0] - SHARDS.radius - PLAYER.radius;
    return [delay + Math.max(0, (distNow - top) / speed), delay + (distNow - bottom) / speed];
  }

  /** Would an arc (angle a at t=0, drifting) be solid on the shard path phi during window? */
  private arcBlocksPath(a: number, hw: number, solidFrom: number, solidTo: number, phi: number, win: [number, number]): boolean {
    const from = Math.max(win[0], solidFrom);
    const to = Math.min(win[1], solidTo);
    if (to < from) return false;
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const tt = from + ((to - from) * i) / steps;
      const ang = a - this.drift * tt;
      if (Math.abs(wrap(phi - ang)) < hw + SHARDS.arcClearance) return true;
    }
    return false;
  }

  private allShardPaths(): { phi: number; win: [number, number] }[] {
    const paths: { phi: number; win: [number, number] }[] = [];
    for (const w of this.warnings) {
      paths.push({ phi: w.phi, win: this.shardWindow(SHARDS.spawnRadius, w.speed, w.dur - w.t) });
    }
    for (const s of this.shards) {
      const d = Math.hypot(s.x - ARENA.cx, s.y - ARENA.cy);
      const win = this.shardWindow(d, s.speed, 0);
      if (win[1] > 0) paths.push({ phi: s.phi, win });
    }
    return paths;
  }

  private spawnArc(): void {
    const L = this.L;
    const closing = this.angSpeed + this.drift;
    const react = ramp(ARCS.reactTime, L);
    const hw = Phaser.Math.FloatBetween(ramp(ARCS.halfWidthMin, L), ramp(ARCS.halfWidthMax, L));
    const life = ramp(ARCS.life, L);
    const minGap = ARCS.minGapTime * closing + ARCS.minGapExtra;
    const curLane: Lane = this.r > ARENA.midR ? 1 : 0;
    const forceSwitch = this.arcsSpawned >= ARCS.safeIntroArcs && Math.random() < ARCS.switchChance;
    const first: Lane = forceSwitch ? curLane : ((1 - curLane) as Lane);
    const playerHalf = PLAYER.radius / ARENA.innerR;
    const base = this.theta + closing * react + hw + playerHalf;
    const paths = this.allShardPaths();

    for (let attempt = 0; attempt < 6; attempt++) {
      const a = wrap(base + attempt * 0.32);
      for (const lane of [first, (1 - first) as Lane]) {
        if (!this.arcFits(a, hw, lane, minGap, life, paths)) continue;
        const [rMin, rMax] = this.laneRange(lane);
        this.arcs.push({ a, hw, lane, rMin, rMax, age: 0, life, near: false, grazed: false, solidFlash: 0 });
        this.arcsSpawned++;
        this.removeOrbsInside(a, hw, rMin, rMax);
        return;
      }
    }
  }

  private arcFits(
    a: number,
    hw: number,
    lane: Lane,
    minGap: number,
    life: number,
    paths: { phi: number; win: [number, number] }[],
  ): boolean {
    for (const e of this.arcs) {
      if (e.lane === lane) continue;
      const sep = Math.abs(wrap(a - e.a)) - hw - e.hw;
      if (sep < minGap) return false;
    }
    for (const p of paths) {
      if (this.arcBlocksPath(a, hw, ARCS.telegraph, life, p.phi, p.win)) return false;
    }
    return true;
  }

  private removeOrbsInside(a: number, hw: number, rMin: number, rMax: number): void {
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      if (Math.abs(wrap(o.a - a)) < hw + 0.12 && o.r > rMin - ORBS.radius && o.r < rMax + ORBS.radius) {
        this.fxGold.explode(6, o.x, o.y);
        this.destroyOrb(i);
      }
    }
  }

  private spawnWarning(): void {
    const speed = ramp(SHARDS.speed, this.L);
    const dur = ramp(SHARDS.telegraph, this.L);
    const win = this.shardWindow(SHARDS.spawnRadius, speed, dur);
    for (let attempt = 0; attempt < 10; attempt++) {
      const phi = Math.random() * TAU - Math.PI;
      let ok = true;
      for (const e of this.arcs) {
        if (this.arcBlocksPath(e.a, e.hw, ARCS.telegraph - e.age, e.life - e.age, phi, win)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      // Keep simultaneous shards apart so they can't pinch both lanes at once.
      for (const p of this.allShardPaths()) {
        const overlap = p.win[0] < win[1] + 0.4 && win[0] < p.win[1] + 0.4;
        if (overlap && Math.abs(wrap(p.phi - phi)) < 1.1) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      this.warnings.push({ phi, t: 0, dur, speed });
      sfx.warn();
      return;
    }
  }

  private spawnOrb(): void {
    const w = ORBS.laneWeights;
    for (let attempt = 0; attempt < 8; attempt++) {
      const a = wrap(this.theta + Phaser.Math.FloatBetween(ORBS.aheadMin, ORBS.aheadMax));
      const roll = Math.random() * (w[0] + w[1] + w[2]);
      const r = roll < w[0] ? ARENA.innerR : roll < w[0] + w[1] ? ARENA.midR : ARENA.outerR;
      let ok = true;
      for (const e of this.arcs) {
        if (Math.abs(wrap(a - e.a)) < e.hw + 0.2 && r > e.rMin - ORBS.radius - 6 && r < e.rMax + ORBS.radius + 6) {
          ok = false;
          break;
        }
      }
      for (const o of this.orbs) if (Math.abs(wrap(o.a - a)) < 0.4) ok = false;
      if (!ok) continue;

      const x = ARENA.cx + Math.cos(a) * r;
      const y = ARENA.cy + Math.sin(a) * r;
      const glow = this.add
        .image(x, y, 'glow')
        .setTint(COLORS.orb)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(3)
        .setScale(0);
      const img = this.add.image(x, y, 'dot').setTint(COLORS.orb).setDepth(4).setScale(0);
      this.tweens.add({ targets: img, scale: (ORBS.radius * 2) / 16, duration: 380, ease: 'Back.easeOut' });
      this.tweens.add({ targets: glow, scale: 0.75, duration: 380, ease: 'Back.easeOut' });
      this.orbs.push({ a, r, x, y, age: 0, life: ORBS.lifetime, img, glow });
      return;
    }
  }

  // ------------------------------------------------------------------ entities

  private updateArcs(dt: number): void {
    const { x: px, y: py } = this.playerPos();
    const pr = PLAYER.radius * PLAYER.hitboxScale;
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const e = this.arcs[i];
      const wasSolid = e.age >= ARCS.telegraph;
      e.age += dt;
      e.a = wrap(e.a - this.drift * dt);
      if (!wasSolid && e.age >= ARCS.telegraph) {
        e.solidFlash = 1;
      }
      e.solidFlash = Math.max(0, e.solidFlash - dt * 6);
      if (e.age >= e.life) {
        this.arcs.splice(i, 1);
        continue;
      }
      if (this.dead) continue;
      const solid = e.age >= ARCS.telegraph && e.age < e.life - ARCS.fadeTime * 0.5;
      if (!solid) continue;

      const d = Math.abs(wrap(this.theta - e.a));
      const reach = e.hw + pr / this.r;
      if (d < reach) {
        if (this.r + pr > e.rMin && this.r - pr < e.rMax) {
          this.die(px, py);
          return;
        }
        const gap = this.r < e.rMin ? e.rMin - (this.r + PLAYER.radius) : this.r - PLAYER.radius - e.rMax;
        if (gap < SCORE.grazeDist) e.near = true;
      } else if (e.near && !e.grazed) {
        e.grazed = true;
        this.graze(px, py);
      }
    }
  }

  private updateWarnings(dt: number): void {
    for (let i = this.warnings.length - 1; i >= 0; i--) {
      const w = this.warnings[i];
      w.t += dt;
      if (w.t >= w.dur) {
        this.warnings.splice(i, 1);
        if (!this.dead) this.launchShard(w);
      }
    }
  }

  private launchShard(w: Warning): void {
    const c = Math.cos(w.phi);
    const s = Math.sin(w.phi);
    const x = ARENA.cx + c * SHARDS.spawnRadius;
    const y = ARENA.cy + s * SHARDS.spawnRadius;
    const glow = this.add
      .image(x, y, 'glow')
      .setTint(COLORS.hazard)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.75)
      .setDepth(4);
    const img = this.add.image(x, y, 'shard').setTint(COLORS.hazard).setRotation(w.phi).setDepth(5).setScale(1.25);
    this.shards.push({
      x,
      y,
      vx: -c * w.speed,
      vy: -s * w.speed,
      phi: w.phi,
      speed: w.speed,
      img,
      glow,
      near: false,
      grazed: false,
      lastDist: 9999,
    });
  }

  private updateShards(dt: number): void {
    const { x: px, y: py } = this.playerPos();
    const pr = PLAYER.radius * PLAYER.hitboxScale;
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.img.setPosition(s.x, s.y);
      s.glow.setPosition(s.x, s.y);
      if (Math.random() < 0.7) this.trailRed.emitParticleAt(s.x, s.y, 1);

      const dc = Math.hypot(s.x - ARENA.cx, s.y - ARENA.cy);
      if (dc < ARENA.coreR) {
        this.fxRed.explode(10, s.x, s.y);
        this.corePulse = 1;
        sfx.absorb();
        this.destroyShard(i);
        continue;
      }
      if (this.dead) continue;
      const d = Math.hypot(s.x - px, s.y - py);
      if (d < pr + SHARDS.radius * 0.8) {
        this.die(px, py);
        return;
      }
      if (d < PLAYER.radius + SHARDS.radius + SCORE.grazeDist) s.near = true;
      if (s.near && !s.grazed && d > s.lastDist) {
        s.grazed = true;
        this.graze(px, py);
      }
      s.lastDist = d;
    }
  }

  private updateOrbs(dt: number): void {
    const { x: px, y: py } = this.playerPos();
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.age += dt;
      const pulse = 1 + Math.sin(o.age * 7) * 0.08;
      if (o.img.scale > 0.5) o.img.setScale(((ORBS.radius * 2) / 16) * pulse);
      const remain = o.life - o.age;
      const vis = remain < 1.5 ? (Math.sin(o.age * 30) > 0 ? 1 : 0.25) : 1;
      o.img.setAlpha(vis);
      o.glow.setAlpha(vis * 0.9);
      if (remain <= 0) {
        this.tweens.add({ targets: [o.img, o.glow], scale: 0, duration: 150 });
        this.orbs.splice(i, 1);
        const { img, glow } = o;
        this.time.delayedCall(160, () => {
          img.destroy();
          glow.destroy();
        });
        continue;
      }
      if (this.dead) continue;
      if (Math.hypot(o.x - px, o.y - py) < PLAYER.radius + ORBS.radius) {
        this.collectOrb(i);
      }
    }
  }

  private destroyShard(i: number): void {
    const s = this.shards[i];
    s.img.destroy();
    s.glow.destroy();
    this.shards.splice(i, 1);
  }

  private destroyOrb(i: number): void {
    const o = this.orbs[i];
    o.img.destroy();
    o.glow.destroy();
    this.orbs.splice(i, 1);
  }

  // ------------------------------------------------------------------ events

  private addScore(points: number, bounce: number): void {
    this.score += points;
    if (bounce > 0) {
      this.tweens.killTweensOf(this.scoreText);
      this.tweens.add({
        targets: this.scoreText,
        scale: { from: 1 + bounce, to: 1 },
        duration: 320,
        ease: 'Back.easeOut',
      });
    }
    if (!this.recordAnnounced && this.best >= 20 && this.score > this.best) {
      this.recordAnnounced = true;
      this.bestText.setText(t('newRecord')).setColor(CSS.orb);
      this.tweens.add({ targets: this.bestText, scale: { from: 1.6, to: 1 }, duration: 500, ease: 'Back.easeOut' });
      this.fxGold.explode(30, GAME_WIDTH / 2, 190);
      sfx.record();
    }
  }

  private updateScoreTick(dt: number): void {
    this.secAcc += dt;
    while (this.secAcc >= 1) {
      this.secAcc -= 1;
      this.addScore(SCORE.perSecond, 0.06);
    }
  }

  private collectOrb(i: number): void {
    const o = this.orbs[i];
    if (this.t - this.lastOrbT > SCORE.comboWindow) this.chain = 0;
    this.chain++;
    this.lastOrbT = this.t;
    this.orbsTaken++;
    this.maxChain = Math.max(this.maxChain, this.chain);
    const newMult = Math.min(SCORE.maxMult, 1 + Math.floor(this.chain / SCORE.comboStep));
    const multUp = newMult > this.mult;
    this.mult = newMult;
    const pts = SCORE.orb * this.mult;
    this.addScore(pts, 0.3);

    this.fxGold.explode(16, o.x, o.y);
    this.fxWhite.explode(5, o.x, o.y);
    this.popup(o.x, o.y - 30, `+${pts}`, CSS.orb, 40);
    sfx.pickup(this.chain - 1);
    this.destroyOrb(i);

    if (multUp) {
      sfx.multUp(this.mult);
      this.cameras.main.shake(90, 0.004);
      this.tweens.add({
        targets: this.comboText,
        scale: { from: 1.8, to: 1 },
        duration: 420,
        ease: 'Back.easeOut',
      });
    }

    this.novaCount++;
    if (this.novaCount >= SCORE.novaOrbs) this.nova();
  }

  private graze(x: number, y: number): void {
    const pts = SCORE.graze * this.mult;
    this.addScore(pts, 0.15);
    this.popup(x, y - 40, `${t('close')} +${pts}`, CSS.player, 30);
    this.fxCyan.explode(8, x, y);
    sfx.graze();
  }

  private nova(): void {
    this.novaCount = 0;
    this.novas++;
    this.hitStop = FEEL.hitStopNova;
    this.spawnBlock = FEEL.novaCooldown;
    sfx.nova();
    this.cameras.main.shake(260, 0.012);
    this.cameras.main.flash(180, 255, 210, 63, false);
    this.bg.flash(COLORS.orb);

    // expanding ring
    const ring = this.add.graphics().setDepth(7).setPosition(ARENA.cx, ARENA.cy);
    ring.lineStyle(10, COLORS.orb, 1);
    ring.strokeCircle(0, 0, 60);
    ring.lineStyle(26, COLORS.orb, 0.25);
    ring.strokeCircle(0, 0, 60);
    this.tweens.add({
      targets: ring,
      scale: 13,
      alpha: 0,
      duration: 650,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    let destroyed = 0;
    for (const e of this.arcs) {
      if (e.age < ARCS.telegraph * 0.5) continue;
      destroyed++;
      const mid = (e.rMin + e.rMax) / 2;
      for (let k = -2; k <= 2; k++) {
        const a = e.a + (k / 2) * e.hw;
        this.fxRed.explode(5, ARENA.cx + Math.cos(a) * mid, ARENA.cy + Math.sin(a) * mid);
      }
    }
    this.arcs = [];
    destroyed += this.warnings.length;
    this.warnings = [];
    for (let i = this.shards.length - 1; i >= 0; i--) {
      this.fxRed.explode(12, this.shards[i].x, this.shards[i].y);
      this.destroyShard(i);
      destroyed++;
    }
    const pts = destroyed * SCORE.novaPerHazard * this.mult;
    if (pts > 0) this.addScore(pts, 0.4);
    this.bigBanner(t('nova'), pts > 0 ? `+${pts}` : '', CSS.orb);
  }

  private die(x: number, y: number): void {
    this.dead = true;
    this.hitStop = FEEL.hitStopHit;
    this.timeScale = FEEL.deathSlowmo;
    sfx.death();
    sfx.stopMusic(0.3);
    this.cameras.main.shake(450, 0.028);
    this.cameras.main.flash(160, 255, 61, 127, false);
    this.fxCyan.explode(50, x, y);
    this.fxWhite.explode(24, x, y);
    this.fxRed.explode(16, x, y);
    this.playerGlow.setVisible(false);
    this.trail = [];
    this.tweens.add({ targets: this.hint, alpha: 0, duration: 200 });

    // shockwave at death point
    const ring = this.add.graphics().setDepth(7).setPosition(x, y);
    ring.lineStyle(6, COLORS.player, 1);
    ring.strokeCircle(0, 0, 20);
    this.tweens.add({ targets: ring, scale: 9, alpha: 0, duration: 700, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });

    const final = Math.floor(this.score);
    const newBest = final > this.best;
    if (newBest) Storage.setBest(final);
    const stats: RunStats = {
      score: final,
      time: this.t,
      orbs: this.orbsTaken,
      maxChain: this.maxChain,
      novas: this.novas,
      best: Math.max(final, this.best),
      newBest: newBest && final > 0,
    };

    this.time.delayedCall(FEEL.deathDelay * 1000, () => {
      this.cameras.main.fadeOut(FEEL.fadeMs, 11, 16, 48);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start('GameOver', stats);
      });
    });
  }

  // ------------------------------------------------------------------ ui fx

  private popup(x: number, y: number, text: string, color: string, size: number): void {
    const t = this.add
      .text(Phaser.Math.Clamp(x, 110, GAME_WIDTH - 110), y, text, {
        fontFamily: FONT,
        fontStyle: '800',
        fontSize: `${size}px`,
        color,
        stroke: '#0b1030',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(60)
      .setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 200, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: y - 70, duration: 800, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, duration: 300, delay: 500, onComplete: () => t.destroy() });
  }

  private bigBanner(title: string, sub: string, color: string): void {
    const c = this.add.container(GAME_WIDTH / 2, ARENA.cy).setDepth(61);
    const t1 = this.add
      .text(0, -20, title, { fontFamily: FONT, fontStyle: '900', fontSize: '96px', color, stroke: '#0b1030', strokeThickness: 10 })
      .setOrigin(0.5)
      .setShadow(0, 0, color, 24, true, true);
    const t2 = this.add
      .text(0, 56, sub, { fontFamily: FONT, fontStyle: '800', fontSize: '44px', color: CSS.white, stroke: '#0b1030', strokeThickness: 8 })
      .setOrigin(0.5);
    c.add([t1, t2]);
    c.setScale(0.3);
    this.tweens.add({ targets: c, scale: 1, duration: 300, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, scale: 1.3, duration: 350, delay: 750, onComplete: () => c.destroy() });
  }

  private updateHud(dt: number): void {
    const target = Math.floor(this.score);
    if (this.displayScore < target) {
      this.displayScore += Math.max(1, (target - this.displayScore) * Math.min(1, dt * 12));
      if (this.displayScore > target) this.displayScore = target;
    }
    this.scoreText.setText(String(Math.floor(this.displayScore)));

    // combo
    this.comboBar.clear();
    const remain = SCORE.comboWindow - (this.t - this.lastOrbT);
    if (this.chain > 0 && remain > 0 && !this.dead) {
      this.comboText.setText(this.mult > 1 ? `x${this.mult}  ${t('combo')} ${this.chain}` : `${t('combo')} ${this.chain}`);
      this.comboText.setAlpha(Math.min(1, this.comboText.alpha + dt * 8));
      const w = 220 * (remain / SCORE.comboWindow);
      this.comboBar.fillStyle(COLORS.orb, 0.25);
      this.comboBar.fillRoundedRect(GAME_WIDTH / 2 - 110, 280, 220, 8, 4);
      this.comboBar.fillStyle(COLORS.orb, 0.95);
      this.comboBar.fillRoundedRect(GAME_WIDTH / 2 - 110, 280, Math.max(8, w), 8, 4);
    } else {
      if (this.chain > 0 && remain <= 0) {
        this.chain = 0;
        this.mult = 1;
      }
      this.comboText.setAlpha(Math.max(0, this.comboText.alpha - dt * 4));
    }

    // guide rings highlight the lane we're heading to
    const holdT = this.holding ? 1 : 0;
    this.guideOuter.setAlpha(Phaser.Math.Linear(this.guideOuter.alpha, 0.1 + 0.22 * holdT, Math.min(1, dt * 10)));
    this.guideInner.setAlpha(Phaser.Math.Linear(this.guideInner.alpha, 0.1 + 0.22 * (1 - holdT), Math.min(1, dt * 10)));
  }

  // ------------------------------------------------------------------ render

  private draw(): void {
    const g = this.gfx;
    g.clear();
    const { cx, cy } = ARENA;

    // warnings
    for (const w of this.warnings) {
      const blink = 0.45 + 0.55 * Math.abs(Math.sin(w.t * 14));
      const c = Math.cos(w.phi);
      const s = Math.sin(w.phi);
      const p = w.t / w.dur;
      // dashed approach line
      g.lineStyle(3, COLORS.hazard, 0.22 * blink);
      for (let d = 360; d < 760; d += 34) {
        g.lineBetween(cx + c * d, cy + s * d, cx + c * (d + 16), cy + s * (d + 16));
      }
      // chevron pointing inward at the band's edge
      const R = 362 - 10 * p;
      const tipX = cx + c * (R - 18);
      const tipY = cy + s * (R - 18);
      const bx = cx + c * (R + 10);
      const by = cy + s * (R + 10);
      g.fillStyle(COLORS.hazard, blink);
      g.fillTriangle(tipX, tipY, bx - s * 16, by + c * 16, bx + s * 16, by - c * 16);
    }

    // arcs
    for (const e of this.arcs) {
      const a0 = e.a - e.hw;
      const a1 = e.a + e.hw;
      if (e.age < ARCS.telegraph) {
        const blink = 0.35 + 0.45 * Math.abs(Math.sin(e.age * 18));
        const grow = 0.6 + 0.4 * (e.age / ARCS.telegraph);
        const ha = e.hw * grow;
        g.lineStyle(3, COLORS.hazard, blink);
        this.arcPath(g, e.a - ha, e.a + ha, e.rMin, e.rMax);
        g.strokePath();
        g.fillStyle(COLORS.hazard, 0.08 * blink);
        this.arcPath(g, e.a - ha, e.a + ha, e.rMin, e.rMax);
        g.fillPath();
        continue;
      }
      const fade = clamp01((e.life - e.age) / ARCS.fadeTime);
      g.lineStyle(18, COLORS.hazard, 0.12 * fade);
      this.arcPath(g, a0, a1, e.rMin, e.rMax);
      g.strokePath();
      g.fillStyle(COLORS.hazard, 0.82 * fade);
      this.arcPath(g, a0, a1, e.rMin, e.rMax);
      g.fillPath();
      g.lineStyle(3, 0xffffff, 0.45 * fade);
      g.beginPath();
      g.arc(cx, cy, e.rMax - 4, a0 + 0.02, a1 - 0.02);
      g.strokePath();
      if (e.solidFlash > 0) {
        g.fillStyle(0xffffff, e.solidFlash * 0.7);
        this.arcPath(g, a0, a1, e.rMin, e.rMax);
        g.fillPath();
      }
    }

    // player
    if (!this.dead) {
      for (let i = this.trail.length - 1; i >= 1; i--) {
        const p = this.trail[i];
        const k = 1 - i / this.trail.length;
        g.fillStyle(COLORS.player, 0.35 * k);
        g.fillCircle(p.x, p.y, PLAYER.radius * (0.35 + 0.55 * k));
      }
      const { x, y } = this.playerPos();
      g.fillStyle(COLORS.player, 1);
      g.fillCircle(x, y, PLAYER.radius);
      g.fillStyle(0xffffff, 0.95);
      g.fillCircle(x, y, PLAYER.radius * 0.55);
      this.playerGlow.setPosition(x, y);
      this.playerGlow.setScale(1.0 + (this.holding ? 0.15 : 0));
    }

    // core + nova meter
    const cg = this.coreGfx;
    cg.clear();
    this.corePulse = Math.max(0, this.corePulse - 0.05);
    const breathe = Math.sin(this.time.now / 400) * 0.04;
    const coreR = ARENA.coreR * (0.78 + breathe + this.corePulse * 0.15);
    cg.fillStyle(COLORS.core, 0.9);
    cg.fillCircle(cx, cy, coreR);
    cg.fillStyle(0xffffff, 0.75);
    cg.fillCircle(cx, cy, coreR * 0.42);
    // rotating hexagon
    const rot = this.time.now / 1400;
    cg.lineStyle(3, 0xffffff, 0.35);
    cg.beginPath();
    for (let k = 0; k <= 6; k++) {
      const a = rot + (k / 6) * TAU;
      const px = cx + Math.cos(a) * ARENA.coreR;
      const py = cy + Math.sin(a) * ARENA.coreR;
      if (k === 0) cg.moveTo(px, py);
      else cg.lineTo(px, py);
    }
    cg.strokePath();
    // nova meter ring
    cg.lineStyle(7, COLORS.orb, 0.15);
    cg.strokeCircle(cx, cy, ARENA.novaRingR);
    const frac = this.novaCount / SCORE.novaOrbs;
    if (frac > 0) {
      cg.lineStyle(7, COLORS.orb, 0.95);
      cg.beginPath();
      cg.arc(cx, cy, ARENA.novaRingR, -Math.PI / 2, -Math.PI / 2 + frac * TAU);
      cg.strokePath();
    }
    // segment ticks
    cg.lineStyle(3, COLORS.bgTop, 0.9);
    for (let k = 0; k < SCORE.novaOrbs; k++) {
      const a = -Math.PI / 2 + (k / SCORE.novaOrbs) * TAU;
      cg.lineBetween(
        cx + Math.cos(a) * (ARENA.novaRingR - 6),
        cy + Math.sin(a) * (ARENA.novaRingR - 6),
        cx + Math.cos(a) * (ARENA.novaRingR + 6),
        cy + Math.sin(a) * (ARENA.novaRingR + 6),
      );
    }
    this.coreGlow.setScale(2.0 + breathe * 3 + this.corePulse * 0.6 + frac * 0.5);
  }

  private arcPath(g: Phaser.GameObjects.Graphics, a0: number, a1: number, rMin: number, rMax: number): void {
    const { cx, cy } = ARENA;
    g.beginPath();
    g.arc(cx, cy, rMax, a0, a1, false);
    g.arc(cx, cy, rMin, a1, a0, true);
    g.closePath();
  }

  // debug hook for automated balance tests (dev only)
  get debugState(): { t: number; L: number; dead: boolean; score: number; theta: number; r: number } {
    return { t: this.t, L: this.L, dead: this.dead, score: this.score, theta: this.theta, r: this.r };
  }
}

