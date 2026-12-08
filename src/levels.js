import { Platform } from './platforms.js';
import { Gyroscope } from './gyroscope.js';
import { ConveyorBelt } from './conveyors.js';
import { MoltenPool, CoolingCrust, MovingHazard, SlagSplash } from './hazards.js';

export const TOTAL_ROUNDS = 10;

export const LEVEL_METADATA = [
  {
    id: 1,
    name: 'The First Spark',
    difficulty: 'Beginner',
    subtitle: 'Learn foundry traversal and stabilize your first molten-slag gyroscope.',
    introQuote: 'Ignite the outer gimbal and steady the smelting bridge.',
    completionMessage: 'The outer bridge holds steady! The deeper foundry halls await.',
    theme: { skyTop: '#0d0b0f', skyMid: '#1a1418', skyBot: '#2e1710', accent: '#ffaa2b' },
  },
  {
    id: 2,
    name: 'Ring of Balance',
    difficulty: 'Beginner',
    subtitle: 'Coordinate multiple tilting platforms through rhythmic gimbal stabilization.',
    introQuote: 'Five suspended spans sway above the crucible channel.',
    completionMessage: 'Every tilting beam locked in harmony across the chasm.',
    theme: { skyTop: '#0c0b10', skyMid: '#19151c', skyBot: '#2b1812', accent: '#ffb84d' },
  },
  {
    id: 3,
    name: 'Molten Crossing',
    difficulty: 'Easy–Medium',
    subtitle: 'Time your leaps over bubbling molten pools and erupting slag splashes.',
    introQuote: 'Watch the slag surface boil—erupting plumes strike without mercy.',
    completionMessage: 'You cleared the boiling vats without singeing a boot.',
    theme: { skyTop: '#110a0c', skyMid: '#211314', skyBot: '#3c180b', accent: '#ff7b24' },
  },
  {
    id: 4,
    name: 'Reversal Foundry',
    difficulty: 'Easy–Medium',
    subtitle: 'Every third gyroscope activation reverses adjacent conveyor belts.',
    introQuote: 'Count your activations—every third spin flips the iron treads.',
    completionMessage: 'The conveyor network obeys your gimbal cadence.',
    theme: { skyTop: '#0b0c10', skyMid: '#151820', skyBot: '#2a1a12', accent: '#5ce1e6' },
  },
  {
    id: 5,
    name: 'The Cooling Trap',
    difficulty: 'Medium',
    subtitle: 'Cross decks of spreading cooling slag crusts before magma fissures erupt.',
    introQuote: 'Glowing veins telegraph the crust wave—keep moving forward.',
    completionMessage: 'You outpaced the spreading slag crusts across the lower forge.',
    theme: { skyTop: '#100b0d', skyMid: '#1e1518', skyBot: '#351710', accent: '#ff9033' },
  },
  {
    id: 6,
    name: 'Tremor Chamber',
    difficulty: 'Medium',
    subtitle: 'Withstand heavy external foundry jolts that destabilize steep bridges.',
    introQuote: 'Steam hammers shake the chamber walls—re-stabilize after each tremor.',
    completionMessage: 'Even under crushing tremors, your gyroscopes held true.',
    theme: { skyTop: '#0e0b11', skyMid: '#1b141f', skyBot: '#301417', accent: '#ff6a33' },
  },
  {
    id: 7,
    name: 'Twin Gyroscopes',
    difficulty: 'Hard',
    subtitle: 'Balance two linked gyroscopes controlling separate alternating bridges.',
    introQuote: 'Alpha steadies the odd spans; Beta governs the even.',
    completionMessage: 'Twin gimbals synchronized! Both bridge circuits are balanced.',
    theme: { skyTop: '#0a0d12', skyMid: '#131a24', skyBot: '#291815', accent: '#62e6e0' },
  },
  {
    id: 8,
    name: 'The Shifting Forge',
    difficulty: 'Hard',
    subtitle: 'Ride moving iron shuttles alongside reversing conveyors and cooling crusts.',
    introQuote: 'Platforms drift on overhead rails while crusts erupt below.',
    completionMessage: 'Master of motion—shuttles, belts, and crusts conquered.',
    theme: { skyTop: '#0d0c12', skyMid: '#191722', skyBot: '#311a10', accent: '#f5b041' },
  },
  {
    id: 9,
    name: 'Inferno Protocol',
    difficulty: 'Very Hard',
    subtitle: 'Navigate three gyroscopes, fierce jolts, timed crucibles, and slag plumes.',
    introQuote: 'Full smelting pressure! Stay sharp between jolts and swinging ladles.',
    completionMessage: 'You survived the Inferno Protocol. Only the Core remains.',
    theme: { skyTop: '#13090a', skyMid: '#261112', skyBot: '#461509', accent: '#ff4d1a' },
  },
  {
    id: 10,
    name: 'The Crucible Core',
    difficulty: 'Extreme',
    subtitle: 'The ultimate gauntlet combining every foundry mechanism in one final hall.',
    introQuote: 'All mechanisms converge at the Crucible Core. Stabilize the heart of the forge!',
    completionMessage: 'THE CRUCIBLE CORE IS STABILIZED! All ten halls bow to your mastery.',
    theme: { skyTop: '#090910', skyMid: '#1a1220', skyBot: '#42160c', accent: '#ffd98e' },
  },
];

export function getRoundMeta(levelId) {
  return LEVEL_METADATA.find((m) => m.id === levelId) || LEVEL_METADATA[0];
}

export function createLevel(levelId) {
  const builders = {
    1: createRound1,
    2: createRound2,
    3: createRound3,
    4: createRound4,
    5: createRound5,
    6: createRound6,
    7: createRound7,
    8: createRound8,
    9: createRound9,
    10: createRound10,
  };
  const fn = builders[levelId];
  if (!fn) {
    throw new Error(`Unknown round id: ${levelId}`);
  }
  const level = fn();
  const meta = getRoundMeta(levelId);
  level.meta = meta;
  level.name = meta.name;
  level.difficulty = meta.difficulty;
  level.theme = meta.theme;
  return level;
}

