const scenery = (() => {
  const terrain = new Image();
  const sprites = new Image();
  terrain.src = 'assets/scenery/terrain.webp';
  sprites.src = 'assets/scenery/props.webp';

  const textureNames = ['grass', 'earth', 'water', 'street', 'wood', 'slate'];
  const spriteNames = ['tree', 'shrub', 'rock', 'lamp', 'table', 'books', 'pillar', 'arch'];
  const styles = {
    forest: {floor: '#355840', texture: 'grass', path: '#c0955b', border: '#67513b', highlight: '#e0ae66', outer: '#19362e'},
    river: {floor: '#406659', texture: 'grass', path: '#a5936f', border: '#526252', highlight: '#d2bb83', outer: '#214840'},
    grove: {floor: '#4c6841', texture: 'grass', path: '#b09671', border: '#6c5f52', highlight: '#e1c898', outer: '#263a3b'},
    ruins: {floor: '#605b55', texture: 'slate', path: '#817463', border: '#503f50', highlight: '#c0a584', outer: '#352e3a'},
    castle: {floor: '#344c58', texture: 'slate', path: '#415e69', border: '#293b4a', highlight: '#87b7b3', outer: '#192a35'},
    marsh: {floor: '#234c47', texture: 'grass', path: '#7f775c', border: '#394b50', highlight: '#afaa76', outer: '#163943'},
    aqueduct: {floor: '#393d50', texture: 'slate', path: '#576677', border: '#38364b', highlight: '#94a7ae', outer: '#27242f'},
    orchard: {floor: '#777d42', texture: 'grass', path: '#b99167', border: '#6c5e43', highlight: '#e9c580', outer: '#35463b'},
    arena: {floor: '#49384d', texture: 'slate', path: '#543c56', border: '#352a44', highlight: '#b6767a', outer: '#2f253c'},
    prison: {floor: '#394354', texture: 'slate', path: '#4b5665', border: '#2b303f', highlight: '#9b98a6', outer: '#242833'}
  };
  const outdoors = new Set(['forest', 'river', 'grove', 'marsh', 'orchard']);

  const textureTiles = {};

  function listen(redraw) {
    for (const image of [terrain, sprites]) {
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

  function paintWater(ctx, tiles) {
    material(ctx, mask(tiles, '~', true), '#22646c', 'water', .80);
    drawEdges(ctx, tiles, '~', '#4b5847', '#8eb8a1');
    for (const [row, line] of tiles.entries()) {
      for (const [col, tile] of line.entries()) {
        if (tile !== '~' || (row + col * 3) % 7 !== 0) continue;
        const x = col * 16 + 8;
        const y = row * 16 + 7;
        oval(ctx, x, y, 5, 2, '#75ac65');
        fill(ctx, x - 1, y - 2, 2, 2, '#b8d77d');
        if (col % 2 === 0) fill(ctx, x - 1, y - 3, 2, 2, '#f3db99');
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

  function paintWalls(ctx, tiles, chapter, theme) {
    for (const [row, line] of tiles.entries()) {
      for (const [col, tile] of line.entries()) {
        if (tile !== '#') continue;
        const x = col * 16;
        const y = row * 16;
        const outside = row === 0 || col === 0 || row === tiles.length - 1 || col === line.length - 1;
        const south = tiles[row + 1]?.[col] !== '#';
        if (outdoors.has(chapter.style)) {
          oval(ctx, x + 8, y + 13, 10, 6, '#102c27b8');
          const kind = (row * 3 + col * 5) % 7 === 0 ? 'rock' : (row + col) % 3 === 0 ? 'shrub' : 'tree';
          if (!prop(ctx, kind, x + 8, y + 16, kind === 'tree' ? 28 : 19, kind === 'tree' ? 31 : 17)) {
            oval(ctx, x + 8, y + 7, 9, 8, '#285337');
            oval(ctx, x + 7, y + 3, 7, 5, '#618b47');
          }
          continue;
        }
        stone(ctx, x, y, theme, outside, south);
        if (south && (row * 3 + col * 5) % 6 === 1) {
          prop(ctx, outside ? 'rock' : 'pillar', x + 8, y + 16, 16, 23);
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
    const textureAmount = outdoors.has(chapter.style) ? .74 : .52;
    material(ctx, floor, theme.floor, theme.texture, textureAmount);
    const curved = outdoors.has(chapter.style);
    const pathTexture = curved ? 'earth' :
      chapter.boss || chapter.style === 'castle' || chapter.style === 'aqueduct' ? 'slate' : null;
    material(ctx, mask(tiles, ':', curved), theme.path, pathTexture, curved ? .88 : .28);
    drawEdges(ctx, tiles, ':', theme.border, theme.highlight);
    runnerDetail(ctx, tiles, chapter.style);


    if (chapter.water) paintWater(ctx, tiles);
    if (chapter.bridge || chapter.bowBridge || chapter.sluice) paintBridge(ctx, tiles);
    if (chapter.mage) seal(ctx, chapter.mage[0] * 16 + 8, chapter.mage[1] * 16 + 8, 27, '#dfbe875f');
    if (chapter.boss) seal(ctx, chapter.boss[0] * 16 + 8, chapter.boss[1] * 16 + 8, 52, '#ebac9980');
    if (chapter.antonio) seal(ctx, chapter.antonio[0] * 16 + 8, chapter.antonio[1] * 16 + 8, 25, '#f7cb9a80');

    paintWalls(ctx, tiles, chapter, theme);
    if (curved) {
      for (const [x, y, size] of [[108, 88, 73], [309, 121, 74], [210, 254, 94], [356, 302, 62]]) {
        light(ctx, x, y, size, chapter.style === 'marsh' ? '#98d4c731' : '#ffd78d37');
      }
    }
  }

  function ripples(ctx, water, time) {
    for (const [x, y, w, h] of water || []) {
      for (let index = 0; index < w * h / 3; index++) {
        const phase = time * 1.5 + index * 1.77;
        const strength = Math.sin(phase);
        if (strength < .2) continue;
        const px = x * 16 + 5 + (index * 29 + Math.floor(time * 5)) % (w * 16 - 12);
        const py = y * 16 + 5 + index * 13 % (h * 16 - 10);
        fill(ctx, px, py, 5, 1, 'rgba(169, 224, 208, ' + (strength * .43) + ')');
      }
    }
  }

  return {listen, paint, hasProps, prop, ripples};
})();
