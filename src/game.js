export const W = 640;
export const H = 352;
export const PLAYER_Y = 304;
export const POINTS = [100, 200, 300];
export const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

export class Game {
  constructor(onEvent = () => {}, random = Math.random) {
    this.onEvent = onEvent;
    this.random = random;
    this.reset();
  }

  reset() {
    this.state = 'ready';
    this.score = 0;
    this.wave = 1;
    this.lives = 3;
    this.player = { x: W / 2, lean: 0, cooldown: 0, shield: 0 };
    this.shots = [];
    this.hostile = [];
    this.clock = 0;
    this.spawnFormation();
  }

  spawnFormation() {
    const columns = Math.min(7 + Math.floor((this.wave - 1) / 3), 10);
    this.enemies = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < columns; col++) {
        this.enemies.push({
          x: W / 2 + (col - (columns - 1) / 2) * 44,
          y: 33 + row * 28,
          col, type: 2 - row
        });
      }
    }
    this.initialCount = this.enemies.length;
    this.direction = this.wave % 2 ? 1 : -1;
    this.entry = 1.05;
    this.nextFire = 1.25;
    this.waveWait = 0;
    this.shots.length = 0;
    this.hostile.length = 0;
  }

  start() {
    this.reset();
    this.state = 'playing';
    this.onEvent('start');
    this.onEvent('wave');
  }

  pause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.onEvent('pause');
    }
  }

  resume() {
    if (this.state === 'paused') {
      this.state = 'playing';
      this.onEvent('resume');
    }
  }

  end(reason) {
    this.state = 'over';
    this.onEvent('over', { reason });
  }

  hit() {
    if (this.player.shield > 0) return;
    this.lives--;
    this.player.shield = 2.2;
    this.hostile.length = 0;
    this.onEvent('hit', { x: this.player.x, y: PLAYER_Y });
    if (!this.lives) this.end('ship');
  }

  update(dt, input) {
    if (this.state !== 'playing') return;
    this.clock += dt;
    const player = this.player;
    const axis = input.target == null ? Number(input.right) - Number(input.left)
      : clamp((input.target - player.x) / (264 * dt), -1, 1);
    player.x = clamp(player.x + axis * 264 * dt, 18, W - 18);
    player.lean += (axis - player.lean) * Math.min(1, dt * 13);
    player.shield = Math.max(0, player.shield - dt);
    player.cooldown = Math.max(0, player.cooldown - dt);
    this.entry = Math.max(0, this.entry - dt);

    if (this.waveWait > 0) {
      this.waveWait -= dt;
      if (this.waveWait <= 0) {
        this.wave++;
        this.spawnFormation();
        this.onEvent('wave');
      }
      return;
    }
    if (input.fire && player.cooldown <= 0) {
      this.shots.push({ x: player.x, y: PLAYER_Y - 15 });
      player.cooldown = 0.175;
      this.onEvent('shot', { x: player.x, y: PLAYER_Y - 17 });
    }
    if (this.entry === 0) this.moveEnemies(dt);
    if (this.state !== 'playing') return;

    const offset = this.entryOffset;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const shot = this.shots[i];
      const previousY = shot.y;
      shot.y -= 315 * dt;
      const hit = this.enemies.findLastIndex(e => Math.abs(e.x - shot.x) <= 11
        && shot.y <= e.y + offset + 8 && previousY >= e.y + offset - 8 && e.y + offset > 2);
      if (hit !== -1) {
        const [enemy] = this.enemies.splice(hit, 1);
        const points = POINTS[enemy.type];
        this.score += points;
        this.onEvent('kill', { ...enemy, y: enemy.y + offset, points });
      }
      if (hit !== -1 || shot.y < -10) this.shots.splice(i, 1);
    }

    for (let i = this.hostile.length - 1; i >= 0; i--) {
      const shot = this.hostile[i];
      shot.y += shot.vy * dt;
      shot.x += shot.vx * dt;
      if (Math.abs(shot.y - PLAYER_Y) < 10 && Math.abs(shot.x - player.x) < 9 && player.shield <= 0) {
        this.hit();
        break;
      }
      if (shot.y > H + 10) this.hostile.splice(i, 1);
    }
    if (this.state === 'playing' && !this.enemies.length) {
      this.hostile.length = this.shots.length = 0;
      this.waveWait = 1.55;
      this.onEvent('clear');
    }
  }

  get entryOffset() {
    return -119 * (this.entry / 1.05) ** 2;
  }

  moveEnemies(dt) {
    const speed = 16 + Math.min(this.wave, 18) * 2.7 + 34 * (1 - this.enemies.length / this.initialCount);
    let min = W, max = 0;
    for (const e of this.enemies) {
      e.x += this.direction * speed * dt;
      min = Math.min(min, e.x);
      max = Math.max(max, e.x);
    }
    if ((this.direction > 0 && max > W - 24) || (this.direction < 0 && min < 24)) {
      const fix = this.direction > 0 ? W - 24 - max : 24 - min;
      this.direction *= -1;
      for (const e of this.enemies) {
        e.x += fix;
        e.y += 8 + Math.min(this.wave, 12) * 0.6;
        if (e.y > PLAYER_Y - 16) {
          this.end('invasion');
          return;
        }
      }
    }
    this.nextFire -= dt;
    if (this.nextFire <= 0 && this.enemies.length) {
      const front = new Map();
      for (const e of this.enemies) {
        if (!front.has(e.col) || front.get(e.col).y < e.y) front.set(e.col, e);
      }
      const available = [...front.values()];
      const source = available[Math.floor(this.random() * available.length)];
      const vy = 77 + Math.min(this.wave, 16) * 4;
      const vx = clamp((this.player.x - source.x) * vy / Math.max(45, PLAYER_Y - source.y), -44, 44);
      this.hostile.push({ x: source.x, y: source.y + 8, vx: vx * (0.5 + this.random() * 0.45), vy });
      this.nextFire = Math.max(0.35, 1.28 - this.wave * .057) * (0.76 + .47 * this.random());
    }
  }
}