function buildLevel(config) {
  return {
    id: config.id,
    bounds: config.bounds,
    spawn: config.spawn,
    joltInterval: config.joltInterval ?? 10,
    joltStrength: config.joltStrength ?? 16,
    platforms: (config.platforms || []).map((p) => new Platform(p)),
    gyroscopes: (config.gyroscopes || []).map((g) => new Gyroscope(g)),
    conveyors: (config.conveyors || []).map((c) => new ConveyorBelt(c)),
    moltenPools: (config.moltenPools || []).map((m) => new MoltenPool(m)),
    coolingCrusts: (config.coolingCrusts || []).map((cc) => new CoolingCrust(cc)),
    movingHazards: (config.movingHazards || []).map((mh) => new MovingHazard(mh)),
    slagSplashes: (config.slagSplashes || []).map((sp) => new SlagSplash(sp)),
    checkpoints: (config.checkpoints || []).map((cp) => ({ ...cp, activated: false })),
    relics: (config.relics || []).map((r) => ({ ...r, collected: false })),
    props: config.props || [],
    exitGate: config.exitGate,
    tutorials: config.tutorials || [],
  };
}

// Round 1: The First Spark (Beginner)
function createRound1() {
  return buildLevel({
    id: 1,
    bounds: { width: 2300, height: 720 },
    spawn: { x: 80, y: 540 },
    joltInterval: 12.5,
    joltStrength: 12,
    platforms: [
      { id: 'p1-start', x: 0, y: 540, width: 320, height: 180 },
      { id: 'p1-step1', x: 400, y: 495, width: 175, height: 28 },
      { id: 'p1-step2', x: 650, y: 455, width: 195, height: 28 },
      { id: 'p1-hub', x: 920, y: 455, width: 280, height: 265 },
      { id: 'p1-tilt-1', x: 1270, y: 445, width: 170, height: 24, tilting: true, tiltDirection: 1, initialStability: 42 },
      { id: 'p1-tilt-2', x: 1510, y: 425, width: 170, height: 24, tilting: true, tiltDirection: -1, tiltPhase: 1.2, initialStability: 42 },
      { id: 'p1-tilt-3', x: 1750, y: 445, width: 170, height: 24, tilting: true, tiltDirection: 1, tiltPhase: 2.4, initialStability: 42 },
      { id: 'p1-exit', x: 1990, y: 450, width: 310, height: 270 },
    ],
    gyroscopes: [
      {
        id: 'gyro-1',
        label: 'Spark Gimbal',
        x: 1100,
        y: 413,
        initialStability: 42,
        stabilityDecayRate: 2.0,
        connectedPlatformIds: ['p1-tilt-1', 'p1-tilt-2', 'p1-tilt-3'],
      },
    ],
    moltenPools: [
      { id: 'm1-a', x: 320, y: 655, width: 600, height: 65, phase: 0 },
      { id: 'm1-b', x: 1200, y: 655, width: 790, height: 65, phase: 1.4 },
    ],
    checkpoints: [{ id: 'cp-1', x: 975, y: 455 }],
    props: [
      { kind: 'sign', x: 185, y: 540, label: 'SPARK HALL' },
      { kind: 'vent', x: 260, y: 540 },
      { kind: 'gauge', x: 1035, y: 455 },
      { kind: 'vent', x: 2055, y: 450 },
    ],
    relics: [
      { id: 'r1-1', x: 485, y: 430 },
      { id: 'r1-2', x: 1595, y: 360 },
      { id: 'r1-3', x: 2060, y: 390 },
    ],
    exitGate: { x: 2130, y: 358, width: 64, height: 92 },
    tutorials: [
      { id: 't1-move', minX: 0, maxX: 560, text: 'Move with A / D (or Arrows) and Jump with Space, W, or Up.' },
      { id: 't1-gyro', minX: 560, maxX: 1200, requireUnactivated: true, text: 'Stand near the Molten Gyroscope and press [E] or Click it to stabilize the bridge ahead!' },
      { id: 't1-go', minX: 1160, maxX: 1980, requireActivated: true, text: 'Bridge stabilized! Cross the three spans to the Exit Gate.' },
    ],
  });
}

// Round 2: Ring of Balance (Beginner)
function createRound2() {
  return buildLevel({
    id: 2,
    bounds: { width: 2660, height: 720 },
    spawn: { x: 70, y: 520 },
    joltInterval: 10.5,
    joltStrength: 16,
    platforms: [
      { id: 'p2-start', x: 0, y: 520, width: 300, height: 200 },
      { id: 'p2-tilt-1', x: 370, y: 495, width: 170, height: 24, tilting: true, tiltDirection: 1, initialStability: 45 },
      { id: 'p2-tilt-2', x: 610, y: 470, width: 170, height: 24, tilting: true, tiltDirection: -1, tiltPhase: 1.5, initialStability: 45 },
      { id: 'p2-mid', x: 850, y: 465, width: 290, height: 255 },
      { id: 'p2-tilt-3', x: 1210, y: 445, width: 165, height: 24, tilting: true, tiltDirection: 1, tiltPhase: 0.6, initialStability: 44 },
      { id: 'p2-tilt-4', x: 1445, y: 420, width: 165, height: 24, tilting: true, tiltDirection: -1, tiltPhase: 2.0, initialStability: 44 },
      { id: 'p2-tilt-5', x: 1680, y: 440, width: 165, height: 24, tilting: true, tiltDirection: 1, tiltPhase: 3.1, initialStability: 44 },
      { id: 'p2-step', x: 1915, y: 455, width: 155, height: 26 },
      { id: 'p2-tilt-6', x: 2140, y: 440, width: 165, height: 24, tilting: true, tiltDirection: -1, initialStability: 44 },
      { id: 'p2-exit', x: 2375, y: 445, width: 285, height: 275 },
    ],
    gyroscopes: [
      {
        id: 'gyro-2a',
        label: 'West Ring',
        x: 220,
        y: 478,
        initialStability: 45,
        stabilityDecayRate: 2.5,
        connectedPlatformIds: ['p2-tilt-1', 'p2-tilt-2'],
      },
      {
        id: 'gyro-2b',
        label: 'Balance Core',
        x: 1055,
        y: 423,
        initialStability: 44,
        stabilityDecayRate: 2.6,
        connectedPlatformIds: ['p2-tilt-3', 'p2-tilt-4', 'p2-tilt-5', 'p2-tilt-6'],
      },
    ],
    moltenPools: [
      { id: 'm2-a', x: 300, y: 655, width: 550, height: 65, phase: 0.2 },
      { id: 'm2-b', x: 1140, y: 655, width: 1235, height: 65, phase: 1.6 },
    ],
    checkpoints: [{ id: 'cp-2', x: 910, y: 465 }],
    props: [
      { kind: 'gauge', x: 155, y: 520 },
      { kind: 'sign', x: 975, y: 465, label: 'RING OF BALANCE' },
      { kind: 'vent', x: 2430, y: 445 },
    ],
    relics: [
      { id: 'r2-1', x: 695, y: 405 },
      { id: 'r2-2', x: 1525, y: 355 },
      { id: 'r2-3', x: 2220, y: 375 },
    ],
    exitGate: { x: 2510, y: 353, width: 64, height: 92 },
    tutorials: [
      { id: 't2-ring', minX: 0, maxX: 820, text: 'Stabilize West Ring before crossing the dual tilting spans.' },
      { id: 't2-core', minX: 840, maxX: 1300, text: 'Balance Core governs four suspended bridges—steady it at the checkpoint!' },
    ],
  });
}

