import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { GameOverScene } from './scenes/GameOverScene';
import { installMobileGuards } from './utils/mobile';

installMobileGuards();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#0b1030',
  transparent: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    fullscreenTarget: 'game',
  },
  audio: { noAudio: true }, // all audio is synthesized in src/audio/Sfx.ts
  input: { activePointers: 3, mouse: { preventDefaultWheel: true } },
  render: { antialias: true, powerPreference: 'high-performance' },
  disableContextMenu: true,
  banner: false,
  scene: [BootScene, MenuScene, GameScene, GameOverScene],
});

if (import.meta.env.DEV) {
  (window as unknown as { __game: Phaser.Game }).__game = game;
}
