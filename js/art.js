const art = (() => {
  let ctx;
  const sprites = {};
  const heroSheet = new Image();
  heroSheet.src = 'assets/scenery/lari-sprites.webp';
  const swordSheet = new Image();
  swordSheet.src = 'assets/scenery/lari-espada-sprites.webp';
  const companionsSheet = new Image();
  companionsSheet.src = 'assets/scenery/companheiros-sprites.webp';
  const monstersSheet = new Image();
  monstersSheet.src = 'assets/scenery/monstros-sprites.webp';
  const mageSheet = new Image();
  mageSheet.src = 'assets/scenery/albus-sprites.webp';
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

  function antonio(x, y, greeting) {
    oval(x, y, 8, 3, '#13241f66');
    if (!frame(companionsSheet, 32, 3, Number(greeting), x, y)) {
      sprite('antonio', x, y + 4, 21, 23);
    }
  }

  function hero(character, time) {
    const {x, y, facing, swing, moving} = character;
    const ready = swing && swing.time < swing.windup;
    const lean = swing ? ready ? -2 : 3 * (1 - swing.time / swing.end) : 0;
    const side = Math.abs(facing.x) > .58;
    const flip = side && facing.x < 0;
    const col = side ? 1 : facing.y < 0 ? 2 : 0;
    const stride = moving && !swing && Math.floor(time * 9) % 2 === 1;
    const pose = Number(stride);
    oval(x, y, 8, 3, '#13241f78');
    const renderX = Math.round(x + facing.x * lean);
    const renderY = Math.round(y + facing.y * lean + Number(ready) - pose - character.air);
    if (swing && frame(swordSheet, 40, col, Number(!ready), renderX, renderY, flip)) return;
    if (!frame(heroSheet, 32, col, pose, renderX, renderY, flip)) {
      sprite('lari', renderX, renderY + 1, 21, 25, flip);
    }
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
    oval(x, y - 8, 16, 14, '#f9c57542');
    box(x - 4, y - 7, 8, 8, '#784e48');
    box(x - 2, y - 12, 4, 6, '#fbba61');
    box(x - 1, y - 13 + Math.floor(Math.sin(time * 8 + x)), 2, 5, '#fff1a8');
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
      box(x - 5, cy - 3, 4, 5, '#ff9ea0');
      box(x + 1, cy - 3, 4, 5, '#ff9ea0');
      box(x - 5, cy, 10, 3, '#f26d81');
      box(x - 3, cy + 3, 6, 2, '#f26d81');
      box(x - 1, cy + 5, 2, 1, '#d84869');
    } else if (kind === 'crystal') {
      const color = active ? '#a4f0c5' : '#cc9cf9';
      box(x - 6, y, 12, 4, '#303c51');
      box(x - 2, cy - 6, 4, 13, color);
      box(x - 5, cy - 3, 10, 7, color);
      box(x - 3, cy - 3, 2, 5, '#fff3dc');
      if (active) oval(x, cy, 12, 12, '#91efbc35');
    } else if (kind === 'rope') {
      oval(x, y, 9, 3, '#19332777');
      box(x - 5, y - 12, 10, 13, '#4b352e');
      box(x - 4, y - 11, 8, 11, '#8d6141');
      box(x - 6, y - 9, 12, 2, '#e8bc69');
      box(x - 6, y - 6, 12, 2, '#c89353');
      box(x - 2, y - 10, 4, 6, '#ffe094');
    }
  }

  function brambles(x, y) {
    oval(x, y + 3, 25, 7, '#1a242cb3');
    for (let i = -20; i <= 20; i += 8) {
      silhouette(x + i, y, [[-6,1],[-4,-7],[-7,-12],[-1,-10],[1,-16],[3,-9],[7,-12],[6,0]], '#3e3144');
      box(x + i - 3, y - 5, 6, 5, '#654c55');
      box(x + i - 1, y - 10, 2, 6, '#a28268');
    }
  }

  function raisedBridge(x, y) {
    oval(x, y + 4, 22, 5, '#17333385');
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

  function cell(x, y, open) {
    box(x - 8, y - 13, 16, 18, '#252634');
    for (const side of [-1, 1]) {
      box(x + side * 8 - 1, y - 16, 3, 22, '#a4a7ab');
      box(x + side * 8 - 1, y - 13, 2, 17, '#5b6370');
    }
    box(x - 10, y - 16, 20, 3, '#a4a7ab');
    if (open) {
      box(x - 7, y + 3, 14, 2, '#e7ba77');
      return;
    }
    for (let offset = -6; offset <= 6; offset += 4) box(x + offset, y - 13, 2, 17, '#9299a7');
    box(x - 8, y - 3, 16, 2, '#555d70');
    box(x - 2, y - 5, 4, 5, '#f2c467');
  }

  function plate(x, y, pressed) {
    box(x - 7, y - 6, 14, 13, '#32384a');
    box(x - 6, y - 5, 12, 10, pressed ? '#588a79' : '#948166');
    box(x - 4, y - 3, 8, 6, pressed ? '#a5eab2' : '#dfc68d');
    if (pressed) oval(x, y, 11, 7, '#a1d8a65c');
  }

  function block(x, y) {
    oval(x, y + 3, 9, 4, '#19222aa0');
    box(x - 8, y - 9, 16, 15, '#363648');
    box(x - 7, y - 10, 14, 8, '#b4a18b');
    box(x - 7, y - 3, 14, 8, '#6c676a');
    box(x - 4, y - 7, 8, 2, '#dac9a9');
    box(x - 3, y, 6, 3, '#c0aa83');
  }

  function leapStone(x, y, time) {
    oval(x, y + 2, 10, 5, '#17434f');
    oval(x, y, 9, 5, '#d4d9ba');
    box(x - 5, y - 1, 10, 1, '#e9f0d5');
    if (Math.sin(time * 4) > .1) box(x - 1, y - 3, 2, 2, '#fff8bf');
  }

  function projectile(arrow, color) {
    const angle = Math.atan2(arrow.vy, arrow.vx);
    ctx.save();
    ctx.translate(arrow.x, arrow.y - 6);
    ctx.rotate(angle);
    box(-8, -1, 11, 2, color);
    box(1, -2, 3, 4, '#fff1c5');
    box(-8, -2, 2, 4, '#ae7962');
    ctx.restore();
  }

  function bow(hero) {
    if (hero.air || hero.dodge > 0) return;
    const angle = Math.atan2(hero.facing.y, hero.facing.x);
    const draw = hero.shotCooldown > .30 ? 3 : 0;
    ctx.save();
    ctx.translate(hero.x + hero.facing.x * (7 - draw), hero.y - 7 + hero.facing.y * (7 - draw));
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
    if (frame(monstersSheet, 48, monsterColumns[kind], pose, x, top, kind === 'rat' && facing?.x < 0)) return;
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
    const exposed = phase === 'recover';
    if (monster.complaining) {
      oval(x, y, 19, 5, '#312337a0');
      frame(monstersSheet, 48, monsterColumns.boss, 0, x, y + 3);
      return;
    }
    if (phase === 'warn' || phase === 'burst') {
      oval(monster.target.x, monster.target.y, 38, 38,
        phase === 'warn' ? '#f248716e' : '#f8a0caad');
      oval(monster.target.x, monster.target.y, 3, 3, '#ffd29b');
    }
    oval(x, y + 1, 21, 7, '#1913269e');
    const pose = Number(exposed) + (monster.flash > 0 ? 2 : 0);
    if (exposed) oval(x, y, 23, 8, '#f2a95a49');
    if (!frame(monstersSheet, 48, monsterColumns.boss, pose, x, top)) {
      fallbackBoss(monster, top, exposed);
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
    if (swordSheet.complete && swordSheet.naturalWidth) return;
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
    box(x - 1, y - 9, 2, 12, '#5d3e32');
    box(x - 6, y - 10, 12, 7, '#d2a96d');
    box(x - 3, y - 8, 6, 1, '#795142');
  }

  return {use(context) { ctx = context; }, box, oval, antonio, hero, loki, mage, lantern, firefly, item,
    brambles, raisedBridge, bonusChest, cell, plate, block, leapStone, projectile, bow, foe, boss, sword, sign};
})();