// Round 3: Molten Crossing (Easy–Medium)
function createRound3() {
  return buildLevel({
    id: 3,
    bounds: { width: 2820, height: 720 },
    spawn: { x: 70, y: 520 },
    joltInterval: 10.0,
    joltStrength: 18,
    platforms: [
      { id: 'p3-start', x: 0, y: 520, width: 280, height: 200 },
      { id: 'p3-stone-1', x: 385, y: 485, width: 155, height: 28 },
      { id: 'p3-stone-2', x: 645, y: 440, width: 165, height: 28 },
      { id: 'p3-tilt-1', x: 915, y: 425, width: 165, height: 24, tilting: true, tiltDirection: 1, initialStability: 50 },
      { id: 'p3-mid', x: 1170, y: 440, width: 300, height: 280 },
      { id: 'p3-stone-3', x: 1575, y: 405, width: 155, height: 28 },
      { id: 'p3-tilt-2', x: 1835, y: 385, width: 170, height: 24, tilting: true, tiltDirection: -1, initialStability: 46 },
      { id: 'p3-tilt-3', x: 2105, y: 410, width: 170, height: 24, tilting: true, tiltDirection: 1, tiltPhase: 1.5, initialStability: 46 },
      { id: 'p3-stone-4', x: 2370, y: 430, width: 145, height: 28 },
      { id: 'p3-exit', x: 2590, y: 430, width: 230, height: 290 },
    ],
    gyroscopes: [
      {
        id: 'gyro-3a',
        label: 'Slag Stabilizer',
        x: 205,
        y: 478,
        initialStability: 50,
        stabilityDecayRate: 2.4,
        connectedPlatformIds: ['p3-tilt-1'],
      },
      {
        id: 'gyro-3b',
        label: 'Crossing Gimbal',
        x: 1385,
        y: 398,
        initialStability: 46,
        stabilityDecayRate: 2.8,
        connectedPlatformIds: ['p3-tilt-2', 'p3-tilt-3'],
      },
    ],
    moltenPools: [
      { id: 'm3-a', x: 280, y: 650, width: 890, height: 70, phase: 0 },
      { id: 'm3-b', x: 1470, y: 650, width: 1120, height: 70, phase: 1.3 },
    ],
    slagSplashes: [
      { id: 'sp3-1', x: 332, baseY: 650, peakHeight: 245, idleDuration: 2.0, warningDuration: 1.0, eruptDuration: 1.3, initialOffset: 0.4 },
      { id: 'sp3-2', x: 592, baseY: 650, peakHeight: 255, idleDuration: 2.0, warningDuration: 1.0, eruptDuration: 1.3, initialOffset: 1.9 },
      { id: 'sp3-3', x: 1782, baseY: 650, peakHeight: 285, idleDuration: 1.9, warningDuration: 1.0, eruptDuration: 1.3, initialOffset: 0.8 },
      { id: 'sp3-4', x: 2322, baseY: 650, peakHeight: 265, idleDuration: 1.9, warningDuration: 1.0, eruptDuration: 1.3, initialOffset: 2.4 },
    ],
    checkpoints: [{ id: 'cp-3', x: 1230, y: 440 }],
    props: [
      { kind: 'beacon', x: 135, y: 520 },
      { kind: 'gauge', x: 1300, y: 440 },
      { kind: 'vent', x: 1435, y: 440 },
    ],
    relics: [
      { id: 'r3-1', x: 725, y: 375 },
      { id: 'r3-2', x: 1650, y: 340 },
      { id: 'r3-3', x: 2440, y: 365 },
    ],
    exitGate: { x: 2680, y: 338, width: 64, height: 92 },
    tutorials: [
      { id: 't3-splash', minX: 0, maxX: 900, text: 'Molten Crossing: Watch for bubbling amber hotspots—leap over gaps between slag splashes!' },
    ],
  });
}

// Round 4: Reversal Foundry (Easy–Medium)
function createRound4() {
  return buildLevel({
    id: 4,
    bounds: { width: 3420, height: 720 },
    spawn: { x: 70, y: 520 },
    joltInterval: 9.0,
    joltStrength: 20,
    platforms: [
      { id: 'p4-start', x: 0, y: 520, width: 310, height: 200 },
      { id: 'p4-tilt-1', x: 685, y: 475, width: 165, height: 24, tilting: true, tiltDirection: 1, initialStability: 48 },
      { id: 'p4-tilt-2', x: 925, y: 455, width: 165, height: 24, tilting: true, tiltDirection: -1, tiltPhase: 1.6, initialStability: 48 },
      { id: 'p4-mid1', x: 1165, y: 460, width: 290, height: 260 },
      { id: 'p4-mid2', x: 1830, y: 450, width: 250, height: 270 },
      { id: 'p4-tilt-3', x: 2155, y: 430, width: 170, height: 24, tilting: true, tiltDirection: 1, initialStability: 46 },
      { id: 'p4-mid3', x: 2400, y: 425, width: 220, height: 295 },
      { id: 'p4-tilt-4', x: 2695, y: 410, width: 165, height: 24, tilting: true, tiltDirection: -1, initialStability: 46 },
      { id: 'p4-exit', x: 3165, y: 415, width: 255, height: 305 },
    ],
    gyroscopes: [
      {
        id: 'gyro-4a',
        label: 'Conveyor West',
        x: 225,
        y: 478,
        initialStability: 48,
        stabilityDecayRate: 2.8,
        connectedPlatformIds: ['p4-tilt-1', 'p4-tilt-2'],
        adjacentConveyorIds: ['conv-4a'],
      },
      {
        id: 'gyro-4b',
        label: 'Conveyor Hub',
        x: 1365,
        y: 418,
        initialStability: 46,
        stabilityDecayRate: 3.0,
        connectedPlatformIds: ['p4-tilt-3'],
        adjacentConveyorIds: ['conv-4a', 'conv-4b', 'conv-4c'],
      },
      {
        id: 'gyro-4c',
        label: 'Conveyor East',
        x: 2520,
        y: 383,
        initialStability: 46,
        stabilityDecayRate: 3.0,
        connectedPlatformIds: ['p4-tilt-4'],
        adjacentConveyorIds: ['conv-4b', 'conv-4c'],
      },
    ],
    conveyors: [
      { id: 'conv-4a', x: 380, y: 495, width: 235, height: 26, direction: -1, speed: 110, adjacentGyroIds: ['gyro-4a', 'gyro-4b'] },
      { id: 'conv-4b', x: 1530, y: 450, width: 225, height: 26, direction: 1, speed: 120, adjacentGyroIds: ['gyro-4b', 'gyro-4c'] },
      { id: 'conv-4c', x: 2915, y: 415, width: 190, height: 26, direction: -1, speed: 115, adjacentGyroIds: ['gyro-4b', 'gyro-4c'] },
    ],
    moltenPools: [
      { id: 'm4-a', x: 310, y: 655, width: 855, height: 65, phase: 0.3 },
      { id: 'm4-b', x: 1455, y: 655, width: 375, height: 65, phase: 1.5 },
      { id: 'm4-c', x: 2080, y: 655, width: 320, height: 65, phase: 0.8 },
      { id: 'm4-d', x: 2620, y: 655, width: 545, height: 65, phase: 2.2 },
    ],
    movingHazards: [
      { id: 'haz-4a', x: 1940, y: 205, endX: 1940, endY: 310, width: 34, height: 34, speed: 1.25, phase: 0 },
    ],
    checkpoints: [
      { id: 'cp-4a', x: 1215, y: 460 },
      { id: 'cp-4b', x: 1875, y: 450 },
    ],
    props: [
      { kind: 'sign', x: 145, y: 520, label: '3RD SPIN FLIPS' },
      { kind: 'gauge', x: 1295, y: 460 },
      { kind: 'beacon', x: 2450, y: 425 },
    ],
    relics: [
      { id: 'r4-1', x: 500, y: 430 },
      { id: 'r4-2', x: 1645, y: 385 },
      { id: 'r4-3', x: 3010, y: 350 },
    ],
    exitGate: { x: 3260, y: 323, width: 64, height: 92 },
    tutorials: [
      { id: 't4-rev', minX: 0, maxX: 620, text: 'Reversal Foundry: Every 3rd gyroscope activation reverses adjacent conveyors!' },
    ],
  });
}

