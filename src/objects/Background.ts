import Phaser from 'phaser';
import { ARENA, COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config';

type Star = { img: Phaser.GameObjects.Image; speed: number; base: number; tw: number; tws: number };
type Shape = { g: Phaser.GameObjects.Graphics; rot: number; vy: number; vx: number };

/** Gradient sky + two-layer parallax starfield + slowly drifting outline shapes. */
export class Background {
  private stars: Star[] = [];
  private shapes: Shape[] = [];
  private nebula: Phaser.GameObjects.Image;
  private t = 0;
  speedMul = 1;

  constructor(private scene: Phaser.Scene) {
    const g = scene.add.graphics().setDepth(-100);
    g.fillGradientStyle(COLORS.bgTop, COLORS.bgTop, COLORS.bgBottom, COLORS.bgBottom, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.nebula = scene.add
      .image(ARENA.cx, ARENA.cy, 'softglow')
      .setTint(COLORS.core)
      .setScale(4.2)
      .setAlpha(0.35)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(-99);

    const rnd = Phaser.Math.Between;
    for (let i = 0; i < 7; i++) {
      const sg = scene.add.graphics().setDepth(-98);
      const sides = [3, 4, 6][i % 3];
      const size = rnd(50, 150);
      sg.lineStyle(3, i % 2 ? COLORS.core : COLORS.player, 0.09);
      const pts: Phaser.Math.Vector2[] = [];
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2;
        pts.push(new Phaser.Math.Vector2(Math.cos(a) * size, Math.sin(a) * size));
      }
      sg.strokePoints(pts, true, true);
      sg.setPosition(rnd(0, GAME_WIDTH), rnd(0, GAME_HEIGHT));
      sg.setRotation(Math.random() * Math.PI);
      this.shapes.push({ g: sg, rot: (Math.random() - 0.5) * 0.25, vy: -rnd(6, 16), vx: (Math.random() - 0.5) * 6 });
    }

    for (let i = 0; i < 80; i++) {
      const near = i % 3 === 0;
      const img = scene.add
        .image(rnd(0, GAME_WIDTH), rnd(0, GAME_HEIGHT), 'dot')
        .setDepth(-97)
        .setScale(near ? Phaser.Math.FloatBetween(0.28, 0.42) : Phaser.Math.FloatBetween(0.12, 0.22));
      if (Math.random() < 0.15) img.setTint(COLORS.player);
      const base = near ? 0.75 : 0.4;
      img.setAlpha(base);
      this.stars.push({
        img,
        speed: near ? Phaser.Math.Between(26, 40) : Phaser.Math.Between(8, 15),
        base,
        tw: Math.random() * Math.PI * 2,
        tws: Phaser.Math.FloatBetween(1, 3),
      });
    }
  }

  update(dt: number): void {
    this.t += dt;
    const m = this.speedMul;
    for (const s of this.stars) {
      s.img.y += s.speed * dt * m;
      if (s.img.y > GAME_HEIGHT + 8) {
        s.img.y = -8;
        s.img.x = Math.random() * GAME_WIDTH;
      }
      s.tw += s.tws * dt;
      s.img.setAlpha(s.base * (0.65 + 0.35 * Math.sin(s.tw)));
    }
    for (const sh of this.shapes) {
      sh.g.rotation += sh.rot * dt * m;
      sh.g.y += sh.vy * dt * m;
      sh.g.x += sh.vx * dt;
      if (sh.g.y < -180) {
        sh.g.y = GAME_HEIGHT + 180;
        sh.g.x = Math.random() * GAME_WIDTH;
      }
    }
    this.nebula.setAlpha(0.3 + 0.06 * Math.sin(this.t * 0.8));
  }

  /** Brief brightening of the nebula (nova, record…). */
  flash(color: number = COLORS.core): void {
    this.nebula.setTint(color);
    this.scene.tweens.add({
      targets: this.nebula,
      scale: { from: 5.5, to: 4.2 },
      duration: 600,
      ease: 'Cubic.easeOut',
      onComplete: () => this.nebula.setTint(COLORS.core),
    });
  }
}
