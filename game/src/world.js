// Emberwild — the world: seeded generation of the Ashen Vale, its
// gatherable nodes, its weather, and the embers drifting on the wind.
// A seed makes the same vale every time, which is what the screenshot
// setups and the play-test rely on.
import { CONFIG } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const NODE_KINDS = {
  tree: { label: 'Pine', verb: 'Chop', color: '#2e6b3a' },
  rock: { label: 'Stone', verb: 'Mine', color: '#8a8f96' },
  bush: { label: 'Emberberry', verb: 'Pick', color: '#c94f2e' },
  fiber: { label: 'Fiber grass', verb: 'Gather', color: '#b8a95a' },
};

export class World {
  constructor(seed) {
    this.seed = seed;
    this.random = mulberry32(seed);
    this.nodes = [];
    this.structures = [];
    this.embers = [];
    this.rain = { active: false, timeLeft: 0, nextIn: 18 };
    this.time = 0;
    this._generateNodes();
    this._generateEmbers();
  }

  _generateNodes() {
    const rnd = this.random;
    const margin = 90;
    const place = (kind, count) => {
      let placed = 0;
      let guard = 0;
      while (placed < count && guard < count * 40) {
        guard++;
        const x = margin + rnd() * (CONFIG.worldWidth - margin * 2);
        const y = margin + rnd() * (CONFIG.worldHeight - margin * 2);
        if (this.nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 78)) continue;
        if (Math.hypot(x - CONFIG.worldWidth / 2, y - CONFIG.worldHeight / 2) < 150) continue;
        const hits = CONFIG.nodeHits[kind];
        this.nodes.push({
          kind, x, y, hits, maxHits: hits,
          sway: rnd() * Math.PI * 2, size: 0.85 + rnd() * 0.35,
        });
        placed++;
      }
    };
    place('tree', 64);
    place('rock', 34);
    place('bush', 30);
    place('fiber', 36);
  }

  _generateEmbers() {
    for (let i = 0; i < CONFIG.emberCount; i++) {
      this.embers.push({
        x: this.random() * CONFIG.worldWidth,
        y: this.random() * CONFIG.worldHeight,
        size: 1 + this.random() * 2.2,
        phase: this.random() * Math.PI * 2,
        speed: 0.6 + this.random() * 0.9,
      });
    }
  }

  nearestNode(x, y, range) {
    let best = null;
    let bestDist = range;
    for (const node of this.nodes) {
      if (node.hits <= 0) continue;
      const d = Math.hypot(node.x - x, node.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    return best;
  }

  nearestStructure(x, y, range, kind) {
    let best = null;
    let bestDist = range;
    for (const s of this.structures) {
      if (kind && s.kind !== kind) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }

  addStructure(kind, x, y) {
    const s = { kind, x, y, born: this.time, lit: true };
    this.structures.push(s);
    return s;
  }

  // Rain comes in bursts; while it falls, fires burn dimmer and warmth drains.
  updateWeather(dt) {
    this.time += dt;
    if (this.rain.active) {
      this.rain.timeLeft -= dt;
      if (this.rain.timeLeft <= 0) {
        this.rain.active = false;
        this.rain.nextIn = 20 + this.random() * 40;
      }
    } else {
      this.rain.nextIn -= dt;
      if (this.rain.nextIn <= 0) {
        this.rain.active = true;
        this.rain.timeLeft = CONFIG.rainMinSec + this.random() * (CONFIG.rainMaxSec - CONFIG.rainMinSec);
      }
    }
  }

  fireDim() {
    return this.rain.active ? CONFIG.rainFireDim : 1;
  }

  updateEmbers(dt, windX) {
    for (const e of this.embers) {
      e.phase += dt * 1.4;
      e.x += (CONFIG.emberDriftSpeed * e.speed + windX) * dt;
      e.y += Math.sin(e.phase) * 14 * dt;
      if (e.x > CONFIG.worldWidth + 20) e.x = -20;
      if (e.y < -20) e.y = CONFIG.worldHeight + 20;
      if (e.y > CONFIG.worldHeight + 20) e.y = -20;
    }
  }

  // Depleted nodes slowly grow back, so the vale never runs dry.
  regrowNodes(dt) {
    for (const node of this.nodes) {
      if (node.hits <= 0) {
        node.regrow = (node.regrow ?? 0) + dt;
        if (node.regrow > 45) {
          node.hits = node.maxHits;
          node.regrow = 0;
        }
      }
    }
  }
}