// Round 5: The Cooling Trap (Medium)
function createRound5() {
  return buildLevel({
    id: 5,
    bounds: { width: 3040, height: 720 },
    spawn: { x: 70, y: 520 },
    joltInterval: 8.5,
    joltStrength: 21,
    platforms: [
      { id: 'p5-start', x: 0, y: 520, width: 260, height: 200 },
      { id: 'p5-deck-1', x: 335, y: 495, width: 310, height: 225 },
      { id: 'p5-tilt-1', x: 720, y: 470, width: 170, height: 24, tilting: true, tiltDirection: 1, initialStability: 48 },
      { id: 'p5-deck-2', x: 965, y: 465, width: 370, height: 255 },
      { id: 'p5-tilt-2', x: 1410, y: 440, width: 165, height: 24, tilting: true, tiltDirection: -1, tiltPhase: 1.4, initialStability: 45 },
      { id: 'p5-tilt-3', x: 1650, y: 420, width: 165, height: 24, tilting: true, tiltDirection: 1, tiltPhase: 2.5, initialStability: 45 },
      { id: 'p5-deck-3', x: 1890, y: 430, width: 360, height: 290 },
      { id: 'p5-tilt-4', x: 2325, y: 415, width: 170, height: 24, tilting: true, tiltDirection: -1, initialStability: 44 },
      { id: 'p5-exit', x: 2575, y: 420, width: 465, height: 300 },
    ],
    gyroscopes: [
      {
        id: 'gyro-5a',
        label: 'Deck Gimbal',
        x: 205,
        y: 478,
        initialStability: 48,
        stabilityDecayRate: 3.0,
        connectedPlatformIds: ['p5-tilt-1'],
      },
      {
        id: 'gyro-5b',
        label: 'Crust Core',
        x: 1275,
        y: 423,
        initialStability: 45,
        stabilityDecayRate: 3.2,
        connectedPlatformIds: ['p5-tilt-2', 'p5-tilt-3'],
      },
      {
        id: 'gyro-5c',
        label: 'Exit Stabilizer',
        x: 2200,
        y: 388,
        initialStability: 44,
        stabilityDecayRate: 3.2,
        connectedPlatformIds: ['p5-tilt-4'],
      },
    ],
    coolingCrusts: [
      { id: 'cc5-1', x: 365, y: 495, width: 250, segmentCount: 3, staggerDelay: 0.55, clearDuration: 1.8, warningDuration: 1.2, activeDuration: 2.1, coolingDuration: 1.1, initialOffset: 0.4 },
      { id: 'cc5-2', x: 1030, y: 465, width: 215, segmentCount: 3, staggerDelay: 0.55, clearDuration: 1.8, warningDuration: 1.2, activeDuration: 2.2, coolingDuration: 1.1, initialOffset: 1.8 },
      { id: 'cc5-3', x: 1965, y: 430, width: 205, segmentCount: 3, staggerDelay: 0.5, clearDuration: 1.7, warningDuration: 1.2, activeDuration: 2.2, coolingDuration: 1.1, initialOffset: 0.9 },
      { id: 'cc5-4', x: 2610, y: 420, width: 175, segmentCount: 2, staggerDelay: 0.6, clearDuration: 1.8, warningDuration: 1.2, activeDuration: 2.0, coolingDuration: 1.1, initialOffset: 2.1 },
    ],
    moltenPools: [
      { id: 'm5-a', x: 260, y: 655, width: 705, height: 65, phase: 0.5 },
      { id: 'm5-b', x: 1335, y: 655, width: 555, height: 65, phase: 1.8 },
      { id: 'm5-c', x: 2250, y: 655, width: 325, height: 65, phase: 0.9 },
    ],
    checkpoints: [
      { id: 'cp-5a', x: 995, y: 465 },
      { id: 'cp-5b', x: 1925, y: 430 },
    ],
    props: [
      { kind: 'vent', x: 140, y: 520 },
      { kind: 'vent', x: 1315, y: 465 },
      { kind: 'gauge', x: 2225, y: 430 },
    ],
    relics: [
      { id: 'r5-1', x: 490, y: 425 },
      { id: 'r5-2', x: 1730, y: 355 },
      { id: 'r5-3', x: 2410, y: 350 },
    ],
    exitGate: { x: 2875, y: 328, width: 64, height: 92 },
    tutorials: [
      { id: 't5-crust', minX: 0, maxX: 900, text: 'The Cooling Trap: Slag crusts erupt sequentially—reposition onto clear or dark cooled plates!' },
    ],
  });
}

