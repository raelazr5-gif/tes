// js/worldMap.js — CyberGuard RPG · CYBER WORLD MAP
// Top-down GBA/SNES style · dark cyber theme · 16×16 tiles
// Placed in Duel Arena panel as zone-selection map

/* ── Tile IDs ──────────────────────────────────────────────── */
const T = {
  FLOOR:    0,   // dark grid base floor
  FLOOR_D:  1,   // darker floor variant
  ENERGY_H: 2,   // horizontal neon energy road
  ENERGY_V: 3,   // vertical neon energy road
  ENERGY_X: 4,   // energy intersection
  CIRCUIT_H:5,   // secondary horizontal circuit trace
  CIRCUIT_V:6,   // secondary vertical circuit trace
  CIRCUIT_X:7,   // circuit node
  SERVER:   8,   // server rack building
  FIREWALL_H:9,  // horizontal firewall barrier
  FIREWALL_V:10, // vertical firewall barrier
  DATA_TOWER:11, // data tower block
  TERMINAL: 12,  // terminal screen tile
  VOID:     13,  // pure void (outer border)
  NODE:     14,  // relay node (small bright)
  NEXUS:    15,  // central nexus hub tile
  DARK:     16,  // darknet dark tile
  DARK_WALL:17,  // darknet fortress wall
  GLITCH:   18,  // glitch/corrupted tile
  ANTENNA:  19,  // broadcast antenna
  LAMP_R:   20,  // red corner lamp / warning light
  HOLOGRAM: 21,  // holographic display pillar
  CRATE:    22,  // cyber storage crate
  BARRIER:  23,  // low security barrier
};

/* ── Map dimensions ────────────────────────────────────────── */
const MW = 64;
const MH = 52;
const TS = 16;
const RS = 2;   // render scale — tiles draw at TS*RS = 32 px each

/* ── Enemy definitions ──────────────────────────────────────── */
const ENEMIES_DEF = [
  { id:'trojan',     type:0, startTx:11, startTy:20, patrolR:9  },
  { id:'worm',       type:1, startTx:52, startTy:20, patrolR:9  },
  { id:'ransomware', type:2, startTx:32, startTy:36, patrolR:8  },
];

/* ── Zone definitions ───────────────────────────────────────── */
const ZONES = [
  {
    id: 'phishing',  label: '📧 PHISHING\nDISTRICT',
    diff: 'EASY', color: '#00d4ff',
    cx: 11, cy: 15, rw: 7, rh: 6,
  },
  {
    id: 'social',    label: '🎭 SOCIAL ENG.\nHUB',
    diff: 'EASY', color: '#00ff88',
    cx: 52, cy: 15, rw: 7, rh: 6,
  },
  {
    id: 'web',       label: '🌐 WEB THREAT\nSECTOR',
    diff: 'MED',  color: '#ffe566',
    cx: 53, cy: 32, rw: 6, rh: 6,
  },
  {
    id: 'malware',   label: '🦠 MALWARE\nQUARANTINE',
    diff: 'MED',  color: '#ff9933',
    cx: 11, cy: 37, rw: 7, rh: 6,
  },
  {
    id: 'scam',      label: '💸 SCAM NET\nZONE',
    diff: 'HARD', color: '#ff3366',
    cx: 53, cy: 43, rw: 6, rh: 5,
  },
  {
    id: 'darknet',   label: '🔒 DARKNET\nSECTOR',
    diff: 'LOCK', color: '#aa44ff',
    cx: 32, cy: 7,  rw: 6, rh: 4,
    locked: true,
  },
];

/* ── Pure tile hash (deterministic, no state) ──────────────── */
function tileHash(x, y, i) {
  let h = (x * 374761393 + y * 668265263 + (i || 0) * 2246822519) >>> 0;
  h = ((h ^ (h >>> 15)) >>> 0);
  h = (Math.imul(h, 0x85ebca77)) >>> 0;
  h = ((h ^ (h >>> 13)) >>> 0);
  h = (Math.imul(h, 0xc2b2ae3d)) >>> 0;
  h = ((h ^ (h >>> 16)) >>> 0);
  return h / 4294967296;
}

/* ── Seeded RNG — map generation only ──────────────────────── */
function seededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ── Map generation ─────────────────────────────────────────── */
function fillBlock(map, x0, y0, w, h, tile) {
  for (let y = y0; y < Math.min(y0 + h, MH); y++)
    for (let x = x0; x < Math.min(x0 + w, MW); x++)
      if (x >= 0 && y >= 0) map[y][x] = tile;
}
function setTile(map, x, y, tile) {
  if (x >= 0 && y >= 0 && x < MW && y < MH) map[y][x] = tile;
}

function generateMap() {
  const rng = seededRng(0xCB3E7 ^ 0x1337);

  // 1. Base: floor everywhere
  const map = Array.from({ length: MH }, () => Array(MW).fill(T.FLOOR));

  // 2. Scatter darker floor variants (lighter than before)
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++)
      if (rng() < 0.15) map[y][x] = T.FLOOR_D;

  // 3. Void border (outer 3 tiles)
  fillBlock(map, 0,    0,    MW,  3,  T.VOID);
  fillBlock(map, 0,    MH-3, MW,  3,  T.VOID);
  fillBlock(map, 0,    0,    3,   MH, T.VOID);
  fillBlock(map, MW-3, 0,    3,   MH, T.VOID);

  // 4. Firewall separators between zones (single-tile, cleaner)
  fillBlock(map, 22, 3,  1, 20, T.FIREWALL_V);
  fillBlock(map, 41, 3,  1, 20, T.FIREWALL_V);
  fillBlock(map, 22, 26, 1, 20, T.FIREWALL_V);
  fillBlock(map, 41, 26, 1, 20, T.FIREWALL_V);
  fillBlock(map, 3,  22, 19, 1, T.FIREWALL_H);
  fillBlock(map, 42, 22, 18, 1, T.FIREWALL_H);
  fillBlock(map, 3,  28, 19, 1, T.FIREWALL_H);
  fillBlock(map, 42, 28, 18, 1, T.FIREWALL_H);

  // 5. Main energy roads
  fillBlock(map, 0, 25, MW, 2, T.ENERGY_H);
  fillBlock(map, 30, 0, 2, MH, T.ENERGY_V);
  // Restore at firewall intersections
  setTile(map, 30, 22, T.ENERGY_V); setTile(map, 31, 22, T.ENERGY_V);
  setTile(map, 30, 28, T.ENERGY_V); setTile(map, 31, 28, T.ENERGY_V);
  setTile(map, 22, 25, T.ENERGY_H); setTile(map, 22, 26, T.ENERGY_H);
  setTile(map, 41, 25, T.ENERGY_H); setTile(map, 41, 26, T.ENERGY_H);
  // Central nexus
  fillBlock(map, 28, 23, 6, 6, T.NEXUS);
  fillBlock(map, 30, 25, 2, 2, T.ENERGY_X);

  // 6. Secondary circuit paths
  fillBlock(map, 5,  24, 17, 1, T.CIRCUIT_H);
  fillBlock(map, 5,  27, 17, 1, T.CIRCUIT_H);
  fillBlock(map, 11, 21, 1,  4, T.CIRCUIT_V);
  fillBlock(map, 42, 24, 14, 1, T.CIRCUIT_H);
  fillBlock(map, 42, 27, 14, 1, T.CIRCUIT_H);
  fillBlock(map, 52, 21, 1,  4, T.CIRCUIT_V);
  fillBlock(map, 42, 30, 14, 1, T.CIRCUIT_H);
  fillBlock(map, 52, 29, 1,  4, T.CIRCUIT_V);
  fillBlock(map, 5,  31, 17, 1, T.CIRCUIT_H);
  fillBlock(map, 11, 31, 1,  6, T.CIRCUIT_V);
  fillBlock(map, 42, 41, 14, 1, T.CIRCUIT_H);
  fillBlock(map, 52, 37, 1,  5, T.CIRCUIT_V);
  fillBlock(map, 30, 3,  2, 22, T.ENERGY_V);

  // 7. Relay nodes
  const nodePts = [
    [11,24],[11,27],[52,24],[52,27],[52,30],[11,32],[52,38],[52,42],
    [30,12],[30,17],[30,3],
  ];
  nodePts.forEach(([x,y]) => setTile(map, x, y, T.NODE));

  // 8. Darknet sector (N centre)
  fillBlock(map, 26, 3,  10, 7, T.DARK);
  fillBlock(map, 26, 3,  10, 1, T.DARK_WALL);
  fillBlock(map, 26, 9,  10, 1, T.DARK_WALL);
  fillBlock(map, 26, 3,  1,  7, T.DARK_WALL);
  fillBlock(map, 35, 3,  1,  7, T.DARK_WALL);
  fillBlock(map, 27, 4,  8,  5, T.DARK);
  for (let dy = 3; dy <= 9; dy++) {
    setTile(map, 30, dy, T.ENERGY_V);
    setTile(map, 31, dy, T.ENERGY_V);
  }

  // 9. Phishing District (NW)
  fillBlock(map, 4, 3, 18, 19, T.FLOOR);
  placeServer(map, 5,  4,  false);
  placeServer(map, 10, 4,  true);
  placeServer(map, 15, 4,  false);
  placeServer(map, 5,  11, true);
  placeServer(map, 13, 12, false);
  placeAntenna(map, 8,  9);
  placeAntenna(map, 17, 8);
  // Crates + hologram in open area
  setTile(map,  7, 16, T.CRATE);
  setTile(map,  9, 16, T.CRATE);
  setTile(map, 18, 14, T.HOLOGRAM);
  setTile(map, 14, 9,  T.HOLOGRAM);
  // Barriers along south wall
  fillBlock(map, 5, 18, 5, 1, T.BARRIER);
  fillBlock(map, 12, 18, 5, 1, T.BARRIER);
  // Corner lamps
  setTile(map,  4,  3, T.LAMP_R);
  setTile(map, 20,  3, T.LAMP_R);
  setTile(map,  4, 20, T.LAMP_R);
  setTile(map, 20, 20, T.LAMP_R);

  // 10. Social Engineering Hub (NE)
  fillBlock(map, 42, 3, 18, 19, T.FLOOR);
  placeServer(map, 43, 4,  true);
  placeServer(map, 49, 4,  false);
  placeServer(map, 55, 4,  true);
  placeServer(map, 43, 11, false);
  placeServer(map, 51, 12, true);
  placeAntenna(map, 47, 9);
  placeAntenna(map, 54, 7);
  // Crates + hologram
  setTile(map, 47, 16, T.CRATE);
  setTile(map, 49, 16, T.CRATE);
  setTile(map, 43, 14, T.HOLOGRAM);
  setTile(map, 57, 9,  T.HOLOGRAM);
  fillBlock(map, 45, 18, 5, 1, T.BARRIER);
  fillBlock(map, 52, 18, 5, 1, T.BARRIER);
  // Corner lamps
  setTile(map, 42,  3, T.LAMP_R);
  setTile(map, 59,  3, T.LAMP_R);
  setTile(map, 42, 20, T.LAMP_R);
  setTile(map, 59, 20, T.LAMP_R);

  // 11. Web Threat Sector (E)
  fillBlock(map, 42, 23, 18, 15, T.FLOOR);
  placeServer(map, 44, 24, true);
  placeServer(map, 51, 24, false);
  placeServer(map, 56, 30, true);
  placeAntenna(map, 48, 30);
  placeAntenna(map, 55, 25);
  setTile(map, 59, 24, T.HOLOGRAM);
  setTile(map, 44, 34, T.CRATE);
  setTile(map, 46, 34, T.CRATE);
  fillBlock(map, 50, 34, 4, 1, T.BARRIER);
  // Corner lamps
  setTile(map, 42, 23, T.LAMP_R);
  setTile(map, 59, 23, T.LAMP_R);
  setTile(map, 42, 36, T.LAMP_R);
  setTile(map, 59, 36, T.LAMP_R);

  // 12. Malware Quarantine (SW) — contained zone
  fillBlock(map, 4, 23, 18, 16, T.FLOOR_D);
  fillBlock(map, 4, 23, 18,  1, T.FIREWALL_H);
  fillBlock(map, 4, 38, 18,  1, T.FIREWALL_H);
  fillBlock(map, 4, 23,  1, 16, T.FIREWALL_V);
  fillBlock(map, 21,23,  1, 16, T.FIREWALL_V);
  placeServer(map,  6, 25, false);
  placeServer(map, 13, 25, true);
  placeServer(map,  6, 32, true);
  placeServer(map, 14, 33, false);
  placeAntenna(map, 10, 30);
  placeAntenna(map, 18, 28);
  setTile(map,  7, 36, T.HOLOGRAM);
  setTile(map, 16, 36, T.CRATE);
  setTile(map, 18, 36, T.CRATE);
  fillBlock(map, 9, 38, 5, 1, T.BARRIER);
  // Corner lamps (inside containment — red fits the theme)
  setTile(map,  5, 24, T.LAMP_R);
  setTile(map, 20, 24, T.LAMP_R);
  setTile(map,  5, 37, T.LAMP_R);
  setTile(map, 20, 37, T.LAMP_R);

  // 13. Scam Network Zone (SE)
  fillBlock(map, 42, 33, 18, 16, T.FLOOR);
  placeServer(map, 43, 34, true);
  placeServer(map, 50, 34, false);
  placeServer(map, 55, 39, true);
  placeAntenna(map, 47, 40);
  placeAntenna(map, 54, 36);
  setTile(map, 58, 35, T.HOLOGRAM);
  setTile(map, 43, 45, T.CRATE);
  setTile(map, 45, 45, T.CRATE);
  fillBlock(map, 50, 45, 5, 1, T.BARRIER);
  // Corner lamps
  setTile(map, 42, 33, T.LAMP_R);
  setTile(map, 59, 33, T.LAMP_R);
  setTile(map, 42, 48, T.LAMP_R);
  setTile(map, 59, 48, T.LAMP_R);

  // 14. Central Nexus decoration
  const towerPts = [
    [25,23],[38,23],[25,28],[38,28],
    [25,25],[38,25],[28,22],[35,22],
    [28,29],[35,29],
  ];
  towerPts.forEach(([x,y]) => setTile(map, x, y, T.DATA_TOWER));
  // Hologram display near nexus
  setTile(map, 26, 21, T.HOLOGRAM);
  setTile(map, 37, 21, T.HOLOGRAM);

  // 15. Red lamps at map outer corners (inside void border)
  setTile(map,  3,  3, T.LAMP_R);
  setTile(map, 60,  3, T.LAMP_R);
  setTile(map,  3, 48, T.LAMP_R);
  setTile(map, 60, 48, T.LAMP_R);

  // 16. Glitch tiles — fewer, only in darknet + malware zones
  const glitchPts = [
    [47, 8],[55, 8],
    [8,  28],[16, 28],
    [27,  5],[33,  5],
  ];
  glitchPts.forEach(([x,y]) => setTile(map, x, y, T.GLITCH));

  // 17. Terminal screens on server tiles
  const termPts = [
    [5,6],[10,6],[15,6],[43,6],[49,6],[55,6],
    [44,26],[51,26],[6,27],[13,27],[43,36],[50,36],
  ];
  termPts.forEach(([x,y]) => setTile(map, x, y, T.TERMINAL));

  return map;
}

