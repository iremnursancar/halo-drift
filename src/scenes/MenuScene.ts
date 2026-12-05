import Phaser from 'phaser';
import { ARENA, COLORS, CSS, FEEL, FONT, GAME_WIDTH } from '../config';
import { sfx } from '../audio/Sfx';
import { Storage } from '../utils/storage';
import { Background } from '../objects/Background';
import { IconButton, LangToggle } from '../objects/Button';
import { LANGS, getLang, setLang, t, type Lang } from '../i18n';

/** Title screen with a live, self-playing orbit demo. */
export class MenuScene extends Phaser.Scene {
  private bg!: Background;
  private demo!: Phaser.GameObjects.Graphics;
  private demoGlow!: Phaser.GameObjects.Image;
  private demoT = 0;
  private trail: { x: number; y: number }[] = [];
  private leaving = false;

  constructor() {
    super('Menu');
  }

  create(): void {
    this.leaving = false;
    this.demoT = 0;
    this.trail = [];
    this.cameras.main.fadeIn(FEEL.fadeMs, 11, 16, 48);
    this.bg = new Background(this);

    const cy = ARENA.cy + 20;

    // demo orbit rings
    const rings = this.add.graphics();
    rings.lineStyle(3, COLORS.player, 0.12);
    rings.strokeCircle(ARENA.cx, cy, ARENA.innerR);
    rings.strokeCircle(ARENA.cx, cy, ARENA.outerR);

    this.add
      .image(ARENA.cx, cy, 'glow')
      .setTint(COLORS.core)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2.2);
    const core = this.add.graphics().setPosition(ARENA.cx, cy);
    core.fillStyle(COLORS.core, 0.9);
    core.fillCircle(0, 0, ARENA.coreR * 0.8);
    core.fillStyle(0xffffff, 0.75);
    core.fillCircle(0, 0, ARENA.coreR * 0.34);
    this.tweens.add({ targets: core, scale: 1.08, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // a few decorative orbs + one arc for flavour
    const deco = this.add.graphics();
    deco.fillStyle(COLORS.hazard, 0.75);
    deco.beginPath();
    deco.arc(ARENA.cx, cy, ARENA.outerArc[1], 0.35, 0.95, false);
    deco.arc(ARENA.cx, cy, ARENA.outerArc[0], 0.95, 0.35, true);
    deco.closePath();
    deco.fillPath();
    for (const [a, r] of [
      [2.3, ARENA.innerR],
      [3.6, ARENA.outerR],
      [-0.9, ARENA.midR],
    ] as const) {
      const x = ARENA.cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      this.add.image(x, y, 'glow').setTint(COLORS.orb).setBlendMode(Phaser.BlendModes.ADD).setScale(0.7);
      const o = this.add.image(x, y, 'dot').setTint(COLORS.orb).setScale(1.8);
      this.tweens.add({ targets: o, scale: 2.1, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    this.demoGlow = this.add.image(0, 0, 'glow').setTint(COLORS.player).setBlendMode(Phaser.BlendModes.ADD);
    this.demo = this.add.graphics();

    // Title
    const title = this.add
      .text(GAME_WIDTH / 2, 190, 'HALO', {
        fontFamily: FONT,
        fontStyle: '900',
        fontSize: '150px',
        color: CSS.white,
      })
      .setOrigin(0.5)
      .setShadow(0, 0, CSS.player, 30, true, true);
    const title2 = this.add
      .text(GAME_WIDTH / 2, 310, 'DRIFT', {
        fontFamily: FONT,
        fontStyle: '900',
        fontSize: '110px',
        color: CSS.player,
      })
      .setOrigin(0.5)
      .setShadow(0, 0, CSS.player, 30, true, true);
    // letter-spacing look
    title2.setLetterSpacing?.(18);
    for (const [t, d] of [
      [title, 0],
      [title2, 120],
    ] as const) {
      t.setScale(0.4).setAlpha(0);
      this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 600, delay: d, ease: 'Back.easeOut' });
    }
    this.tweens.add({
      targets: [title, title2],
      y: '+=8',
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      delay: 700,
    });

    // Tap to start
    const tap = this.add
      .text(GAME_WIDTH / 2, 1060, t('tapToStart'), {
        fontFamily: FONT,
        fontStyle: '800',
        fontSize: '50px',
        color: CSS.white,
      })
      .setOrigin(0.5)
      .setShadow(0, 0, CSS.player, 16, false, true);
    this.tweens.add({ targets: tap, alpha: 0.35, scale: 0.96, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.add
      .text(GAME_WIDTH / 2, 1132, t('howTo1'), {
        fontFamily: FONT,
        fontStyle: '600',
        fontSize: '28px',
        color: CSS.dim,
      })
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 1172, t('howTo2'), {
        fontFamily: FONT,
        fontStyle: '600',
        fontSize: '28px',
        color: CSS.dim,
      })
      .setOrigin(0.5);

    const best = Storage.getBest();
    if (best > 0) {
      this.add
        .text(GAME_WIDTH / 2, 1232, `${t('best')}  ${best}`, {
          fontFamily: FONT,
          fontStyle: '800',
          fontSize: '32px',
          color: CSS.orb,
        })
        .setOrigin(0.5);
    }

    // Corner buttons
    new IconButton(this, GAME_WIDTH - 66, 66, 'sound', sfx.muted, () => sfx.toggleMuted());
    new LangToggle(this, GAME_WIDTH - 210, 66, LANGS, getLang(), (lang) => {
      setLang(lang as Lang);
      this.cameras.main.fadeOut(140, 11, 16, 48);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.restart());
    });
    if (this.scale.fullscreen.available) {
      const fs = new IconButton(this, 66, 66, 'fullscreen', this.scale.isFullscreen, () => {
        if (this.scale.isFullscreen) this.scale.stopFullscreen();
        else this.scale.startFullscreen();
        return !this.scale.isFullscreen;
      });
      const sync = () => fs.setToggled(this.scale.isFullscreen);
      this.scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, sync);
      this.scale.on(Phaser.Scale.Events.LEAVE_FULLSCREEN, sync);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.scale.off(Phaser.Scale.Events.ENTER_FULLSCREEN, sync);
        this.scale.off(Phaser.Scale.Events.LEAVE_FULLSCREEN, sync);
      });
    }

