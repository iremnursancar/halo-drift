import Phaser from 'phaser';
import { COLORS, CSS, FEEL, FONT, GAME_WIDTH } from '../config';
import { sfx } from '../audio/Sfx';
import { Background } from '../objects/Background';
import { Button, IconButton } from '../objects/Button';
import type { RunStats } from './GameScene';
import { t } from '../i18n';

export class GameOverScene extends Phaser.Scene {
  private bg!: Background;
  private stats!: RunStats;
  private leaving = false;

  constructor() {
    super('GameOver');
  }

  init(data: RunStats): void {
    this.stats = data;
    this.leaving = false;
  }

  create(): void {
    const s = this.stats;
    this.cameras.main.fadeIn(FEEL.fadeMs, 11, 16, 48);
    this.bg = new Background(this);
    const cx = GAME_WIDTH / 2;

    // Card
    const card = this.add.graphics();
    card.fillStyle(COLORS.bgTop, 0.55);
    card.fillRoundedRect(60, 300, GAME_WIDTH - 120, 480, 40);
    card.lineStyle(3, s.newBest ? COLORS.orb : COLORS.player, 0.35);
    card.strokeRoundedRect(60, 300, GAME_WIDTH - 120, 480, 40);
    card.setAlpha(0);
    this.tweens.add({ targets: card, alpha: 1, duration: 400 });

    const head = this.add
      .text(cx, 200, t('gameOver'), { fontFamily: FONT, fontStyle: '900', fontSize: '76px', color: CSS.white })
      .setOrigin(0.5)
      .setShadow(0, 0, CSS.hazard, 24, true, true)
      .setScale(0.5)
      .setAlpha(0);
    this.tweens.add({ targets: head, scale: 1, alpha: 1, duration: 450, ease: 'Back.easeOut' });

    this.add
      .text(cx, 360, t('score'), { fontFamily: FONT, fontStyle: '700', fontSize: '30px', color: CSS.dim })
      .setOrigin(0.5);
    const scoreText = this.add
      .text(cx, 460, '0', { fontFamily: FONT, fontStyle: '900', fontSize: '150px', color: CSS.white })
      .setOrigin(0.5)
      .setShadow(0, 0, s.newBest ? CSS.orb : CSS.player, 28, true, true);

    const bestLine = this.add
      .text(cx, 572, s.newBest ? t('newRecord') : `${t('best')}  ${s.best}`, {
        fontFamily: FONT,
        fontStyle: '800',
        fontSize: s.newBest ? '52px' : '36px',
        color: s.newBest ? CSS.orb : CSS.dim,
      })
      .setOrigin(0.5)
      .setAlpha(0);

    // Stats row
    const cols: [string, string][] = [
      [t('time'), `${s.time.toFixed(1)} ${t('seconds')}`],
      [t('orbs'), `${s.orbs}`],
      [t('combo'), `${s.maxChain}`],
    ];
    cols.forEach(([label, value], i) => {
      const x = 170 + i * 190;
      const v = this.add
        .text(x, 680, value, { fontFamily: FONT, fontStyle: '800', fontSize: '44px', color: CSS.white })
        .setOrigin(0.5)
        .setAlpha(0);
      const l = this.add
        .text(x, 728, label, { fontFamily: FONT, fontStyle: '700', fontSize: '24px', color: CSS.dim })
        .setOrigin(0.5)
        .setAlpha(0);
      this.tweens.add({ targets: [v, l], alpha: 1, y: '-=12', duration: 350, delay: 500 + i * 90 });
    });

    // Score count-up
    const counter = { v: 0 };
    const dur = Phaser.Math.Clamp(s.score * 12, 400, 1300);
    let lastTick = 0;
    this.tweens.add({
      targets: counter,
      v: s.score,
      duration: dur,
      delay: 250,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        const v = Math.floor(counter.v);
        scoreText.setText(String(v));
        if (v !== lastTick && this.time.now - (scoreText.getData('tick') ?? 0) > 45) {
          scoreText.setData('tick', this.time.now);
          sfx.scoreTick();
        }
        lastTick = v;
      },
      onComplete: () => {
        scoreText.setText(String(s.score));
        this.tweens.add({ targets: scoreText, scale: { from: 1.25, to: 1 }, duration: 400, ease: 'Back.easeOut' });
        bestLine.setAlpha(1).setScale(0.3);
        this.tweens.add({ targets: bestLine, scale: 1, duration: 450, ease: 'Back.easeOut' });
        if (s.newBest) this.celebrate(bestLine.y);
      },
    });

    // Buttons — enabled after a short delay to avoid accidental taps from the death moment
    const again = new Button(this, cx, 905, t('playAgain'), {
      width: 460,
      height: 116,
      color: COLORS.player,
      fontSize: 46,
      onClick: () => this.go('Game'),
    })
      .popIn(450)
      .setEnabled(false);
    const menu = new Button(this, cx, 1050, t('menu'), {
      width: 300,
      height: 92,
      color: COLORS.player,
      filled: false,
      fontSize: 36,
      onClick: () => this.go('Menu'),
    })
      .popIn(550)
      .setEnabled(false);
    this.time.delayedCall(650, () => {
      again.setEnabled(true).breathe();
      menu.setEnabled(true);
    });

    new IconButton(this, GAME_WIDTH - 66, 66, 'sound', sfx.muted, () => sfx.toggleMuted());
    this.input.keyboard?.once('keydown-SPACE', () => this.go('Game'));
  }

  private celebrate(y: number): void {
    sfx.record();
    this.bg.flash(COLORS.orb);
    this.cameras.main.shake(200, 0.006);
    const colors = [COLORS.orb, COLORS.player, COLORS.hazard, COLORS.core, 0xffffff];
    const confetti = this.add.particles(0, 0, 'spark', {
      x: { min: 0, max: GAME_WIDTH },
      y: -20,
      lifespan: 2600,
      speedY: { min: 200, max: 420 },
      speedX: { min: -80, max: 80 },
      rotate: { start: 0, end: 720 },
      scale: { min: 0.8, max: 1.5 },
      gravityY: 120,
      tint: colors,
      quantity: 4,
      frequency: 30,
      blendMode: Phaser.BlendModes.ADD,
    });
    confetti.setDepth(40);
    this.time.delayedCall(1400, () => confetti.stop());
    const burst = this.add.particles(GAME_WIDTH / 2, y, 'dot', {
      speed: { min: 150, max: 520 },
      lifespan: 900,
      scale: { start: 0.8, end: 0 },
      tint: [COLORS.orb, 0xffffff],
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    });
    burst.explode(50);
    const glow = this.add
      .image(GAME_WIDTH / 2, y, 'glow')
      .setTint(COLORS.orb)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(5, 1.6)
      .setAlpha(0.6);
    this.tweens.add({ targets: glow, alpha: 0.15, duration: 700, yoyo: true, repeat: -1 });
  }

  private go(scene: 'Game' | 'Menu'): void {
    if (this.leaving) return;
    this.leaving = true;
    if (scene === 'Game') sfx.start();
    this.cameras.main.fadeOut(FEEL.fadeMs, 11, 16, 48);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(scene));
  }

  update(_t: number, deltaMs: number): void {
    this.bg.update(Math.min(deltaMs / 1000, 0.05));
  }
}