/* ── Building helpers ───────────────────────────────────────── */
// 4×3 server rack cluster
function placeServer(map, x, y, alt) {
  const top = alt ? T.TERMINAL : T.SERVER;
  fillBlock(map, x, y,   4, 1, top);
  fillBlock(map, x, y+1, 4, 1, T.SERVER);
  fillBlock(map, x, y+2, 4, 1, T.SERVER);
}
// 1×2 antenna tower
function placeAntenna(map, x, y) {
  setTile(map, x, y,   T.ANTENNA);
  setTile(map, x, y+1, T.DATA_TOWER);
}

/* ── Tile renderer (cyber theme) ────────────────────────────── */
function drawTile(ctx, tile, px, py, ts, tx, ty) {
  const r  = tileHash(tx, ty, 0);
  const r2 = tileHash(tx, ty, 1);
  const r3 = tileHash(tx, ty, 2);

  switch (tile) {

    case T.FLOOR: {
      ctx.fillStyle = r < 0.18 ? '#111828' : r < 0.35 ? '#0f1424' : '#101620';
      ctx.fillRect(px, py, ts, ts);
      // grid lines
      ctx.fillStyle = '#1e2e50';
      ctx.fillRect(px,      py,      ts, 1);
      ctx.fillRect(px,      py,      1,  ts);
      // faint circuit dot
      if (r2 > 0.82) {
        ctx.fillStyle = '#243870';
        ctx.fillRect(px + (r3*14|0), py + (tileHash(tx,ty,3)*14|0), 2, 2);
      }
      // occasional hex pattern
      if (r2 > 0.94) {
        ctx.fillStyle = 'rgba(0,140,255,0.07)';
        ctx.fillRect(px+4, py+4, ts-8, ts-8);
      }
      break;
    }

    case T.FLOOR_D: {
      ctx.fillStyle = r < 0.2 ? '#0b0e18' : '#0d1020';
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = '#182040';
      ctx.fillRect(px, py, ts, 1);
      ctx.fillRect(px, py, 1, ts);
      break;
    }

    case T.ENERGY_H: {
      // Dark base + bright horizontal neon stripe
      ctx.fillStyle = '#050c18';
      ctx.fillRect(px, py, ts, ts);
      // outer glow bands
      ctx.fillStyle = 'rgba(0,180,255,0.15)';
      ctx.fillRect(px, py,   ts, 3);
      ctx.fillRect(px, py+ts-3, ts, 3);
      // core bright line
      ctx.fillStyle = '#00c8ff';
      ctx.fillRect(px, py+5, ts, 2);
      ctx.fillRect(px, py+ts-7, ts, 2);
      // center brightest
      ctx.fillStyle = '#80eeff';
      ctx.fillRect(px, py+6, ts, 1);
      ctx.fillRect(px, py+ts-6, ts, 1);
      break;
    }

    case T.ENERGY_V: {
      ctx.fillStyle = '#050c18';
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = 'rgba(0,180,255,0.15)';
      ctx.fillRect(px,      py, 3,  ts);
      ctx.fillRect(px+ts-3, py, 3,  ts);
      ctx.fillStyle = '#00c8ff';
      ctx.fillRect(px+5, py, 2, ts);
      ctx.fillRect(px+ts-7, py, 2, ts);
      ctx.fillStyle = '#80eeff';
      ctx.fillRect(px+6, py, 1, ts);
      ctx.fillRect(px+ts-6, py, 1, ts);
      break;
    }

    case T.ENERGY_X: {
      ctx.fillStyle = '#0a1828';
      ctx.fillRect(px, py, ts, ts);
      // H + V intersection glow
      ctx.fillStyle = 'rgba(0,200,255,0.25)';
      ctx.fillRect(px, py+4, ts, ts-8);
      ctx.fillRect(px+4, py, ts-8, ts);
      ctx.fillStyle = '#00d4ff';
      ctx.fillRect(px, py+6, ts, 2);
      ctx.fillRect(px+6, py, 2, ts);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px+6, py+6, 2, 2);
      break;
    }

    case T.CIRCUIT_H: {
      ctx.fillStyle = '#080c18';
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = 'rgba(0,100,200,0.3)';
      ctx.fillRect(px, py+6, ts, 4);
      ctx.fillStyle = '#2860c0';
      ctx.fillRect(px, py+7, ts, 2);
      ctx.fillStyle = '#4080e0';
      ctx.fillRect(px, py+8, ts, 1);
      // dots at intervals
      if (r > 0.5) {
        ctx.fillStyle = '#60a0ff';
        ctx.fillRect(px+4, py+7, 2, 2);
      }
      break;
    }

    case T.CIRCUIT_V: {
      ctx.fillStyle = '#080c18';
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = 'rgba(0,100,200,0.3)';
      ctx.fillRect(px+6, py, 4, ts);
      ctx.fillStyle = '#2860c0';
      ctx.fillRect(px+7, py, 2, ts);
      ctx.fillStyle = '#4080e0';
      ctx.fillRect(px+8, py, 1, ts);
      if (r > 0.5) {
        ctx.fillStyle = '#60a0ff';
        ctx.fillRect(px+7, py+4, 2, 2);
      }
      break;
    }

    case T.CIRCUIT_X: {
      ctx.fillStyle = '#080c18';
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = '#2860c0';
      ctx.fillRect(px, py+7, ts, 2);
      ctx.fillRect(px+7, py, 2, ts);
      ctx.fillStyle = '#60a0ff';
      ctx.fillRect(px+7, py+7, 2, 2);
      break;
    }

    case T.SERVER: {
      // Server rack face (top-down view shows the front panel)
      ctx.fillStyle = '#141a28';
      ctx.fillRect(px, py, ts, ts);
      // rack slots
      ctx.fillStyle = '#1e2840';
      ctx.fillRect(px+1, py+1, ts-2, 3);
      ctx.fillRect(px+1, py+6, ts-2, 3);
      ctx.fillRect(px+1, py+11, ts-2, 3);
      // LED indicators on each slot
      const ledCol = r < 0.2 ? '#ff3030' : r < 0.5 ? '#00ff88' : '#00d4ff';
      ctx.fillStyle = ledCol;
      ctx.fillRect(px+ts-4, py+2, 2, 1);
      ctx.fillStyle = '#00ff88';
      ctx.fillRect(px+ts-4, py+7, 2, 1);
      ctx.fillStyle = ledCol;
      ctx.fillRect(px+ts-4, py+12, 2, 1);
      // vent lines
      ctx.fillStyle = '#0e1428';
      for (let i = 2; i < ts-2; i += 2) ctx.fillRect(px+i, py+4, 1, 1);
      break;
    }

    case T.FIREWALL_H: {
      ctx.fillStyle = '#180810';
      ctx.fillRect(px, py, ts, ts);
      // energy barrier top-down — red/orange
      ctx.fillStyle = 'rgba(255,40,20,0.2)';
      ctx.fillRect(px, py+3, ts, ts-6);
      ctx.fillStyle = '#cc2010';
      ctx.fillRect(px, py+6, ts, 1);
      ctx.fillRect(px, py+9, ts, 1);
      ctx.fillStyle = '#ff4030';
      ctx.fillRect(px, py+7, ts, 2);
      // flicker dots
      if (r2 > 0.7) {
        ctx.fillStyle = '#ff8060';
        ctx.fillRect(px + (r3*12|0), py+7, 2, 1);
      }
      break;
    }

    case T.FIREWALL_V: {
      ctx.fillStyle = '#180810';
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = 'rgba(255,40,20,0.2)';
      ctx.fillRect(px+3, py, ts-6, ts);
      ctx.fillStyle = '#cc2010';
      ctx.fillRect(px+6, py, 1, ts);
      ctx.fillRect(px+9, py, 1, ts);
      ctx.fillStyle = '#ff4030';
      ctx.fillRect(px+7, py, 2, ts);
      if (r2 > 0.7) {
        ctx.fillStyle = '#ff8060';
        ctx.fillRect(px+7, py + (r3*12|0), 1, 2);
      }
      break;
    }

    case T.DATA_TOWER: {
      ctx.fillStyle = '#0a1428';
      ctx.fillRect(px, py, ts, ts);
      // tower body (top-down sees roof/top)
      ctx.fillStyle = '#1a2a50';
      ctx.fillRect(px+2, py+2, ts-4, ts-4);
      ctx.fillStyle = '#2a3a70';
      ctx.fillRect(px+3, py+3, ts-6, ts-6);
      // glowing top
      ctx.fillStyle = '#4060c0';
      ctx.fillRect(px+5, py+5, ts-10, ts-10);
      ctx.fillStyle = '#6080ff';
      ctx.fillRect(px+6, py+6, ts-12, ts-12);
      break;
    }

    case T.TERMINAL: {
      ctx.fillStyle = '#050e08';
      ctx.fillRect(px, py, ts, ts);
      // terminal screen face
      ctx.fillStyle = '#0a1e10';
      ctx.fillRect(px+1, py+1, ts-2, ts-2);
      // text lines (green)
      ctx.fillStyle = '#00cc44';
      ctx.fillRect(px+2, py+3, ts-6, 1);
      ctx.fillRect(px+2, py+6, ts-8, 1);
      ctx.fillRect(px+2, py+9, ts-5, 1);
      ctx.fillRect(px+2, py+12, ts-9, 1);
      // cursor blink (static here)
      ctx.fillStyle = '#00ff88';
      ctx.fillRect(px+2, py+12, 2, 2);
      break;
    }

    case T.VOID: {
      ctx.fillStyle = '#000000';
      ctx.fillRect(px, py, ts, ts);
      // occasional faint star
      if (r > 0.93) {
        ctx.fillStyle = '#202040';
        ctx.fillRect(px + (r2*14|0), py + (r3*14|0), 1, 1);
      }
      break;
    }

    case T.NODE: {
      ctx.fillStyle = r < 0.3 ? '#080e1c' : '#0a1020';
      ctx.fillRect(px, py, ts, ts);
      // relay node — glowing square
      ctx.fillStyle = 'rgba(0,200,255,0.15)';
      ctx.fillRect(px+2, py+2, ts-4, ts-4);
      ctx.fillStyle = '#0088cc';
      ctx.fillRect(px+4, py+4, ts-8, ts-8);
      ctx.fillStyle = '#00ccff';
      ctx.fillRect(px+5, py+5, ts-10, ts-10);
      ctx.fillStyle = '#80eeff';
      ctx.fillRect(px+6, py+6, ts-12, ts-12);
      break;
    }

    case T.NEXUS: {
      ctx.fillStyle = '#0c1830';
      ctx.fillRect(px, py, ts, ts);
      // nexus hub tile — bright grid + glow
      ctx.fillStyle = '#1a3060';
      ctx.fillRect(px,   py,   ts, 1);
      ctx.fillRect(px,   py,   1,  ts);
      ctx.fillRect(px+8, py,   1,  ts);
      ctx.fillRect(px,   py+8, ts, 1);
      ctx.fillStyle = '#2040a0';
      ctx.fillRect(px+1, py+1, 7, 7);
      ctx.fillRect(px+9, py+9, 6, 6);
      // neon accent
      ctx.fillStyle = 'rgba(0,180,255,0.2)';
      ctx.fillRect(px+1, py+1, ts-2, ts-2);
      break;
    }

    case T.DARK: {
      ctx.fillStyle = r < 0.2 ? '#0c0818' : '#100c20';
      ctx.fillRect(px, py, ts, ts);
      // purple particle
      if (r2 > 0.82) {
        ctx.fillStyle = '#6030a8';
        ctx.fillRect(px + (r3*14|0), py + (tileHash(tx,ty,3)*14|0), 1, 1);
      }
      break;
    }

    case T.DARK_WALL: {
      ctx.fillStyle = '#1a1030';
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = '#2a1848';
      ctx.fillRect(px+1, py+1, ts-2, ts-2);
      ctx.fillStyle = '#0c0818';
      ctx.fillRect(px, py, ts, 1);
      ctx.fillRect(px, py, 1, ts);
      // purple edge glow
      ctx.fillStyle = 'rgba(120,40,200,0.4)';
      ctx.fillRect(px, py, ts, 1);
      ctx.fillRect(px, py, 1, ts);
      break;
    }

    case T.GLITCH: {
      // corrupted/glitch tile
      const gc = r < 0.33 ? '#ff003c' : r < 0.66 ? '#00ff88' : '#ff80ff';
      ctx.fillStyle = '#0a0e1a';
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = gc;
      const gw = (r2 * 10 + 2) | 0;
      const gh = (r3 * 3 + 1) | 0;
      const gx = (tileHash(tx, ty, 3) * (ts - gw)) | 0;
      const gy = (tileHash(tx, ty, 4) * (ts - gh)) | 0;
      ctx.fillRect(px + gx, py + gy, gw, gh);
      // second stripe
      ctx.fillStyle = r2 > 0.5 ? '#ffffff' : gc;
      ctx.fillRect(px + 1, py + (tileHash(tx,ty,5)*14|0), ts - 2, 1);
      break;
    }

    case T.ANTENNA: {
      ctx.fillStyle = '#0a1020';
      ctx.fillRect(px, py, ts, ts);
      // antenna mast
      ctx.fillStyle = '#3a5080';
      ctx.fillRect(px+7, py+1, 2, ts-1);
      // cross-bars
      ctx.fillStyle = '#4060a0';
      ctx.fillRect(px+3, py+3, ts-6, 2);
      ctx.fillRect(px+4, py+7, ts-8, 1);
      // top beacon
      ctx.fillStyle = r2 > 0.5 ? '#ff4040' : '#ff8080';
      ctx.fillRect(px+7, py+1, 2, 2);
      break;
    }

    case T.LAMP_R: {
      // Red warning lamp — corner light post
      ctx.fillStyle = '#1a0608';
      ctx.fillRect(px, py, ts, ts);
      // pole base
      ctx.fillStyle = '#2a1010';
      ctx.fillRect(px+6, py+8, 4, ts-8);
      // lamp housing
      ctx.fillStyle = '#3a0808';
      ctx.fillRect(px+3, py+2, 10, 7);
      // lamp glass — animated flicker
      const lampA = 0.7 + 0.3 * Math.sin(tileHash(tx,ty,5)*200 + tx * 0.4);
      ctx.fillStyle = `rgba(255,30,30,${lampA})`;
      ctx.fillRect(px+4, py+3, 8, 5);
      // bright center
      ctx.fillStyle = `rgba(255,120,120,${lampA * 0.9})`;
      ctx.fillRect(px+5, py+4, 6, 3);
      // glow halo
      ctx.fillStyle = `rgba(255,0,0,${0.12 * lampA})`;
      ctx.fillRect(px-2, py-2, ts+4, ts+4);
      break;
    }

    case T.HOLOGRAM: {
      // Holographic display pillar
      ctx.fillStyle = '#050e18';
      ctx.fillRect(px, py, ts, ts);
      // pillar base
      ctx.fillStyle = '#0a1e30';
      ctx.fillRect(px+4, py+10, 8, ts-10);
      ctx.fillStyle = '#0e2840';
      ctx.fillRect(px+5, py+11, 6, ts-12);
      // hologram screen (top)
      ctx.fillStyle = '#041828';
      ctx.fillRect(px+1, py+2, ts-2, 10);
      // display content lines
      ctx.fillStyle = `rgba(0,200,255,${0.6 + 0.4*r2})`;
      ctx.fillRect(px+3, py+4, ts-6, 1);
      ctx.fillRect(px+3, py+6, ts-8, 1);
      ctx.fillRect(px+3, py+8, ts-10, 1);
      // hologram shimmer
      ctx.fillStyle = `rgba(0,220,255,0.15)`;
      ctx.fillRect(px+1, py+2, ts-2, 10);
      // scanning line effect
      ctx.fillStyle = 'rgba(0,255,255,0.2)';
      ctx.fillRect(px+3, py+3, ts-6, 2);
      break;
    }

    case T.CRATE: {
      // Cyber storage crate
      ctx.fillStyle = '#0a1020';
      ctx.fillRect(px, py, ts, ts);
      // crate body
      ctx.fillStyle = '#141e34';
      ctx.fillRect(px+1, py+3, ts-2, ts-5);
      // top panel
      ctx.fillStyle = '#1c2848';
      ctx.fillRect(px+1, py+3, ts-2, 5);
      // corner bolts
      ctx.fillStyle = '#2a3860';
      ctx.fillRect(px+2, py+4, 2, 2);
      ctx.fillRect(px+ts-4, py+4, 2, 2);
      ctx.fillRect(px+2, py+ts-5, 2, 2);
      ctx.fillRect(px+ts-4, py+ts-5, 2, 2);
      // warning stripe
      ctx.fillStyle = r < 0.5 ? '#cc8800' : '#00aaff';
      ctx.fillRect(px+3, py+10, ts-6, 2);
      // hazard symbol lines
      ctx.fillStyle = '#253560';
      ctx.fillRect(px+6, py+14, 4, 1);
      ctx.fillRect(px+6, py+16, 6, 1);
      ctx.fillRect(px+6, py+18, 4, 1);
      // edge glow
      ctx.strokeStyle = r < 0.5 ? 'rgba(200,130,0,0.3)' : 'rgba(0,160,255,0.3)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px+1, py+3, ts-2, ts-5);
      break;
    }

    case T.BARRIER: {
      // Low security barrier / railing
      ctx.fillStyle = '#0c1020';
      ctx.fillRect(px, py, ts, ts);
      // barrier beam
      ctx.fillStyle = '#1a2a50';
      ctx.fillRect(px, py+6, ts, 4);
      // stripe pattern
      ctx.fillStyle = '#cc8800';
      ctx.fillRect(px+0, py+7, 4, 2);
      ctx.fillRect(px+8, py+7, 4, 2);
      ctx.fillStyle = '#1a2a50';
      ctx.fillRect(px+4, py+7, 4, 2);
      ctx.fillRect(px+12, py+7, 4, 2);
      // poles
      ctx.fillStyle = '#253860';
      ctx.fillRect(px+1, py+4, 2, ts-6);
      ctx.fillRect(px+ts-3, py+4, 2, ts-6);
      break;
    }

    default: {
      ctx.fillStyle = '#080c18';
      ctx.fillRect(px, py, ts, ts);
    }
  }
}

