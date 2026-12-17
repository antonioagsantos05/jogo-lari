// Regions are stored south to north. All actors and collisions use world coordinates.
function createJourney(checkpoint, journal, freed = false) {
  const regions = [...chapters, reunion];
  const height = regions.reduce((total, region) => total + region.height, 0);
  let bottom = height;
  const areas = regions.map((chapter, index) => {
    const top = bottom - chapter.height;
    bottom = top;
    const south = chapters[index - 1]?.north;
    const local = coords => point([coords[0], coords[1] + top]);
    const area = {
      chapter, index, top, tiles: makeTiles(chapter, south), start: local(chapter.start),
      items: (chapter.items || []).map(([kind, x, y], index) => ({
        ...local([x, y]), kind, index, active: false, remaining: kind === 'rope' ? 7 : 0
      })),
      foes: (chapter.foes || []).map(([kind, x, y]) => ({
        ...local([x, y]), home: local([x, y]), kind, hp: kind === 'guard' ? 3 : 2,
        shield: kind === 'guard', flash: 0, route: [], refresh: 0, attackTimer: 0
      })),
      resetStone: chapter.resetStone ? {...local(chapter.resetStone), kind: 'sign'} : null,
      lanterns: (chapter.lanterns || []).map(local),
      pots: (chapter.pots || []).map(coords => ({...local(coords), broken: false})),
      water: [],
      blocks: (chapter.blocks || []).map(coords => ({...local(coords), kind: 'block'})),
      plates: (chapter.plates || []).map(local),
      targets: (chapter.targets || []).map(coords => ({...local(coords), active: false})),
      traps: (chapter.traps || []).map((coords, index) => ({...local(coords), halfWidth: 23, halfDepth: 7, offset: index * .7})),
      windDials: (chapter.windDials || []).map(([x, y, turn, goal], index) => ({
        ...local([x, y]), kind: 'windDial', turn, goal, index
      })),
      digs: (chapter.digs || []).map(coords => ({...local(coords), kind: 'dig', active: false})),
      leaps: (chapter.leaps || []).flatMap(([entry, exit]) => [
        {...local(entry), kind: 'leap', outlet: local(exit)},
        {...local(exit), kind: 'leap', outlet: local(entry)}
      ]),
      cleared: Boolean((freed && chapter.antonio) || (chapter.mage && journal.dodgeUnlocked)), count: 0, quiz: 0,
      sparks: [], shots: [], arrows: [], cellOpen: freed, cellKey: freed, gateLift: Number(freed)
    };
    for (const kind of ['mage', 'boss', 'antonio', 'cell', 'vent', 'prisonKey', 'rabbit', 'trailStone', 'landmark']) {
      if (chapter[kind]) area[kind] = {...local(chapter[kind]), kind};
    }
    if (chapter.maintenance) area.maintenance = {...local(chapter.maintenance), kind: 'maintenance'};
    if (chapter.scentTrail) {
      const [patch, ...tracks] = chapter.scentTrail.map(local);
      area.scentTrail = {...patch, tracks, kind: 'scentTrail'};
    }
    if (chapter.cabin) area.cabin = local(chapter.cabin.front);
    if (chapter.bonus) {
      const [id, x, y] = chapter.bonus;
      area.bonus = {...local([x, y]), kind: 'bonus', id};
    }
    if (chapter.marker) {
      const [x, y, name, line] = chapter.marker;
      area.marker = {...local([x, y]), kind: 'marker', name, line};
    }
    if (chapter.secret) {
      const {door, kind} = chapter.secret;
      const id = area.bonus.id;
      area.secret = {...local(door), kind, id, open: journal.secrets.has(id) || journal.collection.has(id)};
    }
    area.sideSecrets = (chapter.sideSecrets || []).map(({door, chest: [id, x, y], path, chimes, tint}) => {
      const gate = {...local(door), id, kind: path ? 'scent' : 'echoDoor',
        open: journal.secrets.has(id) || journal.collection.has(id)};
      const chest = {...local([x, y]), kind: 'bonus', id};
      if (!path) return {gate, chest, chimes: [...chimes.map(local), gate]};
      const [patch, ...tracks] = path.map(local);
      return {gate, chest, trail: {...patch, kind: 'scentTrail', tracks, tint, gate}};
    });
    if (chapter.bowBridge) {
      const {beacon, span, chest} = chapter.bowBridge;
      const [id, x, y] = chest;
      const lit = journal.secrets.has(id) || journal.collection.has(id);
      area.bowBridge = {
        beacon: {...local(beacon), lit}, span, chest: {...local([x, y]), kind: 'bonus', id}
      };
      if (lit) lowerBridge(area, span);
    }
    if (chapter.sluice) {
      const {valve, latch, span, drain, chest, tunnel, relay} = chapter.sluice;
      const [id, x, y] = chest;
      const low = (index < checkpoint && !journal.sluiceKey) || journal.waterLow;
      const unlatched = index < checkpoint || journal.sluiceKey;
      area.sluice = {
        valve: {...local(valve), kind: 'valve'}, latch: {...local(latch), kind: 'latch'},
        span, drain, chest: {...local([x, y]), kind: 'bonus', id},
        low, unlatched, unlocked: low || unlatched || journal.discoveries.has('relay'),
        relay: {vent: {...local(relay.vent), kind: 'sluiceVent'}, plate: local(relay.plate), target: local(relay.target)}
      };
      area.maintenance = {...local(tunnel), kind: 'maintenance'};
      const [plateX, plateY] = relay.plate;
      fillTerrain(area, [plateX, plateY, 1, 1], '=');
      fillTerrain(area, [plateX, plateY + 1, 1, 1], '~');
      setSluiceTerrain(area);
      if (area.sluice.low && area.sluice.unlatched) area.cleared = true;
    }
    if (chapter.runeSeal) {
      const {stone, order} = chapter.runeSeal;
      area.runeSeal = {...local(stone), kind: 'runeSeal', order};
    }
    if (chapter.pairedPlates) {
      area.dogPlate = {...local(chapter.pairedPlates.loki), kind: 'dogPlate'};
      area.heroPlate = local(chapter.pairedPlates.lari);
    }
    if (chapter.relay) {
      area.dogPlate = {...local(chapter.relay.plate), kind: 'dogPlate'};
      area.relayTarget = area.targets[chapter.relay.target];
    }
    if (chapter.equipment) {
      const [id, x, y] = chapter.equipment;
      area.equipment = {...local([x, y]), kind: 'equipment', id};
    }
    if (chapter.north !== undefined && !chapter.bridge && !chapter.leaps) {
      area.barrier = local([chapter.north, 2]);
      area.barrierRow = top + 2;
      area.barrierTiles = [chapter.north - 1, chapter.north, chapter.north + 1];
      // A stretch of natural cover funnels the player through the actual trail.
      for (let x = 1; x < worldWidth - 1; x++) {
        if (!area.barrierTiles.includes(x)) area.tiles[2][x] = '#';
      }
    }
    if (area.boss) {
      Object.assign(area.boss, {hp: 10, maxHp: 10, phase: 'wait', stage: 1, timer: 0, flash: 0,
        revealed: false, hearts: chapter.bossHearts.map((coords, index) => ({...local(coords), hp: 2 + index}))});
      area.braziers = chapter.braziers.map(coords => ({...local(coords), lit: true}));
    }
    area.solidProps = [
      area.bonus, area.equipment, area.bowBridge?.chest, area.bowBridge?.beacon, area.sluice?.chest, area.sluice?.valve,
      area.marker, area.resetStone, area.runeSeal, area.mage, area.sluice?.relay.target, ...area.lanterns, ...area.targets, ...(area.braziers || []), ...area.pots,
      ...area.windDials, ...area.items.filter(item => item.kind === 'rope'), ...area.sideSecrets.map(secret => secret.chest)
    ].filter(Boolean);
    if (index < checkpoint) {
      area.cleared = true;
      area.foes.forEach(foe => { foe.hp = 0; });
      area.items.forEach(item => { item.active = true; });
      for (const item of [...area.targets, ...area.digs]) item.active = true;
      for (const dial of area.windDials) dial.turn = dial.goal;
      area.count = area.items.length;
      if (area.blocks.length) area.blocks.forEach((block, i) => Object.assign(block, area.plates[i]));
      if (area.boss) area.boss.hp = 0;
      lowerBridge(area);
    }
    if (chapter.water) updateWater(area);
    return area;
  });
  const [homeStone, gardenStone] = areas.flatMap(area => area.trailStone ? [area.trailStone] : []);
  homeStone.destination = {x: gardenStone.x, y: gardenStone.y};
  gardenStone.destination = {x: homeStone.x, y: homeStone.y};
  const [cistern, aqueduct] = areas.filter(area => area.maintenance);
  cistern.maintenance.destination = aqueduct.maintenance;
  aqueduct.maintenance.destination = cistern.maintenance;
  cistern.maintenance.sluice = aqueduct.maintenance.sluice = aqueduct.sluice;
  for (const area of areas) {
    const exit = area.chapter.sideExit;
    if (!exit) continue;
    const nextArea = areas[area.index + 1];
    const out = point([exit.out[0], exit.out[1] + area.top]);
    const entrance = point([exit.in[0], exit.in[1] + nextArea.top]);
    const heading = exit.out[0] === 1 ? -1 : 1;
    area.sideOut = {...out, heading, destination: {x: entrance.x + heading * tileSize, y: entrance.y}};
    nextArea.sideIn = {...entrance, heading: -heading, destination: {x: out.x - heading * tileSize, y: out.y}};
  }
  const tiles = areas.slice().reverse().flatMap(area => area.tiles);
  const world = {areas, tiles, height, checkpoint, journal, graph: null, rows: []};
  for (const area of areas) {
    for (let y = 0; y < area.chapter.height; y++) world.rows[area.top + y] = area;
  }
  refreshRoutes(world);
  return world;
}

