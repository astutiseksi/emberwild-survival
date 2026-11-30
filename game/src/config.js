// Emberwild — tuning constants. One place holds every number the game
// balances on, so a balance change never means hunting through the code.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  worldWidth: 2600,
  worldHeight: 1900,
  tileSize: 64,

  // The player, Ash, a young ember-keeper crossing the Ashen Vale.
  playerSpeed: 205,
  playerRadius: 16,
  playerMaxHealth: 100,
  playerMaxHunger: 100,
  playerMaxWarmth: 100,

  // A full day lasts two minutes of play: a long bright morning to gather,
  // then a short dangerous night. Dawn starts the clock at 06:00.
  dayLengthSec: 120,
  dayStartHour: 6,
  nightStartHour: 19,
  nightEndHour: 5,

  // Hunger falls slowly by day and faster at night; an empty belly eats health.
  hungerDrainPerSec: 0.55,
  hungerDrainNightPerSec: 0.8,
  starveDamagePerSec: 2.2,

  // Warmth falls at night and in the rain; a cold body loses health.
  warmthDrainNightPerSec: 1.6,
  warmthDrainRainPerSec: 2.4,
  warmthRegenFirePerSec: 14,
  warmthRegenTorchPerSec: 4,
  freezingDamagePerSec: 1.8,

  // Gathering: each node takes a few hits and gives its resource.
  nodeHits: { tree: 3, rock: 3, bush: 2, fiber: 1 },
  nodeYield: { tree: 2, rock: 2, bush: 3, fiber: 2 },
  gatherRange: 74,
  gatherCooldownSec: 0.34,

  // Food: a raw emberberry fills a little hunger; roasted at a campfire, more.
  berryHungerRaw: 14,
  berryHungerRoasted: 34,
  berryHealRoasted: 8,

  // Crafting recipes: id, key, name, cost, and what it gives.
  recipes: [
    { id: 'campfire', key: '1', name: 'Campfire', cost: { wood: 3, stone: 2 },
      blurb: 'Light, warmth, cooks berries' },
    { id: 'torch', key: '2', name: 'Torch', cost: { wood: 2, fiber: 1 },
      blurb: 'Carried light for the night' },
    { id: 'spear', key: '3', name: 'Spear', cost: { wood: 2, stone: 1 },
      blurb: 'Fight the ash-wolves' },
    { id: 'shelter', key: '4', name: 'Lean-to', cost: { wood: 4, fiber: 2 },
      blurb: 'Slow healing while near' },
  ],
  campfireLightRadius: 260,
  torchLightRadius: 190,
  shelterHealPerSec: 2.5,
  shelterRadius: 120,

  // Combat: bare hands hurt a wolf a little; a spear hurts it a lot.
  attackRange: 62,
  attackDamageBare: 1,
  attackDamageSpear: 2,
  attackCooldownSec: 0.42,
  wolfHealth: 3,
  wolfSpeed: 132,
  wolfSpeedNight: 158,
  wolfDamage: 9,
  wolfAttackCooldownSec: 0.9,
  wolfSpawnNight: 3,
  wolfSpawnDay: 1,
  wolfDespawnDaylightSec: 240,

  // Weather: rain comes in short bursts and dims every fire a little.
  rainChancePerSec: 0.012,
  rainMinSec: 14,
  rainMaxSec: 30,
  rainFireDim: 0.55,

  // Embers drift on the wind across the whole vale, day and night.
  emberCount: 46,
  emberDriftSpeed: 26,
};