/* ── Zone overlay renderer ──────────────────────────────────── */
function drawZoneOverlay(ctx, zone, screenOX, screenOY, ts, time, inZone = false) {
  const cx = screenOX + zone.cx * ts;
  const cy = screenOY + zone.cy * ts;

  const basePulse = 0.55 + 0.45 * Math.sin(time / 500 + zone.cx * 0.7);
  const pulse = inZone ? 0.75 + 0.25 * Math.sin(time / 12) : basePulse;
  const col   = zone.color;

  // Zone glow rectangle
  const zx = cx - zone.rw * ts;
  const zy = cy - zone.rh * ts;
  const zw = zone.rw * 2 * ts;
  const zh = zone.rh * 2 * ts;

  const glow = ctx.createLinearGradient(zx, zy, zx+zw, zy+zh);
  glow.addColorStop(0, col + '10');
  glow.addColorStop(0.5, col + '1a');
  glow.addColorStop(1, col + '08');
  ctx.fillStyle = glow;
  ctx.fillRect(zx, zy, zw, zh);

  // Animated corner brackets
  const br = 8 * pulse;
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  // TL
  ctx.moveTo(zx, zy + br); ctx.lineTo(zx, zy); ctx.lineTo(zx + br, zy);
  // TR
  ctx.moveTo(zx+zw-br, zy); ctx.lineTo(zx+zw, zy); ctx.lineTo(zx+zw, zy+br);
  // BL
  ctx.moveTo(zx, zy+zh-br); ctx.lineTo(zx, zy+zh); ctx.lineTo(zx+br, zy+zh);
  // BR
  ctx.moveTo(zx+zw-br, zy+zh); ctx.lineTo(zx+zw, zy+zh); ctx.lineTo(zx+zw, zy+zh-br);
  ctx.stroke();

  // Floating label
  const lines    = zone.label.split('\n');
  const fontSize = Math.max(9, Math.min(12, ts * 0.78));
  ctx.font = `bold ${fontSize}px "Orbitron", monospace`;
  const maxW = Math.max(...lines.map(l => ctx.measureText(l).width));
  const lineH = fontSize + 3;
  const lblH  = lines.length * lineH + 8;
  const lblY  = zy - 4;

  ctx.fillStyle = 'rgba(4,8,20,0.88)';
  ctx.fillRect(cx - maxW/2 - 8, lblY - lblH, maxW + 16, lblH);

  // label border
  ctx.strokeStyle = zone.locked ? '#7733cc' : col;
  ctx.lineWidth = 1 * pulse;
  ctx.strokeRect(cx - maxW/2 - 8, lblY - lblH, maxW + 16, lblH);

  ctx.fillStyle = zone.locked ? '#cc88ff' : col;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  lines.forEach((line, i) => {
    ctx.fillText(line, cx, lblY - (lines.length - 1 - i) * lineH);
  });

  const diffCol = zone.locked ? '#aa44ff' :
    zone.diff === 'HARD' ? '#ff3366' : zone.diff === 'MED' ? '#ffe566' : '#00d4ff';
  ctx.font = `${Math.max(7, fontSize - 2)}px "Share Tech Mono", monospace`;
  ctx.fillStyle = diffCol;
  ctx.fillText(`[${zone.diff}]`, cx, lblY - lines.length * lineH - 2);
}