function fillTerrain(area, [left, top, width, height], tile) {
  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) area.tiles[y][x] = tile;
  }
}

function updateWater(area) {
  const water = [];
  let previous = new Map();
  for (const [row, tiles] of area.tiles.entries()) {
    const runs = new Map();
    let left = 0;
    while (left < tiles.length) {
      if (tiles[left] !== '~') {
        left++;
        continue;
      }
      let right = left + 1;
      while (tiles[right] === '~') right++;
      const key = left + ':' + right;
      const continuation = previous.get(key);
      if (continuation) {
        continuation[3]++;
        runs.set(key, continuation);
      } else {
        const start = [left, area.top + row, right - left, 1];
        water.push(start);
        runs.set(key, start);
      }
      left = right;
    }
    previous = runs;
  }
  area.water = water;
}

function lowerBridge(area, span = area.chapter.bridge) {
  if (!span) return;
  fillTerrain(area, span, '=');
  updateWater(area);
}

function setSluiceTerrain(area) {
  const {drain, span, low} = area.sluice;
  fillTerrain(area, drain, low ? ':' : '~');
  fillTerrain(area, span, low ? '~' : '=');
  updateWater(area);
}

function worldTile(world, x, y, solidProps = true, movingBlock = null) {
  const area = world.rows[y];
  if (area?.chapter.bridge && !area.cleared) {
    const [left, top, width, height] = area.chapter.bridge;
    if (y === area.top + top + height && x >= left && x < left + width) return '#';
  }
  if (area && y === area.barrierRow && !area.cleared && area.barrierTiles.includes(x)) return '#';
  if (area?.cell && !area.cellOpen && Math.abs(x - Math.floor(area.cell.x / tileSize)) <= 1 &&
    y === Math.floor(area.cell.y / tileSize)) return '#';
  const side = area?.sideOut;
  if (side && !sideExitOpen(area, world) && x === Math.floor(side.x / tileSize) &&
    Math.abs(y - Math.floor(side.y / tileSize)) <= 1) return '#';
  const secret = area?.secret;
  if (secret && !secret.open && x === Math.floor(secret.x / tileSize) && y === Math.floor(secret.y / tileSize)) return '#';
  if (area?.sideSecrets.some(({gate}) => !gate.open && x === Math.floor(gate.x / tileSize) && y === Math.floor(gate.y / tileSize))) return '#';
  if (area?.cabin) {
    const {footprint: [left, top, width, height], doorway: [doorX, doorY]} = area.chapter.cabin;
    const row = y - area.top;
    if (x >= left && x < left + width && row >= top && row < top + height && (x !== doorX || row !== doorY)) return '#';
  }
  if (area?.blocks.some(block => block !== movingBlock && Math.floor(block.x / tileSize) === x &&
    Math.floor(block.y / tileSize) === y)) return '#';
  if (solidProps && area?.solidProps.some(prop => !prop.broken && Math.floor(prop.x / tileSize) === x &&
    Math.floor(prop.y / tileSize) === y)) return '#';
  return world.tiles[y]?.[x];
}

function sideExitOpen(area, world) {
  return area.cleared && (!area.equipment || world.journal.bow);
}

function refreshRoutes(world) {
  world.graph = new Graph(Array.from({length: worldWidth}, (_, x) => world.tiles.map((_, y) => {
    const kind = worldTile(world, x, y);
    return Number(kind !== '#' && kind !== '~');
  })));
  for (const area of world.areas) for (const foe of area.foes) foe.refresh = 0;
}

function finishRegion(area = level) {
  if (area.cleared) return;
  area.cleared = true;
  if (area.chapter.bridge) {
    lowerBridge(area);
    engine.paintTerrain(area);
  }
  refreshRoutes(journey);
  dog.refresh = 0;
  sound.effect('key');
}
