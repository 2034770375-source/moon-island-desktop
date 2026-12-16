import Phaser from 'phaser';
import { locations } from '../data';
import type { AppStore } from '../store';
import type { IslandLocationId } from '../types';

interface Destination {
  id: IslandLocationId;
  x: number;
  y: number;
}

const WORLD_WIDTH = 3200;
const WORLD_HEIGHT = 900;
const WALK_Y = 690;

export class IslandScene extends Phaser.Scene {
  private store: AppStore;
  private player!: Phaser.GameObjects.Container;
  private playerBody!: Phaser.GameObjects.Image;
  private rabbit!: Phaser.GameObjects.Image;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private destinationRings = new Map<IslandLocationId, Phaser.GameObjects.Arc>();
  private destinations: Destination[] = locations.map((location) => ({
    id: location.id,
    x: location.worldX,
    y: WALK_Y,
  }));
  private isTraveling = false;
  private activeTweens: Phaser.Tweens.Tween[] = [];
  private dayLight!: Phaser.GameObjects.Rectangle;

  constructor(store: AppStore) {
    super({ key: 'island' });
    this.store = store;
  }

  preload(): void {
    this.load.svg('island-world', 'assets/island-world.svg', { width: WORLD_WIDTH, height: WORLD_HEIGHT });
    this.load.svg('moon-child', 'assets/moon-child.svg', { width: 108, height: 150 });
    this.load.svg('moon-rabbit', 'assets/moon-rabbit.svg', { width: 82, height: 82 });
  }

  create(): void {
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBackgroundColor('#09071a');

    this.add.image(0, 0, 'island-world').setOrigin(0).setDepth(0);
    this.addNightLights();
    this.createHotspots();
    this.createPlayer();
    this.createDayLight();
    this.cameras.main.startFollow(this.player, true, 0.075, 0.075, 0, 42);
    this.cameras.main.fadeIn(700, 7, 5, 18);
    this.setTheme();
    this.scale.on('resize', () => this.setTheme(), this);
  }