/* ── Player pixel-art sprite (32×32 at RS=2) ───────────────── */
function drawPlayerSprite(ctx, px, py, dir, frame, time) {
  // px, py = top-left of the 32×32 tile (CSS pixels)
  const x = Math.round(px);
  const y = Math.round(py);
  const s = RS; // scale factor (2)

  // Glow shadow ellipse
  const glowA = 0.22 + 0.10 * Math.sin(time / 18);
  ctx.fillStyle = `rgba(0,210,255,${glowA})`;
  ctx.beginPath();
  ctx.ellipse(x + 16*s, y + 28*s, 9*s, 4*s, 0, 0, Math.PI * 2);
  ctx.fill();

  // === LEGS (walk animation) ===
  ctx.fillStyle = '#071525';
  const lX = frame === 1 ? 6*s : frame === 3 ? 10*s : 8*s;
  const rX = frame === 1 ? 18*s : frame === 3 ? 16*s : 18*s;
  const lY = y + (frame === 1 ? 21*s : frame === 3 ? 23*s : 22*s);
  const rY = y + (frame === 1 ? 23*s : frame === 3 ? 21*s : 22*s);
  ctx.fillRect(x + lX, lY, 6*s, 7*s);
  ctx.fillRect(x + rX, rY, 6*s, 7*s);
  // Foot neon
  ctx.fillStyle = '#0077cc';
  ctx.fillRect(x + lX,    lY + 5*s, 7*s, 2*s);
  ctx.fillRect(x + rX,    rY + 5*s, 7*s, 2*s);
  // Boot highlight
  ctx.fillStyle = '#0099ee';
  ctx.fillRect(x + lX+1*s, lY + 5*s, 2*s, 1*s);
  ctx.fillRect(x + rX+1*s, rY + 5*s, 2*s, 1*s);

  // === BODY ===
  ctx.fillStyle = '#071830';
  ctx.fillRect(x + 8*s, y + 14*s, 16*s, 12*s);
  // Neon chest data-stripe
  ctx.fillStyle = '#00b4ff';
  ctx.fillRect(x + 10*s, y + 16*s, 12*s, 2*s);
  ctx.fillRect(x + 12*s, y + 20*s, 8*s, 2*s);
  // body glow
  ctx.fillStyle = `rgba(0,160,255,${0.08 + 0.05 * Math.sin(time/22)})`;
  ctx.fillRect(x + 8*s, y + 14*s, 16*s, 12*s);
  // Body outline
  ctx.strokeStyle = '#00558a';
  ctx.lineWidth = s;
  ctx.strokeRect(x + 8*s, y + 14*s, 16*s, 12*s);
  // shoulder pads
  ctx.fillStyle = '#0a2040';
  ctx.fillRect(x + 6*s,  y + 14*s, 3*s, 4*s);
  ctx.fillRect(x + 23*s, y + 14*s, 3*s, 4*s);

  // === ARMS ===
  ctx.fillStyle = '#06102a';
  const armSwing = (frame % 2 === 0) ? 0 : 2*s;
  ctx.fillRect(x + 4*s, y + 14*s + armSwing,       4*s, 8*s - armSwing);
  ctx.fillRect(x + 24*s, y + 14*s + (2*s - armSwing), 4*s, 8*s - (2*s - armSwing));
  // arm neon edge
  ctx.fillStyle = '#004488';
  ctx.fillRect(x + 4*s, y + 14*s + armSwing,       1*s, 8*s - armSwing);
  ctx.fillRect(x + 27*s, y + 14*s + (2*s-armSwing), 1*s, 8*s - (2*s - armSwing));

  // === HEAD ===
  ctx.fillStyle = '#041225';
  ctx.fillRect(x + 6*s, y + 2*s, 20*s, 13*s);
  // inner helmet
  ctx.fillStyle = '#06192e';
  ctx.fillRect(x + 7*s, y + 3*s, 18*s, 11*s);

  // Direction-based visor
  if (dir === 2) { // facing down — full face
    ctx.fillStyle = 'rgba(0,180,255,0.25)';
    ctx.fillRect(x + 8*s, y + 5*s, 16*s, 8*s);
    // Eye glow
    ctx.fillStyle = '#00ffee';
    ctx.fillRect(x + 10*s, y + 6*s, 4*s, 4*s);
    ctx.fillRect(x + 18*s, y + 6*s, 4*s, 4*s);
    // Eye inner bright
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 11*s, y + 7*s, 2*s, 2*s);
    ctx.fillRect(x + 19*s, y + 7*s, 2*s, 2*s);
  } else if (dir === 0) { // facing up — back of helmet
    ctx.fillStyle = '#030f1e';
    ctx.fillRect(x + 7*s, y + 3*s, 18*s, 11*s);
    ctx.fillStyle = '#004466';
    ctx.fillRect(x + 10*s, y + 5*s, 12*s, 5*s);
    ctx.fillStyle = '#002233';
    ctx.fillRect(x + 11*s, y + 6*s, 10*s, 3*s);
  } else if (dir === 1) { // facing right — side profile
    ctx.fillStyle = 'rgba(0,180,255,0.2)';
    ctx.fillRect(x + 12*s, y + 4*s, 12*s, 8*s);
    ctx.fillStyle = '#00ffee';
    ctx.fillRect(x + 19*s, y + 6*s, 4*s, 4*s);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 20*s, y + 7*s, 2*s, 2*s);
  } else { // facing left — side profile
    ctx.fillStyle = 'rgba(0,180,255,0.2)';
    ctx.fillRect(x + 8*s, y + 4*s, 12*s, 8*s);
    ctx.fillStyle = '#00ffee';
    ctx.fillRect(x + 9*s, y + 6*s, 4*s, 4*s);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 10*s, y + 7*s, 2*s, 2*s);
  }
  // Helmet outline
  ctx.strokeStyle = '#0077cc';
  ctx.lineWidth = s;
  ctx.strokeRect(x + 6*s, y + 2*s, 20*s, 13*s);

  // Antenna mast
  ctx.fillStyle = '#0055aa';
  ctx.fillRect(x + 21*s, y + 0,    2*s, 4*s);
  // Beacon blink
  ctx.fillStyle = (time % 40 < 20) ? '#ff3333' : '#ff9999';
  ctx.fillRect(x + 21*s, y + 0,    2*s, 2*s);

  // AGENT label above head
  ctx.save();
  ctx.font = `bold ${6*s}px "Share Tech Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const labelAlpha = 0.6 + 0.4 * Math.sin(time / 25);
  ctx.fillStyle = `rgba(0,220,255,${labelAlpha})`;
  ctx.fillText('AGENT_7', x + 16*s, y);
  ctx.restore();
}

/* ── Enemy pixel-art sprites (32×32) ───────────────────────── */
function drawEnemySprite(ctx, px, py, type, frame, time, warnDist) {
  const x = Math.round(px);
  const y = Math.round(py);
  const s = RS;
  const blink = (time % 20) < 10;

  // Warning pulse ring when player is close
  if (warnDist <= 3) {
    const warnA = warnDist <= 1 ? 0.7 : 0.35;
    const warnCol = warnDist <= 1 ? `rgba(255,40,0,${warnA + 0.2*Math.sin(time/4)})`
                                  : `rgba(255,150,0,${warnA + 0.1*Math.sin(time/8)})`;
    ctx.strokeStyle = warnCol;
    ctx.lineWidth = 2*s;
    ctx.beginPath();
    ctx.arc(x + 16*s, y + 16*s, 20*s + 4*s*Math.sin(time/6), 0, Math.PI*2);
    ctx.stroke();
  }

  if (type === 0) {
    // ═══ TROJAN ═══ (red, hooded infiltrator)
    // Shadow
    ctx.fillStyle = 'rgba(200,0,40,0.2)';
    ctx.beginPath();
    ctx.ellipse(x+16*s, y+28*s, 9*s, 4*s, 0, 0, Math.PI*2);
    ctx.fill();
    // Cloak body
    ctx.fillStyle = '#1a0008';
    ctx.fillRect(x+5*s, y+12*s, 22*s, 16*s);
    // Cloak highlight/rim
    ctx.fillStyle = '#440010';
    ctx.fillRect(x+5*s, y+12*s, 2*s, 16*s);
    ctx.fillRect(x+25*s, y+12*s, 2*s, 16*s);
    // Cloak hem
    const legOff = (frame % 2 === 0) ? 0 : s;
    ctx.fillStyle = '#1a0008';
    ctx.fillRect(x+5*s,  y+26*s + legOff, 7*s, 6*s);
    ctx.fillRect(x+20*s, y+26*s - legOff, 7*s, 6*s);
    // Red energy foot
    ctx.fillStyle = '#cc0020';
    ctx.fillRect(x+5*s,  y+30*s + legOff, 8*s, 2*s);
    ctx.fillRect(x+20*s, y+30*s - legOff, 8*s, 2*s);
    // Head / hood
    ctx.fillStyle = '#0d0004';
    ctx.fillRect(x+7*s, y+2*s, 18*s, 12*s);
    ctx.fillStyle = '#1c0008';
    ctx.fillRect(x+8*s, y+3*s, 16*s, 10*s);
    // Red visor / eyes
    ctx.fillStyle = blink ? '#ff0020' : '#cc0018';
    ctx.fillRect(x+10*s, y+6*s, 4*s, 3*s);
    ctx.fillRect(x+18*s, y+6*s, 4*s, 3*s);
    // eye glow
    ctx.fillStyle = `rgba(255,0,30,${0.3+0.3*Math.sin(time/10)})`;
    ctx.fillRect(x+9*s, y+5*s, 6*s, 5*s);
    ctx.fillRect(x+17*s, y+5*s, 6*s, 5*s);
    // Hood outline
    ctx.strokeStyle = '#660015';
    ctx.lineWidth = s;
    ctx.strokeRect(x+7*s, y+2*s, 18*s, 12*s);
    // Type label
    ctx.save();
    ctx.font = `bold ${5*s}px "Share Tech Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(255,50,80,${0.7+0.3*Math.sin(time/20)})`;
    ctx.fillText('TROJAN', x+16*s, y);
    ctx.restore();

  } else if (type === 1) {
    // ═══ WORM ═══ (green, segmented body)
    // Shadow
    ctx.fillStyle = 'rgba(0,180,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(x+16*s, y+28*s, 9*s, 4*s, 0, 0, Math.PI*2);
    ctx.fill();
    // Body segments (wriggle animation)
    const wriggle = Math.sin(time / 8) * 2 * s;
    const segs = [
      { cx:16, cy:24, r:5 },
      { cx:16+wriggle/s, cy:18, r:6 },
      { cx:16-wriggle/s*0.5, cy:11, r:7 },
    ];
    for (const seg of segs) {
      ctx.fillStyle = '#0a1e0a';
      ctx.beginPath();
      ctx.arc(x + seg.cx*s, y + seg.cy*s, seg.r*s, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = '#0a3a0a';
      ctx.beginPath();
      ctx.arc(x + seg.cx*s, y + seg.cy*s, (seg.r-1)*s, 0, Math.PI*2);
      ctx.fill();
      // toxic dots
      ctx.fillStyle = `rgba(0,255,80,${0.2+0.2*Math.sin(time/12)})`;
      ctx.beginPath();
      ctx.arc(x + seg.cx*s, y + seg.cy*s, (seg.r-2)*s, 0, Math.PI*2);
      ctx.fill();
    }
    // Head
    ctx.fillStyle = '#0e280e';
    ctx.beginPath();
    ctx.arc(x+16*s, y+6*s, 7*s, 0, Math.PI*2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = blink ? '#00ff44' : '#00cc33';
    ctx.fillRect(x+11*s, y+4*s, 3*s, 3*s);
    ctx.fillRect(x+18*s, y+4*s, 3*s, 3*s);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x+12*s, y+5*s, s, s);
    ctx.fillRect(x+19*s, y+5*s, s, s);
    // Toxic glow
    ctx.strokeStyle = `rgba(0,220,60,${0.4+0.3*Math.sin(time/9)})`;
    ctx.lineWidth = s;
    ctx.beginPath();
    ctx.arc(x+16*s, y+6*s, 8*s, 0, Math.PI*2);
    ctx.stroke();
    // Label
    ctx.save();
    ctx.font = `bold ${5*s}px "Share Tech Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(0,255,80,${0.7+0.3*Math.sin(time/20)})`;
    ctx.fillText('WORM', x+16*s, y);
    ctx.restore();

  } else {
    // ═══ RANSOMWARE ═══ (yellow, blocky robot with lock)
    // Shadow
    ctx.fillStyle = 'rgba(200,160,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(x+16*s, y+28*s, 9*s, 4*s, 0, 0, Math.PI*2);
    ctx.fill();
    // Legs
    ctx.fillStyle = '#1a1400';
    const legOff2 = (frame % 2 === 0) ? 0 : s;
    ctx.fillRect(x+8*s,  y+23*s + legOff2, 6*s, 8*s);
    ctx.fillRect(x+18*s, y+23*s - legOff2, 6*s, 8*s);
    ctx.fillStyle = '#cc8800';
    ctx.fillRect(x+8*s,  y+28*s + legOff2, 7*s, 3*s);
    ctx.fillRect(x+18*s, y+28*s - legOff2, 7*s, 3*s);
    // Body
    ctx.fillStyle = '#1e1800';
    ctx.fillRect(x+6*s, y+12*s, 20*s, 14*s);
    // Warning stripes
    ctx.fillStyle = '#cc8800';
    ctx.fillRect(x+6*s, y+12*s, 20*s, 2*s);
    ctx.fillRect(x+6*s, y+22*s, 20*s, 2*s);
    // Lock icon on chest
    ctx.fillStyle = '#aa6600';
    ctx.fillRect(x+12*s, y+15*s, 8*s, 6*s);
    ctx.fillStyle = blink ? '#ffcc00' : '#ffaa00';
    ctx.fillRect(x+13*s, y+16*s, 6*s, 4*s);
    // lock shackle
    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth = 1.5*s;
    ctx.beginPath();
    ctx.arc(x+16*s, y+15*s, 3*s, Math.PI, 0);
    ctx.stroke();
    // Arms
    ctx.fillStyle = '#1a1400';
    ctx.fillRect(x+2*s, y+12*s, 5*s, 9*s);
    ctx.fillRect(x+25*s, y+12*s, 5*s, 9*s);
    ctx.fillStyle = '#cc8800';
    ctx.fillRect(x+2*s, y+18*s, 6*s, 3*s);
    ctx.fillRect(x+25*s, y+18*s, 6*s, 3*s);
    // Head
    ctx.fillStyle = '#1e1800';
    ctx.fillRect(x+7*s, y+2*s, 18*s, 11*s);
    ctx.fillStyle = '#2a2200';
    ctx.fillRect(x+8*s, y+3*s, 16*s, 9*s);
    // Eye visor
    ctx.fillStyle = `rgba(255,180,0,${0.25 + 0.2*Math.sin(time/8)})`;
    ctx.fillRect(x+9*s, y+5*s, 14*s, 5*s);
    ctx.fillStyle = blink ? '#ffdd00' : '#ffaa00';
    ctx.fillRect(x+10*s, y+6*s, 4*s, 3*s);
    ctx.fillRect(x+18*s, y+6*s, 4*s, 3*s);
    // Head outline
    ctx.strokeStyle = '#997700';
    ctx.lineWidth = s;
    ctx.strokeRect(x+7*s, y+2*s, 18*s, 11*s);
    // $ sign on head
    ctx.save();
    ctx.font = `bold ${7*s}px "Share Tech Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = blink ? '#ffdd00' : '#cc9900';
    ctx.fillText('$', x+16*s, y+11*s);
    ctx.restore();
    // Label
    ctx.save();
    ctx.font = `bold ${5*s}px "Share Tech Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(255,200,0,${0.7+0.3*Math.sin(time/20)})`;
    ctx.fillText('RANSOM', x+16*s, y);
    ctx.restore();
  }
}

