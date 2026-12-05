import Phaser from 'phaser';
import { COLORS, CSS, FONT } from '../config';
import { sfx } from '../audio/Sfx';

type ButtonOpts = {
  width?: number;
  height?: number;
  color?: number;
  textColor?: string;
  fontSize?: number;
  filled?: boolean;
  onClick: () => void;
};

/** Rounded neon pill button with press / bounce tweens. */
export class Button extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;
  private glow: Phaser.GameObjects.Image;
  private enabled = true;
  private pressed = false;

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, opts: ButtonOpts) {
    super(scene, x, y);
    const w = opts.width ?? 420;
    const h = opts.height ?? 104;
    const color = opts.color ?? COLORS.player;
    const filled = opts.filled ?? true;

    this.glow = scene.add
      .image(0, 0, 'glow')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDisplaySize(w * 1.35, h * 2.4)
      .setAlpha(filled ? 0.35 : 0.15);

    this.bg = scene.add.graphics();
    if (filled) {
      this.bg.fillStyle(color, 1);
      this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
      this.bg.fillStyle(0xffffff, 0.18);
      this.bg.fillRoundedRect(-w / 2 + 6, -h / 2 + 5, w - 12, h * 0.42, { tl: h / 2 - 6, tr: h / 2 - 6, bl: 12, br: 12 });
    } else {
      this.bg.fillStyle(COLORS.bgTop, 0.55);
      this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
      this.bg.lineStyle(4, color, 0.9);
      this.bg.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    }

    this.label = scene.add
      .text(0, 2, text, {
        fontFamily: FONT,
        fontStyle: '800',
        fontSize: `${opts.fontSize ?? 42}px`,
        color: opts.textColor ?? (filled ? '#0b1030' : CSS.white),
      })
      .setOrigin(0.5);

    this.add([this.glow, this.bg, this.label]);
    this.setSize(w, h);
    this.setInteractive({ useHandCursor: true });

    this.on('pointerdown', () => {
      if (!this.enabled) return;
      this.pressed = true;
      scene.tweens.killTweensOf(this);
      scene.tweens.add({ targets: this, scale: 0.92, duration: 70, ease: 'Quad.easeOut' });
    });
    this.on('pointerout', () => {
      if (!this.pressed) return;
      this.pressed = false;
      scene.tweens.killTweensOf(this);
      scene.tweens.add({ targets: this, scale: 1, duration: 120, ease: 'Quad.easeOut' });
    });
    this.on('pointerup', () => {
      if (!this.enabled || !this.pressed) return;
      this.pressed = false;
      sfx.click();
      scene.tweens.killTweensOf(this);
      scene.tweens.add({
        targets: this,
        scale: { from: 1.12, to: 1 },
        duration: 260,
        ease: 'Back.easeOut',
      });
      opts.onClick();
    });

    scene.add.existing(this);
  }

  setEnabled(v: boolean): this {
    this.enabled = v;
    this.setAlpha(v ? 1 : 0.5);
    return this;
  }

  /** Gentle idle "breathing" to draw the eye. */
  breathe(): this {
    this.scene.tweens.add({
      targets: this.glow,
      alpha: { from: this.glow.alpha, to: this.glow.alpha * 0.4 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    return this;
  }

  /** Pop-in entrance. */
  popIn(delay = 0): this {
    this.setScale(0);
    this.scene.tweens.add({ targets: this, scale: 1, duration: 420, delay, ease: 'Back.easeOut' });
    return this;
  }
}

type IconKind = 'sound' | 'fullscreen';

/** Round icon button (sound toggle / fullscreen), icons drawn with Graphics. */
export class IconButton extends Phaser.GameObjects.Container {
  private icon: Phaser.GameObjects.Graphics;
  private toggled = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private kind: IconKind,
    initial: boolean,
    onToggle: () => boolean,
  ) {
    super(scene, x, y);
    const r = 40;
    const bg = scene.add.graphics();
    bg.fillStyle(COLORS.bgTop, 0.6);
    bg.fillCircle(0, 0, r);
    bg.lineStyle(3, COLORS.white, 0.35);
    bg.strokeCircle(0, 0, r);
    this.icon = scene.add.graphics();
    this.add([bg, this.icon]);
    this.setSize(r * 2 + 24, r * 2 + 24); // generous touch target
    this.setInteractive({ useHandCursor: true });
    this.toggled = initial;
    this.draw();

    this.on('pointerdown', () => {
      scene.tweens.killTweensOf(this);
      scene.tweens.add({ targets: this, scale: 0.86, duration: 60 });
    });
    this.on('pointerout', () => {
      scene.tweens.killTweensOf(this);
      scene.tweens.add({ targets: this, scale: 1, duration: 100 });
    });
    this.on('pointerup', () => {
      this.toggled = onToggle();
      this.draw();
      sfx.click();
      scene.tweens.killTweensOf(this);
      scene.tweens.add({ targets: this, scale: { from: 1.2, to: 1 }, duration: 260, ease: 'Back.easeOut' });
    });
    scene.add.existing(this);
  }

  setToggled(v: boolean): void {
    this.toggled = v;
    this.draw();
  }

  private draw(): void {
    const g = this.icon;
    g.clear();
    const c = COLORS.white;
    if (this.kind === 'sound') {
      const muted = this.toggled;
      g.fillStyle(c, 1);
      g.fillRect(-18, -8, 9, 16);
      g.fillTriangle(-10, -8, 4, -18, 4, 18);
      g.fillTriangle(-10, -8, 4, 18, -10, 8);
      if (muted) {
        g.lineStyle(4, COLORS.hazard, 1);
        g.lineBetween(10, -9, 24, 9);
        g.lineBetween(24, -9, 10, 9);
      } else {
        g.lineStyle(3.5, c, 1);
        g.beginPath();
        g.arc(4, 0, 10, -0.9, 0.9);
        g.strokePath();
        g.beginPath();
        g.arc(4, 0, 18, -0.9, 0.9);
        g.strokePath();
      }
    } else {
      const s = 16;
      const k = 7;
      g.lineStyle(4, c, 1);
      const on = this.toggled;
      // four corner brackets; inverted when already fullscreen
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const x = sx * s;
        const y = sy * s;
        const dx = on ? sx * k : -sx * k;
        const dy = on ? sy * k : -sy * k;
        const ox = on ? x - sx * k : x;
        const oy = on ? y - sy * k : y;
        g.lineBetween(ox, oy, ox + dx, oy);
        g.lineBetween(ox, oy, ox, oy + dy);
      }
    }
  }
}

