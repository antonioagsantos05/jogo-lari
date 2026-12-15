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
      items: (chapter.items || []).map(([kind, x, y]) => ({...local([x, y]), kind, active: false})),
      foes: (chapter.foes || []).map(([kind, x, y]) => ({
        ...local([x, y]), home: local([x, y]), kind, hp: kind === 'guard' ? 3 : 2,
        shield: kind === 'guard', flash: 0, route: [], refresh: 0, attackTimer: 0
      })),
      signs: chapter.blocks ? [{...local(chapter.signs[0]), kind: 'sign'}] : [],
      lanterns: (chapter.lanterns || []).map(local),
      water: (chapter.water || []).map(([x, y, w, h]) => [x, y + top, w, h]),
      blocks: (chapter.blocks || []).map(coords => ({...local(coords), kind: 'block'})),
      plates: (chapter.plates || []).map(local),
      targets: (chapter.targets || []).map(coords => ({...local(coords), active: false})),
      traps: (chapter.traps || []).map((coords, index) => ({...local(coords), offset: index * .7})),
      digs: (chapter.digs || []).map(coords => ({...local(coords), kind: 'dig', active: false})),
      leaps: (chapter.leaps || []).flatMap(([entry, exit]) => [
        {...local(entry), kind: 'leap', outlet: local(exit)},
        {...local(exit), kind: 'leap', outlet: local(entry)}
      ]),
      cleared: false, count: 0, quiz: 0, dodgeQuestion: 0, quizReward: false,
      sparks: [], shots: [], arrows: [], cellOpen: freed, cellKey: freed, gateLift: Number(freed)
    };
    for (const kind of ['mage', 'boss', 'antonio', 'cell', 'vent', 'prisonKey']) {
      if (chapter[kind]) area[kind] = {...local(chapter[kind]), kind};
    }
    if (chapter.bonus) {
      const [id, x, y] = chapter.bonus;
      area.bonus = {...local([x, y]), kind: 'bonus', id};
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
    if (area.boss) Object.assign(area.boss, {hp: 8, maxHp: 8, phase: 'wait', timer: 0, flash: 0});
    if (index < checkpoint) {
      area.cleared = true;
      area.foes.forEach(foe => { foe.hp = 0; });
      area.items.forEach(item => { item.active = true; });
      for (const item of [...area.targets, ...area.digs]) item.active = true;
      area.count = area.items.length;
      if (area.blocks.length) area.blocks.forEach((block, i) => Object.assign(block, area.plates[i]));
      if (area.boss) area.boss.hp = 0;
      lowerBridge(area);
    }
    return area;
  });
  const tiles = areas.slice().reverse().flatMap(area => area.tiles);
  const world = {areas, tiles, height, checkpoint, journal, graph: null, rows: []};
  for (const area of areas) {
    for (let y = 0; y < area.chapter.height; y++) world.rows[area.top + y] = area;
  }
  refreshRoutes(world);
  return world;
}

function lowerBridge(area) {
  if (!area.chapter.bridge) return;
  const [left, top, width, height] = area.chapter.bridge;
  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) area.tiles[y][x] = '=';
  }
  area.water = area.water.flatMap(([x, y, w, h]) => {
    if (y !== area.top + top) return [[x, y, w, h]];
    return [[x, y, left - x, h], [left + width, y, x + w - left - width, h]];
  });
}

function worldTile(world, x, y) {
  const area = world.rows[y];
  if (area && y === area.barrierRow && !area.cleared && area.barrierTiles.includes(x)) return '#';
  if (area?.cell && !area.cellOpen && Math.abs(x - Math.floor(area.cell.x / tileSize)) <= 1 &&
    y === Math.floor(area.cell.y / tileSize)) return '#';
  if (area?.blocks.some(block => Math.floor(block.x / tileSize) === x &&
    Math.floor(block.y / tileSize) === y)) return '#';
  return world.tiles[y]?.[x];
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
