// Emberwild — the living things: Ash the ember-keeper, the ash-wolves
// that hunt at night, and the little bursts of particles that make a hit,
// a pickup and a campfire read instantly.
import { CONFIG } from './config.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = CONFIG.playerRadius;
    this.health = CONFIG.playerMaxHealth;
    this.hunger = CONFIG.playerMaxHunger;
    this.warmth = CONFIG.playerMaxWarmth;
    this.inventory = { wood: 0, stone: 0, berry: 0, roasted: 0, fiber: 0 };
    this.hasTorch = false;
    this.hasSpear = false;
    this.facing = 1;
    this.moving = false;
    this.walkPhase = 0;
    this.swingTimer = 0;
    this.hurtTimer = 0;
    this.daysSurvived = 1;
    this.wolvesDrivenOff = 0;
  }

  add(item, amount) {
    this.inventory[item] = (this.inventory[item] ?? 0) + amount;
  }

  canAfford(cost) {
    return Object.entries(cost).every(([item, n]) => (this.inventory[item] ?? 0) >= n);
  }

  pay(cost) {
    for (const [item, n] of Object.entries(cost)) this.inventory[item] -= n;
  }

  eatBerry() {
    if (this.inventory.roasted > 0) {
      this.inventory.roasted -= 1;
      this.hunger = Math.min(CONFIG.playerMaxHunger, this.hunger + CONFIG.berryHungerRoasted);
      this.health = Math.min(CONFIG.playerMaxHealth, this.health + CONFIG.berryHealRoasted);
      return 'roasted';
    }
    if (this.inventory.berry > 0) {
      this.inventory.berry -= 1;
      this.hunger = Math.min(CONFIG.playerMaxHunger, this.hunger + CONFIG.berryHungerRaw);
      return 'raw';
    }
    return null;
  }
}

export class Wolf {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 17;
    this.health = CONFIG.wolfHealth;
    this.attackTimer = 0;
    this.hurtTimer = 0;
    this.facing = -1;
    this.phase = Math.random() * Math.PI * 2;
    this.runPhase = 0;
    this.growled = false;
    this.alive = true;
  }

  // The wolf circles in, then lunges when it is close enough to bite.
  update(dt, player, night) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = night ? CONFIG.wolfSpeedNight : CONFIG.wolfSpeed;
    const approach = dist > 46 ? 1 : 0.25;
    this.x += (dx / dist) * speed * approach * dt;
    this.y += (dy / dist) * speed * approach * dt;
    this.facing = dx >= 0 ? 1 : -1;
    this.runPhase += dt * (dist > 46 ? 11 : 5);
    this.attackTimer -= dt;
    this.hurtTimer -= dt;
    if (dist < 52 && this.attackTimer <= 0) {
      this.attackTimer = CONFIG.wolfAttackCooldownSec;
      return true;
    }
    return false;
  }

  takeHit(damage) {
    this.health -= damage;
    this.hurtTimer = 0.25;
    if (this.health <= 0) this.alive = false;
  }
}

export class Particles {
  constructor() {
    this.list = [];
  }

  burst(x, y, color, count, speed = 90) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.list.push({
        x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
        life: 0.5 + Math.random() * 0.4, maxLife: 0.9,
        size: 2 + Math.random() * 3, color,
      });
    }
  }

  text(x, y, label, color) {
    this.list.push({ x, y, vx: 0, vy: -34, life: 1.1, maxLife: 1.1, size: 0, color, label });
  }

  update(dt) {
    for (const p of this.list) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }
}