// Round 6: Tremor Chamber (Medium)
function createRound6() {
  return buildLevel({
    id: 6,
    bounds: { width: 3020, height: 720 },
    spawn: { x: 70, y: 520 },
    joltInterval: 6.4,
    joltStrength: 28,
    platforms: [
      { id: 'p6-start', x: 0, y: 520, width: 290, height: 200 },
      { id: 'p6-tilt-1', x: 360, y: 495, width: 165, height: 24, tilting: true, tiltDirection: 1, maxTiltAngle: 0.33, initialStability: 50 },
      { id: 'p6-tilt-2', x: 600, y: 470, width: 165, height: 24, tilting: true, tiltDirection: -1, maxTiltAngle: 0.33, tiltPhase: 1.3, initialStability: 50 },
      { id: 'p6-hub-1', x: 840, y: 465, width: 300, height: 255 },
      { id: 'p6-tilt-3', x: 1215, y: 445, width: 165, height: 24, tilting: true, tiltDirection: 1, maxTiltAngle: 0.34, initialStability: 46 },
      { id: 'p6-tilt-4', x: 1455, y: 420, width: 165, height: 24, tilting: true, tiltDirection: -1, maxTiltAngle: 0.34, tiltPhase: 1.8, initialStability: 46 },
      { id: 'p6-tilt-5', x: 1695, y: 440, width: 165, height: 24, tilting: true, tiltDirection: 1, maxTiltAngle: 0.34, tiltPhase: 2.9, initialStability: 46 },
      { id: 'p6-hub-2', x: 1935, y: 440, width: 270, height: 280 },
      { id: 'p6-tilt-6', x: 2280, y: 425, width: 170, height: 24, tilting: true, tiltDirection: -1, maxTiltAngle: 0.34, initialStability: 45 },
      { id: 'p6-tilt-7', x: 2525, y: 410, width: 165, height: 24, tilting: true, tiltDirection: 1, maxTiltAngle: 0.34, initialStability: 45 },
      { id: 'p6-exit', x: 2765, y: 415, width: 255, height: 305 },
    ],
    gyroscopes: [
      {
        id: 'gyro-6a',
        label: 'Tremor Anchor A',
        x: 215,
        y: 478,
        initialStability: 52,
        stabilityDecayRate: 4.2,
        connectedPlatformIds: ['p6-tilt-1', 'p6-tilt-2'],
      },
      {
        id: 'gyro-6b',
        label: 'Tremor Anchor B',
        x: 1055,
        y: 423,
        initialStability: 48,
        stabilityDecayRate: 4.5,
        connectedPlatformIds: ['p6-tilt-3', 'p6-tilt-4', 'p6-tilt-5'],
      },
      {
        id: 'gyro-6c',
        label: 'Tremor Anchor C',
        x: 2115,
        y: 398,
        initialStability: 48,
        stabilityDecayRate: 4.5,
        connectedPlatformIds: ['p6-tilt-6', 'p6-tilt-7'],
      },
    ],
    moltenPools: [
      { id: 'm6-a', x: 290, y: 655, width: 550, height: 65, phase: 0 },
      { id: 'm6-b', x: 1140, y: 655, width: 795, height: 65, phase: 1.4 },
      { id: 'm6-c', x: 2205, y: 655, width: 560, height: 65, phase: 2.3 },
    ],
    movingHazards: [
      { id: 'haz-6a', x: 1640, y: 195, endX: 1640, endY: 295, width: 34, height: 34, speed: 1.4, phase: 0.4 },
    ],
    checkpoints: [
      { id: 'cp-6a', x: 895, y: 465 },
      { id: 'cp-6b', x: 1985, y: 440 },
    ],
    props: [
      { kind: 'beacon', x: 145, y: 520 },
      { kind: 'beacon', x: 975, y: 465 },
      { kind: 'gauge', x: 2045, y: 440 },
    ],
    relics: [
      { id: 'r6-1', x: 680, y: 405 },
      { id: 'r6-2', x: 1535, y: 355 },
      { id: 'r6-3', x: 2605, y: 345 },
    ],
    exitGate: { x: 2875, y: 323, width: 64, height: 92 },
    tutorials: [
      { id: 't6-jolt', minX: 0, maxX: 900, text: 'Tremor Chamber: Heavy foundry jolts hit rapidly—re-stabilize steep bridges before crossing!' },
    ],
  });
}

