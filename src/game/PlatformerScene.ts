import Phaser from 'phaser';
import { soundEngine } from '../audio/soundEngine';
import {
  GameHudState,
  LevelData,
  THEME_CONFIG,
  TILE_SIZE,
  TileType,
} from '../types/level';
import { registerPhaserTextures } from './textures';

export interface VirtualControlsState {
  left: boolean;
  right: boolean;
  jump: boolean;
  sprint: boolean;
}

interface EnemyEntity {
  sprite: Phaser.Physics.Arcade.Sprite;
  kind: 'meatball' | 'chili' | 'garlic';
  speed: number;
  baseY: number;
  phase: number;
  dead: boolean;
}

interface BlockMeta {
  type: TileType;
  used: boolean;
  bouncing: boolean;
}

export class PlatformerScene extends Phaser.Scene {
  private levelData!: LevelData;
  private onHudUpdate?: (hud: GameHudState) => void;

  private player!: Phaser.Physics.Arcade.Sprite;
  private sauceHalo!: Phaser.GameObjects.Arc;
  private spawnX = 96;
  private spawnY = 384;

  private solidGroup!: Phaser.Physics.Arcade.StaticGroup;
  private bridgeGroup!: Phaser.Physics.Arcade.StaticGroup;
  private spikeGroup!: Phaser.Physics.Arcade.StaticGroup;
  private coinGroup!: Phaser.Physics.Arcade.Group;
  private sauceGroup!: Phaser.Physics.Arcade.Group;
  private goalSprite?: Phaser.Physics.Arcade.Image;

  private blockMetaMap = new Map<Phaser.Physics.Arcade.Sprite, BlockMeta>();
  private enemies: EnemyEntity[] = [];

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private keyShift!: Phaser.Input.Keyboard.Key;
  private keyZ!: Phaser.Input.Keyboard.Key;
  private keyP!: Phaser.Input.Keyboard.Key;
  private keyR!: Phaser.Input.Keyboard.Key;

  private virtualControls: VirtualControlsState = {
    left: false,
    right: false,
    jump: false,
    sprint: false,
  };
  private prevVirtualJump = false;

  // Physics feel timers
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private invulnBlinkTimer = 0;
  private walkAnimTimer = 0;
  private walkFrameToggle = false;

  // Game state
  private hudState: GameHudState = {
    score: 0,
    coins: 0,
    lives: 3,
    timeLeft: 180,
    sauceRemaining: 0,
    sauceDuration: 10,
    gameState: 'PLAYING',
    stompCombo: 0,
  };
  private timerAccumulator = 0;
  private sauceParticleTimer = 0;
  private clouds: Array<{ img: Phaser.GameObjects.Image; speed: number }> = [];

  constructor() {
    super('PlatformerScene');
  }

  public init(data: { level: LevelData; onHudUpdate?: (hud: GameHudState) => void }): void {
    this.levelData = data.level;
    this.onHudUpdate = data.onHudUpdate;
    this.blockMetaMap.clear();
    this.enemies = [];
    this.clouds = [];
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.invulnBlinkTimer = 0;
    this.timerAccumulator = 0;
    this.sauceParticleTimer = 0;
    this.prevVirtualJump = false;

    this.hudState = {
      score: 0,
      coins: 0,
      lives: 3,
      timeLeft: this.levelData.timeLimit || 180,
      sauceRemaining: 0,
      sauceDuration: 10,
      gameState: 'PLAYING',
      stompCombo: 0,
    };
    soundEngine.stopSauceMusic();
  }

  public setVirtualControls(next: Partial<VirtualControlsState>): void {
    this.virtualControls = { ...this.virtualControls, ...next };
  }

  public togglePause(): void {
    if (this.hudState.gameState === 'PLAYING') {
      this.hudState.gameState = 'PAUSED';
      this.physics.pause();
      soundEngine.stopSauceMusic();
      this.emitHud();
    } else if (this.hudState.gameState === 'PAUSED') {
      this.hudState.gameState = 'PLAYING';
      this.physics.resume();
      if (this.hudState.sauceRemaining > 0) {
        soundEngine.startSauceMusic();
      }
      this.emitHud();
    }
  }

