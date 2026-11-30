// Emberwild — crafting: the four recipes that turn gathered resources
// into light, warmth, a weapon and a home. Crafting spends one resource
// to save another: wood for a fire instead of a spear, fiber for a torch
// instead of a shelter.
import { CONFIG } from './config.js';

export const RECIPE_BY_ID = Object.fromEntries(CONFIG.recipes.map((r) => [r.id, r]));

export class Crafting {
  constructor(world, player, audio, particles) {
    this.world = world;
    this.player = player;
    this.audio = audio;
    this.particles = particles;
    this.message = '';
    this.messageTimer = 0;
    this.lastCrafted = null;
  }

  tryCraft(recipeId) {
    const recipe = RECIPE_BY_ID[recipeId];
    if (!recipe) return false;
    if (!this.player.canAfford(recipe.cost)) {
      this.say(`Need ${this._costText(recipe.cost)}`);
      this.audio.denied();
      return false;
    }
    this.player.pay(recipe.cost);
    if (recipeId === 'campfire') {
      const spot = this._freeSpotNear(this.player.x, this.player.y, 52);
      this.world.addStructure('campfire', spot.x, spot.y);
      this.particles.burst(spot.x, spot.y, '#ffb347', 18, 120);
    } else if (recipeId === 'shelter') {
      const spot = this._freeSpotNear(this.player.x, this.player.y, 66);
      this.world.addStructure('shelter', spot.x, spot.y);
      this.particles.burst(spot.x, spot.y, '#c9a86a', 14, 90);
    } else if (recipeId === 'torch') {
      this.player.hasTorch = true;
    } else if (recipeId === 'spear') {
      this.player.hasSpear = true;
    }
    this.lastCrafted = recipeId;
    this.say(`${recipe.name} crafted!`);
    this.audio.craft();
    this.particles.burst(this.player.x, this.player.y - 20, '#ffd76a', 10, 70);
    return true;
  }

  // Roast a raw emberberry at a nearby campfire: more food, a little healing.
  tryCook() {
    const fire = this.world.nearestStructure(this.player.x, this.player.y, 110, 'campfire');
    if (!fire) {
      this.say('Stand by a campfire to cook');
      this.audio.denied();
      return false;
    }
    if (this.player.inventory.berry <= 0) {
      this.say('No emberberries to cook');
      this.audio.denied();
      return false;
    }
    this.player.inventory.berry -= 1;
    this.player.inventory.roasted += 1;
    this.say('Roasted an emberberry!');
    this.audio.pickup();
    this.particles.burst(fire.x, fire.y - 14, '#ff8c42', 10, 80);
    return true;
  }

  _costText(cost) {
    return Object.entries(cost).map(([item, n]) => `${n} ${item}`).join(' + ');
  }

  _freeSpotNear(x, y, offset) {
    const angle = Math.random() * Math.PI * 2;
    return {
      x: Math.max(60, Math.min(CONFIG.worldWidth - 60, x + Math.cos(angle) * offset)),
      y: Math.max(60, Math.min(CONFIG.worldHeight - 60, y + Math.sin(angle) * offset)),
    };
  }

  say(text) {
    this.message = text;
    this.messageTimer = 2.4;
  }

  update(dt) {
    if (this.messageTimer > 0) this.messageTimer -= dt;
  }
}
