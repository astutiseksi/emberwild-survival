// Emberwild — the game itself: the loop, the day-night clock, gathering,
// combat, hunger and warmth, wolf spawning, and the title / pause /
// game-over states. main.js wires the modules together and nothing else.
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { World, NODE_KINDS } from './world.js';
import { Player, Wolf, Particles } from './entities.js';
import { Crafting } from './crafting.js';
import { Renderer } from './render.js';
import { applyShot } from './shots.js';

export class Clock {
  constructor() {
    this.elapsed = 0;
  }

  hour() {
    return (CONFIG.dayStartHour + (this.elapsed / CONFIG.dayLengthSec) * 24) % 24;
  }

  isNight() {
    const h = this.hour();
    return h >= CONFIG.nightStartHour || h < CONFIG.nightEndHour;
  }

  // 0 in full daylight, up to 0.82 in the dead of night.
  darkness() {
    const h = this.hour();
    if (h >= 7 && h < 17.5) return 0;
    if (h >= 17.5 && h < 19) return ((h - 17.5) / 1.5) * 0.5;
    if (h >= 19 || h < 4.5) return 0.82;
    if (h >= 4.5 && h < 7) return (1 - (h - 4.5) / 2.5) * 0.82;
    return 0.5;
  }

  clockText() {
    const h = Math.floor(this.hour());
    const m = Math.floor((this.hour() - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  advance(dt) {
    this.elapsed += dt;
  }
}

export class Game {
  constructor(canvas, params) {
    this.canvas = canvas;
    this.params = params;
    this.input = new Input(canvas);
    this.audio = new AudioEngine();
    this.input.onFirstGesture = () => this.audio.ensure();
    this.renderer = new Renderer(canvas);
    this.particles = new Particles();
    this.mode = 'title';
    this.showTitle = false;
    this.shot = params.get('shot');
    this.seed = Number(params.get('seed') || 1);
    this._newRun(this.seed);
    this.gatherTimer = 0;
    this.attackTimer = 0;
    this.spawnTimer = 6;
    this.cameraNudge = 0;
    this.windGust = 0;
    this.lastTime = performance.now();
    this.frameCount = 0;
    this.errors = [];
    window.addEventListener('error', (event) => this.errors.push(String(event.message)));
    if (this.shot) applyShot(this, this.shot, this.seed);
  }

  _newRun(seed) {
    this.world = new World(seed);
    this.player = new Player(CONFIG.worldWidth / 2, CONFIG.worldHeight / 2);
    this.crafting = new Crafting(this.world, this.player, this.audio, this.particles);
    this.clock = new Clock();
    this.wolves = [];
    this.spawnTimer = 8;
    this.windGust = 0;
  }

  start() {
    this.mode = 'playing';
    this.audio.ensure();
    this.audio.startFireLoop();
  }

  restart() {
    this._newRun(this.seed);
    this.mode = 'playing';
  }

  nearestWolf(range) {
    let best = null;
    let bestDist = range;
    for (const wolf of this.wolves) {
      if (!wolf.alive) continue;
      const d = Math.hypot(wolf.x - this.player.x, wolf.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = wolf;
      }
    }
    return best;
  }

  // One swing of the hand or spear: gather a node, or hit a wolf.
  gatherOrAttack() {
    const player = this.player;
    const wolf = this.nearestWolf(CONFIG.attackRange + 18);
    if (wolf) {
      const damage = player.hasSpear ? CONFIG.attackDamageSpear : CONFIG.attackDamageBare;
      wolf.takeHit(damage);
      this.audio.hit();
      this.particles.burst(wolf.x, wolf.y - 8, '#ff5a4e', 8, 110);
      this.particles.text(wolf.x, wolf.y - 26, `-${damage}`, '#ffb347');
      if (!wolf.alive) {
        player.wolvesDrivenOff += 1;
        this.audio.wolfDown();
        this.crafting.say('Ash-wolf driven off!');
        this.particles.burst(wolf.x, wolf.y, '#8a8f96', 16, 130);
      }
      return;
    }
    const node = this.world.nearestNode(player.x, player.y, CONFIG.gatherRange);
    if (!node) return;
    node.hits -= 1;
    this.audio.chop();
    const kind = node.kind;
    const color = NODE_KINDS[kind].color;
    this.particles.burst(node.x, node.y - 10, color, 7, 90);
    if (node.hits <= 0) {
      const amount = CONFIG.nodeYield[kind];
      const item = kind === 'tree' ? 'wood' : kind === 'rock' ? 'stone' : kind === 'bush' ? 'berry' : 'fiber';
      player.add(item, amount);
      this.audio.pickup();
      this.particles.text(node.x, node.y - 34, `+${amount} ${item}`, '#ffe9c4');
      this.particles.burst(node.x, node.y - 10, '#ffe9c4', 10, 70);
    }
  }

  spawnWolf() {
    const angle = Math.random() * Math.PI * 2;
    const dist = 480 + Math.random() * 160;
    const x = Math.max(40, Math.min(CONFIG.worldWidth - 40, this.player.x + Math.cos(angle) * dist));
    const y = Math.max(40, Math.min(CONFIG.worldHeight - 40, this.player.y + Math.sin(angle) * dist));
    const wolf = new Wolf(x, y);
    this.wolves.push(wolf);
    this.audio.growl();
    this.crafting.say('An ash-wolf stalks from the dark…');
  }

  update(dt) {
    this.frameCount += 1;
    if (this.mode !== 'playing') {
      this.world.time += dt;
      this.world.updateEmbers(dt, 0);
      return;
    }
    const player = this.player;
    const night = this.clock.isNight();
    this.clock.advance(dt);
    this.world.updateWeather(dt);
    this.world.updateEmbers(dt, this.windGust);
    this.world.regrowNodes(dt);
    this.crafting.update(dt);
    this.particles.update(dt);
    player.swingTimer = Math.max(0, player.swingTimer - dt);
    player.hurtTimer = Math.max(0, player.hurtTimer - dt);
    this.gatherTimer -= dt;
    this.attackTimer -= dt;

    // Movement, clamped to the vale.
    const move = this.input.moveVector();
    player.moving = move.x !== 0 || move.y !== 0;
    if (player.moving) {
      player.x = Math.max(30, Math.min(CONFIG.worldWidth - 30, player.x + move.x * CONFIG.playerSpeed * dt));
      player.y = Math.max(30, Math.min(CONFIG.worldHeight - 30, player.y + move.y * CONFIG.playerSpeed * dt));
      player.facing = move.x !== 0 ? Math.sign(move.x) : player.facing;
      player.walkPhase += dt * 11;
    }

    // Days tick over at dawn.
    const dayCount = Math.floor(this.clock.elapsed / CONFIG.dayLengthSec) + 1;
    if (dayCount > player.daysSurvived) {
      player.daysSurvived = dayCount;
      this.crafting.say(`Day ${dayCount} — the vale wakes again`);
      this.audio.pickup();
    }

    // Hunger and warmth: the two slow drains that kill the careless.
    const hungerRate = night ? CONFIG.hungerDrainNightPerSec : CONFIG.hungerDrainPerSec;
    player.hunger = Math.max(0, player.hunger - hungerRate * dt);
    if (player.hunger <= 0) player.health -= CONFIG.starveDamagePerSec * dt;
    const nearFire = this.world.nearestStructure(player.x, player.y, CONFIG.campfireLightRadius * 0.7, 'campfire');
    const nearShelter = this.world.nearestStructure(player.x, player.y, CONFIG.shelterRadius, 'shelter');
    if (night || this.world.rain.active) {
      let drain = 0;
      if (night) drain += CONFIG.warmthDrainNightPerSec;
      if (this.world.rain.active) drain += CONFIG.warmthDrainRainPerSec;
      if (nearFire) drain = 0;
      player.warmth = Math.max(0, player.warmth - drain * dt);
    } else {
      player.warmth = Math.min(CONFIG.playerMaxWarmth, player.warmth + 2 * dt);
    }
    if (nearFire) player.warmth = Math.min(CONFIG.playerMaxWarmth, player.warmth + CONFIG.warmthRegenFirePerSec * dt);
    else if (player.hasTorch && night) player.warmth = Math.min(CONFIG.playerMaxWarmth, player.warmth + CONFIG.warmthRegenTorchPerSec * dt);
    if (player.warmth <= 0) player.health -= CONFIG.freezingDamagePerSec * dt;
    if (nearShelter) player.health = Math.min(CONFIG.playerMaxHealth, player.health + CONFIG.shelterHealPerSec * dt);

    // Fire crackle follows the nearest campfire.
    this.audio.startFireLoop();
    this.audio.setFireLevel(nearFire ? 0.8 : player.hasTorch ? 0.25 : 0);

    // Wolves: more at night, and they leave when the sun is high.
    this.spawnTimer -= dt;
    const cap = night ? CONFIG.wolfSpawnNight : CONFIG.wolfSpawnDay;
    if (this.spawnTimer <= 0 && this.wolves.filter((w) => w.alive).length < cap) {
      this.spawnWolf();
      this.spawnTimer = night ? 14 : 26;
    }
    for (const wolf of this.wolves) {
      if (!wolf.alive) continue;
      if (!wolf.growled && Math.hypot(wolf.x - player.x, wolf.y - player.y) < 320) {
        wolf.growled = true;
        this.audio.growl();
      }
      const bit = wolf.update(dt, player, night);
      if (bit && player.hurtTimer <= 0) {
        player.health -= CONFIG.wolfDamage;
        player.hurtTimer = 0.8;
        this.audio.hurt();
        this.particles.burst(player.x, player.y - 10, '#ff5a4e', 10, 120);
        this.particles.text(player.x, player.y - 30, `-${CONFIG.wolfDamage}`, '#ff5a4e');
      }
    }
    this.wolves = this.wolves.filter((w) => w.alive);

    // Rain gusts push the embers sideways.
    this.windGust = this.world.rain.active ? -40 + Math.sin(this.world.time * 0.7) * 20 : Math.sin(this.world.time * 0.3) * 8;
    if (this.world.rain.active && Math.random() < dt * 0.25) this.audio.wind(0.7);

    // Actions.
    if ((this.input.wasPressed('e') || this.input.wasPressed('Space')) && this.gatherTimer <= 0) {
      this.gatherTimer = CONFIG.gatherCooldownSec;
      player.swingTimer = CONFIG.attackCooldownSec;
      this.gatherOrAttack();
    }
    if (this.input.wasPressed('q')) {
      const eaten = player.eatBerry();
      if (eaten) {
        this.audio.eat();
        this.crafting.say(eaten === 'roasted' ? 'Ate a roasted emberberry — warm and filling' : 'Ate a raw emberberry');
      } else {
        this.crafting.say('No berries to eat — pick some first');
        this.audio.denied();
      }
    }
    if (this.input.wasPressed('c')) this.crafting.tryCook();
    for (const recipe of CONFIG.recipes) {
      if (this.input.wasPressed(recipe.key)) this.crafting.tryCraft(recipe.id);
    }
    if (this.input.mouse.clicked) {
      for (const button of this.renderer.craftButtons) {
        if (this.input.mouse.x >= button.x && this.input.mouse.x <= button.x + button.w &&
            this.input.mouse.y >= button.y && this.input.mouse.y <= button.y + button.h) {
          this.crafting.tryCraft(button.id);
        }
      }
    }

    if (player.health <= 0) {
      player.health = 0;
      this.mode = 'gameover';
      this.audio.hurt();
    }
    this.renderer.follow(player.x, player.y + this.cameraNudge);
  }

  handleKeys() {
    if (this.input.wasPressed('enter') && this.mode === 'title') this.start();
    if (this.input.wasPressed('enter') && this.showTitle) this.showTitle = false;
    if (this.input.wasPressed('p') && (this.mode === 'playing' || this.mode === 'paused')) {
      this.mode = this.mode === 'playing' ? 'paused' : 'playing';
    }
    if (this.input.wasPressed('r') && (this.mode === 'gameover' || this.mode === 'paused' || this.mode === 'playing')) {
      this.restart();
    }
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000 || 0.016);
    this.lastTime = now;
    this.handleKeys();
    this.update(dt);
    this.renderer.render({
      world: this.world,
      player: this.player,
      wolves: this.wolves,
      particles: this.particles,
      clock: this.clock,
      crafting: this.crafting,
      mode: this.mode,
      showTitle: this.showTitle,
    });
    this.input.endFrame();
    requestAnimationFrame((t) => this.frame(t));
  }

  run() {
    requestAnimationFrame((t) => this.frame(t));
  }
}

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
export const game = new Game(canvas, params);
window.__emberwild = game;
game.run();