  public restartLevel(): void {
    soundEngine.stopSauceMusic();
    this.scene.restart({ level: this.levelData, onHudUpdate: this.onHudUpdate });
  }

  public create(): void {
    registerPhaserTextures(this, this.levelData.theme);

    const worldW = this.levelData.width * TILE_SIZE;
    const worldH = this.levelData.height * TILE_SIZE;
    this.physics.world.setBounds(0, 0, worldW, worldH + 128);

    this.drawBackground(worldW, worldH);

    this.solidGroup = this.physics.add.staticGroup();
    this.bridgeGroup = this.physics.add.staticGroup();
    this.spikeGroup = this.physics.add.staticGroup();
    this.coinGroup = this.physics.add.group({ allowGravity: false, immovable: true });
    this.sauceGroup = this.physics.add.group({ bounceY: 0.55, bounceX: 1, collideWorldBounds: true });

    this.buildLevelGeometry();
    this.createPlayer();
    this.setupCollisions();
    this.setupInputs();

    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.15, -60, 0);

    this.emitHud();
  }

  private drawBackground(worldW: number, worldH: number): void {
    const theme = THEME_CONFIG[this.levelData.theme];

    // Sky vertical gradient
    const sky = this.add.graphics();
    sky.fillGradientStyle(
      Phaser.Display.Color.HexStringToColor(theme.skyTop).color,
      Phaser.Display.Color.HexStringToColor(theme.skyTop).color,
      Phaser.Display.Color.HexStringToColor(theme.skyBottom).color,
      Phaser.Display.Color.HexStringToColor(theme.skyBottom).color,
      1
    );
    sky.fillRect(0, 0, 960, worldH);
    sky.setScrollFactor(0);
    sky.setDepth(-30);

    // Distant rolling hills (parallax)
    const hills = this.add.graphics();
    const hillColor = Phaser.Display.Color.HexStringToColor(theme.hillColor).color;
    const hillHighlight = Phaser.Display.Color.HexStringToColor(theme.hillHighlight).color;
    for (let hx = 80; hx < worldW; hx += 340) {
      const r = 110 + ((hx * 17) % 60);
      hills.fillStyle(hillColor, 0.85);
      hills.fillCircle(hx, worldH, r);
      hills.fillStyle(hillHighlight, 0.45);
      hills.fillCircle(hx - 14, worldH + 6, r * 0.72);
    }
    hills.setScrollFactor(0.35);
    hills.setDepth(-20);

    // Drifting clouds
    for (let cx = 60; cx < worldW; cx += 220) {
      const cy = 48 + ((cx * 13) % 130);
      const cloud = this.add.image(cx, cy, 'bg-cloud');
      cloud.setAlpha(this.levelData.theme === 'fortress' ? 0.22 : 0.82);
      cloud.setScrollFactor(0.55);
      cloud.setDepth(-15);
      this.clouds.push({ img: cloud, speed: 6 + (cx % 7) });
    }
  }

  private buildLevelGeometry(): void {
    const { grid, width, height } = this.levelData;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const tile = grid[y][x] as TileType;
        const px = x * TILE_SIZE + TILE_SIZE / 2;
        const py = y * TILE_SIZE + TILE_SIZE / 2;

        switch (tile) {
          case TileType.GROUND: {
            const b = this.solidGroup.create(px, py, 'tile-ground') as Phaser.Physics.Arcade.Sprite;
            this.blockMetaMap.set(b, { type: TileType.GROUND, used: false, bouncing: false });
            break;
          }
          case TileType.BRICK: {
            const b = this.solidGroup.create(px, py, 'tile-brick') as Phaser.Physics.Arcade.Sprite;
            this.blockMetaMap.set(b, { type: TileType.BRICK, used: false, bouncing: false });
            break;
          }
          case TileType.QUESTION_COIN: {
            const b = this.solidGroup.create(px, py, 'tile-q-coin') as Phaser.Physics.Arcade.Sprite;
            this.blockMetaMap.set(b, { type: TileType.QUESTION_COIN, used: false, bouncing: false });
            break;
          }
          case TileType.QUESTION_SAUCE: {
            const b = this.solidGroup.create(px, py, 'tile-q-sauce') as Phaser.Physics.Arcade.Sprite;
            this.blockMetaMap.set(b, { type: TileType.QUESTION_SAUCE, used: false, bouncing: false });
            break;
          }
          case TileType.PIPE_TOP: {
            const b = this.solidGroup.create(px, py, 'tile-pipe-top') as Phaser.Physics.Arcade.Sprite;
            this.blockMetaMap.set(b, { type: TileType.PIPE_TOP, used: false, bouncing: false });
            break;
          }
          case TileType.PIPE_BODY: {
            const b = this.solidGroup.create(px, py, 'tile-pipe-body') as Phaser.Physics.Arcade.Sprite;
            this.blockMetaMap.set(b, { type: TileType.PIPE_BODY, used: false, bouncing: false });
            break;
          }
          case TileType.BRIDGE: {
            const br = this.bridgeGroup.create(px, py - 10, 'tile-bridge') as Phaser.Physics.Arcade.Sprite;
            br.setDisplaySize(TILE_SIZE, 12);
            br.refreshBody();
            break;
          }
          case TileType.SPIKE: {
            const sp = this.spikeGroup.create(px, py + 4, 'tile-spike') as Phaser.Physics.Arcade.Sprite;
            sp.setSize(24, 20);
            sp.setOffset(4, 12);
            break;
          }
          case TileType.COIN: {
            const coin = this.coinGroup.create(px, py, 'tile-coin') as Phaser.Physics.Arcade.Sprite;
            this.tweens.add({
              targets: coin,
              y: py - 4,
              duration: 700,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut',
              delay: (x * 70) % 600,
            });
            break;
          }
          case TileType.SAUCE: {
            const sauce = this.sauceGroup.create(px, py, 'tile-sauce') as Phaser.Physics.Arcade.Sprite;
            sauce.setBounce(0, 0.35);
            sauce.setVelocityX(0);
            sauce.setSize(22, 26);
            break;
          }
          case TileType.ENEMY_MEATBALL: {
            this.spawnEnemy(px, py, 'meatball');
            break;
          }
          case TileType.ENEMY_CHILI: {
            this.spawnEnemy(px, py, 'chili');
            break;
          }
          case TileType.ENEMY_GARLIC: {
            this.spawnEnemy(px, py, 'garlic');
            break;
          }
          case TileType.SPAWN: {
            this.spawnX = px;
            this.spawnY = py - 2;
            break;
          }
          case TileType.GOAL: {
            // Goal flagpole sits rooted on bottom of this tile
            const bottomY = (y + 1) * TILE_SIZE;
            const flag = this.physics.add.staticImage(px + 16, bottomY - 80, 'goal-flagpole');
            flag.setSize(20, 152);
            flag.setOffset(6, 4);
            flag.setDepth(5);
            this.goalSprite = flag;
            break;
          }
          default:
            break;
        }
      }
    }
  }

  private spawnEnemy(x: number, y: number, kind: 'meatball' | 'chili' | 'garlic'): void {
    const tex =
      kind === 'meatball' ? 'tile-meatball' : kind === 'chili' ? 'tile-chili' : 'tile-garlic';
    const sprite = this.physics.add.sprite(x, y, tex);
    sprite.setDepth(8);
    sprite.setSize(24, 24);
    sprite.setOffset(4, 6);
    sprite.setCollideWorldBounds(true);

    const speed = kind === 'chili' ? -105 : kind === 'garlic' ? -68 : -65;
    sprite.setVelocityX(speed);

    if (kind === 'garlic') {
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
    }

    this.enemies.push({
      sprite,
      kind,
      speed: Math.abs(speed),
      baseY: y,
      phase: (x * 0.05) % (Math.PI * 2),
      dead: false,
    });
  }

  private createPlayer(): void {
    this.sauceHalo = this.add.circle(this.spawnX, this.spawnY, 22, 0xef4444, 0.32);
    this.sauceHalo.setStrokeStyle(2, 0xfacc15, 0.9);
    this.sauceHalo.setVisible(false);
    this.sauceHalo.setDepth(9);

    this.player = this.physics.add.sprite(this.spawnX, this.spawnY, 'player-idle');
    this.player.setDepth(10);
    this.player.setSize(20, 28);
    this.player.setOffset(6, 4);
    this.player.setMaxVelocity(390, 820);
    this.player.setCollideWorldBounds(true);
  }

  private setupCollisions(): void {
    // Player vs Solid Blocks (with head-bump detection)
    this.physics.add.collider(this.player, this.solidGroup, (pObj, bObj) => {
      const player = pObj as Phaser.Physics.Arcade.Sprite;
      const block = bObj as Phaser.Physics.Arcade.Sprite;
      const body = player.body as Phaser.Physics.Arcade.Body;

      // Check if player bumped block from underneath
      if (body.blocked.up && player.y > block.y + 12) {
        this.handleBlockBump(block);
      }
    });

    // Player vs One-way Bridges
    this.physics.add.collider(
      this.player,
      this.bridgeGroup,
      undefined,
      (pObj, brObj) => {
        const player = pObj as Phaser.Physics.Arcade.Sprite;
        const bridge = brObj as Phaser.Physics.Arcade.Sprite;
        const pBody = player.body as Phaser.Physics.Arcade.Body;
        const brBody = bridge.body as Phaser.Physics.Arcade.StaticBody;
        return pBody.velocity.y >= 0 && pBody.prev.y + pBody.height <= brBody.y + 8;
      }
    );

    // Player vs Coins
    this.physics.add.overlap(this.player, this.coinGroup, (_p, cObj) => {
      const coin = cObj as Phaser.Physics.Arcade.Sprite;
      coin.destroy();
      this.hudState.coins += 1;
      this.hudState.score += 100;
      soundEngine.playCoin();
      this.spawnFloatingText(coin.x, coin.y - 10, '+100', '#FACC15');
      this.emitHud();
    });

    // Sauce Bottles vs Terrain
    this.physics.add.collider(this.sauceGroup, this.solidGroup);
    this.physics.add.collider(this.sauceGroup, this.bridgeGroup);

    // Player vs Tomato Sauce Power-Up!
    this.physics.add.overlap(this.player, this.sauceGroup, (_p, sObj) => {
      const bottle = sObj as Phaser.Physics.Arcade.Sprite;
      bottle.destroy();
      this.activateTomatoSauce();
    });

    // Player vs Fork Spikes
    this.physics.add.overlap(this.player, this.spikeGroup, () => {
      if (this.hudState.sauceRemaining > 0) return;
      this.damagePlayer('Ouch! Watch out for those fork spikes!');
    });

    // Enemies vs Terrain & Each Other
    const enemySprites = this.enemies.map((e) => e.sprite);
    this.physics.add.collider(enemySprites, this.solidGroup);
    this.physics.add.collider(enemySprites, this.bridgeGroup);

    this.physics.add.overlap(this.player, enemySprites, (_p, eObj) => {
      const eSprite = eObj as Phaser.Physics.Arcade.Sprite;
      const entity = this.enemies.find((e) => e.sprite === eSprite);
      if (!entity || entity.dead || this.hudState.gameState !== 'PLAYING') return;

      // Invincible Tomato Sauce Smash!
      if (this.hudState.sauceRemaining > 0) {
        this.smashEnemyWithSauce(entity);
        return;
      }

      const pBody = this.player.body as Phaser.Physics.Arcade.Body;
      const eBody = eSprite.body as Phaser.Physics.Arcade.Body;
      const isStomping =
        pBody.velocity.y > 40 && pBody.bottom <= eBody.top + 16 && entity.kind !== 'chili';

      if (isStomping) {
        this.stompEnemy(entity);
      } else {
        this.damagePlayer(
          entity.kind === 'chili'
            ? 'Too spicy! Grab Tomato Sauce to smash Spiky Chilis!'
            : 'Bumped by a grumpy ingredient!'
        );
      }
    });

    // Goal Flagpole
    if (this.goalSprite) {
      this.physics.add.overlap(this.player, this.goalSprite, () => {
        if (this.hudState.gameState === 'PLAYING') {
          this.triggerVictory();
        }
      });
    }
  }

  private setupInputs(): void {
    if (!this.input.keyboard) return;
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyShift = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.keyZ = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    this.keyP = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.keyR = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);

    this.keyP.on('down', () => this.togglePause());
    this.keyR.on('down', () => {
      if (this.hudState.gameState !== 'READY') {
        this.restartLevel();
      }
    });
  }

  private handleBlockBump(block: Phaser.Physics.Arcade.Sprite): void {
    const meta = this.blockMetaMap.get(block);
    if (!meta || meta.bouncing) return;

    if (meta.type === TileType.BRICK) {
      soundEngine.playBrickBreak();
      this.hudState.score += 50;
      this.spawnCrumbBurst(block.x, block.y);
      this.blockMetaMap.delete(block);
      block.destroy();
      this.emitHud();
      return;
    }

    if (meta.type === TileType.QUESTION_COIN || meta.type === TileType.QUESTION_SAUCE) {
      if (meta.used) {
        soundEngine.playBump();
        return;
      }

      meta.used = true;
      meta.bouncing = true;
      block.setTexture('tile-q-used');

      this.tweens.add({
        targets: block,
        y: block.y - 7,
        duration: 85,
        yoyo: true,
        onComplete: () => {
          meta.bouncing = false;
        },
      });

      if (meta.type === TileType.QUESTION_COIN) {
        soundEngine.playCoin();
        this.hudState.coins += 1;
        this.hudState.score += 100;
        const popCoin = this.add.image(block.x, block.y - 20, 'tile-coin');
        this.tweens.add({
          targets: popCoin,
          y: block.y - 54,
          alpha: 0,
          duration: 420,
          ease: 'Quad.easeOut',
          onComplete: () => popCoin.destroy(),
        });
        this.spawnFloatingText(block.x, block.y - 26, '+100', '#FACC15');
        this.emitHud();
      } else {
        soundEngine.playPowerupSpawn();
        const bottle = this.sauceGroup.create(
          block.x,
          block.y - TILE_SIZE,
          'tile-sauce'
        ) as Phaser.Physics.Arcade.Sprite;
        bottle.setSize(22, 26);
        bottle.setBounce(1, 0.45);
        bottle.setVelocity(95, -220);
      }
      return;
    }

    soundEngine.playBump();
  }

  private activateTomatoSauce(): void {
    this.hudState.sauceRemaining = this.hudState.sauceDuration;
    this.hudState.score += 500;
    this.hudState.stompCombo = 0;
    soundEngine.playSaucePowerup();
    this.spawnFloatingText(this.player.x, this.player.y - 24, 'TOMATO SAUCE!', '#EF4444');
    this.cameras.main.flash(180, 239, 68, 68, false);
    this.emitHud();
  }

  private stompEnemy(entity: EnemyEntity): void {
    entity.dead = true;
    const s = entity.sprite;
    (s.body as Phaser.Physics.Arcade.Body).enable = false;
    s.setScale(1.15, 0.35);
    s.setY(s.y + 8);
    soundEngine.playStomp();

    // Bounce player up
    this.player.setVelocityY(-400);
    this.hudState.stompCombo += 1;
    const pts = 100 * Math.min(8, this.hudState.stompCombo);
    this.hudState.score += pts;
    this.spawnFloatingText(s.x, s.y - 14, `+${pts}`, '#FDE047');
    this.emitHud();

    this.time.delayedCall(350, () => s.destroy());
  }

  private smashEnemyWithSauce(entity: EnemyEntity): void {
    entity.dead = true;
    const s = entity.sprite;
    const body = s.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true);
    body.checkCollision.none = true;
    const dir = s.x >= this.player.x ? 1 : -1;
    s.setVelocity(dir * 210, -340);
    s.setAngularVelocity(dir * 540);

    soundEngine.playSauceSmash();
    this.hudState.stompCombo += 1;
    const pts = 200 * Math.pow(2, Math.min(4, this.hudState.stompCombo - 1));
    this.hudState.score += pts;
    this.spawnSauceBurst(s.x, s.y);
    this.spawnFloatingText(s.x, s.y - 16, `+${pts}`, '#EF4444');
    this.emitHud();

    this.time.delayedCall(1000, () => s.destroy());
  }

  private damagePlayer(reason: string): void {
    if (this.invulnBlinkTimer > 0 || this.hudState.gameState !== 'PLAYING') return;

    soundEngine.playHurt();
    this.hudState.lives -= 1;
    this.hudState.sauceRemaining = 0;
    this.hudState.stompCombo = 0;
    this.cameras.main.shake(180, 0.01);

    if (this.hudState.lives <= 0) {
      this.hudState.lives = 0;
      this.hudState.gameState = 'GAME_OVER';
      this.hudState.endReason = reason;
      this.physics.pause();
      soundEngine.playGameOver();
      this.emitHud();
      return;
    }

    // Respawn at start with temporary blink protection
    this.player.setPosition(this.spawnX, this.spawnY);
    this.player.setVelocity(0, 0);
    this.invulnBlinkTimer = 1.6;
    this.spawnFloatingText(this.spawnX, this.spawnY - 24, 'TRY AGAIN!', '#FCA5A5');
    this.emitHud();
  }

  private triggerVictory(): void {
    this.hudState.gameState = 'CLEARED';
    soundEngine.playVictory();
    this.physics.pause();

    const timeBonus = Math.max(0, Math.floor(this.hudState.timeLeft) * 10);
    this.hudState.score += timeBonus + 1000;

    if (this.goalSprite) {
      const baseY = this.goalSprite.y + 62;
      this.tweens.add({
        targets: this.player,
        x: this.goalSprite.x - 10,
        y: baseY,
        duration: 450,
        ease: 'Quad.easeOut',
      });
      this.spawnVictoryConfetti(this.goalSprite.x, this.goalSprite.y - 40);
    }

    this.emitHud();
  }

  private spawnCrumbBurst(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const p = this.add.image(x, y, 'particle-crumb');
      const vx = Phaser.Math.Between(-90, 90);
      const vy = Phaser.Math.Between(-150, -50);
      this.tweens.add({
        targets: p,
        x: x + vx * 0.45,
        y: y + vy * 0.45 + 60,
        alpha: 0,
        duration: 420,
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnSauceBurst(x: number, y: number): void {
    for (let i = 0; i < 8; i++) {
      const key = i % 2 === 0 ? 'particle-sauce' : 'particle-gold';
      const p = this.add.image(x, y, key);
      const angle = (Math.PI * 2 * i) / 8;
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * 44,
        y: y + Math.sin(angle) * 44,
        alpha: 0,
        scale: 0.4,
        duration: 360,
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnVictoryConfetti(x: number, y: number): void {
    const keys = ['particle-sauce', 'particle-gold', 'particle-white'];
    for (let i = 0; i < 24; i++) {
      const p = this.add.image(x, y, keys[i % keys.length]);
      p.setDepth(30);
      const tx = x + Phaser.Math.Between(-140, 140);
      const ty = y + Phaser.Math.Between(-110, 80);
      this.tweens.add({
        targets: p,
        x: tx,
        y: ty,
        alpha: 0,
        duration: Phaser.Math.Between(700, 1200),
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const label = this.add.text(x, y, text, {
      fontFamily: '"Bricolage Grotesque", sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color,
      stroke: '#0F172A',
      strokeThickness: 3,
    });
    label.setOrigin(0.5);
    label.setDepth(25);
    this.tweens.add({
      targets: label,
      y: y - 28,
      alpha: 0,
      duration: 650,
      ease: 'Quad.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private emitHud(): void {
    if (this.onHudUpdate) {
      this.onHudUpdate({ ...this.hudState });
    }
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);

    // Drift background clouds subtly even when paused/cleared
    const worldW = this.levelData.width * TILE_SIZE;
    for (const c of this.clouds) {
      c.img.x += c.speed * dt;
      if (c.img.x > worldW + 80) c.img.x = -80;
    }

    if (this.hudState.gameState !== 'PLAYING') return;

    // Level countdown timer
    this.timerAccumulator += dt;
    if (this.timerAccumulator >= 1) {
      this.timerAccumulator -= 1;
      this.hudState.timeLeft = Math.max(0, this.hudState.timeLeft - 1);
      this.emitHud();
      if (this.hudState.timeLeft <= 0) {
        this.damagePlayer('Time ran out before reaching the Colander Goal!');
        this.hudState.timeLeft = this.levelData.timeLimit || 180;
        return;
      }
    }

    // Tomato Sauce Invincibility countdown
    if (this.hudState.sauceRemaining > 0) {
      this.hudState.sauceRemaining = Math.max(0, this.hudState.sauceRemaining - dt);
      this.sauceHalo.setVisible(true);
      this.sauceHalo.setPosition(this.player.x, this.player.y);
      const pulse = 1 + Math.sin(_time * 0.025) * 0.14;
      this.sauceHalo.setScale(pulse);

      // Flash tint between fiery tomato red and gold
      const flashIdx = Math.floor(_time / 70) % 3;
      this.player.setTint(
        flashIdx === 0 ? 0xff4d4d : flashIdx === 1 ? 0xfacc15 : 0xffffff
      );

      this.sauceParticleTimer += dt;
      if (this.sauceParticleTimer >= 0.06) {
        this.sauceParticleTimer = 0;
        const p = this.add.image(
          this.player.x + Phaser.Math.Between(-8, 8),
          this.player.y + Phaser.Math.Between(-6, 10),
          Math.random() > 0.4 ? 'particle-sauce' : 'particle-gold'
        );
        p.setDepth(8);
        this.tweens.add({
          targets: p,
          y: p.y + 14,
          alpha: 0,
          scale: 0.3,
          duration: 280,
          onComplete: () => p.destroy(),
        });
      }

      if (this.hudState.sauceRemaining <= 0) {
        this.hudState.sauceRemaining = 0;
        this.hudState.stompCombo = 0;
        this.sauceHalo.setVisible(false);
        this.player.clearTint();
        soundEngine.stopSauceMusic();
      }
      // Periodic HUD sync for smooth bar
      if (Math.floor((this.hudState.sauceRemaining + dt) * 10) !== Math.floor(this.hudState.sauceRemaining * 10)) {
        this.emitHud();
      }
    } else {
      this.sauceHalo.setVisible(false);
    }

    // Post-hurt blink invulnerability
    if (this.invulnBlinkTimer > 0) {
      this.invulnBlinkTimer = Math.max(0, this.invulnBlinkTimer - dt);
      this.player.setAlpha(Math.floor(_time / 65) % 2 === 0 ? 0.35 : 1);
      if (this.invulnBlinkTimer === 0) {
        this.player.setAlpha(1);
      }
    }

    this.updatePlayerMovement(dt);
    this.updateEnemies(_time);

    // Pit fall check
    const worldH = this.levelData.height * TILE_SIZE;
    if (this.player.y > worldH + 28) {
      this.damagePlayer('Fell into the boiling marinara pit!');
    }
  }

  private updatePlayerMovement(dt: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;

    if (onGround) {
      this.coyoteTimer = 0.11;
      this.hudState.stompCombo = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    const leftDown =
      (this.cursors?.left?.isDown ?? false) ||
      (this.keyA?.isDown ?? false) ||
      this.virtualControls.left;
    const rightDown =
      (this.cursors?.right?.isDown ?? false) ||
      (this.keyD?.isDown ?? false) ||
      this.virtualControls.right;
    const sprintDown =
      (this.keyShift?.isDown ?? false) ||
      (this.keyZ?.isDown ?? false) ||
      this.virtualControls.sprint;

    const jumpJustPressed =
      (this.cursors?.up ? Phaser.Input.Keyboard.JustDown(this.cursors.up) : false) ||
      (this.keyW ? Phaser.Input.Keyboard.JustDown(this.keyW) : false) ||
      (this.keySpace ? Phaser.Input.Keyboard.JustDown(this.keySpace) : false) ||
      (this.virtualControls.jump && !this.prevVirtualJump);

    const jumpHeld =
      (this.cursors?.up?.isDown ?? false) ||
      (this.keyW?.isDown ?? false) ||
      (this.keySpace?.isDown ?? false) ||
      this.virtualControls.jump;

    this.prevVirtualJump = this.virtualControls.jump;

    if (jumpJustPressed) {
      this.jumpBufferTimer = 0.12;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    const sauceBonus = this.hudState.sauceRemaining > 0 ? 55 : 0;
    const maxSpeed = (sprintDown ? 295 : 225) + sauceBonus;
    const accel = onGround ? 1450 : 980;
    const friction = onGround ? 1500 : 280;

    if (leftDown && !rightDown) {
      this.player.setFlipX(true);
      if (body.velocity.x > 40) {
        body.setAccelerationX(-accel * 1.45);
      } else {
        body.setAccelerationX(-accel);
      }
      if (body.velocity.x < -maxSpeed) body.setVelocityX(-maxSpeed);
    } else if (rightDown && !leftDown) {
      this.player.setFlipX(false);
      if (body.velocity.x < -40) {
        body.setAccelerationX(accel * 1.45);
      } else {
        body.setAccelerationX(accel);
      }
      if (body.velocity.x > maxSpeed) body.setVelocityX(maxSpeed);
    } else {
      body.setAccelerationX(0);
      if (Math.abs(body.velocity.x) <= friction * dt) {
        body.setVelocityX(0);
      } else {
        body.setVelocityX(body.velocity.x - Math.sign(body.velocity.x) * friction * dt);
      }
    }

    // Execute buffered + coyote jump
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      const jumpPower = this.hudState.sauceRemaining > 0 ? -575 : -540;
      body.setVelocityY(jumpPower);
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      soundEngine.playJump();
    }

    // Variable jump height cut
    if (!jumpHeld && body.velocity.y < -190) {
      body.setVelocityY(body.velocity.y * 0.62);
    }

    // Animation pose selection
    if (!onGround) {
      this.player.setTexture('player-jump');
    } else if (Math.abs(body.velocity.x) > 25) {
      this.walkAnimTimer += dt * (sprintDown ? 13 : 9);
      if (this.walkAnimTimer >= 1) {
        this.walkAnimTimer = 0;
        this.walkFrameToggle = !this.walkFrameToggle;
      }
      this.player.setTexture(this.walkFrameToggle ? 'player-walk1' : 'player-walk2');
    } else {
      this.player.setTexture('player-idle');
    }
  }

  private updateEnemies(timeMs: number): void {
    const worldW = this.levelData.width * TILE_SIZE;

    for (const e of this.enemies) {
      if (e.dead) continue;
      const body = e.sprite.body as Phaser.Physics.Arcade.Body;

      if (body.blocked.left) {
        e.sprite.setVelocityX(e.speed);
        e.sprite.setFlipX(true);
      } else if (body.blocked.right) {
        e.sprite.setVelocityX(-e.speed);
        e.sprite.setFlipX(false);
      }

      if (e.sprite.x <= 18) {
        e.sprite.setVelocityX(e.speed);
      } else if (e.sprite.x >= worldW - 18) {
        e.sprite.setVelocityX(-e.speed);
      }

      if (e.kind === 'garlic') {
        e.sprite.y = e.baseY + Math.sin(timeMs * 0.004 + e.phase) * 18;
      } else if (e.kind === 'meatball' && body.blocked.down) {
        // Keep meatballs patrolling safely on ledges instead of walking off pits
        const lookX = e.sprite.x + Math.sign(body.velocity.x || 1) * 18;
        const tx = Math.floor(lookX / TILE_SIZE);
        const ty = Math.floor((body.bottom + 6) / TILE_SIZE);
        if (
          tx >= 0 &&
          tx < this.levelData.width &&
          ty >= 0 &&
          ty < this.levelData.height
        ) {
          const tileBelow = this.levelData.grid[ty][tx] as TileType;
          const isSolidBelow =
            tileBelow === TileType.GROUND ||
            tileBelow === TileType.BRICK ||
            tileBelow === TileType.QUESTION_COIN ||
            tileBelow === TileType.QUESTION_SAUCE ||
            tileBelow === TileType.PIPE_TOP ||
            tileBelow === TileType.PIPE_BODY ||
            tileBelow === TileType.BRIDGE;
          if (!isSolidBelow) {
            e.sprite.setVelocityX(-body.velocity.x);
          }
        }
      }
    }
  }
}
