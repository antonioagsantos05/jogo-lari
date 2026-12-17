const art = (() => {
  let ctx;
  const sprites = {};
  const heroSheet = new Image();
  heroSheet.src = 'assets/scenery/lari-sprites.webp';
  const swordSheet = new Image();
  swordSheet.src = 'assets/scenery/lari-espada-sprites.webp';
  const rollSheet = new Image();
  rollSheet.src = 'assets/scenery/lari-esquiva-arco.webp';
  const bowSheet = new Image();
  bowSheet.src = 'assets/scenery/lari-arco-calibrado.webp';
  const floorDetails = new Image();
  floorDetails.src = 'assets/scenery/placas-ralos-e-portais.webp';
  const forestFoes = new Image();
  forestFoes.src = 'assets/scenery/arqueiro-morcego.webp';
  const chestSheet = new Image();
  chestSheet.src = 'assets/scenery/baus.webp';
  const torchSheet = new Image();
  torchSheet.src = 'assets/scenery/tochas.webp';
  const crystalSheet = new Image();
  crystalSheet.src = 'assets/scenery/cristais.webp';
  const heartSheet = new Image();
  heartSheet.src = 'assets/scenery/coracao-coletavel.webp';
  const props = {};
  for (const name of ['placas-jogo', 'bloco-pedra', 'alvos-arco', 'chave-cela', 'bau-arco', 'potes-arena', 'chamas-sombra', 'disco-vento', 'coracao-sombra', 'cabana']) {
    const sheet = new Image();
    sheet.src = 'assets/scenery/' + name + '.webp';
    props[name] = sheet;
  }
  const companionsSheet = new Image();
  companionsSheet.src = 'assets/scenery/companheiros-sprites.webp';
  const monstersSheet = new Image();
  monstersSheet.src = 'assets/scenery/monstros-sprites.webp';
  const mageSheet = new Image();
  mageSheet.src = 'assets/scenery/albus-sprites.webp';
  const rabbitSheet = new Image();
  rabbitSheet.src = 'assets/scenery/coelhinho.webp';
  const sluiceSheet = new Image();
  sluiceSheet.src = 'assets/scenery/comporta.webp';
  const brazierSheet = new Image();
  brazierSheet.src = 'assets/scenery/braseiros.webp';
  const monsterColumns = {shade: 0, rat: 1, guard: 2, boss: 3};
  for (const name of ['antonio', 'lari']) {
    const image = new Image();
    image.src = 'assets/sprites/' + name + '.png';
    sprites[name] = image;
  }

  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function oval(x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function silhouette(x, y, points, color) {
    const [first, ...edges] = points;
    ctx.beginPath();
    ctx.moveTo(Math.round(x + first[0]), Math.round(y + first[1]));
    for (const [px, py] of edges) ctx.lineTo(Math.round(x + px), Math.round(y + py));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function sprite(name, x, y, w, h, flip = false) {
    const im = sprites[name];
    if (!im?.complete || !im.naturalWidth) return;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(im, -Math.floor(w / 2), -h, w, h);
    ctx.restore();
  }

  function frame(sheet, size, col, row, x, y, flip = false) {
    if (!sheet.complete || !sheet.naturalWidth) return false;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(sheet, col * size, row * size, size, size, -size / 2, -size + 2, size, size);
    ctx.restore();
    return true;
  }

  function floorSprite(index, x, y, width, height = width, cropWidth = 48, cropHeight = 48) {
    if (!floorDetails.naturalWidth) return false;
    const sx = index % 3 * 48 + (48 - cropWidth) / 2;
    const sy = Math.floor(index / 3) * 48 + (48 - cropHeight) / 2;
    ctx.drawImage(floorDetails, sx, sy, cropWidth, cropHeight,
      Math.round(x - width / 2), Math.round(y - height / 2), width, height);
    return true;
  }

  function antonio(x, y, greeting) {
    oval(x, y, 8, 3, '#13241f66');
    if (!frame(companionsSheet, 32, 3, Number(greeting), x, y)) {
      sprite('antonio', x, y + 4, 21, 23);
    }
  }

  function hero(character, time, weapon) {
    const {swing, moving, push} = character;
    const drawingBow = weapon === 'bow' && character.shotCooldown > .2 && !character.air && !character.dodge && !push;
    const facing = drawingBow ? character.bowFacing : character.facing;
    const {x, y} = push ? pushPosition(push) : character;
    const side = Math.abs(facing.x) > .58;
    const flip = side && facing.x < 0;
    const col = side ? 1 : facing.y < 0 ? 2 : 0;
    const stepping = moving || character.dodge > 0;
    const quick = character.leap || character.dodge > 0 || character.runTime > .24;
    const pose = push ? Number(pushProgress(push) > .42) :
      Number(!swing && (character.air > 0 || (stepping && Math.floor(time * (quick ? 14 : 9)) % 2 === 1)));
    oval(x, y, 8, 3, '#13241f78');
    const renderY = y - (character.air || 0);
    if (character.dodge > 0) {
      oval(x - facing.x * 8, y - facing.y * 8, 7, 2, '#e5cf8d5e');
      if (rollSheet.naturalWidth) {
        const progress = 1 - character.dodge / dodgeDuration;
        const lift = motion.matches ? 0 : Math.round(Math.sin(progress * Math.PI) * 4);
        ctx.save();
        ctx.translate(Math.round(x), Math.round(renderY) - 7 - lift);
        if (flip) ctx.scale(-1, 1);
        if (!motion.matches && side) ctx.rotate(progress * Math.PI * 2);
        ctx.drawImage(rollSheet, col * 40, 0, 40, 40, -20, -30, 40, 40);
        ctx.restore();
        return;
      }
    }
    if (swing && swordSheet.naturalWidth) {
      const phase = Number(swing.time >= swing.windup);
      const scale = 29 / 31;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(renderY));
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(swordSheet, col * 40, phase * 40, 40, 40, -20 * scale, 1 - 39 * scale, 40 * scale, 40 * scale);
      ctx.restore();
    } else if (drawingBow && frame(bowSheet, 40, col, Number(!character.bowShot), x, renderY, flip)) {
      if (!motion.matches && character.shotCooldown > .27 && character.shotCooldown < .34) {
        const handX = x + facing.x * 12;
        const handY = renderY - 11 + facing.y * 11;
        box(handX - 2, handY, 5, 1, '#ffe5b4');
        box(handX, handY - 2, 1, 4, '#faf3cf');
      }
      return;
    } else if (!frame(heroSheet, 32, col, pose, x, renderY, flip)) {
      sprite('lari', x, renderY + 1, 21, 29, flip);
    }
    if (push && push.time >= .08) {
      if (side) {
        box(x + facing.x * 7 - 1, y - 13, 3, 3, '#a04f3d');
        box(x + facing.x * 9 - 1, y - 13, 2, 2, '#efb677');
      } else {
        for (const dx of [-6, 5]) box(x + dx, y - 14 + facing.y * 4, 2, 3, '#e6a76e');
      }
    }
    if (drawingBow) bow(character);
  }

  function cabin({x, y}, time) {
    oval(x, y - 5, 40, 13, '#211d2a67');
    const image = props.cabana;
    if (image.complete && image.naturalWidth) {
      ctx.drawImage(image, Math.round(x - image.width / 2), Math.round(y - image.height));
    } else {
      box(x - 29, y - 40, 58, 38, '#977c62');
      silhouette(x, y, [[-36,-41],[0,-68],[36,-41]], '#824638');
      box(x - 6, y - 19, 12, 19, '#512e21');
    }
    const halo = ctx.createRadialGradient(x, y - 11, 1, x, y - 11, 18);
    halo.addColorStop(0, Math.sin(time * 5) > 0 ? '#ffc67540' : '#ffc67532');
    halo.addColorStop(1, '#ffc67500');
    oval(x, y - 11, 18, 18, halo);
  }

  function loki(x, y, time, heading, moving) {
    const stride = moving ? Math.sign(Math.sin(time * 16)) : 0;
    const profile = Math.abs(heading.x) > .5;
    const back = !profile && heading.y < -.35;
    const pose = moving ? Math.floor(time * 12) % 2 : 0;
    oval(x, y, 8, 3, '#13241f66');
    if (frame(companionsSheet, 32, profile ? 1 : back ? 2 : 0, pose, x, y - pose, profile && heading.x < 0)) return;
    const fur = '#343039';
    const shadedFur = '#24212c';
    const highlights = '#605661';
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (profile && heading.x < 0) ctx.scale(-1, 1);
    box(-6, -8, 12, 8, fur);
    box(-4, -9, 8, 6, highlights);
    box(-6, -3 + stride, 3, 4, shadedFur);
    box(2, -3 - stride, 3, 4, shadedFur);
    box(-8, -7 + stride, 3, 3, highlights);
    if (profile) {
      box(0, -15, 8, 10, fur);
      box(3, -16, 3, 3, highlights);
      box(0, -13, 3, 8, shadedFur);
      box(6, -11, 5, 4, '#917974');
      box(7, -8, 3, 2, '#cec1a8');
      box(9, -11, 2, 2, '#201c24');
      box(6, -13, 2, 2, '#241e25');
      box(7, -13, 1, 1, '#b58c66');
    } else {
      const head = back ? -14 : -13;
      box(-6, head, 12, 9, fur);
      box(-7, head + 2, 3, 7, shadedFur);
      box(4, head + 2, 3, 7, shadedFur);
      box(-3, head - 1, 6, 3, highlights);
      box(0, head - 2, 2, 2, highlights);
      if (back) {
        box(-3, head + 4, 4, 1, highlights);
      } else {
        box(-4, head + 5, 8, 3, '#917974');
        box(-2, head + 7, 4, 2, '#cec1a8');
        box(-1, head + 5, 2, 2, '#201c24');
        box(-4, head + 3, 2, 2, '#4b3738');
        box(2, head + 3, 2, 2, '#4b3738');
        box(-3, head + 3, 1, 1, '#b58c66');
        box(2, head + 3, 1, 1, '#b58c66');
      }
    }
    ctx.restore();
  }

  function mage(x, y, time, greeting) {
    oval(x, y, 11, 3, '#25213d80');
    if (frame(mageSheet, 36, Number(greeting), 0, x, y)) {
      oval(x + 8, y - 18, 7, 7, '#facc7038');
      return;
    }
    box(x - 8, y - 13, 15, 13, '#33365f');
    box(x - 6, y - 13, 11, 11, '#6469a3');
    box(x - 6, y - 2, 11, 2, '#d9ab65');
    box(x - 5, y - 18, 10, 7, '#f4c9a2');
    box(x - 6, y - 14, 12, 6, '#f0e3c9');
    box(x - 3, y - 8, 6, 4, '#f0e3c9');
    box(x - 4, y - 15, 2, 1, '#47334e');
    box(x + 2, y - 15, 2, 1, '#47334e');
    box(x - 10, y - 20, 19, 3, '#33365f');
    box(x - 6, y - 25, 12, 6, '#535588');
    box(x - 2, y - 29, 7, 6, '#777bb0');
    box(x + 3, y - 30, 5, 3, '#777bb0');
    box(x - 6, y - 22, 12, 2, '#dca966');
    box(x + 9, y - 18, 2, 18, '#795337');
    box(x + 7, y - 21, 6, 5, '#f9d899');
    box(x + 9, y - 23 + Math.floor(Math.sin(time * 4)), 2, 6, '#fff4bd');
  }

  function lantern(x, y, time) {
    const fire = Math.sin(time * 7 + x);
    const glow = ctx.createRadialGradient(x, y - 14, 2, x, y - 14, 24 + fire * 2);
    glow.addColorStop(0, '#ffcd736b');
    glow.addColorStop(1, '#ffad5300');
    oval(x, y - 14, 27, 27, glow);
    if (frame(torchSheet, 32, 0, 0, x, y)) {
      if (fire > .6) box(x + 1, y - 25, 1, 2, '#ffe9a1');
      return;
    }
    box(x - 4, y - 7, 8, 8, '#784e48');
    box(x - 2, y - 12, 4, 6, '#fbba61');
    box(x - 1, y - 13 + Math.floor(Math.sin(time * 8 + x)), 2, 5, '#fff1a8');
  }

  function brazier({x, y, lit}, time) {
    if (lit) {
      const radius = 22 + Math.sin(time * 7 + x) * 2;
      const glow = ctx.createRadialGradient(x, y - 11, 1, x, y - 11, radius);
      glow.addColorStop(0, '#ffbd7299');
      glow.addColorStop(1, '#ffd68800');
      oval(x, y - 11, radius, radius, glow);
    }
    oval(x, y + 1, 9, 4, '#251e39aa');
    if (frame(brazierSheet, 32, Number(lit), 0, x, y)) return;
    box(x - 5, y - 8, 10, 9, '#4c3c56');
    box(x - 7, y - 11, 14, 4, '#9a765d');
    if (lit) box(x - 2, y - 18, 4, 7, '#ffcf76');
  }

  function sluice(x, y, low, time) {
    oval(x, y, 12, 5, '#21232f7d');
    if (!frame(sluiceSheet, 32, 0, 0, x, y)) {
      box(x - 7, y - 12, 14, 12, '#59606d');
      oval(x, y - 13, 6, 5, '#bd975b');
      oval(x, y - 13, 3, 3, '#454353');
    }
    box(x + 6, y - 6, 2, 2, low ? '#a3e7c1' : '#82bbec');
    if (time !== undefined) {
      const angle = time * 10 * (low ? 1 : -1);
      box(x + Math.cos(angle) * 6, y - 17 + Math.sin(angle) * 5, 2, 2, '#fff0c3');
    }
  }

  function sluiceGate(x, y, open) {
    if (gateArt(4, x, y, 50, 41, Number(open))) return;
    if (open) {
      box(x - 12, y + 2, 24, 3, '#8e8272');
      box(x - 10, y + 2, 20, 1, '#c2a981');
      return;
    }
    if (frame(sluiceSheet, 32, 1, 0, x, y)) return;
    for (let offset = -9; offset <= 9; offset += 4) box(x + offset, y - 11, 2, 13, '#808699');
    box(x - 11, y - 11, 22, 2, '#bf9869');
  }

  function trailStone({x, y}, ready, time) {
    const color = ready ? '#b7ecd6' : '#777381';
    oval(x, y + 1, 15, 9, '#334339a8');
    oval(x, y - 1, 14, 8, '#7c8377');
    oval(x, y - 2, 11, 6, '#565f63');
    for (const [dx, dy] of [[-7,0], [0,-4], [7,0], [0,3]]) box(x + dx - 1, y + dy - 1, 2, 2, color);
    if (ready) {
      oval(x, y - 3, 8, 4, '#b4f4c443');
      const glint = Math.round(Math.sin(time * 4) * 7);
      box(x + glint, y - 3, 2, 1, color);
    }
  }

  function castleTower({x, y}, near) {
    const size = near ? 61 : 51;
    oval(x, y - 1, size * .37, 6, '#252939a0');
    if (scenery.environmentSprite(ctx, 3, x - size / 2, y - size, size)) return;
    const shadow = near ? '#414d4e' : '#465460';
    const stone = near ? '#6d7465' : '#63717c';
    const light = near ? '#929982' : '#87948e';
    for (const [dx, width, height] of [[-24, 18, 24], [-9, 23, 39], [11, 17, 28]]) {
      const top = y - height;
      box(x + dx, top, width, height - 3, shadow);
      box(x + dx + 2, top + 4, width - 6, height - 9, stone);
      box(x + dx - 1, top, width + 2, 5, light);
      for (let merlon = 0; merlon < width; merlon += 7) box(x + dx + merlon, top - 4, 4, 4, light);
      for (let row = top + 9; row < y - 7; row += 5) {
        box(x + dx + 2, row, width - 6, 1, shadow);
        box(x + dx + 3 + (row % 3) * 3, row + 1, 1, 3, shadow);
      }
      box(x + dx + 7, top + 8, 3, 8, '#273443');
      box(x + dx + 7, top + 13, 1, 2, '#c7a770');
    }
    box(x + 2, y - 55, 1, 13, '#aaaa8b');
    silhouette(x, y - 55, [[3,0],[18,2],[15,4],[18,7],[3,6]], near ? '#855665' : '#785e71');
  }

  function maintenanceHatch({x, y}, open) {
    if (gateArt(4, x, y + 2, 24, 23, Number(open))) return;
    oval(x, y + 2, 10, 5, '#23233380');
    box(x - 9, y - 8, 18, 14, '#777978');
    box(x - 7, y - 6, 14, 10, '#242c39');
    if (!open) {
      for (let dx = -5; dx <= 5; dx += 3) box(x + dx, y - 5, 1, 8, '#959479');
    } else {
      for (let step = 0; step < 3; step++) box(x - 4 - step, y - 4 + step * 3, 8 + step * 2, 1, '#a4a58a');
    }
    box(x - 6, y - 9, 12, 1, open ? '#e0b577' : '#8a8775');
  }

  function pawPrint({x, y}, color) {
    for (const [dx, dy] of [[-3,-3], [0,-4], [3,-3]]) box(x + dx - 1, y + dy, 2, 2, color);
    oval(x, y + 1, 3, 2, color);
  }

  function relaySigil(x, y, active) {
    const copper = active ? '#ffe3a4' : '#d59a61';
    box(x - 5, y - 3, 11, 7, '#49322e');
    for (const offset of [-2, 1]) {
      box(x - 3, y + offset, 2, 1, copper);
      box(x - 1, y + offset + 1, 3, 1, copper);
      box(x + 2, y + offset, 2, 1, copper);
    }
  }

  function echoStone({x, y}, age) {
    oval(x, y + 1, 5, 2, '#25213b');
    silhouette(x, y, [[-4,0],[-3,-5],[0,-7],[2,-4],[4,-1],[2,1]], '#706ba2');
    box(x, y - 6, 1, 4, '#d4c4ff');
    if (age < 0 || age > .85) return;
    ctx.save();
    ctx.globalAlpha = (1 - age / .85) * .9;
    ctx.strokeStyle = '#c9beff';
    for (const offset of [0, 4]) {
      const radius = 7 + offset + (motion.matches ? 0 : age * 15);
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * .52, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function rabbit(x, y, escape, time) {
    const hop = escape === undefined ? 0 : Math.floor(time * 12) % 2;
    oval(x, y + 1, 6, 3, '#28233377');
    if (frame(rabbitSheet, 24, hop, 0, x, y - hop * 4)) return;
    oval(x, y - 4, 6, 4, '#b57e4b');
    oval(x + 4, y - 6, 3, 5, '#dcad81');
    box(x + 2, y - 13, 2, 5, '#dcad81');
  }

  function firefly(x, y, time, index) {
    const pulse = Math.sin(time * 2.3 + index);
    if (pulse < -.2) return;
    const u = x + Math.sin(time + index * 2) * 5;
    const v = y + Math.cos(time * .8 + index) * 4;
    box(u - 1, v - 1, 4, 4, '#ffec922f');
    box(u, v, 2, 2, '#fff3ac');
  }

  function item(kind, x, y, time, active = false) {
    oval(x, y + 2, 6, 2, '#18222855');
    const cy = y - 6 + Math.sin(time * 4 + x) * 2;
    if (kind === 'heart' || kind === 'heal') {
      if (frame(heartSheet, 16, 0, 0, x, cy + 7)) return;
      box(x - 5, cy - 3, 4, 5, '#ff9ea0');
      box(x + 1, cy - 3, 4, 5, '#ff9ea0');
      box(x - 5, cy, 10, 3, '#f26d81');
      box(x - 3, cy + 3, 6, 2, '#f26d81');
      box(x - 1, cy + 5, 2, 1, '#d84869');
    } else if (kind === 'crystal') {
      if (active) oval(x, y - 12, 14, 11, '#91efbc35');
      if (frame(crystalSheet, 32, Number(active), 0, x, y)) return;
      const color = active ? '#a4f0c5' : '#cc9cf9';
      box(x - 6, y, 12, 4, '#303c51');
      box(x - 2, cy - 6, 4, 13, color);
      box(x - 5, cy - 3, 10, 7, color);
      box(x - 3, cy - 3, 2, 5, '#fff3dc');
      if (active) oval(x, cy, 12, 12, '#91efbc35');
    }
  }

  function rope({x, y, remaining, active}, close) {
    oval(x, y + 1, 9, 3, '#19332777');
    const intact = !active && remaining === 7;
    if (intact && scenery.crossingSprite(ctx, 0, x - 14, y - 34, 34, 36)) {
      if (close) box(x + 5, y - 12, 2, 2, '#fff1bc');
      return;
    }
    box(x - 8, y - 29, 15, 30, '#382a2d');
    box(x - 6, y - 28, 11, 27, '#825935');
    for (const grain of [-5, -2, 2, 4]) box(x + grain, y - 25 + (grain & 3), 1, 21, grain < 0 ? '#ab774c' : '#50372c');
    ctx.save();
    const frame = new Path2D();
    frame.rect(x - 13, y - 36, 26, 10);
    frame.rect(x - 13, y - 4, 26, 8);
    ctx.clip(frame);
    scenery.crossingSprite(ctx, 0, x - 14, y - 34, 34, 36);
    ctx.restore();
    if (active) return;
    for (let segment = 0; segment < 3; segment++) {
      if (!(remaining & (1 << segment))) continue;
      const band = y - 9 - segment * 8;
      box(x - 8, band, 16, 4, '#442e23');
      box(x - 7, band, 14, 2, '#c18b50');
      box(x - 7, band + 2, 14, 1, '#f6d483');
      for (let offset = -5; offset < 6; offset += 4) box(x + offset, band, 1, 3, '#a4723f');
      if (close) {
        box(x + 7, band + 1, 2, 2, '#fff0ba');
        box(x - 9, band + 1, 2, 2, '#fff0ba');
      }
    }
  }

  function gateArt(index, x, y, width, height, lift = 0) {
    const left = x - width / 2;
    const top = y - height + 3;
    if (!lift) return scenery.crossingSprite(ctx, index, left, top, width, height);
    const opening = new Path2D();
    const edge = index === 5 ? .24 : .19;
    opening.moveTo(left + width * edge, top + height * .99);
    opening.lineTo(left + width * edge, top + height * .54);
    opening.lineTo(left + width * .28, top + height * .33);
    opening.lineTo(left + width * .39, top + height * .23);
    opening.lineTo(left + width * .61, top + height * .23);
    opening.lineTo(left + width * .72, top + height * .33);
    opening.lineTo(left + width * (1 - edge), top + height * .54);
    opening.lineTo(left + width * (1 - edge), top + height * .99);
    opening.closePath();
    const surround = new Path2D(opening);
    surround.rect(left, top, width, height);
    ctx.save();
    ctx.clip(surround, 'evenodd');
    const loaded = scenery.crossingSprite(ctx, index, left, top, width, height);
    ctx.restore();
    if (loaded && lift < 1) {
      ctx.save();
      ctx.clip(opening);
      scenery.crossingSprite(ctx, index, left, top - lift * height * .8, width, height);
      ctx.restore();
    }
    return loaded;
  }

  function brambles(x, y, open, style) {
    const gate = ['forest', 'grove', 'cloister', 'terrace'].includes(style) ? 5 : style === 'cistern' ? 4 : 2;
    if (gateArt(gate, x, y + 2, 52, 36, Number(open)) || open) return;
    oval(x, y + 3, 25, 7, '#1a242cb3');
    for (let i = -20; i <= 20; i += 8) {
      silhouette(x + i, y, [[-6,1],[-4,-7],[-7,-12],[-1,-10],[1,-16],[3,-9],[7,-12],[6,0]], '#3e3144');
      box(x + i - 3, y - 5, 6, 5, '#654c55');
      box(x + i - 1, y - 10, 2, 6, '#a28268');
    }
  }

  function sidePassage({x, y, heading}, open) {
    const edge = x + heading * 9;
    const threshold = Math.min(edge, x - heading * 14);
    box(threshold, y - 23, 23, 46, '#333544');
    box(threshold, y - 18, 23, 36, open ? '#868280' : '#55505d');
    for (const dy of [-24, 19]) {
      box(threshold, y + dy, 25, 6, '#262938');
      box(threshold, y + dy, 23, 3, '#a39888');
      if (!floorSprite(5, edge, y + dy + 2, 14)) {
        box(edge - 4, y + dy - 2, 8, 10, '#444659');
        box(edge - 3, y + dy - 2, 6, 2, '#c7b497');
      }
    }
    if (!open) {
      box(x - 4, y - 21, 8, 42, '#322940');
      for (let dy = -17; dy <= 17; dy += 5) {
        box(x - 5, y + dy, 10, 2, '#7a7582');
        box(x - heading * 4, y + dy, 2, 1, '#c2bdba');
      }
      box(x - 2, y - 2, 5, 5, '#bb875c');
      box(x, y, 1, 2, '#423044');
      return;
    }
    const mark = x - heading * 5;
    silhouette(mark, y, [[-5 * heading,-2],[0,-2],[0,-5],[7 * heading,0],[0,5],[0,2],[-5 * heading,2]], '#ffe4a6');
  }

  function secretDoor({x, y, open, kind}) {
    if (kind === 'echoDoor') {
      if (open) {
        box(x - 7, y + 3, 14, 2, '#80758f');
        box(x - 7, y + 5, 14, 2, '#463953');
      } else {
        scenery.crossingSprite(ctx, 3, x - 10, y - 16, 20, 22);
        echoStone({x, y: y - 3}, -1);
      }
      return;
    }
    if (kind !== 'scent' && gateArt(kind === 'thicket' ? 5 : 2, x, y, 22, 23, Number(open))) return;
    if (open) {
      box(x - 7, y + 3, 14, 3, '#7a644b');
      box(x - 6, y + 3, 12, 1, '#c1a86b');
      return;
    }
    if (kind === 'thicket' || kind === 'scent') {
      oval(x, y, 8, 6, '#243e2f');
      if (!scenery.prop(ctx, 'shrub', x, y + 3, 22, 16)) {
        for (const dx of [-5, 0, 5]) {
          silhouette(x + dx, y, [[-4,1],[-2,-8],[2,-12],[2,-6],[5,-4],[3,2]], '#5a6940');
          box(x + dx - 1, y - 5, 2, 2, '#c5a960');
        }
      }
      if (kind === 'scent') {
        box(x - 2, y + 3, 3, 2, '#eadbab');
        for (const dx of [-3, 0, 3]) box(x + dx - 1, y, 2, 2, '#dfc583');
      }
      return;
    }
    box(x - 8, y - 13, 16, 17, '#363b46');
    box(x - 7, y - 12, 14, 4, '#85877a');
    box(x - 7, y - 7, 14, 5, '#6e756c');
    box(x - 7, y - 1, 14, 4, '#62645c');
    box(x + 1, y - 11, 1, 5, '#403a42');
    box(x - 2, y - 6, 4, 1, '#403a42');
    box(x - 2, y - 6, 1, 6, '#403a42');
    for (const [dx, dy] of [[-6,-9], [5,-7], [3,1]]) box(x + dx, y + dy, 3, 2, '#8fa366');
  }

  function runeGlyph(x, y, index, active) {
    oval(x, y, 6, 5, '#272535');
    const color = active ? '#e3fb9e' : '#eacb87';
    if (index === 0) {
      silhouette(x, y, [[1,-4],[-2,-4],[-4,-1],[-4,1],[-2,4],[2,4],[4,2],[0,2],[-1,0]], color);
    } else if (index === 1) {
      box(x - 2, y - 2, 5, 5, color);
      for (const [dx, dy] of [[-4,0], [4,0], [0,-4], [0,4]]) box(x + dx, y + dy, 1, 1, color);
    } else {
      silhouette(x, y, [[0,-5],[1,-2],[4,-1],[2,1],[3,4],[0,2],[-3,4],[-2,1],[-4,-1],[-1,-2]], color);
    }
  }

  function runeStone({x, y, order}, progress) {
    if (!frame(props['placas-jogo'], 56, 1, 0, x, y)) {
      box(x - 24, y - 14, 48, 18, '#494553');
      box(x - 23, y - 13, 46, 13, '#777381');
      box(x - 21, y - 12, 42, 1, '#bbac94');
    }
    order.forEach((index, step) => runeGlyph(x + (step - 1) * 14, y - 6, index, step < progress));
  }

  function companionPlate({x, y}, ready, held, paw) {
    oval(x, y + 3, 11, 6, '#25332ca0');
    ctx.save();
    ctx.globalAlpha = ready ? 1 : .68;
    const spriteLoaded = floorSprite(paw ? 0 : 1, x, y, 24);
    ctx.restore();
    if (spriteLoaded) {
      if (held) {
        oval(x, y - 1, 9, 5, '#b6f08c49');
        box(x - 6, y + 4, 12, 1, '#bcf69a');
      }
      return;
    }
    box(x - 10, y - 7, 20, 15, '#303742');
    box(x - 9, y - 7, 18, 11, held ? '#82975e' : ready ? '#ae9876' : '#6f6d72');
    box(x - 8, y - 6, 16, 1, '#e3d6a9');
    box(x - 9, y + 4, 18, 3, held ? '#596b50' : '#6a675e');
    for (const dx of [-7, 6]) box(x + dx, y + 1, 1, 1, '#483d3d');
    const color = held ? '#ffffc3' : ready ? '#493a37' : '#d2c9ae';
    if (paw) {
      box(x - 2, y, 5, 3, color);
      for (const dx of [-4, 0, 4]) box(x + dx - 1, y - 4, 2, 3, color);
    } else {
      box(x - 3, y - 2, 2, 4, color);
      box(x + 1, y - 3, 2, 4, color);
    }
  }

  function raisedBridge(x, y) {
    oval(x, y + 4, 22, 5, '#17333385');
    if (scenery.crossingSprite(ctx, 1, x - 26, y - 34, 52, 39)) return;
    box(x - 20, y - 19, 40, 22, '#423333');
    for (let i = 0; i < 5; i++) {
      box(x - 17, y - 18 + i * 4, 34, 3, i % 2 ? '#ab7650' : '#ca945d');
    }
    box(x - 18, y - 18, 3, 20, '#e1ac6d');
    box(x + 15, y - 18, 3, 20, '#d5a365');
  }

  function bonusChest(x, y, open, time, equipment) {
    const gold = equipment ? '#83d6bc' : '#e9b56f';
    oval(x, y + 1, 11, 4, '#111b28a3');
    const sheet = equipment ? props['bau-arco'] : chestSheet;
    if (frame(sheet, 32, Number(open), 0, x, y) ||
      (equipment && frame(chestSheet, 32, Number(open), 1, x, y))) {
      if (!open && Math.sin(time * 5 + x) > .5) {
        box(x + 7, y - 19, 1, 5, '#ffeeaa');
        box(x + 5, y - 17, 5, 1, '#ffeeaa');
      }
      return;
    }
    box(x - 9, y - 8, 18, 11, '#3a2a32');
    box(x - 8, y - 5, 16, 7, '#895738');
    box(x - 8, y + 1, 16, 1, gold);
    box(x - 7, y - 10 - (open ? 4 : 0), 14, 5, gold);
    box(x - 9, y - 8 - (open ? 3 : 0), 18, 2, '#f5d89e');
    box(x - 2, y - 6, 4, 4, gold);
    if (!open && Math.sin(time * 5 + x) > .38) {
      box(x + 8, y - 14, 1, 5, '#ffeeaa');
      box(x + 6, y - 12, 5, 1, '#ffeeaa');
    }
  }

  function cell(x, y, lift) {
    if (gateArt(2, x, y + 3, 58, 48, lift)) return;
    box(x - 25, y + 1, 50, 6, '#242337');
    box(x - 21, y + 2, 42, 2, '#81838c');
    const rise = Math.round(lift * 23);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 22, y - 19, 44, 23);
    ctx.clip();
    for (let offset = -20; offset <= 20; offset += 5) {
      box(x + offset, y - 19 - rise, 3, 23, '#2b2534');
      box(x + offset, y - 19 - rise, 1, 23, '#9da2a9');
    }
    for (const offset of [-17, -5, 1]) {
      box(x - 22, y + offset - rise, 44, 3, '#56566a');
      box(x - 22, y + offset - rise, 44, 1, '#99939a');
    }
    box(x - 3, y - 9 - rise, 7, 8, '#bd8b55');
    box(x - 2, y - 8 - rise, 5, 2, '#f7ce80');
    box(x, y - 6 - rise, 2, 3, '#412939');
    ctx.restore();
    for (const side of [-1, 1]) {
      const post = x + side * 23 - 3;
      box(post, y - 20, 7, 26, '#38374e');
      for (let row = 0; row < 4; row++) {
        box(post + 1, y - 19 + row * 6, 5, 5, '#6e6d80');
        box(post + 1, y - 19 + row * 6, 4, 1, '#aaa3a0');
      }
    }
    box(x - 27, y - 23, 54, 5, '#4c475c');
    box(x - 24, y - 25, 48, 3, '#9c9193');
    box(x - 17, y - 27, 34, 3, '#777082');
    box(x - 3, y - 27, 6, 8, '#a49896');
  }

  function key(x, y, time) {
    if (frame(props['chave-cela'], 24, 0, 0, x, y - 3 + Math.round(Math.sin(time * 7)))) return;
    const glint = Math.sin(time * 7) > 0 ? '#ffe9a2' : '#e6b45e';
    box(x - 4, y - 5, 5, 5, glint);
    box(x - 3, y - 4, 3, 3, '#534054');
    box(x + 1, y - 3, 6, 2, glint);
    box(x + 5, y - 1, 2, 2, glint);
  }

  function vent(x, y, locked, time) {
    box(x - 7, y - 5, 14, 11, '#81808b');
    box(x - 6, y - 4, 12, 9, '#292335');
    if (locked) {
      for (const dx of [-4, 0, 4]) box(x + dx, y - 4, 1, 8, '#9d9290');
      box(x - 5, y, 10, 1, '#6d6875');
      oval(x, y + 11, 2, 1, Math.sin(time * 4) > 0 ? '#eab979' : '#9d744c');
    }
  }

  function arrowTarget({x, y, active}, time, shielded) {
    oval(x, y + 4, 9, 4, '#192c3688');
    if (active) oval(x, y - 6, 12 + Math.sin(time * 4) * 2, 9, '#ffd16b28');
    if (!frame(props['alvos-arco'], 32, Number(active), 0, x, y)) {
      box(x - 2, y - 5, 4, 10, '#65473e');
      box(x - 7, y - 12, 14, 12, '#382b34');
      box(x - 6, y - 11, 12, 10, active ? '#e3b56a' : '#9b7055');
      box(x - 4, y - 9, 8, 6, active ? '#ffdd85' : '#342d39');
      box(x - 2, y - 8, 4, 4, active ? '#fff6cd' : '#ecd199');
    }
    if (shielded && !active) {
      box(x - 9, y - 18, 18, 2, '#a9c8d4');
      for (const dx of [-8, -4, 0, 4, 8]) box(x + dx, y - 16, 1, 14, '#7ca6bb');
      box(x - 9, y - 3, 18, 2, '#597d98');
    }
  }

  function windDial({x, y, turn, goal, index}, time) {
    const color = index === 0 ? '#f2be74' : '#94d5f4';
    oval(x, y, 9, 4, '#28223976');
    if (!frame(props['disco-vento'], 28, 0, 0, x, y)) oval(x, y - 7, 9, 7, '#74675f');
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y - 9));
    ctx.rotate(turn * Math.PI / 2);
    silhouette(0, 0, [[0,-6],[4,-1],[1,-1],[1,5],[-1,5],[-1,-1],[-4,-1]], color);
    ctx.restore();
    if (turn === goal) {
      const offset = Math.round(Math.sin(time * 4) * 2);
      box(x - 1, y - 21 - offset, 2, 2, color);
    }
  }

  function bossHeart({x, y, hp, flash}, time) {
    const pulse = motion.matches ? 0 : Math.round(Math.sin(time * 7 + x) * 2);
    oval(x, y - 9, 15, 11, '#f1a25f48');
    ctx.filter = flash > 0 ? 'brightness(1.6)' : 'none';
    if (!frame(props['coracao-sombra'], 32, 0, 0, x, y - pulse)) {
      silhouette(x, y - pulse, [[-10,-15],[-6,-20],[0,-17],[6,-20],[10,-15],[8,-8],[0,-1],[-8,-8]], '#e29767');
    }
    ctx.filter = 'none';
    for (let index = 0; index < hp; index++) box(x + index * 4 - (hp * 2 - 1), y + 3, 3, 2, '#ffe0a0');
  }

  function dig({x, y, active}, time) {
    oval(x, y, 9, 5, '#463039a0');
    oval(x, y - 2, 7, 4, active ? '#a47652' : '#765340');
    if (active) {
      if (floorSprite(2, x, y - 2, 22)) return;
      oval(x, y - 2, 8, 5, '#645b4a');
      oval(x, y - 3, 7, 4, '#a49a77');
      silhouette(x, y - 3, [[-4,0],[0,-3],[4,0],[0,3]], '#5c6548');
      box(x - 1, y - 4, 2, 2, '#e4be76');
      return;
    }
    const mark = Math.sin(time * 4) > 0 ? '#f0ca89' : '#c19a6d';
    for (const dx of [-3, 0, 3]) box(x + dx - 1, y - 6, 2, 2, mark);
    box(x - 2, y - 3, 4, 2, mark);
  }

  function trap({x, y, halfWidth, halfDepth}, phase, time) {
    const width = halfWidth * 2;
    const depth = halfDepth * 2;
    if (!floorSprite(3, x, y, width, depth, 46, 16)) {
      box(x - halfWidth, y - halfDepth, width, depth, '#292936');
      box(x - halfWidth + 1, y - halfDepth + 1, width - 2, depth - 2, '#5b6672');
      box(x - halfWidth + 2, y - 4, width - 4, 8, '#232631');
      for (let dx = -halfWidth + 4; dx < halfWidth - 1; dx += 5) {
        box(x + dx, y - 4, 2, 8, '#77808b');
        box(x + dx, y + 4, 2, 1, '#393d4d');
      }
    }
    if (phase === 'rest') return;
    const color = phase === 'fire' ? '#ffb35c' : '#e98552';
    box(x - halfWidth + 2, y - halfDepth + 1, width - 4, 1, color);
    box(x - halfWidth + 2, y + halfDepth - 1, width - 4, 1, color);
    oval(x, y, halfWidth, halfDepth - 1, phase === 'fire' ? '#ff742d69' : '#e6843b55');
    if (phase === 'fire') {
      for (let dx = -18; dx <= 18; dx += 6) {
        const height = motion.matches ? 14 : 14 + Math.round(5 * Math.sin(time * 18 + dx));
        if (floorSprite(4, x + dx, y + 4 - height / 2, 10, height, 30, 48)) continue;
        silhouette(x + dx, y, [[-4,4],[-4,-3],[0,-height],[5,-4],[4,4]], '#df572e');
        silhouette(x + dx, y, [[-3,3],[-1,-5],[0,5-height],[3,0],[2,4]], '#ffae53');
        box(x + dx, y - 2, 1, 4, '#fff1b0');
      }
    }
  }

  function plate(x, y, pressed) {
    if (frame(props['placas-jogo'], 56, 2, 0, x, y + (pressed ? 4 : 3))) {
      if (pressed) oval(x, y - 2, 6, 4, '#a2f7a0ad');
      return;
    }
    box(x - 7, y - 6, 14, 13, '#32384a');
    box(x - 6, y - 5, 12, 10, pressed ? '#588a79' : '#948166');
    box(x - 4, y - 3, 8, 6, pressed ? '#a5eab2' : '#dfc68d');
    if (pressed) oval(x, y, 11, 7, '#a1d8a65c');
  }

  function block(x, y) {
    oval(x, y + 3, 9, 4, '#19222aa0');
    if (scenery.environmentSprite(ctx, 0, x - 21, y - 24, 42)) return;
    if (frame(props['bloco-pedra'], 24, 0, 0, x, y + 3)) return;
    box(x - 8, y - 9, 16, 15, '#363648');
    box(x - 7, y - 10, 14, 8, '#b4a18b');
    box(x - 7, y - 3, 14, 8, '#6c676a');
    box(x - 4, y - 7, 8, 2, '#dac9a9');
    box(x - 3, y, 6, 3, '#c0aa83');
  }

  function leapStone(x, y, time, heading) {
    oval(x, y + 2, 10, 5, '#17434f');
    oval(x, y, 9, 5, '#d4d9ba');
    box(x - 5, y - 1, 10, 1, '#e9f0d5');
    if (Math.sin(time * 4) > .1) box(x - 1, y - 3, 2, 2, '#fff8bf');
    const dx = Math.round(heading.x * 5);
    const dy = Math.round(heading.y * 4);
    box(x + dx - 1, y + dy - 2, 3, 2, '#58656a');
  }

  function splash({x, y}, age) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age * 1.8);
    ctx.strokeStyle = '#c3f2e0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y, 3 + age * 17, 1 + age * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (const offset of [-1, 0, 1]) {
      box(x + offset * (2 + age * 15), y - Math.sin(age * 6) * (7 - 2 * Math.abs(offset)), 2, 1, '#e4fff5');
    }
    ctx.restore();
  }

  function projectile(arrow, color, height = 6) {
    const angle = Math.atan2(arrow.vy, arrow.vx);
    ctx.save();
    ctx.translate(arrow.x, arrow.y - height);
    ctx.rotate(angle);
    if (scenery.environmentSprite(ctx, 4, -19, -19, 38)) {
      box(-15, 0, 5, 1, color + '90');
    } else {
      box(-8, -1, 11, 2, color);
      box(1, -2, 3, 4, '#fff1c5');
      box(-8, -2, 2, 4, '#ae7962');
    }
    ctx.restore();
  }

  function bow(hero) {
    if (hero.air || hero.dodge > 0) return;
    const facing = hero.bowFacing || hero.facing;
    const angle = Math.atan2(facing.y, facing.x);
    const draw = (hero.bowFacing ? hero.bowShot : hero.shotCooldown > .30) ? 3 : 0;
    ctx.save();
    ctx.translate(Math.round(hero.x + facing.x * (9 - draw)), Math.round(hero.y - 11 + facing.y * (9 - draw)));
    ctx.rotate(angle);
    ctx.strokeStyle = '#754b3c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-1, 0, 6, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = '#e8c07c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(1, -5);
    ctx.lineTo(-draw, 0);
    ctx.lineTo(1, 5);
    ctx.stroke();
    if (draw && !scenery.environmentSprite(ctx, 4, -12, -14, 28)) {
      box(-draw, 0, 10, 1, '#f8deb0');
      box(6 - draw, -1, 2, 2, '#fff2c2');
    }
    ctx.restore();
  }

  function foe(enemy, time) {
    const {x, y, kind, flash, moving, facing} = enemy;
    if (kind === 'bat' || kind === 'archer') {
      newFoe(enemy, time);
      return;
    }
    if (enemy.attackTimer > 0) oval(x, y + 2, 15, 6, '#f4a65d6e');
    if (enemy.shield) box(x - 10, y - 24, 20, 2, '#b3d4de');
    const top = y + (kind === 'shade' ? Math.round(Math.sin(time * 7 + x) * 2) - 2 : 0);
    const lit = flash > 0;
    const walking = kind === 'shade' || moving ? Math.floor(time * 10 + x * .07) % 2 : 0;
    const pose = walking + (lit ? 2 : 0);
    oval(x, y, 9, 3, '#251f396f');
    if (frame(monstersSheet, 48, monsterColumns[kind], pose, x, top, facing?.x < 0)) return;
    if (kind === 'rat') {
      box(x - 11, top - 4, 7, 2, '#9a5266');
      box(x - 12, top - 6, 2, 3, '#eb9a9b');
      box(x - 7, top - 11, 14, 10, '#6f3d46');
      box(x - 6, top - 10, 11, 7, lit ? '#fff1ce' : '#d19171');
      box(x + 2, top - 13, 4, 6, '#f3b298');
      box(x + 4, top - 9, 6, 6, '#b76a5c');
      box(x + 6, top - 8, 2, 2, '#502f47');
      box(x + 9, top - 5, 2, 2, '#f9b8a6');
    } else if (kind === 'guard') {
      box(x - 7, top - 15, 14, 15, '#302c47');
      box(x - 5, top - 16, 10, 11, lit ? '#fff1ce' : '#95b4c6');
      box(x - 3, top - 13, 6, 3, '#40334f');
      box(x - 1, top - 12, 2, 1, '#ffb883');
      box(x - 5, top - 7, 10, 5, '#68869d');
      box(x - 10, top - 8, 5, 7, '#96a7be');
      box(x - 9, top - 6, 2, 3, '#f0c495');
      box(x + 7, top - 12, 2, 10, '#d8dfd9');
    } else {
      silhouette(x, top, [[-10,-6],[-7,-14],[-8,-18],[-3,-16],[2,-17],[7,-20],[7,-15],[10,-10],
        [10,-5],[5,-2],[3,2],[0,-1],[-4,2],[-4,-2],[-9,-2]], '#332845');
      silhouette(x, top, [[-8,-7],[-6,-13],[-1,-15],[5,-14],[8,-9],[6,-4],[1,-2],[-5,-4]],
        lit ? '#ffecd4' : '#855ba1');
      silhouette(x, top, [[-7,-9],[-4,-12],[3,-12],[7,-8],[5,-5],[-4,-5]], '#43305f');
      box(x - 4, top - 10, 2, 3, '#ffcb83');
      box(x + 2, top - 10, 2, 3, '#ffcb83');
      box(x - 4, top - 10, 1, 1, '#fff0b6');
      box(x + 2, top - 10, 1, 1, '#fff0b6');
      box(x - 9, top - 2, 2, 2, '#8967b957');
      box(x + 7, top + 1, 2, 2, '#8967b957');
    }
  }

  function newFoe(enemy, time) {
    const {x, y, kind, flash, aim, attackTimer} = enemy;
    oval(x, y, 9, 3, '#231f3785');
    if (kind === 'bat') {
      const winding = enemy.attackPhase === 'windup';
      const diving = enemy.attackPhase === 'dive';
      if (winding) {
        const {aim} = enemy;
        for (const length of [9, 17, 25, 33]) {
          oval(x + aim.x * length, y + aim.y * length, 2, 2, '#efbf88');
        }
        oval(x, y, 10, 4, '#e6a06765');
      }
      const hover = winding ? -2 : Math.round(Math.sin(time * 6 + x) * 2);
      ctx.filter = flash ? 'brightness(1.85)' : 'none';
      const pose = winding ? 0 : diving ? 1 : Math.floor(time * 7) % 2;
      const drawn = frame(forestFoes, 32, 0, pose, x, y - hover - 3, enemy.facing?.x < 0);
      ctx.filter = 'none';
      if (drawn) return;
      const wing = Math.sin(time * 18 + x) > 0 ? -16 : -8;
      silhouette(x, y, [[-13,wing],[-9,wing+1],[-4,-10],[-2,-15],[2,-15],[4,-10],[9,wing+1],
        [13,wing],[10,-4],[6,-6],[3,-2],[-3,-2],[-6,-6],[-10,-4]], flash ? '#ffedd1' : '#583354');
      box(x - 4, y - 11, 8, 6, '#895c83');
      box(x - 3, y - 9, 2, 2, '#ffe38e');
      box(x + 1, y - 9, 2, 2, '#ffe38e');
      return;
    }
    if (attackTimer > 0 && aim) {
      ctx.strokeStyle = '#ffdd8abb';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(x, y - 2);
      ctx.lineTo(x + aim.x * 97, y - 2 + aim.y * 97);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.filter = flash ? 'brightness(1.85)' : 'none';
    const drawn = frame(forestFoes, 32, 1, Number(attackTimer > 0), x, y, (attackTimer > 0 ? aim : enemy.facing)?.x < 0);
    ctx.filter = 'none';
    if (drawn) return;
    silhouette(x, y, [[-8,1],[-6,-14],[-4,-20],[2,-22],[7,-17],[7,-10],[8,1]], flash ? '#ffedd1' : '#3f5f55');
    box(x - 4, y - 15, 9, 4, '#b58362');
    box(x - 2, y - 14, 2, 1, '#ffe7a9');
    box(x + 2, y - 14, 2, 1, '#ffe7a9');
    box(x - 6, y - 5, 13, 2, '#9f7953');
    bow({x, y, facing: aim || {x: 0, y: 1}, shotCooldown: attackTimer > 0 ? .35 : 0});
  }

  function boss(monster, time) {
    const {x, y, phase} = monster;
    const top = y + Math.round(Math.sin(time * 5) * 2);
    const exposed = phase === 'recover' && monster.stage === 1;
    if (monster.complaining) {
      oval(x, y, 19, 5, '#312337a0');
      frame(monstersSheet, 48, monsterColumns.boss, 0, x, y + 3);
      return;
    }
    if (phase === 'warn' || phase === 'burst') {
      const {x: targetX, y: targetY} = monster.target;
      if (phase === 'warn') {
        ctx.strokeStyle = '#e4a6ff';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.arc(targetX, targetY, 38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        for (const [dx, dy] of [[-14,0],[0,14],[14,0],[0,-14]]) shadowSpark(targetX + dx, targetY + dy, time);
      } else {
        oval(targetX, targetY, 38, 38, '#7d40ad48');
        for (const [dx, dy] of [[0,-22],[-22,-9],[22,-6],[-11,11],[11,10],[0,27]]) {
          const x = targetX + dx;
          const y = targetY + dy;
          const pose = Math.floor(time * 14 + dx) % 2 === 0 ? 0 : 1;
          if (!frame(props['chamas-sombra'], 36, pose, 0, x, y + 5)) shadowSpark(x, y - 5, time);
        }
      }
    }
    oval(x, y + 1, 21, 7, '#1913269e');
    const pose = Number(exposed) + (monster.flash > 0 ? 2 : 0);
    if (exposed) oval(x, y, 23, 8, '#f2a95a49');
    const wobble = motion.matches ? 0 : Math.round(Math.sin(time * 95) * monster.flash * 15);
    if (!frame(monstersSheet, 48, monsterColumns.boss, pose, x + wobble, top, monster.facing?.x < 0)) {
      fallbackBoss({...monster, x: x + wobble}, top, exposed);
    }
    box(x - 21, y - 45, 42, 4, '#32233d');
    box(x - 20, y - 44, 40 * monster.hp / monster.maxHp, 2, '#f68c9d');
  }

  function fallbackBoss(monster, top, exposed) {
    const {x} = monster;
    const body = monster.flash > 0 ? '#fff0cb' : exposed ? '#dc947c' : '#875388';
    const shade = '#392943';
    silhouette(x, top, [[-24,-12],[-20,-24],[-12,-29],[-6,-31],[0,-27],[7,-33],[14,-28],[21,-24],[24,-11],
      [20,-1],[14,3],[9,-1],[4,4],[0,1],[-8,4],[-13,0],[-21,2]], shade);
    silhouette(x, top, [[-20,-18],[-15,-24],[-6,-27],[2,-23],[10,-29],[18,-22],[21,-13],[15,-7],
      [2,-3],[-10,-6],[-18,-8]], body);
    silhouette(x, top, [[-14,-24],[-6,-26],[-1,-22],[-7,-19],[-17,-17]], '#fdafaa42');
    silhouette(x, top, [[5,-25],[13,-24],[19,-19],[17,-12],[9,-14]], '#c58ac151');
    box(x - 12, top - 7, 24, 3, '#613a61');
    for (const side of [-1, 1]) {
      const horn = x + side * 12;
      box(horn - 3, top - 35, 6, 10, '#d9a374');
      box(horn + side * 4 - 2, top - 38, 4, 8, '#f3ce92');
      box(horn + side * 6 - 1, top - 40, 2, 5, '#ffe0a1');
      box(horn - side * 2 - 1, top - 40, 2, 7, '#eac181');
      box(x + side * 19 - 3, top - 10, 6, 7, '#ad7292');
      box(x + side * 8 - 3, top - 22, 6, 5, shade);
      box(x + side * 8 - 2, top - 20, 4, 2, exposed ? '#ffe394' : '#ff9a98');
    }
    box(x - 6, top - 14, 12, 8, shade);
    box(x - 5, top - 13, 3, 3, '#f7cd9d');
    box(x + 2, top - 13, 3, 3, '#f7cd9d');
    if (exposed) {
      box(x - 2, top - 28, 4, 4, '#ffdf87');
      oval(x, top - 26, 8, 6, '#ffd67558');
    }
  }

  function sword(hero, reducedMotion) {
    const {facing, swing} = hero;
    const direction = Math.atan2(facing.y, facing.x);
    const charge = swing.time < swing.windup;
    const heavy = swing.index === 2;
    const sign = Math.sign(swing.to - swing.from);
    const local = charge ? swing.from - sign * (.3 - swing.time / swing.windup * .24) : swingAngle(swing, swing.time);
    const angle = direction + local;
    const x = Math.round(hero.x + facing.x * 3);
    const y = Math.round(hero.y - 6 + facing.y * 3);
    const radius = swing.reach - 3;
    const elapsed = swing.time - swing.windup - swing.active;
    const fade = clamp(1 - Math.max(0, elapsed) * 10, 0, 1);
    const tint = heavy ? '#ffba55' : swing.index === 0 ? '#9cf0d4' : '#9bd0ff';

    function band(start, end, outer, inner, color) {
      if (Math.abs(start - end) < .014) return;
      ctx.beginPath();
      ctx.arc(x, y, outer, start, end, end < start);
      ctx.arc(x, y, inner, end, start, start < end);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }

    if (!charge && fade > 0) {
      const tail = direction + swingAngle(swing, swing.time - (heavy ? .125 : .09));
      ctx.save();
      ctx.globalAlpha = fade * (reducedMotion ? .42 : .54);
      band(tail, angle, radius + 3, radius - (heavy ? 15 : 10), tint);
      ctx.globalAlpha = fade * .86;
      band(tail + (angle - tail) * .2, angle, radius + 1, radius - 4, '#fff4ca');
      ctx.globalAlpha = fade;
      band(angle - (angle - tail) * .34, angle, radius + 2, radius - 1, '#fffef0');
      ctx.restore();
    }
    if (swordSheet.naturalWidth) return;
    const blade = charge ? 17 : Math.max(17, radius - 2 - Math.max(0, elapsed) * 105);
    const u = Math.cos(angle);
    const v = Math.sin(angle);
    const hand = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + u * hand, y + v * hand);
    ctx.lineTo(x + u * blade, y + v * blade);
    ctx.strokeStyle = '#493949';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#fff5cf';
    ctx.lineWidth = 2;
    ctx.stroke();
    box(x + u * hand - 2, y + v * hand - 2, 4, 4, '#db9b54');
    ctx.lineCap = 'butt';
  }

  function sign(x, y) {
    if (frame(props['placas-jogo'], 56, 0, 0, x, y + 2)) return;
    box(x - 1, y - 9, 2, 12, '#5d3e32');
    box(x - 6, y - 10, 12, 7, '#d2a96d');
    box(x - 3, y - 8, 6, 1, '#795142');
  }

  function pot({x, y, broken}) {
    if (frame(props['potes-arena'], 24, Number(broken), 0, x, y + 2)) return;
    if (broken) {
      for (const offset of [-5, 1, 5]) box(x + offset, y, 3, 2, '#9b6d83');
    } else {
      oval(x, y - 5, 6, 7, '#96678b');
      oval(x, y - 11, 4, 2, '#e4c2ad');
    }
  }

  function shadowSpark(x, y, time) {
    const tip = Math.round(Math.sin(time * 17 + x) * 2);
    silhouette(x, y, [[-5,3],[-4,-2],[tip,-8],[4,-3],[5,2],[1,5]], '#6b2c9c');
    silhouette(x, y, [[-2,2],[0,-5],[2,-1],[3,3],[0,4]], '#d49afa');
  }

  return {use(context) { ctx = context; }, box, oval, antonio, hero, loki, mage, lantern, firefly, item, rope,
    brambles, raisedBridge, bonusChest, cell, vent, key, arrowTarget, dig, trap, plate, block, leapStone,
    projectile, foe, boss, sword, sign, sidePassage, secretDoor, runeGlyph, runeStone, companionPlate,
    brazier, sluice, sluiceGate, trailStone, rabbit, pot, shadowSpark, windDial, bossHeart, cabin, splash,
    castleTower, maintenanceHatch, pawPrint, relaySigil, echoStone};
})();