  private addNightLights(): void {
    const lightPositions = [
      [530, 624],
      [1156, 638],
      [1752, 648],
      [2342, 627],
      [2900, 639],
    ];
    lightPositions.forEach(([x, y], index) => {
      const light = this.add.circle(x, y, index === 2 ? 38 : 26, 0xf4ca78, 0.08).setDepth(1);
      this.tweens.add({
        targets: light,
        alpha: { from: 0.04, to: 0.14 },
        scale: { from: 0.9, to: 1.14 },
        duration: 1800 + index * 190,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    });
  }

  private createHotspots(): void {
    locations.forEach((location, index) => {
      const ring = this.add
        .circle(location.worldX, location.worldX === 2904 ? 655 : 670, 56, 0xf1ca7d, 0.02)
        .setStrokeStyle(1.2, 0xf1ca7d, 0.22)
        .setDepth(3);
      this.tweens.add({
        targets: ring,
        scale: { from: 0.92, to: 1.16 },
        alpha: { from: 0.55, to: 0.16 },
        duration: 2200 + index * 180,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
      this.destinationRings.set(location.id, ring);

      const hit = this.add
        .rectangle(location.worldX, 580, 310, 250, 0xffffff, 0.001)
        .setInteractive({ useHandCursor: true })
        .setDepth(30);
      hit.on('pointerover', () => {
        ring.setStrokeStyle(2.5, 0xf8da93, 0.95);
        this.tweens.add({ targets: ring, scale: 1.28, duration: 180, ease: 'Quad.Out' });
        this.input.setDefaultCursor('pointer');
      });
      hit.on('pointerout', () => {
        ring.setStrokeStyle(1.2, 0xf1ca7d, 0.22);
        this.tweens.add({ targets: ring, scale: 1, duration: 180, ease: 'Quad.Out' });
        this.input.setDefaultCursor('default');
      });
      hit.on('pointerdown', () => this.travelTo(location.id));

      const plaque = this.add.container(location.worldX, 805).setDepth(20);
      const plate = this.add
        .rectangle(0, 0, index === 1 || index === 4 ? 186 : 168, 56, 0x12142b, 0.78)
        .setStrokeStyle(1, 0xf0d7a2, 0.22);
      const number = this.add
        .text(-68, -10, location.number, {
          fontFamily: '"Microsoft YaHei", sans-serif',
          fontSize: '12px',
          color: '#c9b9de',
          letterSpacing: 2,
        })
        .setOrigin(0, 0.5);
      const title = this.add
        .text(-35, -12, location.title, {
          fontFamily: '"Microsoft YaHei", sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#fff5de',
        })
        .setOrigin(0, 0.5);
      const subtitle = this.add
        .text(-35, 10, location.subtitle, {
          fontFamily: '"Microsoft YaHei", sans-serif',
          fontSize: '10px',
          color: '#c8bfd5',
        })
        .setOrigin(0, 0.5);
      plaque.add([plate, number, title, subtitle]);
    });
  }

  private createPlayer(): void {
    this.playerShadow = this.add.ellipse(0, 81, 74, 20, 0x070815, 0.55);
    this.playerBody = this.add.image(12, -36, 'moon-child').setOrigin(0.5, 1);
    this.rabbit = this.add.image(-48, 33, 'moon-rabbit').setOrigin(0.5, 1).setScale(0.72);
    this.player = this.add.container(830, WALK_Y, [this.playerShadow, this.playerBody, this.rabbit]).setDepth(40);

    this.tweens.add({
      targets: this.playerBody,
      y: { from: -36, to: -39 },
      angle: { from: -0.5, to: 0.5 },
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    this.tweens.add({
      targets: this.rabbit,
      y: { from: 33, to: 28 },
      duration: 780,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  private createDayLight(): void {
    this.dayLight = this.add
      .rectangle(0, 0, WORLD_WIDTH, WORLD_HEIGHT, 0xffe7ba, 0)
      .setOrigin(0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(15);
  }

  setTheme(): void {
    const day = this.store.snapshot.theme === 'day';
    this.dayLight.setAlpha(day ? 0.16 : 0);
    this.cameras.main.setBackgroundColor(day ? '#6f91a3' : '#09071a');
  }

  travelTo(locationId: IslandLocationId): void {
    if (this.isTraveling) return;
    const destination = this.destinations.find((item) => item.id === locationId);
    if (!destination) return;
    if (Math.abs(this.player.x - destination.x) < 8) {
      this.store.emit('travel:arrive', { location: locationId });
      return;
    }

    this.isTraveling = true;
    this.store.emit('travel:start', { location: locationId });
    this.activeTweens.forEach((tween) => tween.stop());
    this.activeTweens = [];
    this.destinationRings.forEach((ring) => ring.setStrokeStyle(1.2, 0xf1ca7d, 0.22));
    this.destinationRings.get(locationId)?.setStrokeStyle(3, 0xf8da93, 1);

    const direction = destination.x > this.player.x ? 1 : -1;
    this.playerBody.setFlipX(direction < 0);
    const distance = Math.abs(destination.x - this.player.x);
    const duration = Phaser.Math.Clamp(distance * 2.1, 850, 2600);
    const midY = WALK_Y + (Math.sin(destination.x * 0.01) + 1) * 20;
    const midX = this.player.x + (destination.x - this.player.x) * 0.52;

    const step = (x: number, y: number, time: number, onComplete?: () => void) => {
      const tween = this.tweens.add({
        targets: this.player,
        x,
        y,
        duration: time,
        ease: 'Sine.InOut',
        onStart: () => {
          this.tweens.add({
            targets: [this.playerBody, this.rabbit],
            angle: { from: -2.2, to: 2.2 },
            duration: 120,
            yoyo: true,
            repeat: Math.max(2, Math.round(time / 240)),
          });
        },
        onComplete,
      });
      this.activeTweens.push(tween);
    };

    step(midX, midY, duration * 0.45, () => {
      step(destination.x, destination.y, duration * 0.55, () => {
        this.isTraveling = false;
        this.playerBody.setFlipX(false);
        this.store.emit('travel:arrive', { location: locationId });
      });
    });
  }
}