// Round 7: Twin Gyroscopes (Hard)
function createRound7() {
  return buildLevel({
    id: 7,
    bounds: { width: 3380, height: 720 },
    spawn: { x: 70, y: 520 },
    joltInterval: 7.0,
    joltStrength: 24,
    platforms: [
      { id: 'p7-start', x: 0, y: 520, width: 260, height: 200 },
      { id: 'p7-step-1', x: 335, y: 485, width: 150, height: 26 },
      { id: 'p7-tilt-w1', x: 560, y: 465, width: 160, height: 24, tilting: true, tiltDirection: 1, initialStability: 48 },
      { id: 'p7-twin-hub', x: 800, y: 460, width: 450, height: 260 },
      // Alternating 4-bridge twin chasm: odd controlled by Alpha, even controlled by Beta!
      { id: 'p7-tilt-a1', x: 1325, y: 440, width: 160, height: 24, tilting: true, tiltDirection: 1, maxTiltAngle: 0.31, initialStability: 42 },
      { id: 'p7-tilt-b1', x: 1560, y: 420, width: 160, height: 24, tilting: true, tiltDirection: -1, maxTiltAngle: 0.31, tiltPhase: 1.5, initialStability: 42 },
      { id: 'p7-tilt-a2', x: 1795, y: 440, width: 160, height: 24, tilting: true, tiltDirection: 1, maxTiltAngle: 0.31, tiltPhase: 2.2, initialStability: 42 },
      { id: 'p7-tilt-b2', x: 2030, y: 425, width: 160, height: 24, tilting: true, tiltDirection: -1, maxTiltAngle: 0.31, tiltPhase: 3.1, initialStability: 42 },
      { id: 'p7-mid2', x: 2265, y: 435, width: 340, height: 285 },
      { id: 'p7-tilt-a3', x: 2680, y: 420, width: 160, height: 24, tilting: true, tiltDirection: 1, initialStability: 44 },
      { id: 'p7-tilt-b3', x: 2915, y: 405, width: 160, height: 24, tilting: true, tiltDirection: -1, initialStability: 44 },
      { id: 'p7-exit', x: 3150, y: 410, width: 230, height: 310 },
    ],
    gyroscopes: [
      {
        id: 'gyro-7entry',
        label: 'Entry Gimbal',
        x: 195,
        y: 478,
        initialStability: 50,
        stabilityDecayRate: 3.2,
        connectedPlatformIds: ['p7-tilt-w1'],
      },
      {
        id: 'gyro-7alpha',
        label: 'Twin Alpha (Odd)',
        x: 980,
        y: 418,
        initialStability: 42,
        stabilityDecayRate: 3.6,
        connectedPlatformIds: ['p7-tilt-a1', 'p7-tilt-a2'],
      },
      {
        id: 'gyro-7beta',
        label: 'Twin Beta (Even)',
        x: 1170,
        y: 418,
        initialStability: 42,
        stabilityDecayRate: 3.6,
        connectedPlatformIds: ['p7-tilt-b1', 'p7-tilt-b2'],
      },
      {
        id: 'gyro-7endA',
        label: 'East Alpha',
        x: 2375,
        y: 393,
        initialStability: 44,
        stabilityDecayRate: 3.5,
        connectedPlatformIds: ['p7-tilt-a3'],
      },
      {
        id: 'gyro-7endB',
        label: 'East Beta',
        x: 2535,
        y: 393,
        initialStability: 44,
        stabilityDecayRate: 3.5,
        connectedPlatformIds: ['p7-tilt-b3'],
      },
    ],
    moltenPools: [
      { id: 'm7-a', x: 260, y: 655, width: 540, height: 65, phase: 0 },
      { id: 'm7-b', x: 1250, y: 655, width: 1015, height: 65, phase: 1.2 },
      { id: 'm7-c', x: 2605, y: 655, width: 545, height: 65, phase: 2.1 },
    ],
    movingHazards: [
      { id: 'haz-7a', x: 1742, y: 190, endX: 1742, endY: 295, width: 34, height: 34, speed: 1.45, phase: 0.2 },
    ],
    checkpoints: [
      { id: 'cp-7a', x: 855, y: 460 },
      { id: 'cp-7b', x: 2305, y: 435 },
    ],
    props: [
      { kind: 'pylon', x: 920, y: 460 },
      { kind: 'pylon', x: 1075, y: 460 },
      { kind: 'pylon', x: 2455, y: 435 },
    ],
    relics: [
      { id: 'r7-1', x: 640, y: 400 },
      { id: 'r7-2', x: 1640, y: 355 },
      { id: 'r7-3', x: 2995, y: 340 },
    ],
    exitGate: { x: 3240, y: 318, width: 64, height: 92 },
    tutorials: [
      { id: 't7-twin', minX: 780, maxX: 1260, text: 'Twin Gyroscopes: Activate BOTH Alpha and Beta to stabilize the alternating spans ahead!' },
    ],
  });
}

// Round 8: The Shifting Forge (Hard)
function createRound8() {
  return buildLevel({
    id: 8,
    bounds: { width: 3480, height: 720 },
    spawn: { x: 70, y: 520 },
    joltInterval: 7.2,
    joltStrength: 24,
    platforms: [
      { id: 'p8-start', x: 0, y: 520, width: 290, height: 200 },
      // Horizontal shuttle 1 (spans gap cleanly at closest approach)
      { id: 'p8-move-1', x: 355, y: 495, width: 155, height: 24, moving: true, endX: 485, endY: 480, moveSpeed: 1.1, movePhase: 0 },
      { id: 'p8-mid-1', x: 710, y: 475, width: 310, height: 245 },
      { id: 'p8-tilt-1', x: 1380, y: 455, width: 165, height: 24, tilting: true, tiltDirection: 1, initialStability: 46 },
      { id: 'p8-mid-2', x: 1615, y: 450, width: 290, height: 270 },
      // Vertical + horizontal shuttle 2
      { id: 'p8-move-2', x: 1975, y: 445, width: 155, height: 24, moving: true, endX: 2070, endY: 375, moveSpeed: 1.05, movePhase: 0.7 },
      { id: 'p8-mid-3', x: 2295, y: 400, width: 300, height: 320 },
      // Horizontal shuttle 3
      { id: 'p8-move-3', x: 2665, y: 405, width: 150, height: 24, moving: true, endX: 2790, endY: 405, moveSpeed: 1.15, movePhase: 1.4 },
      { id: 'p8-exit', x: 3225, y: 410, width: 255, height: 310 },
    ],
    gyroscopes: [
      {
        id: 'gyro-8a',
        label: 'Shift Anchor West',
        x: 945,
        y: 433,
        initialStability: 46,
        stabilityDecayRate: 3.3,
        connectedPlatformIds: ['p8-tilt-1'],
        adjacentConveyorIds: ['conv-8a'],
      },
      {
        id: 'gyro-8b',
        label: 'Shift Anchor East',
        x: 2480,
        y: 358,
        initialStability: 48,
        stabilityDecayRate: 3.3,
        connectedPlatformIds: [],
        adjacentConveyorIds: ['conv-8a', 'conv-8b'],
      },
    ],
    conveyors: [
      { id: 'conv-8a', x: 1090, y: 470, width: 220, height: 26, direction: -1, speed: 120, adjacentGyroIds: ['gyro-8a', 'gyro-8b'] },
      { id: 'conv-8b', x: 2990, y: 410, width: 175, height: 26, direction: -1, speed: 115, adjacentGyroIds: ['gyro-8b'] },
    ],
    coolingCrusts: [
      { id: 'cc8-1', x: 745, y: 475, width: 155, segmentCount: 2, staggerDelay: 0.6, clearDuration: 1.9, warningDuration: 1.2, activeDuration: 2.0, coolingDuration: 1.1, initialOffset: 0.3 },
      { id: 'cc8-2', x: 1690, y: 450, width: 195, segmentCount: 3, staggerDelay: 0.55, clearDuration: 1.8, warningDuration: 1.2, activeDuration: 2.0, coolingDuration: 1.1, initialOffset: 1.2 },
    ],
    moltenPools: [
      { id: 'm8-a', x: 290, y: 655, width: 420, height: 65, phase: 0 },
      { id: 'm8-b', x: 1020, y: 655, width: 595, height: 65, phase: 1.1 },
      { id: 'm8-c', x: 1905, y: 655, width: 390, height: 65, phase: 2.0 },
      { id: 'm8-d', x: 2595, y: 655, width: 630, height: 65, phase: 0.7 },
    ],
    checkpoints: [
      { id: 'cp-8a', x: 1645, y: 450 },
      { id: 'cp-8b', x: 2345, y: 400 },
    ],
    props: [
      { kind: 'gauge', x: 140, y: 520 },
      { kind: 'sign', x: 2410, y: 400, label: 'SHIFTING RAILS' },
      { kind: 'vent', x: 3260, y: 410 },
    ],
    relics: [
      { id: 'r8-1', x: 500, y: 420 },
      { id: 'r8-2', x: 1460, y: 390 },
      { id: 'r8-3', x: 3080, y: 345 },
    ],
    exitGate: { x: 3320, y: 318, width: 64, height: 92 },
    tutorials: [
      { id: 't8-shift', minX: 0, maxX: 700, text: 'The Shifting Forge: Ride moving iron shuttles across molten chasms while dodging crusts!' },
    ],
  });
}

