const scenery = (() => {
  const terrain = new Image();
  const sprites = new Image();
  const shrub = new Image();
  const ruins = new Image();
  const masonry = new Image();
  const landmarks = new Image();
  const crossings = new Image();
  terrain.src = 'assets/scenery/terrain.webp';
  sprites.src = 'assets/scenery/props.webp';
  shrub.src = 'assets/scenery/arbusto.webp';
  ruins.src = 'assets/scenery/ruinas-musgo.webp';
  masonry.src = 'assets/scenery/pedraria-e-flecha.webp';
  landmarks.src = 'assets/scenery/marcos-das-regioes.webp';
  crossings.src = 'assets/scenery/pontes-e-portoes.webp';

  const textureNames = ['grass', 'earth', 'water', 'street', 'wood', 'slate'];
  const spriteNames = ['tree', 'shrub', 'rock', 'lamp', 'table', 'books', 'pillar', 'arch'];
  const styles = {
    forest: {floor: '#3c673e', texture: 'grass', path: '#bb8453', border: '#79563c', highlight: '#ecb873', outer: '#19362e',
      trim: '#f5ae8177', glow: '#ffc2724a', effect: 'pollen'},
    river: {floor: '#466c65', texture: 'grass', path: '#9e9579', border: '#596960', highlight: '#c8c8a4', outer: '#214840',
      trim: '#b6d7bb88', glow: '#a5d8ce32', effect: 'mist', water: ['#285661', '#659e97', '#c3e3ca']},
    current: {floor: '#386960', texture: 'grass', path: '#ac956b', border: '#558279', highlight: '#d6d3a4', outer: '#1b4549',
      trim: '#9fdde2a4', glow: '#68d7ee42', effect: 'spray', water: ['#12466a', '#297f9f', '#c2f4ec']},
    grove: {floor: '#53664c', texture: 'grass', path: '#927878', border: '#5c576c', highlight: '#e9c5aa', outer: '#263a3b',
      trim: '#e9c2e59d', glow: '#b39cee44', effect: 'pollen', water: ['#345b5d', '#6aa39a', '#c5c5b1']},
    terrace: {floor: '#54744c', texture: 'grass', path: '#bd9a8e', border: '#79615f', highlight: '#e9cfac', outer: '#343b35',
      trim: '#ffd1ccaf', glow: '#ffc0ae3c', effect: 'petals', foliage: .51, stone: 0, wallWash: '#dea7a23e'},
    ruins: {floor: '#80654f', texture: 'earth', path: '#a8835f', border: '#5d4b48', highlight: '#d8b381', outer: '#4f3a37',
      trim: '#eac99599', glow: '#f2bb7c4a', effect: 'wind', stone: 0, wallWash: '#af754544'},
    foothills: {floor: '#72594b', texture: 'earth', path: '#ad8270', border: '#684c52', highlight: '#e1b89b', outer: '#4a3c42',
      trim: '#b2eff0b0', glow: '#80dced40', effect: 'spark', foliage: .17, stone: 0, wallWash: '#b0797152', water: ['#315569', '#75a9ad', '#c2e9da']},
    grotto: {floor: '#343450', texture: 'slate', path: '#5f5079', border: '#403454', highlight: '#a58dc6', outer: '#242039',
      trim: '#b4a3efa0', glow: '#a874ee49', effect: 'spark', stone: 2, water: ['#272c61', '#6552a2', '#a89fec']},
    cistern: {floor: '#305c55', texture: 'slate', path: '#628b74', border: '#34574f', highlight: '#9ccd9d', outer: '#203739',
      trim: '#efdc9199', glow: '#e8c76c4d', effect: 'pollen', stone: 1, wallWash: '#32736756', water: ['#155257', '#3e938d', '#a4dbc5']},
    aqueduct: {floor: '#3d4c56', texture: 'slate', path: '#60777c', border: '#33505d', highlight: '#d2b389', outer: '#272f3a',
      trim: '#dfae7ba8', glow: '#9bc0cf34', effect: 'spray', wallWash: '#2f56664f', water: ['#203b53', '#4a7792', '#aad0d9']},
    cloister: {floor: '#4d6438', texture: 'grass', path: '#93805e', border: '#625540', highlight: '#cab38a', outer: '#34392e',
      trim: '#df9f729f', glow: '#ffb86c48', effect: 'petals', stone: 1, wallWash: '#6f80543d', water: ['#445957', '#789a82', '#c5c798']},
    arena: {floor: '#50364b', texture: 'slate', path: '#615065', border: '#3d2b46', highlight: '#b489a3', outer: '#322333',
      trim: '#b588a77b', glow: '#c17a9d48', effect: 'ash', wallWash: '#61345548'},
    prison: {floor: '#374756', texture: 'slate', path: '#4b6070', border: '#293844', highlight: '#8da6ac', outer: '#242833',
      trim: '#abb3b580', glow: '#ddbd7a51', effect: 'shaft', wallWash: '#26334978'}
  };
  const outdoors = new Set(['forest', 'river', 'current', 'grove', 'terrace', 'foothills']);
  const landmarkNames = ['blossom', 'moor', 'ramp', 'study', 'statue', 'vane', 'crystal', 'cave',
    'basin', 'pipe', 'apple', 'obelisk', 'chain', 'reeds'];
  const landmarkSizes = [53, 35, 25, 53, 46, 37, 41, 37, 39, 42, 53, 40, 47, 31];

  const textureTiles = {};

  function listen(redraw) {
    for (const image of [terrain, sprites, shrub, ruins, masonry, landmarks, crossings]) {
      if (!image.complete) image.addEventListener('load', redraw, {once: true});
    }
  }

  function crossingSprite(ctx, index, x, y, width, height) {
    if (!crossings.naturalWidth) return false;
    ctx.drawImage(crossings, index % 3 * 80, Math.floor(index / 3) * 80, 80, 80,
      Math.round(x), Math.round(y), width, height);
    return true;
  }

  function environmentSprite(ctx, index, x, y, size, sample = 48) {
    if (!masonry.naturalWidth) return false;
    const inset = (48 - sample) / 2;
    const left = index % 3 * 48 + inset;
    const top = Math.floor(index / 3) * 48 + inset;
    ctx.drawImage(masonry, left, top, sample, sample, Math.round(x), Math.round(y), size, size);
    return true;
  }

  function fill(ctx, x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), width, height);
  }

  function pattern(ctx, name) {
    if (!terrain.complete || !terrain.naturalWidth) return null;
    if (!textureTiles[name]) {
      const index = textureNames.indexOf(name);
      const tile = document.createElement('canvas');
      tile.width = tile.height = 192;
      const tileContext = tile.getContext('2d');
      tileContext.imageSmoothingEnabled = false;
      for (const flipX of [false, true]) {
        for (const flipY of [false, true]) {
          tileContext.setTransform(flipX ? -1 : 1, 0, 0, flipY ? -1 : 1, flipX ? 192 : 0, flipY ? 192 : 0);
          tileContext.drawImage(terrain, index % 3 * 96, Math.floor(index / 3) * 96, 96, 96, 0, 0, 96, 96);
        }
      }
      textureTiles[name] = tile;
    }
    return ctx.createPattern(textureTiles[name], 'repeat');
  }

  function material(ctx, area, color, texture, opacity) {
    ctx.fillStyle = color;
    ctx.fill(area);
    if (!texture) return;
    const repeat = pattern(ctx, texture);
    if (!repeat) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = repeat;
    ctx.fill(area);
    ctx.restore();
  }

  function hasProps() {
    return sprites.complete && sprites.naturalWidth > 0;
  }

  function prop(ctx, name, x, y, width, height) {
    if (name === 'shrub' && shrub.complete && shrub.naturalWidth) {
      const drawHeight = Math.round(width * shrub.naturalHeight / shrub.naturalWidth);
      ctx.drawImage(shrub, Math.round(x - width / 2), Math.round(y - drawHeight), width, drawHeight);
      return true;
    }
    if (!hasProps()) return false;
    const cell = sprites.naturalWidth / 4;
    const index = spriteNames.indexOf(name);
    ctx.drawImage(sprites, index % 4 * cell, Math.floor(index / 4) * cell, cell, cell,
      Math.round(x - width / 2), Math.round(y - height), width, height);
    return true;
  }

  function oval(ctx, x, y, width, height, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function light(ctx, x, y, radius, color) {
    const gradient = ctx.createRadialGradient(x, y, 2, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'transparent');
    fill(ctx, x - radius, y - radius, radius * 2, radius * 2, gradient);
  }

  function mask(tiles, kind, rounded = false) {
    const area = new Path2D();
    for (const [row, line] of tiles.entries()) {
      for (const [col, tile] of line.entries()) {
        if (tile !== kind) continue;
        const x = col * 16;
        const y = row * 16;
        if (!rounded) {
          area.rect(x, y, 16, 16);
          continue;
        }
        const north = tiles[row - 1]?.[col] === kind;
        const south = tiles[row + 1]?.[col] === kind;
        const west = line[col - 1] === kind;
        const east = line[col + 1] === kind;
        const nw = north || west ? 0 : 5;
        const ne = north || east ? 0 : 5;
        const se = south || east ? 0 : 5;
        const sw = south || west ? 0 : 5;
        area.moveTo(x + nw, y);
        area.lineTo(x + 16 - ne, y);
        area.lineTo(x + 16, y + ne);
        area.lineTo(x + 16, y + 16 - se);
        area.lineTo(x + 16 - se, y + 16);
        area.lineTo(x + sw, y + 16);
        area.lineTo(x, y + 16 - sw);
        area.lineTo(x, y + nw);
        area.closePath();
      }
    }
    return area;
  }

  function drawEdges(ctx, tiles, kind, dark, bright) {
    for (const [row, line] of tiles.entries()) {
      for (const [col, tile] of line.entries()) {
        if (tile !== kind) continue;
        const x = col * 16;
        const y = row * 16;
        if (tiles[row - 1]?.[col] !== kind) fill(ctx, x + 3, y + 1, 10, 1, dark);
        if (tiles[row + 1]?.[col] !== kind) fill(ctx, x + 3, y + 14, 10, 1, bright);
        if (line[col - 1] !== kind) fill(ctx, x + 1, y + 3, 1, 10, dark);
        if (line[col + 1] !== kind) fill(ctx, x + 14, y + 3, 1, 10, bright);
      }
    }
  }

  function runnerDetail(ctx, tiles, chapter, theme) {
    for (const [row, line] of tiles.entries()) {
      for (const [col, tile] of line.entries()) {
        const seed = row * 13 + col * 7;
        const x = col * 16;
        const y = row * 16;
        if (tile === '.' && seed % 9 === 0) {
          const offset = row % 5;
          fill(ctx, x + 4 + offset, y + 9, 2, 1, theme.trim);
          fill(ctx, x + 7 + offset, y + 6, 2, 2, theme.trim);
          if (theme.texture === 'grass') fill(ctx, x + 8 + offset, y + 8, 1, 3, theme.border);
        }
        if (tile !== ':' || seed % 5 !== 0) continue;
        if (theme.stone !== undefined || ['arena', 'aqueduct', 'prison'].includes(chapter.style)) {
          fill(ctx, x + 2, y + 7, 12, 1, theme.border);
          fill(ctx, x + 5, y + 8, 6, 1, theme.trim);
          fill(ctx, x + 7, y + 5, 2, 5, theme.trim);
        } else {
          fill(ctx, x + 4, y + 9, 5, 1, theme.border);
          fill(ctx, x + 5, y + 8, 3, 1, theme.trim);
        }
      }
    }
  }

  function orchardGround(ctx, tiles, theme) {
    for (const [row, line] of tiles.entries()) {
      for (const [col, tile] of line.entries()) {
        const x = col * 16;
        const y = row * 16;
        const seed = row * 19 + col * 13;
        if (tile === ':') {
          fill(ctx, x, y, 16, 16, theme.path);
          const joint = 4 + seed % 7;
          fill(ctx, x + 2, y + 14, 13, 1, '#70624c87');
          fill(ctx, x + joint, y + 7, 1, 7, '#70624c87');
          fill(ctx, x + 2, y + 7, 12, 1, '#b8a581a2');
          if (seed % 4 === 0) fill(ctx, x + 4, y + 2, 3, 1, '#ccba92a5');
        } else if (tile === '.' && seed % 4 !== 0) {
          const offset = seed % 6;
          fill(ctx, x + 3 + offset, y + 10, 5, 1, '#344e33b0');
          fill(ctx, x + 5 + offset, y + 7, 1, 3, '#8da156');
          fill(ctx, x + 7 + offset, y + 8, 1, 2, '#799650');
          if (seed % 5 < 2) fill(ctx, x + 2 + offset, y + 6, 2, 2, seed % 2 ? '#d69964' : '#b7bb76');
        }
      }
    }
  }

  function drawLandmarks(ctx, tiles, chapter, theme) {
    if (!landmarks.naturalWidth) return;
    for (const [name, col, row] of chapter.scenery) {
      if (tiles[row]?.[col] !== '#' && tiles[row]?.[col] !== '~') continue;
      const index = landmarkNames.indexOf(name);
      const size = landmarkSizes[index];
      const x = col * 16 + 8;
      const y = row * 16 + 15;
      light(ctx, x, y - 6, size + 9, theme.glow);
      oval(ctx, x, y - 2, size * .28, 4, '#17242565');
      ctx.drawImage(landmarks, index % 7 * 64, Math.floor(index / 7) * 64, 64, 64,
        Math.round(x - size / 2), Math.round(y - size), size, size);
    }
  }

  function paintBridge(ctx, tiles) {
    material(ctx, mask(tiles, '='), '#a2714d', 'wood', .75);
    drawEdges(ctx, tiles, '=', '#5f4137', '#eaab6c');
    for (const [row, line] of tiles.entries()) {
      for (const [col, tile] of line.entries()) {
        if (tile !== '=') continue;
        const x = col * 16;
        const y = row * 16;
        for (const joint of [4, 10]) {
          fill(ctx, x, y + joint, 16, 1, '#503533c9');
          fill(ctx, x, y + joint + 1, 15, 1, '#efbc8463');
          fill(ctx, x + (joint === 4 ? 4 : 11), y + joint - 1, 2, 1, '#344148');
        }
        for (const [neighbor, offset] of [[col - 1, 0], [col + 1, 13]]) {
          if (line[neighbor] === '=') continue;
          fill(ctx, x + offset, y, 3, 16, '#5a3f35');
          fill(ctx, x + offset + 1, y, 1, 16, '#bb916a');
          fill(ctx, x + offset, y + 7, 4, 2, '#67767d');
        }
      }
    }
  }

  function paintWater(ctx, tiles, chapter, theme) {
    const current = Boolean(chapter.leaps);
    const masonry = chapter.style === 'cistern' || chapter.style === 'aqueduct';
    const [deep, shallow, foam] = theme.water || ['#1f5e66', '#53968a', '#b5d3a1'];
    material(ctx, mask(tiles, '~', true), deep, 'water', current ? .48 : .42);
    for (const [row, line] of tiles.entries()) {
      for (const [col, tile] of line.entries()) {
        if (tile !== '~') continue;
        const x = col * 16;
        const y = row * 16;
        const offset = (col * 5 + row * 3) % 7;
        const north = tiles[row - 1]?.[col] !== '~';
        const south = tiles[row + 1]?.[col] !== '~';
        const west = line[col - 1] !== '~';
        const east = line[col + 1] !== '~';
        if (north || south) {
          for (const dy of [north ? 1 : null, south ? 12 : null]) {
            if (dy === null) continue;
            fill(ctx, x, y + dy, 16, 2, shallow);
            if ((row + col) % 3 !== 0) fill(ctx, x + 2 + offset, y + dy, masonry ? 7 : 3 + offset % 4, 1, foam);
          }
        }
        if (west || east) {
          for (const dx of [west ? 1 : null, east ? 12 : null]) {
            if (dx === null) continue;
            fill(ctx, x + dx, y, 2, 16, shallow);
            if ((row + col) % 3 !== 0) fill(ctx, x + dx, y + 3 + offset, 1, 3, foam);
          }
        }
        if (!current && !masonry && (north || south || west || east) && (row + col * 3) % 7 === 0) {
          oval(ctx, x + 8, y + 7, 4, 2, '#75ac65');
          fill(ctx, x + 8, y + 5, 2, 1, '#bfda82');
        }
      }
    }
  }

  function stone(ctx, x, y, theme, outside, south) {
    fill(ctx, x, y, 16, 16, theme.outer);
    fill(ctx, x + 1, y + 1, 14, 6, theme.floor);
    fill(ctx, x + 1, y + 1, 13, 1, theme.highlight);
    fill(ctx, x + 1, y + 8, 14, 5, theme.border);
    fill(ctx, x + ((x + y) % 32 ? 4 : 10), y + 2, 1, 4, theme.outer);
    if (outside && x % 64 === 0) fill(ctx, x + 5, y + 4, 6, 2, '#e6bd783c');
    if (south) fill(ctx, x, y + 15, 16, 2, '#1f233c9c');
  }

  function caveStone(ctx, x, y, theme, south) {
    fill(ctx, x, y, 16, 16, theme.outer);
    if (crossingSprite(ctx, 3, x - 1, y - 1, 18, 18)) {
      if (south) fill(ctx, x, y + 14, 16, 2, '#221d37a0');
      return;
    }
    const shift = Math.floor((x + y * 3) / 16) % 4;
    const edge = south ? 12 + shift : 16;
    fill(ctx, x, y, 16, 16, theme.outer);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 16, y);
    ctx.lineTo(x + 16, y + edge - 2);
    ctx.lineTo(x + 9, y + edge);
    ctx.lineTo(x + 4, y + edge - 3);
    ctx.lineTo(x, y + edge - 1);
    ctx.fillStyle = theme.floor;
    ctx.fill();
    fill(ctx, x + 2, y + shift + 2, 10 - shift, 1, '#786987');
    fill(ctx, x + 6, y + edge - 6, 8, 1, '#28243b');
  }

  function paintWalls(ctx, tiles, chapter, theme) {
    const weathered = ['terrace', 'ruins', 'foothills', 'cloister', 'grotto'].includes(chapter.style);
    for (const [row, line] of tiles.entries()) {
      for (const [col, tile] of line.entries()) {
        if (tile !== '#') continue;
        const x = col * 16;
        const y = row * 16;
        const outside = row === 0 || col === 0 || row === tiles.length - 1 || col === line.length - 1;
        const south = tiles[row + 1]?.[col] !== '#';
        const hash = row * 23 + col * 17;
        const woodland = outdoors.has(chapter.style) &&
          (theme.foliage === undefined || hash % 100 < theme.foliage * (55 + 45 * row / tiles.length));
        if (woodland) {
          oval(ctx, x + 8, y + 13, 10, 6, '#102c27b8');
          const kind = (row * 3 + col * 5) % 7 === 0 ? 'rock' : (row + col) % 3 === 0 ? 'shrub' : 'tree';
          if (!prop(ctx, kind, x + 8, y + 16, kind === 'tree' ? 28 : 19, kind === 'tree' ? 31 : 17)) {
            oval(ctx, x + 8, y + 7, 9, 8, '#285337');
            oval(ctx, x + 7, y + 3, 7, 5, '#618b47');
          }
          continue;
        }
        const north = tiles[row - 1]?.[col] !== '#';
        if (chapter.style === 'grotto' || !masonry.naturalWidth) {
          if (chapter.style === 'grotto') caveStone(ctx, x, y, theme, south);
          else stone(ctx, x, y, theme, outside, south);
        } else {
          environmentSprite(ctx, weathered ? 2 : 1, x, y, 16, 16);
          if (north && !weathered && chapter.style !== 'cistern') environmentSprite(ctx, 5, x, y, 16, 16);
          if (theme.wallWash) fill(ctx, x, y, 16, 16, theme.wallWash);
          if (south) fill(ctx, x, y + 14, 16, 2, '#25263daa');
          if (line[col - 1] !== '#') fill(ctx, x, y + 1, 1, 13, '#dfcbb050');
          if (line[col + 1] !== '#') fill(ctx, x + 15, y + 1, 1, 13, '#22232da0');
        }
        if (south && hash % 5 === 1) {
          if (theme.stone !== undefined && ruins.complete && ruins.naturalWidth) {
            const width = ruins.naturalWidth / 3;
            ctx.drawImage(ruins, theme.stone * width, 0, width, ruins.naturalHeight, x - 4, y - 7, 24, 24);
          } else {
            prop(ctx, outside ? 'rock' : 'pillar', x + 8, y + 16, 16, 23);
          }
        }
      }
    }
  }

  function seal(ctx, x, y, radius, color) {
    for (const scale of [1, .84]) {
      ctx.beginPath();
      ctx.ellipse(x, y, radius * scale, radius * .68 * scale, 0, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const angle = Math.PI * i / 4;
      fill(ctx, x + Math.cos(angle) * radius * .73 - 1, y + Math.sin(angle) * radius * .52 - 1, 3, 3, color);
    }
  }

  function paint(ctx, tiles, chapter) {
    const theme = styles[chapter.style];
    const cols = tiles[0].length;
    const rows = tiles.length;
    const floor = new Path2D();
    floor.rect(0, 0, cols * 16, rows * 16);
    const orchard = chapter.style === 'cloister';
    const textureAmount = orchard ? .29 : theme.texture === 'grass' ? .62 : .39;
    material(ctx, floor, theme.floor, theme.texture, textureAmount);
    const curved = outdoors.has(chapter.style);
    const paved = theme.stone !== undefined || chapter.boss || chapter.antonio || chapter.style === 'aqueduct';
    const pathTexture = paved ? 'slate' : curved ? 'earth' : null;
    if (orchard) orchardGround(ctx, tiles, theme);
    else material(ctx, mask(tiles, ':', curved), theme.path, pathTexture, paved ? .22 : .55);
    drawEdges(ctx, tiles, ':', theme.border, theme.highlight);
    runnerDetail(ctx, tiles, chapter, theme);

    if (chapter.water) paintWater(ctx, tiles, chapter, theme);
    if (chapter.bridge || chapter.bowBridge || chapter.sluice) paintBridge(ctx, tiles);
    if (chapter.mage) seal(ctx, chapter.mage[0] * 16 + 8, chapter.mage[1] * 16 + 8, 27, '#dfbe875f');
    if (chapter.boss) seal(ctx, chapter.boss[0] * 16 + 8, chapter.boss[1] * 16 + 8, 52, '#ebac9980');
    if (chapter.antonio) seal(ctx, chapter.antonio[0] * 16 + 8, chapter.antonio[1] * 16 + 8, 25, '#f7cb9a80');

    paintWalls(ctx, tiles, chapter, theme);
    drawLandmarks(ctx, tiles, chapter, theme);
    for (const [x, y] of [chapter.start, ...(chapter.lanterns || []), ...[chapter.mage, chapter.antonio].filter(Boolean)]) {
      light(ctx, x * 16 + 8, y * 16 + 6, curved ? 47 : 34, theme.glow);
    }
  }

  function atmosphere(ctx, area, time) {
    const {effect, trim} = styles[area.chapter.style];
    if (effect === 'mist') {
      for (const [x, y, w, h] of area.water) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x * 16, y * 16, w * 16, h * 16);
        ctx.clip();
        ctx.translate(x * 16, y * 16);
        ctx.scale(2.9, .47);
        for (let i = 0; i < 4; i++) {
          const phase = (time * 5 + i * 53) % (w * 16 / 2.9 + 58) - 30;
          light(ctx, phase, h * 16 * (.45 + i % 3 * .43), 30, '#c9e9e337');
        }
        ctx.restore();
      }
      return;
    }
    const swift = effect === 'wind' || effect === 'spray';
    const height = area.chapter.height * 16;
    for (let i = 0; i < 18; i++) {
      const phase = time * (swift ? 28 : 8) + i * 59;
      const x = 16 + (phase + Math.sin(i + time) * 5) % 448;
      const y = 26 + ((i * 81 + time * (swift ? 3 : 12)) % (height - 49));
      const tile = area.tiles[Math.floor(y / 16)]?.[Math.floor(x / 16)];
      if (tile === '#' || (effect === 'spray' && tile !== '~') || (effect !== 'spray' && tile === '~')) continue;
      const shimmer = Math.sin(i + time * 2);
      if (shimmer < -.14) continue;
      const worldY = y + area.top * 16;
      fill(ctx, x, worldY, swift ? 5 : 2, 1, trim);
      if (effect === 'spark' && shimmer > .56) fill(ctx, x + 1, worldY - 1, 1, 3, trim);
      if (effect === 'petals') fill(ctx, x + 2, worldY - 1, 1, 2, trim);
    }
  }

  function ripples(ctx, water, time, current = false) {
    for (const [x, y, w, h] of water || []) {
      for (let index = 0; index < w * h / 3; index++) {
        const phase = time * (current ? 2.5 : 1.5) + index * 1.77;
        const strength = Math.sin(phase);
        if (strength < .12) continue;
        const length = current && w > 1 ? 10 : 5;
        const px = x * 16 + 3 + (index * 29 + Math.floor(time * (current ? 24 : 6))) % (w * 16 - length - 6);
        const py = y * 16 + 4 + index * 13 % (h * 16 - 9);
        fill(ctx, px, py, length, 1, 'rgba(169, 236, 219, ' + (strength * (current ? .69 : .42)) + ')');
        if (current) fill(ctx, px + 1, py + 2, 4, 1, 'rgba(108, 207, 195, ' + (strength * .5) + ')');
      }
    }
  }

  return {listen, paint, hasProps, prop, ripples, environmentSprite, atmosphere, crossingSprite};
})();
