import Phaser from 'phaser';

/** Generates every texture procedurally, then jumps to the menu. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.makeGlow('glow', 128, [
      [0, 1],
      [0.25, 0.55],
      [0.55, 0.16],
      [1, 0],
    ]);
    this.makeGlow('softglow', 256, [
      [0, 0.5],
      [0.5, 0.12],
      [1, 0],
    ]);

    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(8, 8, 8);
    g.generateTexture('dot', 16, 16);
    g.clear();

    // Elongated spark for directional particles
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(12, 3, 24, 6);
    g.generateTexture('spark', 24, 6);
    g.clear();

    // Diamond shard
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(0, 10, 26, 0, 26, 20);
    g.fillTriangle(26, 0, 34, 10, 26, 20);
    g.generateTexture('shard', 34, 20);
    g.destroy();

    this.scene.start('Menu');
  }

  private makeGlow(key: string, size: number, stops: [number, number][]): void {
    const tex = this.textures.createCanvas(key, size, size);
    if (!tex) return;
    const ctx = tex.getContext();
    const r = size / 2;
    const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
    for (const [o, a] of stops) grad.addColorStop(o, `rgba(255,255,255,${a})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }
}