// Round 9: Inferno Protocol (Very Hard)
function createRound9() {
  return buildLevel({
    id: 9,
    bounds: { width: 3760, height: 720 },
    spawn: { x: 70, y: 520 },
    joltInterval: 5.9,
    joltStrength: 31,
    platforms: [
      { id: 'p9-start', x: 0, y: 520, width: 280, height: 200 },
      { id: 'p9-tilt-1', x: 355, y: 490, width: 160, height: 24, tilting: true, tiltDirection: 1, maxTiltAngle: 0.34, initialStability: 44 },
      { id: 'p9-tilt-2', x: 595, y: 465, width: 160, height: 24, tilting: true, tiltDirection: -1, maxTiltAngle: 0.34, tiltPhase: 1.4, initialStability: 44 },
      { id: 'p9-deck-1', x: 830, y: 465, width: 310, height: 255 },
      { id: 'p9-mid-1', x: 1475, y: 445, width: 290, height: 275 },
      { id: 'p9-tilt-3', x: 1840, y: 425, width: 160, height: 24, tilting: true, tiltDirection: 1, maxTiltAngle: 0.35, initialStability: 42 },
      { id: 'p9-tilt-4', x: 2080, y: 405, width: 160, height: 24, tilting: true, tiltDirection: -1, maxTiltAngle: 0.35, tiltPhase: 2.1, initialStability: 42 },
      { id: 'p9-deck-2', x: 2320, y: 415, width: 330, height: 305 },
      { id: 'p9-tilt-5', x: 2725, y: 400, width: 160, height: 24, tilting: true, tiltDirection: 1, maxTiltAngle: 0.35, initialStability: 42 },
      { id: 'p9-step-end', x: 3215, y: 410, width: 150, height: 28 },
      { id: 'p9-exit', x: 3440, y: 410, width: 320, height: 310 },
    ],
    gyroscopes: [
      {
        id: 'gyro-9a',
        label: 'Inferno Node I',
        x: 205,
        y: 478,
        initialStability: 44,
        stabilityDecayRate: 4.5,
        connectedPlatformIds: ['p9-tilt-1', 'p9-tilt-2'],
        adjacentConveyorIds: ['conv-9a'],
      },
      {
        id: 'gyro-9b',
        label: 'Inferno Node II',
        x: 1685,
        y: 403,
        initialStability: 42,
        stabilityDecayRate: 4.8,
        connectedPlatformIds: ['p9-tilt-3', 'p9-tilt-4'],
        adjacentConveyorIds: ['conv-9a', 'conv-9b'],
      },
      {
        id: 'gyro-9c',
        label: 'Inferno Node III',
        x: 2575,
        y: 373,
        initialStability: 42,
        stabilityDecayRate: 4.8,
        connectedPlatformIds: ['p9-tilt-5'],
        adjacentConveyorIds: ['conv-9b'],
      },
    ],
    conveyors: [
      { id: 'conv-9a', x: 1210, y: 455, width: 200, height: 26, direction: -1, speed: 128, adjacentGyroIds: ['gyro-9a', 'gyro-9b'] },
      { id: 'conv-9b', x: 2955, y: 410, width: 195, height: 26, direction: -1, speed: 128, adjacentGyroIds: ['gyro-9b', 'gyro-9c'] },
    ],
    coolingCrusts: [
      { id: 'cc9-1', x: 910, y: 465, width: 200, segmentCount: 3, staggerDelay: 0.48, clearDuration: 1.6, warningDuration: 1.1, activeDuration: 2.2, coolingDuration: 1.0, initialOffset: 0.5 },
      { id: 'cc9-2', x: 2375, y: 415, width: 160, segmentCount: 2, staggerDelay: 0.55, clearDuration: 1.6, warningDuration: 1.1, activeDuration: 2.1, coolingDuration: 1.0, initialOffset: 1.6 },
    ],
    moltenPools: [
      { id: 'm9-a', x: 280, y: 650, width: 550, height: 70, phase: 0.2 },
      { id: 'm9-b', x: 1140, y: 650, width: 335, height: 70, phase: 1.1 },
      { id: 'm9-c', x: 1765, y: 650, width: 555, height: 70, phase: 2.0 },
      { id: 'm9-d', x: 2650, y: 650, width: 790, height: 70, phase: 0.9 },
    ],
    slagSplashes: [
      { id: 'sp9-1', x: 790, baseY: 650, peakHeight: 265, idleDuration: 1.7, warningDuration: 0.95, eruptDuration: 1.3, initialOffset: 0.6 },
      { id: 'sp9-2', x: 3180, baseY: 650, peakHeight: 285, idleDuration: 1.7, warningDuration: 0.95, eruptDuration: 1.3, initialOffset: 1.9 },
    ],
    movingHazards: [
      { id: 'haz-9a', x: 1425, y: 180, endX: 1425, endY: 295, width: 34, height: 34, speed: 1.55, phase: 0 },
      { id: 'haz-9b', x: 2025, y: 175, endX: 2025, endY: 285, width: 34, height: 34, speed: 1.6, phase: 1.4 },
    ],
    checkpoints: [
      { id: 'cp-9a', x: 865, y: 465 },
      { id: 'cp-9b', x: 1525, y: 445 },
      { id: 'cp-9c', x: 2345, y: 415 },
    ],
    props: [
      { kind: 'beacon', x: 135, y: 520 },
      { kind: 'beacon', x: 1610, y: 445 },
      { kind: 'vent', x: 2625, y: 415 },
    ],
    relics: [
      { id: 'r9-1', x: 675, y: 400 },
      { id: 'r9-2', x: 1920, y: 360 },
      { id: 'r9-3', x: 3290, y: 345 },
    ],
    exitGate: { x: 3565, y: 318, width: 64, height: 92 },
    tutorials: [
      { id: 't9-inf', minX: 0, maxX: 750, text: 'Inferno Protocol: Powerful jolts and erupting plumes ahead—stabilize before every leap!' },
    ],
  });
}