/* ── Minimap overlay ────────────────────────────────────────── */
function drawMinimap(ctx, cw, ch, camX, camY, cssW, cssH, map, player, enemies) {
  const MM_W  = 90, MM_H = 72;
  const mx    = cw - MM_W - 8, my = 8;
  const scaleX = MM_W / MW, scaleY = MM_H / MH;

  // Background
  ctx.fillStyle = 'rgba(4,10,24,0.88)';
  ctx.fillRect(mx - 2, my - 2, MM_W + 4, MM_H + 4);
  ctx.strokeStyle = '#00446a';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx - 2, my - 2, MM_W + 4, MM_H + 4);

  // Map tiles (simplified colour coded)
  for (let ty = 0; ty < MH; ty++) {
    for (let tx = 0; tx < MW; tx++) {
      const t = map[ty][tx];
      let col = null;
      if (t === T.VOID)                            col = '#000004';
      else if (t === T.ENERGY_H || t === T.ENERGY_V || t === T.ENERGY_X) col = '#003a5c';
      else if (t === T.NEXUS)                      col = '#001f4a';
      else if (t === T.SERVER || t === T.DATA_TOWER) col = '#1a2240';
      else if (t === T.FIREWALL_H || t === T.FIREWALL_V) col = '#2a0508';
      else if (t === T.DARK || t === T.DARK_WALL)  col = '#0e0820';
      else if (t === T.GLITCH)                     col = '#1a0820';
      else                                         col = '#080c18';
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(mx + tx * scaleX, my + ty * scaleY, Math.max(1, scaleX), Math.max(1, scaleY));
      }
    }
  }

  // Zone markers
  ZONES.forEach(z => {
    ctx.strokeStyle = z.locked ? '#6620bb' : z.color;
    ctx.lineWidth = 1;
    ctx.strokeRect(
      mx + (z.cx - z.rw) * scaleX, my + (z.cy - z.rh) * scaleY,
      z.rw * 2 * scaleX, z.rh * 2 * scaleY
    );
  });

  // NPC quest-status dots
  const _qs = window._questStatus || {};
  NPCS_DEF.forEach(npc => {
    const status = _qs[npc.id] || 'none';
    const dx = mx + npc.tx * scaleX;
    const dy = my + npc.ty * scaleY;
    // Outer ring
    if (status !== 'none') {
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fillStyle = status === 'done' ? 'rgba(0,255,102,0.2)' : 'rgba(255,229,102,0.2)';
      ctx.fill();
    }
    // Core dot
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = status === 'done' ? '#00ff66' : status === 'visited' ? '#ffe566' : '#3a5577';
    ctx.fill();
    // Inner highlight
    if (status !== 'none') {
      ctx.beginPath();
      ctx.arc(dx - 0.5, dy - 0.5, 1, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff88';
      ctx.fill();
    }
  });

  // Minimap legend (below minimap)
  const legY = my + MM_H + 4;
  ctx.fillStyle = 'rgba(4,10,24,0.85)';
  ctx.fillRect(mx - 2, legY, MM_W + 4, 22);
  ctx.strokeStyle = '#00446a';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx - 2, legY, MM_W + 4, 22);
  const legendItems = [
    { color: '#3a5577', label: 'BELUM' },
    { color: '#ffe566', label: 'AKTIF' },
    { color: '#00ff66', label: 'SELESAI' },
  ];
  ctx.font = '7px "Share Tech Mono", monospace';
  ctx.textBaseline = 'middle';
  legendItems.forEach((item, i) => {
    const lx = mx + 2 + i * 32;
    const ly = legY + 11;
    ctx.beginPath();
    ctx.arc(lx + 3, ly, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = item.color;
    ctx.fill();
    ctx.fillStyle = '#8899aa';
    ctx.textAlign = 'left';
    ctx.fillText(item.label, lx + 8, ly);
  });

  // Camera viewport rect
  const visX = cssW / (TS * RS), visY = cssH / (TS * RS);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx + camX * scaleX, my + camY * scaleY, visX * scaleX, visY * scaleY);

  // Enemy dots
  const eDotCols = ['#ff2244','#00ff44','#ffcc00'];
  enemies.forEach((e, i) => {
    ctx.fillStyle = eDotCols[e.type] || '#ff8800';
    ctx.fillRect(mx + e.tx * scaleX - 1.5, my + e.ty * scaleY - 1.5, 3, 3);
  });

  // Player dot (bright)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mx + player.tx * scaleX - 2, my + player.ty * scaleY - 2, 4, 4);
  ctx.fillStyle = '#00eeff';
  ctx.fillRect(mx + player.tx * scaleX - 1, my + player.ty * scaleY - 1, 2, 2);
}

