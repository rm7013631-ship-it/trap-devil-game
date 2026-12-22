import type { LevelDef } from './types';

/**
 * TRAP DEVIL — Level Registry
 * Architected declaratively so scaling to 100+ levels only requires adding new LevelDef packs.
 *
 * Physics reference:
 *  - Player hitbox: 24 x 30
 *  - Max jump height: ~94px (keep step-ups <= 78px)
 *  - Max flat jump gap: ~185px (keep fair gaps <= 135px)
 *  - Standard floor top Y: 410, Door size: 40 x 58 (y = 352 on floor 410)
 */

const DOOR_W = 40;
const DOOR_H = 58;
const FLOOR_Y = 410;

const CORE_LEVELS: LevelDef[] = [
  // LEVEL 1: "First Step" — Classic troll warm-up: vanishing bridge tile + pop-up spike before the door
  {
    index: 0,
    title: 'First Step',
    subtitle: 'Nothing looks suspicious here.',
    worldWidth: 1020,
    worldHeight: 540,
    spawnX: 90,
    spawnY: FLOOR_Y - 30,
    killY: 600,
    platforms: [
      { id: 'l1-left-wall', x: -24, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l1-right-wall', x: 1020, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l1-start', x: 0, y: FLOOR_Y, w: 320, h: 160, kind: 'solid' },
      // Suddenly vanishes when player approaches
      { id: 'l1-vanish', x: 320, y: FLOOR_Y, w: 108, h: 160, kind: 'vanish', triggerX: 292, delay: 0.04, tell: 'seam' },
      { id: 'l1-mid', x: 428, y: FLOOR_Y, w: 252, h: 160, kind: 'solid' },
      // Small fair gap
      { id: 'l1-end', x: 752, y: FLOOR_Y, w: 268, h: 160, kind: 'solid' },
    ],
    spikes: [
      // Cheeky surprise spike pops up right before the door
      { id: 'l1-sp1', x: 806, y: FLOOR_Y - 24, w: 36, h: 24, dir: 'up', hidden: true, triggerX: 742, delay: 0.02 },
    ],
    doors: [
      { id: 'l1-door', x: 912, y: FLOOR_Y - DOOR_H, w: DOOR_W, h: DOOR_H },
    ],
    torches: [
      { x: 130, y: 318 },
      { x: 550, y: 318 },
      { x: 932, y: 295 },
    ],
    signs: [
      { x: 170, y: FLOOR_Y, text: 'EZ' },
    ],
  },

  // LEVEL 2: "Look Up" — Falling ceiling slam + sneaky jump-back ground spike
  {
    index: 1,
    title: 'Look Up',
    subtitle: 'Mind your helmet.',
    worldWidth: 1120,
    worldHeight: 540,
    spawnX: 84,
    spawnY: FLOOR_Y - 30,
    killY: 600,
    platforms: [
      { id: 'l2-wl', x: -24, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l2-wr', x: 1120, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l2-ceil-cap', x: 0, y: 0, w: 1120, h: 48, kind: 'solid' },
      { id: 'l2-floor1', x: 0, y: FLOOR_Y, w: 1120, h: 160, kind: 'solid' },
      // Falling ceiling #1
      { id: 'l2-fall1', x: 330, y: 48, w: 110, h: 96, kind: 'falling', triggerX: 295, fallSpeed: 680, dy: 266, tell: 'crack' },
      // Raised step forcing jump under ceiling #2
      { id: 'l2-step', x: 540, y: 356, w: 120, h: 54, kind: 'solid' },
      // Falling ceiling #2 waits right past the step
      { id: 'l2-fall2', x: 740, y: 48, w: 130, h: 100, kind: 'falling', triggerX: 705, fallSpeed: 760, dy: 262, tell: 'crack' },
    ],
    spikes: [
      // Surprise spike behind you when you dodge ceiling #1
      { id: 'l2-sp1', x: 248, y: FLOOR_Y - 24, w: 32, h: 24, dir: 'up', hidden: true, triggerX: 300, delay: 0.14 },
      { id: 'l2-sp2', x: 586, y: 356 - 24, w: 28, h: 24, dir: 'up' },
      // Pop-up spike right behind ceiling #2
      { id: 'l2-sp3', x: 912, y: FLOOR_Y - 24, w: 36, h: 24, dir: 'up', hidden: true, triggerX: 830, delay: 0.05 },
    ],
    doors: [
      { id: 'l2-door', x: 1020, y: FLOOR_Y - DOOR_H, w: DOOR_W, h: DOOR_H },
    ],
    torches: [
      { x: 120, y: 318 },
      { x: 500, y: 318 },
      { x: 970, y: 300 },
    ],
  },

  // LEVEL 3: "Crumbly Bridge" — Collapsing platforms & a fake safe stepping stone
  {
    index: 2,
    title: 'Crumbly Bridge',
    subtitle: 'Hesitation is heavy.',
    worldWidth: 1180,
    worldHeight: 540,
    spawnX: 80,
    spawnY: FLOOR_Y - 30,
    killY: 600,
    platforms: [
      { id: 'l3-wl', x: -24, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l3-wr', x: 1180, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l3-start', x: 0, y: FLOOR_Y, w: 200, h: 160, kind: 'solid' },
      { id: 'l3-col1', x: 240, y: 390, w: 96, h: 26, kind: 'collapse', delay: 0.24, tell: 'crack' },
      { id: 'l3-col2', x: 386, y: 366, w: 96, h: 26, kind: 'collapse', delay: 0.2, tell: 'crack' },
      // Fake safe middle island (shimmers slightly) — real safe stone is slightly higher!
      { id: 'l3-fake', x: 540, y: 390, w: 104, h: 28, kind: 'fake', tell: 'shimmer' },
      { id: 'l3-real-high', x: 540, y: 304, w: 104, h: 26, kind: 'solid' },
      { id: 'l3-col3', x: 706, y: 340, w: 96, h: 26, kind: 'collapse', delay: 0.22, tell: 'crack' },
      { id: 'l3-col4', x: 856, y: 368, w: 92, h: 26, kind: 'collapse', delay: 0.18, tell: 'crack' },
      { id: 'l3-end', x: 996, y: FLOOR_Y, w: 184, h: 160, kind: 'solid' },
    ],
    spikes: [
      { id: 'l3-sp1', x: 1030, y: FLOOR_Y - 24, w: 28, h: 24, dir: 'up', hidden: true, triggerX: 960, delay: 0.08 },
    ],
    doors: [
      { id: 'l3-door', x: 1094, y: FLOOR_Y - DOOR_H, w: DOOR_W, h: DOOR_H },
    ],
    torches: [
      { x: 110, y: 318 },
      { x: 592, y: 222 },
      { x: 1114, y: 295 },
    ],
  },

  // LEVEL 4: "Moving Day" — Moving platforms + sudden sliding iron wall
  {
    index: 3,
    title: 'Moving Day',
    subtitle: 'Please keep hands inside the ride.',
    worldWidth: 1220,
    worldHeight: 540,
    spawnX: 80,
    spawnY: FLOOR_Y - 30,
    killY: 600,
    platforms: [
      { id: 'l4-wl', x: -24, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l4-wr', x: 1220, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l4-start', x: 0, y: FLOOR_Y, w: 210, h: 160, kind: 'solid' },
      { id: 'l4-mov1', x: 256, y: 392, w: 100, h: 24, kind: 'moving', dx: 120, dy: 0, speed: 1.55 },
      { id: 'l4-mid', x: 520, y: 370, w: 150, h: 200, kind: 'solid' },
      // Sudden wall slides UP from floor on the mid ledge (forces you to jump over it!)
      { id: 'l4-wall1', x: 612, y: 370, w: 30, h: 64, kind: 'wall', triggerX: 542, dy: -64, speed: 480, tell: 'seam' },
      { id: 'l4-mov2', x: 720, y: 376, w: 104, h: 24, kind: 'moving', dx: 0, dy: -82, speed: 1.65 },
      // Sneaky high bridge
      { id: 'l4-end', x: 920, y: 320, w: 300, h: 250, kind: 'solid' },
      // Door blocker piston drops from top unless you wait or rush!
      { id: 'l4-wall2', x: 1048, y: 120, w: 32, h: 124, kind: 'wall', triggerX: 985, dy: 76, speed: 520, tell: 'crack' },
    ],
    spikes: [
      { id: 'l4-sp-pit', x: 210, y: 500, w: 310, h: 24, dir: 'up' },
      { id: 'l4-sp-pit2', x: 670, y: 500, w: 250, h: 24, dir: 'up' },
      { id: 'l4-sp-mid', x: 970, y: 320 - 24, w: 28, h: 24, dir: 'up', hidden: true, triggerX: 915, delay: 0.05 },
    ],
    doors: [
      { id: 'l4-door', x: 1126, y: 320 - DOOR_H, w: DOOR_W, h: DOOR_H },
    ],
    torches: [
      { x: 100, y: 318 },
      { x: 560, y: 280 },
      { x: 1146, y: 205 },
    ],
  },

  // LEVEL 5: "Trust the Door" — Fake exit decoy + real door that dodges once!
  {
    index: 4,
    title: 'Trust the Door',
    subtitle: 'One of these exits is lying.',
    worldWidth: 1180,
    worldHeight: 540,
    spawnX: 80,
    spawnY: FLOOR_Y - 30,
    killY: 600,
    platforms: [
      { id: 'l5-wl', x: -24, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l5-wr', x: 1180, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l5-floor', x: 0, y: FLOOR_Y, w: 500, h: 160, kind: 'solid' },
      // Fake door ledge — easy to reach!
      { id: 'l5-fake-ledge', x: 560, y: FLOOR_Y, w: 180, h: 160, kind: 'solid' },
      // Real route goes UP via stepping stones
      { id: 'l5-up1', x: 350, y: 338, w: 96, h: 24, kind: 'solid' },
      { id: 'l5-up2', x: 500, y: 268, w: 110, h: 24, kind: 'solid' },
      { id: 'l5-up3', x: 678, y: 222, w: 110, h: 24, kind: 'collapse', delay: 0.42, tell: 'crack' },
      { id: 'l5-real-ledge', x: 850, y: 260, w: 330, h: 310, kind: 'solid' },
      // Hidden spike pops up when you try the fake door
    ],
    spikes: [
      { id: 'l5-sp-fake', x: 610, y: FLOOR_Y - 24, w: 72, h: 24, dir: 'up', hidden: true, triggerX: 595, delay: 0.01 },
      { id: 'l5-sp-mid', x: 250, y: FLOOR_Y - 24, w: 28, h: 24, dir: 'up' },
      { id: 'l5-sp-end', x: 960, y: 260 - 24, w: 30, h: 24, dir: 'up', hidden: true, triggerX: 905, delay: 0.04 },
    ],
    doors: [
      // Fake exit! Triggers spikes + laugh sound
      { id: 'l5-door-fake', x: 660, y: FLOOR_Y - DOOR_H, w: DOOR_W, h: DOOR_H, fake: true, triggerX: 595, triggersIds: ['l5-sp-fake'] },
      // Real exit! Playfully scoots right once when you get close
      { id: 'l5-door-real', x: 1018, y: 260 - DOOR_H, w: DOOR_W, h: DOOR_H, triggerX: 968, dodgeToX: 1102, dodgeToY: 260 - DOOR_H },
    ],
    signs: [
      { x: 610, y: FLOOR_Y, text: 'EXIT?' },
    ],
    torches: [
      { x: 100, y: 318 },
      { x: 550, y: 185 },
      { x: 1110, y: 150 },
    ],
  },

  // LEVEL 6: "Invisible Gaps" — Floor tiles hide invisible pits with subtle pebble tells + pop-up spikes
  {
    index: 5,
    title: 'Invisible Gaps',
    subtitle: 'Watch the pebbles closely.',
    worldWidth: 1240,
    worldHeight: 540,
    spawnX: 80,
    spawnY: FLOOR_Y - 30,
    killY: 600,
    platforms: [
      { id: 'l6-wl', x: -24, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l6-wr', x: 1240, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l6-a', x: 0, y: FLOOR_Y, w: 260, h: 160, kind: 'solid' },
      { id: 'l6-hole1', x: 260, y: FLOOR_Y, w: 96, h: 160, kind: 'invisible_hole', triggerX: 256, delay: 0.02, tell: 'pebble' },
      { id: 'l6-b', x: 356, y: FLOOR_Y, w: 180, h: 160, kind: 'solid' },
      { id: 'l6-hole2', x: 536, y: FLOOR_Y, w: 106, h: 160, kind: 'invisible_hole', triggerX: 525, delay: 0.02, tell: 'pebble' },
      { id: 'l6-c', x: 642, y: FLOOR_Y, w: 160, h: 160, kind: 'solid' },
      { id: 'l6-hole3', x: 802, y: FLOOR_Y, w: 112, h: 160, kind: 'invisible_hole', triggerX: 790, delay: 0.02, tell: 'pebble' },
      { id: 'l6-d', x: 914, y: FLOOR_Y, w: 326, h: 160, kind: 'solid' },
    ],
    spikes: [
      { id: 'l6-sp1', x: 422, y: FLOOR_Y - 24, w: 36, h: 24, dir: 'up', hidden: true, triggerX: 360, delay: 0.02 },
      { id: 'l6-sp2', x: 702, y: FLOOR_Y - 24, w: 36, h: 24, dir: 'up', hidden: true, triggerX: 640, delay: 0.02 },
      { id: 'l6-sp3', x: 988, y: FLOOR_Y - 24, w: 36, h: 24, dir: 'up', hidden: true, triggerX: 925, delay: 0.02 },
      { id: 'l6-sp4', x: 1060, y: FLOOR_Y - 24, w: 28, h: 24, dir: 'up', hidden: true, triggerX: 1010, delay: 0.02 },
    ],
    doors: [
      { id: 'l6-door', x: 1140, y: FLOOR_Y - DOOR_H, w: DOOR_W, h: DOOR_H },
    ],
    torches: [
      { x: 120, y: 318 },
      { x: 446, y: 318 },
      { x: 722, y: 318 },
      { x: 1160, y: 295 },
    ],
  },

  // LEVEL 7: "The Crusher Run" — Moving spikes + falling ceilings + door retreat gag
  {
    index: 6,
    title: 'The Crusher Run',
    subtitle: 'Timing beats speed.',
    worldWidth: 1320,
    worldHeight: 540,
    spawnX: 78,
    spawnY: FLOOR_Y - 30,
    killY: 600,
    platforms: [
      { id: 'l7-wl', x: -24, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l7-wr', x: 1320, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l7-ceil', x: 0, y: 0, w: 1320, h: 48, kind: 'solid' },
      { id: 'l7-floor', x: 0, y: FLOOR_Y, w: 880, h: 160, kind: 'solid' },
      { id: 'l7-vanish', x: 880, y: FLOOR_Y, w: 104, h: 160, kind: 'vanish', triggerX: 842, delay: 0.03, tell: 'seam' },
      { id: 'l7-end', x: 984, y: FLOOR_Y, w: 336, h: 160, kind: 'solid' },
      // Falling crusher trio
      { id: 'l7-f1', x: 280, y: 48, w: 92, h: 96, kind: 'falling', triggerX: 240, fallSpeed: 700, dy: 266, tell: 'crack' },
      { id: 'l7-f2', x: 520, y: 48, w: 92, h: 96, kind: 'falling', triggerX: 480, fallSpeed: 760, dy: 266, tell: 'crack' },
      { id: 'l7-f3', x: 740, y: 48, w: 92, h: 96, kind: 'falling', triggerX: 705, fallSpeed: 800, dy: 266, tell: 'crack' },
    ],
    spikes: [
      // Moving sliding spikes on floor!
      { id: 'l7-ms1', x: 380, y: FLOOR_Y - 24, w: 32, h: 24, dir: 'up', dx: 110, speed: 2.1 },
      { id: 'l7-ms2', x: 618, y: FLOOR_Y - 24, w: 32, h: 24, dir: 'up', dx: 96, speed: 2.4 },
      { id: 'l7-sp-end', x: 1046, y: FLOOR_Y - 24, w: 32, h: 24, dir: 'up', hidden: true, triggerX: 982, delay: 0.04 },
    ],
    doors: [
      // Door hops back once to troll speedrunners!
      { id: 'l7-door', x: 1140, y: FLOOR_Y - DOOR_H, w: DOOR_W, h: DOOR_H, triggerX: 1086, dodgeToX: 1236, dodgeToY: FLOOR_Y - DOOR_H },
    ],
    torches: [
      { x: 110, y: 318 },
      { x: 460, y: 318 },
      { x: 1254, y: 295 },
    ],
  },

  // LEVEL 8: "Sky Swap" — Vertical climb with collapsing stairs, fake platforms, and door-triggered pit!
  {
    index: 7,
    title: 'Sky Swap',
    subtitle: 'Upward is the safest lie.',
    worldWidth: 1160,
    worldHeight: 540,
    spawnX: 80,
    spawnY: 420 - 30,
    killY: 600,
    platforms: [
      { id: 'l8-wl', x: -24, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l8-wr', x: 1160, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l8-start', x: 0, y: 420, w: 220, h: 160, kind: 'solid' },
      { id: 'l8-c1', x: 268, y: 368, w: 94, h: 24, kind: 'collapse', delay: 0.22, tell: 'crack' },
      // Fake right option!
      { id: 'l8-fake1', x: 420, y: 368, w: 94, h: 24, kind: 'fake', tell: 'shimmer' },
      // Real up option
      { id: 'l8-s1', x: 400, y: 300, w: 96, h: 24, kind: 'solid' },
      { id: 'l8-c2', x: 548, y: 244, w: 96, h: 24, kind: 'collapse', delay: 0.2, tell: 'crack' },
      { id: 'l8-m1', x: 690, y: 210, w: 100, h: 24, kind: 'moving', dx: 84, dy: 0, speed: 1.85 },
      // Door ledge splits open when you step close to the door!
      { id: 'l8-end-a', x: 896, y: 210, w: 92, h: 28, kind: 'vanish', triggerX: 938, delay: 0.05, tell: 'seam' },
      { id: 'l8-end-b', x: 988, y: 210, w: 172, h: 350, kind: 'solid' },
      // Catch ledge below the vanish tile (with spike temptation!)
      { id: 'l8-catch', x: 860, y: 370, w: 128, h: 28, kind: 'solid' },
    ],
    spikes: [
      { id: 'l8-sp1', x: 432, y: 300 - 24, w: 28, h: 24, dir: 'up', hidden: true, triggerX: 382, delay: 0.05 },
      { id: 'l8-sp2', x: 904, y: 370 - 24, w: 32, h: 24, dir: 'up' },
      { id: 'l8-sp-door', x: 1002, y: 210 - 24, w: 28, h: 24, dir: 'up', hidden: true, triggerX: 940, delay: 0.02 },
    ],
    doors: [
      { id: 'l8-door', x: 1076, y: 210 - DOOR_H, w: DOOR_W, h: DOOR_H },
    ],
    torches: [
      { x: 100, y: 330 },
      { x: 448, y: 216 },
      { x: 1096, y: 108 },
    ],
  },

  // LEVEL 9: "Double Cross" — Moving walls, vanishing bridge, moving spike blade & fake door overhead crusher
  {
    index: 8,
    title: 'Double Cross',
    subtitle: 'Twice the surprise, zero remorse.',
    worldWidth: 1360,
    worldHeight: 540,
    spawnX: 78,
    spawnY: FLOOR_Y - 30,
    killY: 600,
    platforms: [
      { id: 'l9-wl', x: -24, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l9-wr', x: 1360, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l9-ceil', x: 0, y: 0, w: 1360, h: 48, kind: 'solid' },
      { id: 'l9-start', x: 0, y: FLOOR_Y, w: 250, h: 160, kind: 'solid' },
      { id: 'l9-van1', x: 250, y: FLOOR_Y, w: 104, h: 160, kind: 'vanish', triggerX: 222, delay: 0.04, tell: 'seam' },
      { id: 'l9-mid1', x: 354, y: FLOOR_Y, w: 250, h: 160, kind: 'solid' },
      // Sudden rising wall blocks mid-jump
      { id: 'l9-wall1', x: 472, y: FLOOR_Y, w: 30, h: 66, kind: 'wall', triggerX: 405, dy: -66, speed: 540, tell: 'seam' },
      { id: 'l9-fake-mid', x: 650, y: FLOOR_Y, w: 96, h: 28, kind: 'fake', tell: 'shimmer' },
      { id: 'l9-mov1', x: 642, y: 312, w: 98, h: 24, kind: 'moving', dx: 112, dy: 0, speed: 1.9 },
      { id: 'l9-mid2', x: 874, y: FLOOR_Y, w: 220, h: 160, kind: 'solid' },
      // Overhead falling slab linked to the fake door below!
      { id: 'l9-fall-trap', x: 960, y: 48, w: 120, h: 98, kind: 'falling', triggerX: 965, fallSpeed: 840, dy: 264, tell: 'crack' },
      // Safe upper exit terrace
      { id: 'l9-upper-step', x: 920, y: 320, w: 90, h: 24, kind: 'collapse', delay: 0.25, tell: 'crack' },
      { id: 'l9-end', x: 1110, y: 270, w: 250, h: 300, kind: 'solid' },
    ],
    spikes: [
      { id: 'l9-sp1', x: 392, y: FLOOR_Y - 24, w: 28, h: 24, dir: 'up', hidden: true, triggerX: 332, delay: 0.03 },
      { id: 'l9-sp-pit', x: 604, y: 500, w: 270, h: 24, dir: 'up' },
      { id: 'l9-ms1', x: 1134, y: 270 - 24, w: 30, h: 24, dir: 'up', dx: 64, speed: 2.3 },
    ],
    doors: [
      // Fake door down on mid2 triggers overhead falling crusher + laugh
      { id: 'l9-door-fake', x: 1020, y: FLOOR_Y - DOOR_H, w: DOOR_W, h: DOOR_H, fake: true, triggerX: 965, triggersIds: ['l9-fall-trap'] },
      // Real door safely up top!
      { id: 'l9-door-real', x: 1272, y: 270 - DOOR_H, w: DOOR_W, h: DOOR_H },
    ],
    torches: [
      { x: 110, y: 318 },
      { x: 540, y: 318 },
      { x: 1292, y: 162 },
    ],
  },

  // LEVEL 10: "Grand Finale" — Every trap mechanic remixed in one triumphant gauntlet!
  {
    index: 9,
    title: 'Grand Finale',
    subtitle: 'The Devil saves the best for last.',
    worldWidth: 1580,
    worldHeight: 540,
    spawnX: 80,
    spawnY: FLOOR_Y - 30,
    killY: 600,
    platforms: [
      { id: 'l10-wl', x: -24, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l10-wr', x: 1580, y: -120, w: 24, h: 720, kind: 'solid' },
      { id: 'l10-ceil', x: 0, y: 0, w: 1580, h: 48, kind: 'solid' },
      // Safe start zone (survives idle)
      { id: 'l10-start', x: 0, y: FLOOR_Y, w: 220, h: 160, kind: 'solid' },
      // Opening invisible pit
      { id: 'l10-hole1', x: 220, y: FLOOR_Y, w: 96, h: 160, kind: 'invisible_hole', triggerX: 205, delay: 0.02, tell: 'pebble' },
      { id: 'l10-p1', x: 316, y: FLOOR_Y, w: 140, h: 160, kind: 'solid' },
      // Falling ceiling
      { id: 'l10-f1', x: 360, y: 48, w: 100, h: 96, kind: 'falling', triggerX: 332, fallSpeed: 760, dy: 266, tell: 'crack' },
      // Collapsing rush pair
      { id: 'l10-col1', x: 500, y: 382, w: 92, h: 24, kind: 'collapse', delay: 0.2, tell: 'crack' },
      { id: 'l10-col2', x: 636, y: 356, w: 92, h: 24, kind: 'collapse', delay: 0.18, tell: 'crack' },
      // Fake safe decoy mid platform
      { id: 'l10-fake', x: 774, y: 382, w: 96, h: 24, kind: 'fake', tell: 'shimmer' },
      // Moving ferry over spikes
      { id: 'l10-mov', x: 776, y: 298, w: 96, h: 24, kind: 'moving', dx: 120, dy: 0, speed: 2.0 },
      // Sudden wall fortress
      { id: 'l10-mid', x: 1030, y: 336, w: 190, h: 230, kind: 'solid' },
      { id: 'l10-wall', x: 1126, y: 336, w: 28, h: 66, kind: 'wall', triggerX: 1055, dy: -66, speed: 560, tell: 'seam' },
      // Vanishing step before finale
      { id: 'l10-van', x: 1220, y: 336, w: 86, h: 26, kind: 'vanish', triggerX: 1196, delay: 0.04, tell: 'seam' },
      // Final terrace
      { id: 'l10-end', x: 1306, y: 336, w: 274, h: 230, kind: 'solid' },
    ],
    spikes: [
      { id: 'l10-sp1', x: 338, y: FLOOR_Y - 24, w: 28, h: 24, dir: 'up', hidden: true, triggerX: 295, delay: 0.03 },
      { id: 'l10-sp-pit', x: 456, y: 500, w: 574, h: 24, dir: 'up' },
      { id: 'l10-ms1', x: 1046, y: 336 - 24, w: 28, h: 24, dir: 'up', dx: 46, speed: 2.3 },
      { id: 'l10-sp-end', x: 1348, y: 336 - 24, w: 32, h: 24, dir: 'up', hidden: true, triggerX: 1280, delay: 0.03 },
    ],
    doors: [
      // Real door dodges playfully once right at the finish line!
      { id: 'l10-door', x: 1412, y: 336 - DOOR_H, w: DOOR_W, h: DOOR_H, triggerX: 1360, dodgeToX: 1496, dodgeToY: 336 - DOOR_H },
    ],
    signs: [
      { x: 146, y: FLOOR_Y, text: 'GG?' },
    ],
    torches: [
      { x: 100, y: 318 },
      { x: 380, y: 318 },
      { x: 1080, y: 248 },
      { x: 1516, y: 228 },
    ],
  },
];

/**
 * Expandable registry — add extra level packs here to scale to 100+ levels seamlessly.
 */
const LEVEL_PACKS: LevelDef[][] = [CORE_LEVELS];

export const LEVELS: LevelDef[] = LEVEL_PACKS.flat().map((lvl, idx) => ({
  ...lvl,
  index: idx,
}));

export function getLevelCount(): number {
  return LEVELS.length;
}

export function getLevel(index: number): LevelDef {
  const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
  return LEVELS[clamped];
}
