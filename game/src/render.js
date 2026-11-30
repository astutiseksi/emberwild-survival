// Emberwild — rendering: the camera that follows Ash, the painted vale,
// the day-night light, and the HUD drawn in the same ember-and-bark art
// as the world. Everything on screen is drawn, nothing is an image file.
import { CONFIG } from './config.js';
import { NODE_KINDS } from './world.js';

const INK = '#2a1f14';
const HUD_BG = 'rgba(32, 22, 12, 0.82)';
const HUD_EDGE = '#c9a86a';
const EMBER = '#ff8c42';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = { x: 0, y: 0 };
    this.craftButtons = [];
  }

  // Keep Ash centred, but never show past the edge of the vale.
  follow(x, y) {
    const w = CONFIG.canvasWidth;
    const h = CONFIG.canvasHeight;
    this.camera.x = Math.max(0, Math.min(CONFIG.worldWidth - w, x - w / 2));
    this.camera.y = Math.max(0, Math.min(CONFIG.worldHeight - h, y - h / 2));
  }

  screenToWorld(sx, sy) {
    return { x: sx + this.camera.x, y: sy + this.camera.y };
  }

  render(state) {
    const { ctx } = this;
    const { world, player, wolves, particles, clock, crafting } = state;
    ctx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    this._drawGround(world);
    this._drawNodes(world);
    this._drawStructures(world, clock);
    this._drawWolves(wolves);
    this._drawPlayer(player);
    this._drawParticles(particles);
    this._drawEmbers(world);
    this._drawLighting(world, player, clock);
    if (world.rain.active) this._drawRain();
    if (state.mode === 'playing' || state.mode === 'paused') {
      this._drawHud(state);
      this._drawPrompt(state);
    }
    if (state.mode === 'title' || state.showTitle) this._drawTitle(state);
    if (state.mode === 'paused') this._drawPaused();
    if (state.mode === 'gameover') this._drawGameOver(state);
    if (crafting.messageTimer > 0 && !state.showTitle) this._drawToast(crafting.message);
  }

  _drawGround(world) {
    const { ctx } = this;
    const cam = this.camera;
    const tile = CONFIG.tileSize;
    const x0 = Math.max(0, Math.floor(cam.x / tile));
    const y0 = Math.max(0, Math.floor(cam.y / tile));
    const x1 = Math.min(Math.ceil(CONFIG.worldWidth / tile), Math.ceil((cam.x + CONFIG.canvasWidth) / tile));
    const y1 = Math.min(Math.ceil(CONFIG.worldHeight / tile), Math.ceil((cam.y + CONFIG.canvasHeight) / tile));
    for (let ty = y0; ty < y1; ty++) {
      for (let tx = x0; tx < x1; tx++) {
        const hash = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
        const shade = hash % 3;
        ctx.fillStyle = shade === 0 ? '#5d7a3f' : shade === 1 ? '#557238' : '#637f43';
        ctx.fillRect(tx * tile - cam.x, ty * tile - cam.y, tile, tile);
        if (hash % 11 === 0) {
          ctx.fillStyle = '#4a6531';
          ctx.beginPath();
          ctx.arc(tx * tile + 18 - cam.x, ty * tile + 40 - cam.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        if (hash % 17 === 0) {
          ctx.fillStyle = '#6d8a4a';
          ctx.beginPath();
          ctx.arc(tx * tile + 44 - cam.x, ty * tile + 20 - cam.y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Scorched patches where old fires burned.
    ctx.fillStyle = 'rgba(40, 30, 20, 0.25)';
    for (let i = 0; i < 7; i++) {
      const sx = ((i * 613) % CONFIG.worldWidth) - cam.x;
      const sy = ((i * 911) % CONFIG.worldHeight) - cam.y;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 46, 30, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawNodes(world) {
    const { ctx } = this;
    const cam = this.camera;
    for (const node of world.nodes) {
      if (node.hits <= 0) continue;
      const x = node.x - cam.x;
      const y = node.y - cam.y;
      if (x < -80 || x > CONFIG.canvasWidth + 80 || y < -100 || y > CONFIG.canvasHeight + 80) continue;
      const sway = Math.sin(world.time * 1.2 + node.sway) * 2;
      const worn = node.hits / node.maxHits;
      if (node.kind === 'tree') this._drawPine(x, y, node.size, sway, worn);
      else if (node.kind === 'rock') this._drawRock(x, y, node.size, worn);
      else if (node.kind === 'bush') this._drawBush(x, y, node.size, sway, worn);
      else this._drawFiber(x, y, node.size, sway, worn);
    }
  }

  _drawPine(x, y, size, sway, worn) {
    const { ctx } = this;
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x - 4 * size, y - 8, 8 * size, 16);
    ctx.fillStyle = worn < 0.6 ? '#3c7a44' : '#2e6b3a';
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * size;
      const ty = y - 14 - i * 20 * size;
      ctx.beginPath();
      ctx.moveTo(x + sway * (i + 1) * 0.4 - w / 2, ty + 18 * size);
      ctx.lineTo(x + sway * (i + 1) * 0.4, ty - 12 * size);
      ctx.lineTo(x + sway * (i + 1) * 0.4 + w / 2, ty + 18 * size);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawRock(x, y, size, worn) {
    const { ctx } = this;
    ctx.fillStyle = worn < 0.6 ? '#a8adb5' : '#8a8f96';
    ctx.beginPath();
    ctx.moveTo(x - 22 * size, y + 8);
    ctx.lineTo(x - 12 * size, y - 16 * size);
    ctx.lineTo(x + 10 * size, y - 18 * size);
    ctx.lineTo(x + 22 * size, y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6e737a';
    ctx.beginPath();
    ctx.moveTo(x - 8 * size, y - 12 * size);
    ctx.lineTo(x + 4 * size, y - 14 * size);
    ctx.lineTo(x + 2 * size, y + 2);
    ctx.closePath();
    ctx.fill();
  }

  _drawBush(x, y, size, sway, worn) {
    const { ctx } = this;
    ctx.fillStyle = '#3f6b2f';
    ctx.beginPath();
    ctx.arc(x - 10 * size, y - 4, 13 * size, 0, Math.PI * 2);
    ctx.arc(x + 10 * size, y - 4, 13 * size, 0, Math.PI * 2);
    ctx.arc(x, y - 12 * size, 15 * size, 0, Math.PI * 2);
    ctx.fill();
    if (worn > 0.5) {
      ctx.fillStyle = '#ff6b35';
      for (let i = 0; i < 5; i++) {
        const bx = x + (Math.sin(i * 2.4) * 14 + sway) * size;
        const by = y - (6 + (i % 3) * 6) * size;
        ctx.beginPath();
        ctx.arc(bx, by, 3.4 * size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawFiber(x, y, size, sway, worn) {
    const { ctx } = this;
    ctx.strokeStyle = worn < 0.6 ? '#cbb96a' : '#b8a95a';
    ctx.lineWidth = 2.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 6 * size, y + 6);
      ctx.quadraticCurveTo(x + i * 8 * size + sway, y - 12 * size, x + i * 10 * size + sway * 2, y - 22 * size);
      ctx.stroke();
    }
  }

  _drawStructures(world, clock) {
    const { ctx } = this;
    const cam = this.camera;
    for (const s of world.structures) {
      const x = s.x - cam.x;
      const y = s.y - cam.y;
      if (s.kind === 'campfire') {
        const flicker = 1 + Math.sin(world.time * 9 + s.x) * 0.12;
        ctx.fillStyle = '#6e6a66';
        ctx.beginPath();
        ctx.ellipse(x, y + 6, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#5a3a22';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x - 16, y + 2);
        ctx.lineTo(x + 16, y + 8);
        ctx.moveTo(x + 16, y + 2);
        ctx.lineTo(x - 16, y + 8);
        ctx.stroke();
        const dim = world.fireDim();
        ctx.fillStyle = `rgba(255, 140, 66, ${0.9 * dim})`;
        ctx.beginPath();
        ctx.moveTo(x, y - 26 * flicker);
        ctx.quadraticCurveTo(x + 12, y - 8, x, y + 2);
        ctx.quadraticCurveTo(x - 12, y - 8, x, y - 26 * flicker);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 214, 106, ${0.95 * dim})`;
        ctx.beginPath();
        ctx.moveTo(x, y - 16 * flicker);
        ctx.quadraticCurveTo(x + 7, y - 4, x, y + 2);
        ctx.quadraticCurveTo(x - 7, y - 4, x, y - 16 * flicker);
        ctx.fill();
      } else if (s.kind === 'shelter') {
        ctx.fillStyle = '#8a6a42';
        ctx.beginPath();
        ctx.moveTo(x - 34, y + 14);
        ctx.lineTo(x, y - 26);
        ctx.lineTo(x + 34, y + 14);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#5a3a22';
        ctx.lineWidth = 3;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(x + i * 12, y - 18 + Math.abs(i) * 8);
          ctx.lineTo(x + i * 12, y + 14);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(42, 31, 20, 0.55)';
        ctx.beginPath();
        ctx.moveTo(x - 14, y + 14);
        ctx.lineTo(x, y - 8);
        ctx.lineTo(x + 14, y + 14);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  _drawWolves(wolves) {
    const { ctx } = this;
    const cam = this.camera;
    for (const wolf of wolves) {
      if (!wolf.alive) continue;
      const x = wolf.x - cam.x;
      const y = wolf.y - cam.y;
      const bob = Math.sin(wolf.runPhase) * 2;
      const hurt = wolf.hurtTimer > 0;
      ctx.fillStyle = hurt ? '#8a8f96' : '#5c564e';
      ctx.beginPath();
      ctx.ellipse(x, y + bob, 24, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + wolf.facing * 22, y - 6 + bob, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + wolf.facing * 18, y - 14 + bob);
      ctx.lineTo(x + wolf.facing * 14, y - 24 + bob);
      ctx.lineTo(x + wolf.facing * 24, y - 14 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + wolf.facing * 26, y - 12 + bob);
      ctx.lineTo(x + wolf.facing * 22, y - 22 + bob);
      ctx.lineTo(x + wolf.facing * 30, y - 12 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hurt ? '#ff5a4e' : '#ffb347';
      ctx.beginPath();
      ctx.arc(x + wolf.facing * 26, y - 8 + bob, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4a4440';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x - 22, y + 2 + bob);
      ctx.lineTo(x - 32, y - 6 + bob * 2);
      ctx.stroke();
      if (wolf.health < CONFIG.wolfHealth) {
        ctx.fillStyle = 'rgba(20, 12, 8, 0.7)';
        ctx.fillRect(x - 18, y - 34, 36, 5);
        ctx.fillStyle = '#ff5a4e';
        ctx.fillRect(x - 18, y - 34, 36 * (wolf.health / CONFIG.wolfHealth), 5);
      }
    }
  }

  _drawPlayer(player) {
    const { ctx } = this;
    const cam = this.camera;
    const x = player.x - cam.x;
    const y = player.y - cam.y;
    const bob = player.moving ? Math.sin(player.walkPhase) * 2 : 0;
    const swing = player.swingTimer > 0 ? Math.sin((1 - player.swingTimer / 0.42) * Math.PI) * -0.9 : 0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs
    ctx.strokeStyle = '#3a2c1e';
    ctx.lineWidth = 5;
    const legSwing = player.moving ? Math.sin(player.walkPhase) * 5 : 0;
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 2);
    ctx.lineTo(x - 4 + legSwing, y + 14);
    ctx.moveTo(x + 4, y + 2);
    ctx.lineTo(x + 4 - legSwing, y + 14);
    ctx.stroke();
    // Cloak body
    ctx.fillStyle = player.hurtTimer > 0 ? '#c94f2e' : '#7a4a2b';
    ctx.beginPath();
    ctx.moveTo(x - 11, y + 12);
    ctx.quadraticCurveTo(x - 13, y - 6, x, y - 10);
    ctx.quadraticCurveTo(x + 13, y - 6, x + 11, y + 12);
    ctx.closePath();
    ctx.fill();
    // Ember-trimmed hood
    ctx.fillStyle = '#5a3520';
    ctx.beginPath();
    ctx.arc(x, y - 16 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4d8a8';
    ctx.beginPath();
    ctx.arc(x + player.facing * 4, y - 16 + bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(x + player.facing * 7, y - 17 + bob, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Spear or torch in hand
    ctx.save();
    ctx.translate(x + player.facing * 12, y - 2 + bob);
    ctx.rotate(player.facing * 0.5 + swing);
    if (player.hasSpear) {
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(0, -20);
      ctx.stroke();
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(-5, -18);
      ctx.lineTo(5, -18);
      ctx.closePath();
      ctx.fill();
    } else if (player.hasTorch) {
      ctx.strokeStyle = '#6e4a22';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(0, -8);
      ctx.stroke();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(0, -12, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawParticles(particles) {
    const { ctx } = this;
    const cam = this.camera;
    for (const p of particles.list) {
      const alpha = Math.max(0, p.life / p.maxLife);
      if (p.label) {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.label, p.x - cam.x, p.y - cam.y);
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  _drawEmbers(world) {
    const { ctx } = this;
    const cam = this.camera;
    for (const e of world.embers) {
      const x = e.x - cam.x;
      const y = e.y - cam.y;
      if (x < -10 || x > CONFIG.canvasWidth + 10 || y < -10 || y > CONFIG.canvasHeight + 10) continue;
      const twinkle = 0.5 + 0.5 * Math.sin(e.phase * 2);
      ctx.globalAlpha = 0.35 + twinkle * 0.5;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(x, y, e.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  _drawLighting(world, player, clock) {
    const { ctx } = this;
    const darkness = clock.darkness();
    if (darkness <= 0.02) return;
    const lightCanvas = document.createElement('canvas');
    lightCanvas.width = CONFIG.canvasWidth;
    lightCanvas.height = CONFIG.canvasHeight;
    const lctx = lightCanvas.getContext('2d');
    lctx.fillStyle = `rgba(8, 10, 26, ${darkness})`;
    lctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    lctx.globalCompositeOperation = 'destination-out';
    const cut = (x, y, r) => {
      const g = lctx.createRadialGradient(x, y, r * 0.15, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,0.95)');
      g.addColorStop(0.6, 'rgba(0,0,0,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(x, y, r, 0, Math.PI * 2);
      lctx.fill();
    };
    const cam = this.camera;
    const dim = world.fireDim();
    for (const s of world.structures) {
      if (s.kind === 'campfire') cut(s.x - cam.x, s.y - cam.y, CONFIG.campfireLightRadius * dim);
    }
    cut(player.x - cam.x, player.y - cam.y, player.hasTorch ? CONFIG.torchLightRadius : 90);
    ctx.drawImage(lightCanvas, 0, 0);
  }

  _drawRain() {
    const { ctx } = this;
    ctx.strokeStyle = 'rgba(180, 200, 230, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const rx = (i * 137.5 + performance.now() * 0.9) % (CONFIG.canvasWidth + 40) - 20;
      const ry = (i * 89.3 + performance.now() * 1.7) % CONFIG.canvasHeight;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 16);
    }
    ctx.stroke();
  }

  _bar(x, y, w, h, frac, fill, label, icon) {
    const { ctx } = this;
    ctx.fillStyle = HUD_BG;
    this._roundRect(x - 6, y - 6, w + 44, h + 12, 8);
    ctx.fill();
    ctx.strokeStyle = HUD_EDGE;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f4d8a8';
    ctx.fillText(icon, x, y + h - 2);
    ctx.fillStyle = 'rgba(20, 12, 8, 0.85)';
    ctx.fillRect(x + 26, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x + 26, y, Math.max(0, Math.min(1, frac)) * w, h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(frac * 100)}`, x + 26 + w / 2, y + h - 3);
  }

  _roundRect(x, y, w, h, r) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  _drawHud(state) {
    const { ctx } = this;
    const { player, clock, crafting } = state;
    const dayLabel = clock.isNight() ? 'NIGHT' : 'DAY';
    ctx.fillStyle = HUD_BG;
    this._roundRect(14, 12, 250, 96, 10);
    ctx.fill();
    ctx.strokeStyle = HUD_EDGE;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    this._bar(22, 24, 150, 14, player.health / CONFIG.playerMaxHealth, '#c94f2e', 'HP', '♥');
    this._bar(22, 52, 150, 14, player.hunger / CONFIG.playerMaxHunger, '#e0a030', 'FOOD', '🍖');
    this._bar(22, 80, 150, 14, player.warmth / CONFIG.playerMaxWarmth, '#4a90d9', 'HEAT', '🔥');
    ctx.fillStyle = '#f4d8a8';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Day ${player.daysSurvived}  ·  ${clock.clockText()}  ·  ${dayLabel}`, 284, 34);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#d8c49a';
    const inv = player.inventory;
    ctx.fillText(`🪵 Wood ${inv.wood}   🪨 Stone ${inv.stone}   🫐 Berry ${inv.berry}   🍖 Roasted ${inv.roasted}   🌾 Fiber ${inv.fiber}`, 284, 58);
    ctx.fillText(`Wolves driven off: ${player.wolvesDrivenOff}   ${player.hasSpear ? '🗡️ Spear ready' : ''} ${player.hasTorch ? '🔥 Torch lit' : ''}`, 284, 80);
    if (state.world.rain.active) {
      ctx.fillStyle = '#9fc4e8';
      ctx.fillText('🌧 Rain — fires burn dim, stay warm!', 284, 102);
    }
    this._drawCraftBar(state);
  }

  _drawCraftBar(state) {
    const { ctx } = this;
    const { player } = state;
    const y = CONFIG.canvasHeight - 64;
    this.craftButtons = [];
    let x = 14;
    ctx.fillStyle = HUD_BG;
    this._roundRect(x - 4, y - 8, 640, 56, 10);
    ctx.fill();
    ctx.strokeStyle = HUD_EDGE;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f4d8a8';
    ctx.fillText('CRAFT', x + 6, y + 16);
    x += 62;
    for (const recipe of CONFIG.recipes) {
      const afford = player.canAfford(recipe.cost);
      const w = 138;
      const owned = recipe.id === 'torch' && player.hasTorch ? ' ✓' : recipe.id === 'spear' && player.hasSpear ? ' ✓' : '';
      ctx.fillStyle = afford ? 'rgba(255, 140, 66, 0.25)' : 'rgba(120, 110, 100, 0.2)';
      this._roundRect(x, y - 4, w, 44, 7);
      ctx.fill();
      ctx.strokeStyle = afford ? EMBER : '#6e6258';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = afford ? '#ffe9c4' : '#a89880';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(`[${recipe.key}] ${recipe.name}${owned}`, x + 8, y + 13);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(Object.entries(recipe.cost).map(([k, n]) => `${n} ${k}`).join(' + '), x + 8, y + 31);
      this.craftButtons.push({ x, y: y - 4, w, h: 44, id: recipe.id });
      x += w + 8;
    }
    ctx.fillStyle = '#d8c49a';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Q eat · C cook by fire · E gather / attack · P pause', x + 4, y + 16);
  }

  _drawPrompt(state) {
    const { ctx } = this;
    const { player, world } = state;
    const node = world.nearestNode(player.x, player.y, CONFIG.gatherRange);
    const fire = world.nearestStructure(player.x, player.y, 110, 'campfire');
    let text = '';
    if (node) text = `[E] ${NODE_KINDS[node.kind].verb} ${NODE_KINDS[node.kind].label} (${node.hits} left)`;
    else if (fire && player.inventory.berry > 0) text = '[C] Cook an emberberry at the fire';
    else if (fire) text = 'Campfire — warm and bright';
    if (!text) return;
    ctx.font = 'bold 15px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 28;
    ctx.fillStyle = HUD_BG;
    this._roundRect((CONFIG.canvasWidth - w) / 2, CONFIG.canvasHeight - 118, w, 34, 8);
    ctx.fill();
    ctx.strokeStyle = HUD_EDGE;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffe9c4';
    ctx.textAlign = 'center';
    ctx.fillText(text, CONFIG.canvasWidth / 2, CONFIG.canvasHeight - 96);
  }

  _drawToast(message) {
    const { ctx } = this;
    ctx.font = 'bold 15px system-ui, sans-serif';
    const w = ctx.measureText(message).width + 30;
    ctx.fillStyle = HUD_BG;
    this._roundRect((CONFIG.canvasWidth - w) / 2, 128, w, 34, 8);
    ctx.fill();
    ctx.strokeStyle = EMBER;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffe9c4';
    ctx.textAlign = 'center';
    ctx.fillText(message, CONFIG.canvasWidth / 2, 150);
  }

  _drawTitle(state) {
    const { ctx } = this;
    const cx = CONFIG.canvasWidth / 2;
    ctx.fillStyle = 'rgba(10, 8, 6, 0.45)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.fillStyle = 'rgba(32, 22, 12, 0.9)';
    this._roundRect(cx - 330, 92, 660, 300, 16);
    ctx.fill();
    ctx.strokeStyle = EMBER;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('EMBERWILD', cx, 168);
    ctx.fillStyle = '#f4d8a8';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('Survive the Ashen Vale', cx, 206);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#d8c49a';
    ctx.fillText('Gather by day. Craft by firelight. Beware the ash-wolves after dark.', cx, 244);
    ctx.fillText('WASD / arrows move · E gather & attack · 1–4 craft · Q eat · C cook · P pause', cx, 276);
    ctx.fillStyle = '#ffe9c4';
    ctx.font = 'bold 20px system-ui, sans-serif';
    const blink = Math.sin(state.world.time * 4) > -0.2;
    if (blink) ctx.fillText('— Press ENTER to begin —', cx, 330);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#a89880';
    ctx.fillText('An original survival game · Emberwild · made for make.fun', cx, 366);
  }

  _drawPaused() {
    const { ctx } = this;
    const cx = CONFIG.canvasWidth / 2;
    ctx.fillStyle = 'rgba(10, 8, 6, 0.55)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.fillStyle = '#f4d8a8';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', cx, 330);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press P to keep surviving · R to start over', cx, 366);
  }

  _drawGameOver(state) {
    const { ctx } = this;
    const cx = CONFIG.canvasWidth / 2;
    const { player } = state;
    ctx.fillStyle = 'rgba(10, 6, 4, 0.72)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.fillStyle = '#ff8c42';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('The vale claims another ember', cx, 280);
    ctx.fillStyle = '#f4d8a8';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`Ash survived ${player.daysSurvived} day${player.daysSurvived === 1 ? '' : 's'} and drove off ${player.wolvesDrivenOff} ash-wolf${player.wolvesDrivenOff === 1 ? '' : 'ves'}.`, cx, 330);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#d8c49a';
    ctx.fillText('Press R to try again — gather sooner, build a fire before dark.', cx, 366);
  }
}