/** Segmented "TR | EN" language switch. Highlights the active language. */
export class LangToggle extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, x: number, y: number, langs: readonly string[], active: string, onPick: (lang: string) => void) {
    super(scene, x, y);
    const segW = 76;
    const h = 64;
    const w = segW * langs.length;
    const bg = scene.add.graphics();
    bg.fillStyle(COLORS.bgTop, 0.6);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    bg.lineStyle(3, COLORS.white, 0.35);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    this.add(bg);

    langs.forEach((lang, i) => {
      const cx = -w / 2 + segW * i + segW / 2;
      const isActive = lang === active;
      if (isActive) {
        const pill = scene.add.graphics();
        pill.fillStyle(COLORS.player, 1);
        pill.fillRoundedRect(cx - segW / 2 + 6, -h / 2 + 6, segW - 12, h - 12, (h - 12) / 2);
        this.add(pill);
      }
      const label = scene.add
        .text(cx, 1, lang.toUpperCase(), {
          fontFamily: FONT,
          fontStyle: '800',
          fontSize: '28px',
          color: isActive ? '#0b1030' : CSS.white,
        })
        .setOrigin(0.5)
        .setAlpha(isActive ? 1 : 0.7);
      this.add(label);
      // each segment is its own generous hit zone
      const zone = scene.add.zone(cx, 0, segW, h + 24).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => {
        if (isActive) return;
        sfx.click();
        onPick(lang);
      });
      this.add(zone);
    });

    scene.add.existing(this);
  }
}
