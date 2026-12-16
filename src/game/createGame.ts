import Phaser from 'phaser';
import type { AppStore } from '../store';
import { IslandScene } from './IslandScene';

export function createGame(parent: HTMLElement, store: AppStore): { game: Phaser.Game; scene: IslandScene } {
  const scene = new IslandScene(store);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 1600,
    height: 900,
    backgroundColor: '#09071a',
    transparent: false,
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: false,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 1600,
      height: 900,
    },
    input: {
      activePointers: 3,
      windowEvents: false,
    },
    scene,
  });
  return { game, scene };
}

