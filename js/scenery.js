const scenery = (() => {
  const terrain = new Image();
  const sprites = new Image();
  const shrub = new Image();
  const ruins = new Image();
  terrain.src = 'assets/scenery/terrain.webp';
  sprites.src = 'assets/scenery/props.webp';
  shrub.src = 'assets/scenery/arbusto.webp';
  ruins.src = 'assets/scenery/ruinas-musgo.webp';

  const textureNames = ['grass', 'earth', 'water', 'street', 'wood', 'slate'];
  const spriteNames = ['tree', 'shrub', 'rock', 'lamp', 'table', 'books', 'pillar', 'arch'];
  const styles = {
    forest: {floor: '#355840', texture: 'grass', path: '#c0955b', border: '#67513b', highlight: '#e0ae66', outer: '#19362e'},
    river: {floor: '#406659', texture: 'grass', path: '#a5936f', border: '#526252', highlight: '#d2bb83', outer: '#214840'},
    grove: {floor: '#4c6841', texture: 'grass', path: '#b09671', border: '#6c5f52', highlight: '#e1c898', outer: '#263a3b'},
    ruins: {floor: '#605b55', texture: 'slate', path: '#817463', border: '#503f50', highlight: '#c0a584', outer: '#352e3a'},
    castle: {floor: '#344c58', texture: 'slate', path: '#415e69', border: '#293b4a', highlight: '#87b7b3', outer: '#192a35'},
    terrace: {floor: '#62744b', texture: 'grass', path: '#897b62', border: '#554947', highlight: '#c9b48a', outer: '#343b35', foliage: .72, stone: 0},
    foothills: {floor: '#535e58', texture: 'slate', path: '#8b826e', border: '#3b4541', highlight: '#b4bb9b', outer: '#303b37', foliage: .28, stone: 0},
    grotto: {floor: '#343950', texture: 'slate', path: '#625575', border: '#363047', highlight: '#a28aab', outer: '#262439', stone: 2},
    cistern: {floor: '#29544f', texture: 'slate', path: '#52736b', border: '#30494b', highlight: '#87b8a3', outer: '#203739', stone: 1},
    aqueduct: {floor: '#393d50', texture: 'slate', path: '#576677', border: '#38364b', highlight: '#94a7ae', outer: '#27242f'},
    cloister: {floor: '#4b4d52', texture: 'slate', path: '#776a62', border: '#45433f', highlight: '#ab9e7c', outer: '#30302f', stone: 1},
    arena: {floor: '#49384d', texture: 'slate', path: '#543c56', border: '#352a44', highlight: '#b6767a', outer: '#2f253c'},
    prison: {floor: '#394354', texture: 'slate', path: '#4b5665', border: '#2b303f', highlight: '#9b98a6', outer: '#242833'}
  };
  const outdoors = new Set(['forest', 'river', 'grove', 'terrace', 'foothills']);

  const textureTiles = {};

  function listen(redraw) {
    for (const image of [terrain, sprites, shrub, ruins]) {
      if (!image.complete) image.addEventListener('load', redraw, {once: true});
    }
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

  function runnerDetail(ctx, tiles, style) {
    for (const [row, line] of tiles.entries()) {
      for (const [col, tile] of line.entries()) {
        if (tile !== ':') continue;
        const x = col * 16;
        const y = row * 16;
        if (style === 'forest') {
          if ((row * 3 + col * 5) % 7 === 0) {
            fill(ctx, x + 5, y + 8, 5, 1, '#a171494d');
            fill(ctx, x + 6, y + 7, 3, 1, '#fbd181');
          }
        } else if (style === 'ruins') {
          fill(ctx, x + 7, y + 6, 2, 4, '#eed2ac64');
          fill(ctx, x + 6, y + 7, 4, 2, '#eed2ac64');
        }
      }
    }
  }

  function paintBridge(ctx, tiles) {
    material(ctx, mask(tiles, '='), '#a2714d', 'wood', .75);
    drawEdges(ctx, tiles, '=', '#5f4137', '#eaab6c');
    for (const [row, line] of tiles.entries()) {
      for (const [col, tile] of line.entries()) {
        if (tile !== '=') continue;
        if (line[col - 1] !== '=') fill(ctx, col * 16 + 2, row * 16, 2, 16, '#513733');
        if (line[col + 1] !== '=') fill(ctx, col * 16 + 12, row * 16, 2, 16, '#dbac71');
      }
    }
  }

  function paintWater(ctx, tiles, chapter) {
    const current = Boolean(chapter.leaps);
    const masonry = chapter.style === 'cistern' || chapter.style === 'aqueduct';
    const deep = current ? '#133e56' : masonry ? '#234950' : '#1f5e66';
    const shallow = current ? '#379c9b' : masonry ? '#4b8684' : '#53968a';
    const foam = current ? '#afe8db' : masonry ? '#91c6b8' : '#b5d3a1';
    material(ctx, mask(tiles, '~', true), deep, 'water', .58);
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
        if (chapter.style === 'grotto') caveStone(ctx, x, y, theme, south);
        else stone(ctx, x, y, theme, outside, south);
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
    const textureAmount = outdoors.has(chapter.style) ? .74 : chapter.style === 'cistern' ? .34 : .52;
    material(ctx, floor, theme.floor, theme.texture, textureAmount);
    const curved = outdoors.has(chapter.style);
    const paved = theme.stone !== undefined || chapter.boss || chapter.style === 'castle' || chapter.style === 'aqueduct';
    const pathTexture = paved ? 'slate' : curved ? 'earth' : null;
    material(ctx, mask(tiles, ':', curved), theme.path, pathTexture, curved ? .88 : .28);
    drawEdges(ctx, tiles, ':', theme.border, theme.highlight);
    runnerDetail(ctx, tiles, chapter.style);

    if (chapter.style === 'cloister') {
      const grass = new Path2D();
      for (const [row, line] of tiles.entries()) {
        for (const [col, tile] of line.entries()) {
          if (tile === '.' && (row * 7 + col * 11) % 17 < 4) {
            grass.ellipse(col * 16 + 8, row * 16 + 9, 7, 4, 0, 0, Math.PI * 2);
          }
        }
      }
      material(ctx, grass, '#4d5744', 'grass', .28);
    }

    if (chapter.water) paintWater(ctx, tiles, chapter);
    if (chapter.bridge || chapter.bowBridge || chapter.sluice) paintBridge(ctx, tiles);
    if (chapter.mage) seal(ctx, chapter.mage[0] * 16 + 8, chapter.mage[1] * 16 + 8, 27, '#dfbe875f');
    if (chapter.boss) seal(ctx, chapter.boss[0] * 16 + 8, chapter.boss[1] * 16 + 8, 52, '#ebac9980');
    if (chapter.antonio) seal(ctx, chapter.antonio[0] * 16 + 8, chapter.antonio[1] * 16 + 8, 25, '#f7cb9a80');

    paintWalls(ctx, tiles, chapter, theme);
    if (chapter.style === 'grotto') {
      light(ctx, 110, 125, 88, '#a779dc31');
      light(ctx, 305, 205, 74, '#a779dc27');
    }
    if (curved) {
      for (const [x, y, size] of [[108, 88, 73], [309, 121, 74], [210, 254, 94], [356, 302, 62]]) {
        light(ctx, x, y, size, '#ffd78d37');
      }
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

  return {listen, paint, hasProps, prop, ripples};
})();
