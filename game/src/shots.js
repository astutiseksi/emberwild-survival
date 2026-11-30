// Emberwild — deterministic screenshot setups. A ?shot= URL stages one
// scene with a fixed seed, so the screenshots are real renders of the
// game's own code, repeatable frame for frame.
//
//   ?shot=start&seed=1  — title over a live morning scene
//   ?shot=day&seed=1    — bright day, campfire built, wolf at the edge
//   ?shot=night&seed=1  — night, firelight and torch, a wolf closing in
//   ?shot=craft&seed=1  — afternoon, shelter and campfire built, crafting bar
import { CONFIG } from './config.js';
import { Wolf } from './entities.js';

function hourToElapsed(hour) {
  return ((hour - CONFIG.dayStartHour + 24) % 24) / 24 * CONFIG.dayLengthSec;
}

function placeWolf(game, dx, dy) {
  const wolf = new Wolf(game.player.x + dx, game.player.y + dy);
  wolf.growled = true;
  game.wolves.push(wolf);
  return wolf;
}

function stageCamp(game, withShelter) {
  const p = game.player;
  game.world.addStructure('campfire', p.x + 70, p.y - 40);
  if (withShelter) game.world.addStructure('shelter', p.x - 110, p.y + 60);
}

export function applyShot(game, shot, seed) {
  const p = game.player;
  const world = game.world;
  // Every shot starts from the same vale, so the scenes match each other.
  p.x = CONFIG.worldWidth / 2;
  p.y = CONFIG.worldHeight / 2;
  game.spawnTimer = 9999;

  if (shot === 'start') {
    game.mode = 'playing';
    game.showTitle = true;
    // Nudge the camera up so Ash and the campfire sit below the title panel.
    game.cameraNudge = -150;
    game.clock.elapsed = hourToElapsed(8);
    p.inventory = { wood: 4, stone: 2, berry: 3, roasted: 0, fiber: 2 };
    game.world.addStructure('campfire', p.x + 210, p.y + 80);
    placeWolf(game, 430, -140);
    game.crafting.say('Gather by day — craft by firelight');
  } else if (shot === 'day') {
    game.mode = 'playing';
    game.clock.elapsed = hourToElapsed(10);
    p.inventory = { wood: 6, stone: 4, berry: 5, roasted: 1, fiber: 3 };
    p.hasSpear = true;
    stageCamp(game, false);
    placeWolf(game, 460, 120);
    game.crafting.say('Campfire built — the vale is yours today');
  } else if (shot === 'night') {
    game.mode = 'playing';
    game.clock.elapsed = hourToElapsed(21);
    p.inventory = { wood: 2, stone: 1, berry: 2, roasted: 2, fiber: 1 };
    p.hasTorch = true;
    p.hasSpear = true;
    p.health = 82;
    p.hunger = 64;
    p.warmth = 71;
    stageCamp(game, false);
    placeWolf(game, 260, -90);
    placeWolf(game, -380, 160);
    game.crafting.say('Night falls — stay by the fire');
  } else if (shot === 'craft') {
    game.mode = 'playing';
    game.clock.elapsed = hourToElapsed(15);
    p.inventory = { wood: 5, stone: 3, berry: 4, roasted: 2, fiber: 4 };
    p.hasTorch = true;
    p.hasSpear = true;
    stageCamp(game, true);
    placeWolf(game, 470, -160);
    game.crafting.say('Lean-to built — rest heals you here');
  }
  game.renderer.follow(p.x, p.y + game.cameraNudge);
  world.time = 2.5;
}