/* ── HUD key indicators ─────────────────────────────────────── */
function drawHudKeys(ctx, cw, ch, keys) {
  const kx = 10, ky = ch - 64;
  ctx.fillStyle = 'rgba(4,10,24,0.75)';
  ctx.fillRect(kx - 4, ky - 4, 66, 60);
  ctx.strokeStyle = '#00334a';
  ctx.lineWidth = 1;
  ctx.strokeRect(kx - 4, ky - 4, 66, 60);

  const drawKey = (label, x, y, active) => {
    ctx.fillStyle = active ? 'rgba(0,180,255,0.35)' : 'rgba(10,20,40,0.8)';
    ctx.fillRect(x, y, 18, 18);
    ctx.strokeStyle = active ? '#00ccff' : '#224';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, 18, 18);
    ctx.font = `bold 9px "Share Tech Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = active ? '#00ffff' : '#446688';
    ctx.fillText(label, x + 9, y + 9);
  };
  drawKey('W', kx + 23, ky,      keys['KeyW'] || keys['ArrowUp']);
  drawKey('A', kx,      ky + 20, keys['KeyA'] || keys['ArrowLeft']);
  drawKey('S', kx + 23, ky + 20, keys['KeyS'] || keys['ArrowDown']);
  drawKey('D', kx + 46, ky + 20, keys['KeyD'] || keys['ArrowRight']);

  ctx.font = '7px "Share Tech Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#224466';
  ctx.fillText('MOVE', kx, ky + 44);
}

/* ── NPC Quest definitions (fixed positions on map) ─────────── */
const NPCS_DEF = [
  {
    id: 'mentor',    tx: 13, ty: 19,
    emoji: '👨‍💻', name: 'MENTOR ALEX',
    color: '#00d4ff',
    dialog: 'Selamat datang Agent! Masuki zona PHISHING untuk berlatih deteksi email palsu.',
  },
  {
    id: 'hacker',    tx: 50, ty: 19,
    emoji: '🥷', name: 'SHADOW KAI',
    color: '#00ff88',
    dialog: 'Social Engineering itu berbahaya. Masuki zona SOCIAL ENG untuk belajar menangkalnya!',
  },
  {
    id: 'analyst',   tx: 57, ty: 31,
    emoji: '🔬', name: 'DR. REINA',
    color: '#ffe566',
    dialog: 'Analisis website mencurigakan di zona WEB THREAT. Cek SSL & domain dengan teliti!',
  },
  {
    id: 'guard',     tx: 10, ty: 36,
    emoji: '🛡️', name: 'GUARD ZERO',
    color: '#ff9933',
    dialog: 'Zona MALWARE QUARANTINE terkontaminasi. Bersiaplah sebelum masuk!',
  },
  {
    id: 'detective', tx: 50, ty: 43,
    emoji: '🕵️', name: 'AGENT REX',
    color: '#ff3366',
    dialog: 'Penipuan kripto merajalela! Lacak scammer di zona SCAM NETWORK.',
  },
  {
    id: 'commander', tx: 30, ty: 14,
    emoji: '🤖', name: 'AVA — A.I.',
    color: '#aa44ff',
    dialog: 'DARKNET SECTOR terkunci. Raih Level 10 untuk membuka akses ke zona terlarang ini.',
  },
];

/* ── NPC sprite renderer (32×32) ────────────────────────────── */
function drawNpcSprite(ctx, px, py, npc, time, nearPlayer) {
  const x = Math.round(px);
  const y = Math.round(py);
  const s = RS;
  const bob = Math.sin(time / 30) * s;

  // Glow shadow
  ctx.fillStyle = `rgba(${nearPlayer ? '255,200,0' : '80,180,255'},0.2)`;
  ctx.beginPath();
  ctx.ellipse(x + 16*s, y + 28*s, 9*s, 4*s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = '#050e20';
  ctx.fillRect(x + 8*s, y + 13*s + bob, 16*s, 13*s);
  ctx.fillStyle = npc.color + '44';
  ctx.fillRect(x + 8*s, y + 13*s + bob, 16*s, 13*s);
  // Chest accent
  ctx.fillStyle = npc.color;
  ctx.fillRect(x + 10*s, y + 15*s + bob, 12*s, 2*s);
  ctx.fillRect(x + 12*s, y + 19*s + bob, 8*s, 1*s);
  // Arms
  ctx.fillStyle = '#041230';
  ctx.fillRect(x + 4*s,  y + 13*s + bob, 4*s, 9*s);
  ctx.fillRect(x + 24*s, y + 13*s + bob, 4*s, 9*s);
  // Legs
  ctx.fillStyle = '#030c1e';
  ctx.fillRect(x + 8*s,  y + 24*s, 6*s, 7*s);
  ctx.fillRect(x + 18*s, y + 24*s, 6*s, 7*s);
  ctx.fillStyle = npc.color + '66';
  ctx.fillRect(x + 8*s,  y + 29*s, 7*s, 2*s);
  ctx.fillRect(x + 18*s, y + 29*s, 7*s, 2*s);

  // Head
  ctx.fillStyle = '#060f28';
  ctx.fillRect(x + 7*s, y + 2*s + bob, 18*s, 12*s);
  ctx.fillStyle = npc.color + '22';
  ctx.fillRect(x + 7*s, y + 2*s + bob, 18*s, 12*s);
  // Visor
  ctx.fillStyle = npc.color + 'aa';
  ctx.fillRect(x + 9*s, y + 5*s + bob, 14*s, 5*s);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 11*s, y + 6*s + bob, 4*s, 3*s);
  ctx.fillRect(x + 17*s, y + 6*s + bob, 4*s, 3*s);
  // Head outline
  ctx.strokeStyle = npc.color;
  ctx.lineWidth = s * 0.5;
  ctx.strokeRect(x + 7*s, y + 2*s + bob, 18*s, 12*s);

  // Name label
  ctx.save();
  ctx.font = `bold ${5*s}px "Share Tech Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const labelA = 0.7 + 0.3 * Math.sin(time / 22);
  ctx.fillStyle = `rgba(255,255,255,${labelA})`;
  ctx.fillText(npc.name, x + 16*s, y + bob);
  ctx.restore();

  // Persistent quest status badge (top-right corner of head)
  const _qs2 = window._questStatus || {};
  const _qStatus = _qs2[npc.id];
  if (_qStatus === 'done') {
    // Green ✓ badge
    const ba = 0.75 + 0.25 * Math.sin(time / 18);
    ctx.save();
    ctx.fillStyle = `rgba(0,255,80,${ba})`;
    ctx.fillRect(x + 24*s, y + 1*s + bob, 8*s, 8*s);
    ctx.fillStyle = `rgba(0,30,10,0.9)`;
    ctx.font = `bold ${5*s}px "Share Tech Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✓', x + 28*s, y + 5*s + bob);
    ctx.restore();
  } else if (_qStatus === 'visited') {
    // Yellow ★ badge — quest active
    const ba = 0.75 + 0.25 * Math.sin(time / 14);
    ctx.save();
    ctx.fillStyle = `rgba(255,220,60,${ba})`;
    ctx.fillRect(x + 24*s, y + 1*s + bob, 8*s, 8*s);
    ctx.fillStyle = `rgba(40,20,0,0.9)`;
    ctx.font = `bold ${5*s}px "Share Tech Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', x + 28*s, y + 5*s + bob);
    ctx.restore();
  } else {
    // Grey ? badge — unvisited
    ctx.save();
    ctx.fillStyle = 'rgba(80,100,130,0.6)';
    ctx.fillRect(x + 24*s, y + 1*s + bob, 8*s, 8*s);
    ctx.fillStyle = 'rgba(150,180,210,0.7)';
    ctx.font = `bold ${5*s}px "Share Tech Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', x + 28*s, y + 5*s + bob);
    ctx.restore();
  }

  // Quest interaction indicator (!) when near player
  if (nearPlayer) {
    const qA = 0.8 + 0.2 * Math.sin(time / 8);
    ctx.save();
    ctx.font = `bold ${7*s}px "Orbitron", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = `rgba(255,220,0,${qA})`;
    ctx.fillText('!', x + 16*s, y - 4*s + bob);
    ctx.restore();
  }
}