    this.input.on(
      Phaser.Input.Events.POINTER_UP,
      (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
        if (over.length > 0) return;
        this.startGame();
      },
    );
    this.input.keyboard?.once('keydown-SPACE', () => this.startGame());
  }

  private startGame(): void {
    if (this.leaving) return;
    this.leaving = true;
    sfx.unlock();
    sfx.start();
    this.cameras.main.flash(120, 62, 242, 255, false);
    this.cameras.main.fadeOut(FEEL.fadeMs, 11, 16, 48);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Game'));
  }

  update(_t: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.bg.update(dt);
    this.demoT += dt;
    const theta = this.demoT * 1.6 - Math.PI / 2;
    const k = (Math.sin(this.demoT * 1.9) + 1) / 2;
    const s = k * k * (3 - 2 * k);
    const r = ARENA.innerR + (ARENA.outerR - ARENA.innerR) * s;
    const x = ARENA.cx + Math.cos(theta) * r;
    const y = ARENA.cy + 20 + Math.sin(theta) * r;
    this.trail.unshift({ x, y });
    if (this.trail.length > 16) this.trail.pop();
    const g = this.demo;
    g.clear();
    for (let i = this.trail.length - 1; i >= 1; i--) {
      const p = this.trail[i];
      const f = 1 - i / this.trail.length;
      g.fillStyle(COLORS.player, 0.35 * f);
      g.fillCircle(p.x, p.y, 18 * (0.35 + 0.55 * f));
    }
    g.fillStyle(COLORS.player, 1);
    g.fillCircle(x, y, 18);
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(x, y, 10);
    this.demoGlow.setPosition(x, y);
  }
}