// Round 10: The Crucible Core (Extreme)
function createRound10() {
  return buildLevel({
    id: 10,
    bounds: { width: 4120, height: 720 },
    spawn: { x: 70, y: 520 },
    joltInterval: 5.6,
    joltStrength: 34,
    platforms: [
      { id: 'p10-start', x: 0, y: 520, width: 290, height: 200 },
      // Moving shuttle 1 over boiling pool + splash
      { id: 'p10-move-1', x: 645, y: 485, width: 150, height: 24, moving: true, endX: 775, endY: 465, moveSpeed: 1.2, movePhase: 0 },
      { id: 'p10-twin-hub', x: 1000, y: 460, width: 420, height: 260 },
      // Twin-gyro alternating 3-span bridge
      { id: 'p10-tilt-a1', x: 1495, y: 440, width: 160, height: 24, tilting: true, tiltDirection: 1, maxTiltAngle: 0.35, initialStability: 40 },
      { id: 'p10-tilt-b1', x: 1730, y: 420, width: 160, height: 24, tilting: true, tiltDirection: -1, maxTiltAngle: 0.35, tiltPhase: 1.4, initialStability: 40 },
      { id: 'p10-tilt-a2', x: 1965, y: 435, width: 160, height: 24, tilting: true, tiltDirection: 1, maxTiltAngle: 0.35, tiltPhase: 2.5, initialStability: 40 },
      { id: 'p10-mid-2', x: 2200, y: 440, width: 340, height: 280 },
      // Moving elevator shuttle 2
      { id: 'p10-move-2', x: 2610, y: 440, width: 155, height: 24, moving: true, endX: 2705, endY: 375, moveSpeed: 1.15, movePhase: 0.8 },
      { id: 'p10-mid-3', x: 2930, y: 400, width: 320, height: 320 },
      { id: 'p10-tilt-end', x: 3575, y: 400, width: 165, height: 24, tilting: true, tiltDirection: -1, maxTiltAngle: 0.35, initialStability: 42 },
      { id: 'p10-exit', x: 3815, y: 405, width: 305, height: 315 },
    ],
    gyroscopes: [
      {
        id: 'gyro-10a',
        label: 'Core Outer',
        x: 215,
        y: 478,
        initialStability: 46,
        stabilityDecayRate: 4.5,
        connectedPlatformIds: [],
        adjacentConveyorIds: ['conv-10a'],
      },
      {
        id: 'gyro-10b',
        label: 'Core Alpha',
        x: 1185,
        y: 418,
        initialStability: 40,
        stabilityDecayRate: 4.8,
        connectedPlatformIds: ['p10-tilt-a1', 'p10-tilt-a2'],
        adjacentConveyorIds: ['conv-10a', 'conv-10b'],
      },
      {
        id: 'gyro-10c',
        label: 'Core Beta',
        x: 1350,
        y: 418,
        initialStability: 40,
        stabilityDecayRate: 4.8,
        connectedPlatformIds: ['p10-tilt-b1'],
        adjacentConveyorIds: ['conv-10b'],
      },
      {
        id: 'gyro-10d',
        label: 'Core Heart',
        x: 3175,
        y: 358,
        initialStability: 42,
        stabilityDecayRate: 4.8,
        connectedPlatformIds: ['p10-tilt-end'],
        adjacentConveyorIds: ['conv-10b'],
      },
    ],
    conveyors: [
      { id: 'conv-10a', x: 360, y: 495, width: 215, height: 26, direction: -1, speed: 125, adjacentGyroIds: ['gyro-10a', 'gyro-10b'] },
      { id: 'conv-10b', x: 3320, y: 400, width: 185, height: 26, direction: -1, speed: 130, adjacentGyroIds: ['gyro-10b', 'gyro-10c', 'gyro-10d'] },
    ],
    coolingCrusts: [
      { id: 'cc10-1', x: 2295, y: 440, width: 215, segmentCount: 3, staggerDelay: 0.45, clearDuration: 1.55, warningDuration: 1.05, activeDuration: 2.2, coolingDuration: 1.0, initialOffset: 0.4 },
      { id: 'cc10-2', x: 2990, y: 400, width: 145, segmentCount: 2, staggerDelay: 0.5, clearDuration: 1.6, warningDuration: 1.05, activeDuration: 2.1, coolingDuration: 1.0, initialOffset: 1.3 },
    ],
    moltenPools: [
      { id: 'm10-a', x: 290, y: 650, width: 710, height: 70, phase: 0 },
      { id: 'm10-b', x: 1420, y: 650, width: 780, height: 70, phase: 1.2 },
      { id: 'm10-c', x: 2540, y: 650, width: 390, height: 70, phase: 2.1 },
      { id: 'm10-d', x: 3250, y: 650, width: 565, height: 70, phase: 0.7 },
    ],
    slagSplashes: [
      { id: 'sp10-1', x: 960, baseY: 650, peakHeight: 260, idleDuration: 1.65, warningDuration: 0.95, eruptDuration: 1.3, initialOffset: 0.3 },
      { id: 'sp10-2', x: 3535, baseY: 650, peakHeight: 280, idleDuration: 1.65, warningDuration: 0.95, eruptDuration: 1.3, initialOffset: 1.8 },
    ],
    movingHazards: [
      { id: 'haz-10a', x: 1680, y: 175, endX: 1680, endY: 285, width: 34, height: 34, speed: 1.6, phase: 0.3 },
      { id: 'haz-10b', x: 2880, y: 165, endX: 2880, endY: 270, width: 34, height: 34, speed: 1.65, phase: 1.5 },
    ],
    checkpoints: [
      { id: 'cp-10a', x: 1055, y: 460 },
      { id: 'cp-10b', x: 2240, y: 440 },
      { id: 'cp-10c', x: 2960, y: 400 },
    ],
    props: [
      { kind: 'pylon', x: 145, y: 520 },
      { kind: 'pylon', x: 1265, y: 460 },
      { kind: 'beacon', x: 3220, y: 400 },
      { kind: 'pylon', x: 3865, y: 405 },
    ],
    relics: [
      { id: 'r10-1', x: 750, y: 405 },
      { id: 'r10-2', x: 1810, y: 355 },
      { id: 'r10-3', x: 3655, y: 335 },
    ],
    exitGate: { x: 3945, y: 313, width: 64, height: 92 },
    tutorials: [
      { id: 't10-core', minX: 0, maxX: 980, text: 'The Crucible Core: Combine every skill—shuttles, twin gimbals, conveyor reversals, crusts, and splashes!' },
    ],
  });
}