/* ── NPC dialog bubble renderer ─────────────────────────────── */
function drawNpcDialog(ctx, px, py, npc, canvasW) {
  const maxW = 240;
  const pad  = 10;
  ctx.font = '10px "Share Tech Mono", monospace';
  const words = npc.dialog.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW - pad * 2) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);

  const lh    = 14;
  const bw    = maxW;
  const bh    = lines.length * lh + pad * 2 + 14;
  let   bx    = Math.round(px) - bw / 2;
  const by    = Math.round(py) - bh - 8;

  bx = Math.max(4, Math.min(canvasW - bw - 4, bx));

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(bx + 2, by + 2, bw, bh);
  // Background
  ctx.fillStyle = 'rgba(4,10,28,0.95)';
  ctx.fillRect(bx, by, bw, bh);
  // Border
  ctx.strokeStyle = npc.color;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx, by, bw, bh);
  // Speaker name
  ctx.font = `bold 10px "Orbitron", monospace`;
  ctx.fillStyle = npc.color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(npc.name, bx + pad, by + pad);
  // Dialog text
  ctx.font = '10px "Share Tech Mono", monospace';
  ctx.fillStyle = '#b0d0ff';
  lines.forEach((line, i) => {
    ctx.fillText(line, bx + pad, by + pad + 13 + i * lh);
  });
  // [ E ] TALK prompt at bottom of bubble
  ctx.font = 'bold 9px "Orbitron", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRoundRect?.(bx + bw/2 - 32, by + bh - 16, 64, 14, 3);
  ctx.fillStyle = npc.color;
  ctx.fillText('[ E ] TALK', bx + bw/2, by + bh - 14);
  // Tail pointer
  ctx.fillStyle = 'rgba(4,10,28,0.95)';
  ctx.beginPath();
  ctx.moveTo(bx + bw/2 - 6, by + bh);
  ctx.lineTo(bx + bw/2 + 6, by + bh);
  ctx.lineTo(bx + bw/2, by + bh + 8);
  ctx.fill();
  ctx.strokeStyle = npc.color;
  ctx.lineWidth = 1;
  ctx.stroke();
}

/* ── WorldMap class ─────────────────────────────────────────── */
class WorldMap {
  constructor(container, onZoneClick) {
    this.container   = container;
    this.onZoneClick = onZoneClick;
    this.map         = null;
    this.canvas      = null;
    this.ctx         = null;
    this.raf         = null;
    this.time        = 0;
    this.camX = 16; this.camY = 10;
    this.targetCamX = 16; this.targetCamY = 10;
    this.drag = false;
    this.dragX = 0; this.dragY = 0;
    this.camDragX = 0; this.camDragY = 0;
    this.cssW = 480; this.cssH = 320;

    // Player
    this.player = {
      tx: 30, ty: 26,
      prevTx: 30, prevTy: 26,
      dir: 2, frame: 0, t: 1.0,
      STEP: 9,
    };
    this._currentZone = null;
    this._keys = {};
    this._onKeyDown = null;
    this._onKeyUp   = null;

    // Enemies
    this.enemies = ENEMIES_DEF.map(d => ({
      tx: d.startTx, ty: d.startTy,
      prevTx: d.startTx, prevTy: d.startTy,
      dir: 2, frame: 0, t: 1.0,
      type: d.type,
      patrolCx: d.startTx, patrolCy: d.startTy, patrolR: d.patrolR,
      moveCd: 0, MOVE_CD: 45 + d.type * 15,
    }));

    // Footstep particles
    this.particles = [];

    // Encounter
    this.encounterFlash = 0;
    this._encounterActive = false;
    this._encounterCooldown = 0;

    // NPCs (quest givers — fixed positions, no patrolling)
    this.npcs = NPCS_DEF.map(d => ({ ...d }));
    this._activeNpcDialog = null;
  }

  init() {
    this.map = generateMap();
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'display:block;width:100%;height:100%;cursor:crosshair;touch-action:none;';
    this.container.innerHTML = '';
    this.container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d', { alpha: false });

    // After _resize() runs, cssW/cssH will be set; estimate defaults for now
    this.camX = 30 - 7.5; this.camY = 26 - 6.5;
    this.targetCamX = this.camX; this.targetCamY = this.camY;

    this._bindEvents();
    this._resize();
    window.addEventListener('resize', () => this._resize());
    this._tick();
  }

  _resize() {
    const dpr = devicePixelRatio || 1;
    const w   = this.container.clientWidth  || 480;
    const h   = this.container.clientHeight || 320;
    this.canvas.width  = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cssW = w; this.cssH = h;
  }

  _isWalkable(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return false;
    const t = this.map[ty][tx];
    return t !== T.VOID      && t !== T.SERVER    &&
           t !== T.FIREWALL_H && t !== T.FIREWALL_V &&
           t !== T.DATA_TOWER && t !== T.ANTENNA   && t !== T.DARK_WALL &&
           t !== T.LAMP_R    && t !== T.HOLOGRAM  && t !== T.CRATE && t !== T.BARRIER;
  }

  _updatePlayer() {
    const p = this.player;
    // Advance step interpolation
    if (p.t < 1.0) {
      p.t = Math.min(1.0, p.t + 1 / p.STEP);
      // Camera smoothly follows player during movement
      const drawTx = p.prevTx + (p.tx - p.prevTx) * p.t;
      const drawTy = p.prevTy + (p.ty - p.prevTy) * p.t;
      this.targetCamX = drawTx - this.cssW / (TS * RS) / 2 + 0.5;
      this.targetCamY = drawTy - this.cssH / (TS * RS) / 2 + 0.5;
      this._clampCamera();
      return;
    }
    // Read input
    const k = this._keys;
    let dx = 0, dy = 0;
    if      (k['ArrowLeft']  || k['KeyA']) { dx = -1; p.dir = 3; }
    else if (k['ArrowRight'] || k['KeyD']) { dx =  1; p.dir = 1; }
    else if (k['ArrowUp']    || k['KeyW']) { dy = -1; p.dir = 0; }
    else if (k['ArrowDown']  || k['KeyS']) { dy =  1; p.dir = 2; }
    if (!dx && !dy) return;

    const nx = p.tx + dx, ny = p.ty + dy;
    if (this._isWalkable(nx, ny)) {
      p.prevTx = p.tx; p.prevTy = p.ty;
      p.tx = nx; p.ty = ny;
      p.t = 0;
      p.frame = (p.frame + 1) % 4;
      // Footstep particle
      this.particles.push({ tx: p.prevTx, ty: p.prevTy, ttl: 18, maxTtl: 18 });
      // Zone detection on entry
      const entered = ZONES.find(z =>
        Math.abs(nx - z.cx) <= z.rw && Math.abs(ny - z.cy) <= z.rh);
      const zoneId = entered?.id ?? null;
      if (zoneId !== this._currentZone) {
        this._currentZone = zoneId;
        if (entered) this.onZoneClick(entered.id, entered.locked);
      }
    } else {
      // Face the blocked direction but stay put
    }
  }

  _updateEnemies() {
    for (const e of this.enemies) {
      // Advance step
      if (e.t < 1.0) {
        e.t = Math.min(1.0, e.t + 1 / 12);
        continue;
      }
      e.moveCd++;
      if (e.moveCd < e.MOVE_CD) continue;
      e.moveCd = 0;
      // Pick random direction
      const dirs = [[0,-1],[1,0],[0,1],[-1,0]];
      const shuffled = dirs.sort(() => Math.random() - 0.5);
      for (const [dx, dy] of shuffled) {
        const nx = e.tx + dx, ny = e.ty + dy;
        if (!this._isWalkable(nx, ny)) continue;
        const distCx = Math.abs(nx - e.patrolCx);
        const distCy = Math.abs(ny - e.patrolCy);
        if (distCx > e.patrolR || distCy > e.patrolR) continue;
        e.prevTx = e.tx; e.prevTy = e.ty;
        e.tx = nx; e.ty = ny;
        e.dir = dx < 0 ? 3 : dx > 0 ? 1 : dy < 0 ? 0 : 2;
        e.frame = (e.frame + 1) % 4;
        e.t = 0;
        break;
      }
    }
  }

  _checkEncounters() {
    if (this._encounterCooldown > 0) { this._encounterCooldown--; return; }
    const p = this.player;
    for (const e of this.enemies) {
      const dist = Math.abs(p.tx - e.tx) + Math.abs(p.ty - e.ty);
      if (dist <= 1) {
        this.encounterFlash = Math.min(60, this.encounterFlash + 4);
        if (this.encounterFlash >= 60 && !this._encounterActive) {
          this._encounterActive = true;
          this._encounterCooldown = 180;
          this.encounterFlash = 0;
          if (window.openBattleArena) window.openBattleArena();
        }
        return;
      }
    }
    this._encounterActive = false;
    if (this.encounterFlash > 0) this.encounterFlash = Math.max(0, this.encounterFlash - 2);
  }

  _updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].ttl--;
      if (this.particles[i].ttl <= 0) this.particles.splice(i, 1);
    }
  }

  _checkNpcs() {
    const p = this.player;
    let found = null;
    for (const npc of this.npcs) {
      const dist = Math.abs(p.tx - npc.tx) + Math.abs(p.ty - npc.ty);
      if (dist <= 2) { found = npc; break; }
    }
    // Fire event when player enters NPC range for the first time this session
    if (found && found !== this._activeNpcDialog) {
      window.dispatchEvent(new CustomEvent('cyberguard:npc-visited', { detail: { npcId: found.id } }));
    }
    this._activeNpcDialog = found || null;
  }

  _tick() {
    this.raf = requestAnimationFrame(() => this._tick());
    this.time++;
    this._updatePlayer();
    this._updateEnemies();
    this._checkEncounters();
    this._checkNpcs();
    this._updateParticles();
    const spd = 0.12;
    this.camX += (this.targetCamX - this.camX) * spd;
    this.camY += (this.targetCamY - this.camY) * spd;
    this._render();
  }

  _render() {
    const ctx = this.ctx;
    const w   = this.cssW || 480;
    const h   = this.cssH || 320;
    const ts  = TS * RS;   // 32px per tile

    const tilesX   = Math.ceil(w / ts) + 2;
    const tilesY   = Math.ceil(h / ts) + 2;
    const offX     = -(this.camX * ts) % ts;
    const offY     = -(this.camY * ts) % ts;
    const startTX  = Math.floor(this.camX);
    const startTY  = Math.floor(this.camY);

    ctx.imageSmoothingEnabled = false;

    // Draw tiles
    for (let ty = 0; ty < tilesY; ty++) {
      for (let tx = 0; tx < tilesX; tx++) {
        const mx   = startTX + tx;
        const my   = startTY + ty;
        const tile = (mx >= 0 && mx < MW && my >= 0 && my < MH)
          ? this.map[my][mx] : T.VOID;
        drawTile(ctx, tile, tx*ts + offX, ty*ts + offY, ts, mx, my);
      }
    }

    // Animated energy pulse overlay
    const pulse = (Math.sin(this.time / 30) + 1) / 2;
    for (let ty = 0; ty < tilesY; ty++) {
      for (let tx = 0; tx < tilesX; tx++) {
        const mx = startTX + tx; const my = startTY + ty;
        if (mx < 0 || my < 0 || mx >= MW || my >= MH) continue;
        const tile = this.map[my][mx];
        if (tile !== T.ENERGY_H && tile !== T.ENERGY_V && tile !== T.ENERGY_X) continue;
        ctx.fillStyle = `rgba(0,${180+60*pulse|0},255,${0.12 + 0.10*pulse})`;
        ctx.fillRect(tx*ts + offX, ty*ts + offY, ts, ts);
      }
    }

    // NODE pulse
    for (let ty = 0; ty < tilesY; ty++) {
      for (let tx = 0; tx < tilesX; tx++) {
        const mx = startTX + tx; const my = startTY + ty;
        if (mx < 0 || my < 0 || mx >= MW || my >= MH) continue;
        if (this.map[my][mx] !== T.NODE) continue;
        const np = (Math.sin(this.time / 20 + mx * 0.8) + 1) / 2;
        ctx.fillStyle = `rgba(0,220,255,${0.15 + 0.25*np})`;
        ctx.fillRect(tx*ts + offX + 6, ty*ts + offY + 6, ts - 12, ts - 12);
      }
    }

    // Zone overlays
    const screenOX = -this.camX * ts;
    const screenOY = -this.camY * ts;
    ZONES.forEach(zone => {
      const zx = screenOX + (zone.cx - zone.rw) * ts;
      const zy = screenOY + (zone.cy - zone.rh) * ts;
      if (zx + zone.rw*2*ts < 0 || zx > w || zy + zone.rh*2*ts < 0 || zy > h) return;
      // Boost pulse if player is inside this zone
      const inZone = this._currentZone === zone.id;
      drawZoneOverlay(ctx, zone, screenOX, screenOY, ts, this.time, inZone);
    });

    // Footstep particles
    for (const part of this.particles) {
      const alpha = (part.ttl / part.maxTtl) * 0.45;
      const ppx = (part.tx - this.camX + 0.5) * ts;
      const ppy = (part.ty - this.camY + 0.5) * ts;
      ctx.fillStyle = `rgba(0,200,255,${alpha})`;
      ctx.fillRect(ppx - 3, ppy - 3, 6, 6);
      ctx.fillStyle = `rgba(0,230,255,${alpha * 0.5})`;
      ctx.fillRect(ppx - 5, ppy - 5, 10, 10);
    }

    // Red lamp glow overlay (animated, from LAMP_R tiles)
    for (let ty = 0; ty < tilesY; ty++) {
      for (let tx = 0; tx < tilesX; tx++) {
        const mx = startTX + tx; const my = startTY + ty;
        if (mx < 0 || my < 0 || mx >= MW || my >= MH) continue;
        if (this.map[my][mx] !== T.LAMP_R) continue;
        const lampPulse = 0.5 + 0.5 * Math.abs(Math.sin(this.time / 25 + mx * 0.3 + my * 0.2));
        const cx = tx*ts + offX + ts/2;
        const cy = ty*ts + offY + ts/2;
        const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, ts * 1.8);
        rg.addColorStop(0, `rgba(255,30,10,${0.20 * lampPulse})`);
        rg.addColorStop(0.5, `rgba(255,0,0,${0.10 * lampPulse})`);
        rg.addColorStop(1, 'rgba(255,0,0,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(cx - ts*1.8, cy - ts*1.8, ts*3.6, ts*3.6);
      }
    }

    // Hologram shimmer overlay
    for (let ty = 0; ty < tilesY; ty++) {
      for (let tx = 0; tx < tilesX; tx++) {
        const mx = startTX + tx; const my = startTY + ty;
        if (mx < 0 || my < 0 || mx >= MW || my >= MH) continue;
        if (this.map[my][mx] !== T.HOLOGRAM) continue;
        const hp = 0.4 + 0.6 * Math.abs(Math.sin(this.time / 18 + mx));
        ctx.fillStyle = `rgba(0,200,255,${0.06 * hp})`;
        ctx.fillRect(tx*ts + offX - 4, ty*ts + offY - 12, ts + 8, ts + 16);
      }
    }

    // NPC sprites
    for (const npc of this.npcs) {
      const npx = (npc.tx - this.camX) * ts;
      const npy = (npc.ty - this.camY) * ts;
      if (npx < -ts*2 || npx > w+ts || npy < -ts*2 || npy > h+ts) continue;
      const p = this.player;
      const dist = Math.abs(p.tx - npc.tx) + Math.abs(p.ty - npc.ty);
      drawNpcSprite(ctx, npx, npy, npc, this.time, dist <= 2);
    }

    // Enemy sprites
    for (const e of this.enemies) {
      const eTx = e.prevTx + (e.tx - e.prevTx) * e.t;
      const eTy = e.prevTy + (e.ty - e.prevTy) * e.t;
      const epx = (eTx - this.camX) * ts;
      const epy = (eTy - this.camY) * ts;
      if (epx < -ts*2 || epx > w+ts || epy < -ts*2 || epy > h+ts) continue;
      const p = this.player;
      const warnDist = Math.abs(p.tx - e.tx) + Math.abs(p.ty - e.ty);
      drawEnemySprite(ctx, epx, epy, e.type, e.frame, this.time, warnDist);
    }

    // Player sprite
    const p = this.player;
    const drawTx = p.prevTx + (p.tx - p.prevTx) * p.t;
    const drawTy = p.prevTy + (p.ty - p.prevTy) * p.t;
    const spritePx = (drawTx - this.camX) * ts;
    const spritePy = (drawTy - this.camY) * ts;
    drawPlayerSprite(ctx, spritePx, spritePy, p.dir, p.frame, this.time);

    // Zone entry prompt (when player is in a zone)
    if (this._currentZone) {
      const zone = ZONES.find(z => z.id === this._currentZone);
      if (zone) {
        const zsPx = screenOX + zone.cx * ts;
        const zsPy = screenOY + zone.cy * ts;
        const promptA = 0.7 + 0.3 * Math.sin(this.time / 12);
        ctx.save();
        ctx.font = `bold ${RS * 6}px "Orbitron", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = `rgba(255,255,255,${promptA})`;
        ctx.fillText('[ ENTER ARENA ]', spritePx + ts/2, spritePy - 6);
        ctx.restore();
      }
    }

    // NPC dialog bubble (active NPC near player)
    if (this._activeNpcDialog) {
      const npc = this._activeNpcDialog;
      const npx = (npc.tx - this.camX) * ts;
      const npy = (npc.ty - this.camY) * ts;
      drawNpcDialog(ctx, npx + ts/2, npy, npc, w);
    }

    // CRT scanline overlay
    ctx.fillStyle = 'rgba(0,0,0,0.04)';
    for (let sy = 0; sy < h; sy += 3) ctx.fillRect(0, sy, w, 1);

    // Encounter flash (red danger overlay)
    if (this.encounterFlash > 0) {
      const fa = (this.encounterFlash / 60) * 0.35;
      ctx.fillStyle = `rgba(255,0,30,${fa})`;
      ctx.fillRect(0, 0, w, h);
      // Danger text
      ctx.save();
      ctx.font = `bold ${RS * 8}px "Orbitron", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = `rgba(255,60,60,${fa * 2.5})`;
      ctx.fillText('⚠ THREAT DETECTED', w/2, h/2);
      ctx.restore();
    }

    // Vignette (lighter than before)
    const vg = ctx.createRadialGradient(w/2, h/2, h*0.3, w/2, h/2, h*0.8);
    vg.addColorStop(0, 'transparent');
    vg.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);

    // Minimap
    drawMinimap(ctx, w, h, this.camX, this.camY, this.cssW, this.cssH,
                this.map, this.player, this.enemies);

    // HUD keys
    drawHudKeys(ctx, w, h, this._keys);
  }

  _clampCamera() {
    const ts  = TS * RS;
    const visX = this.cssW / ts;
    const visY = this.cssH / ts;
    this.targetCamX = Math.max(0, Math.min(MW - visX, this.targetCamX));
    this.targetCamY = Math.max(0, Math.min(MH - visY, this.targetCamY));
  }

  _bindEvents() {
    const c = this.canvas;

    // Keyboard — WASD + arrow keys for player movement
    this._onKeyDown = e => {
      this._keys[e.code] = true;
      const navKeys = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
      if (navKeys.includes(e.key)) e.preventDefault();
      // E key — interact with nearby NPC
      if (e.code === 'KeyE' && this._activeNpcDialog) {
        window.dispatchEvent(new CustomEvent('cyberguard:npc-interact', {
          detail: { npcId: this._activeNpcDialog.id }
        }));
      }
    };
    this._onKeyUp = e => { delete this._keys[e.code]; };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup',   this._onKeyUp);

    c.addEventListener('mousedown', e => {
      this.drag = true;
      this.dragX = e.clientX; this.dragY = e.clientY;
      this.camDragX = this.camX; this.camDragY = this.camY;
      c.style.cursor = 'grabbing';
    });
    window.addEventListener('mousemove', e => {
      if (!this.drag) return;
      this.targetCamX = this.camDragX - (e.clientX - this.dragX) / (TS * RS);
      this.targetCamY = this.camDragY - (e.clientY - this.dragY) / (TS * RS);
      this._clampCamera();
    });
    window.addEventListener('mouseup', e => {
      if (!this.drag) return;
      const moved = Math.abs(e.clientX - this.dragX) > 5 || Math.abs(e.clientY - this.dragY) > 5;
      this.drag = false;
      c.style.cursor = 'crosshair';
      if (!moved) this._handleClick(e.clientX, e.clientY);
    });
    c.addEventListener('touchstart', e => {
      e.preventDefault();
      const t = e.touches[0];
      this.drag = true;
      this.dragX = t.clientX; this.dragY = t.clientY;
      this.camDragX = this.camX; this.camDragY = this.camY;
    }, { passive: false });
    c.addEventListener('touchmove', e => {
      e.preventDefault();
      if (!this.drag) return;
      const t = e.touches[0];
      this.targetCamX = this.camDragX - (t.clientX - this.dragX) / (TS * RS);
      this.targetCamY = this.camDragY - (t.clientY - this.dragY) / (TS * RS);
      this._clampCamera();
    }, { passive: false });
    c.addEventListener('touchend', e => {
      const t = e.changedTouches[0];
      const moved = Math.abs(t.clientX - this.dragX) > 10 || Math.abs(t.clientY - this.dragY) > 10;
      this.drag = false;
      if (!moved) this._handleClick(t.clientX, t.clientY);
    });
  }

  _handleClick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ts = TS * RS;
    const tx = (clientX - rect.left) / ts + this.camX;
    const ty = (clientY - rect.top)  / ts + this.camY;
    for (const zone of ZONES) {
      if (Math.abs(tx - zone.cx) <= zone.rw && Math.abs(ty - zone.cy) <= zone.rh) {
        this.onZoneClick(zone.id, zone.locked);
        return;
      }
    }
  }

  panToZone(zoneId) {
    const zone = ZONES.find(z => z.id === zoneId);
    if (!zone) return;
    this.targetCamX = zone.cx - this.cssW / (TS * RS) / 2;
    this.targetCamY = zone.cy - this.cssH / (TS * RS) / 2;
    this._clampCamera();
  }

  destroy() {
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this._onKeyDown) window.removeEventListener('keydown', this._onKeyDown);
    if (this._onKeyUp)   window.removeEventListener('keyup',   this._onKeyUp);
    this._keys = {};
    this.canvas?.remove();
    this.canvas = null;
  }
}

/* ── Public API ─────────────────────────────────────────────── */
let _instance = null;

export function initWorldMap(container, onZoneClick) {
  destroyWorldMap();
  _instance = new WorldMap(container, onZoneClick || (() => {}));
  _instance.init();
  return _instance;
}

export function destroyWorldMap() {
  if (_instance) { _instance.destroy(); _instance = null; }
}

export function panWorldMapToZone(zoneId) {
  _instance?.panToZone(zoneId);
}

window.panWorldMapToZone = panWorldMapToZone;
