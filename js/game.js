const tileSize = 16;
const view = {w: 320, h: 208};
const maxHealth = 5;
const $ = selector => document.querySelector(selector);
const panel = $('#panel');
const veil = $('#veil');
const saveName = 'lari-v15-checkpoint';
const journalName = 'lari-v14-extras';
const legacyVictory = 'lari-v11-victory';
const reunionIndex = chapters.length;
const completedIndex = reunionIndex + 1;
const albusIndex = chapters.findIndex(chapter => chapter.mage);
const miranteIndex = chapters.findIndex(chapter => chapter.boss);
const keyMap = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right'
};
const keyboard = new Set();
const touches = new Map();
const canvas = document.querySelector('canvas');
const portrait = matchMedia('(max-width: 650px) and (orientation: portrait)');
const handheldLandscape = matchMedia('(orientation: landscape) and (max-height: 560px)');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const swordMoves = [
  {windup: .07, active: .13, end: .28, reach: 31, advance: 8, from: -1.35, to: 1.30},
  {windup: .065, active: .14, end: .27, reach: 34, advance: 9, from: 1.42, to: -1.38},
  {windup: .11, active: .19, end: .41, reach: 40, advance: 10, from: -2.85, to: 2.85}
];
let drag;
const screen = {mode: 'title', index: 0, time: 0};
const camera = {x: 0, y: 0};
let journey, level, hero, dog;

function point([x, y]) {
  return {x: (x + .5) * tileSize, y: (y + .5) * tileSize};
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function direction(a, b) {
  const length = distance(a, b) || 1;
  return {x: (b.x - a.x) / length, y: (b.y - a.y) / length};
}

function clamp(number, min, max) {
  return Math.max(min, Math.min(max, number));
}

function readSave() {
  try {
    const value = localStorage.getItem(saveName);
    if (value !== null) {
      const index = Number(value);
      return Number.isInteger(index) && index >= 0 && index <= completedIndex ? index : null;
    }
    const v14 = localStorage.getItem('lari-v14-checkpoint');
    if (v14 !== null) return [0, 1, 2, 3, 4, 5, 6, 7, miranteIndex, reunionIndex, completedIndex][Number(v14)] ?? null;
    const previous = localStorage.getItem('lari-v13-checkpoint');
    if (previous !== null) return [0, 1, 3, 5, 6, miranteIndex, reunionIndex, completedIndex][Number(previous)] ?? null;
    const old = localStorage.getItem('lari-v12-chapter');
    if (old !== null) return [0, 1, 3, 3, 6, miranteIndex, reunionIndex, completedIndex][Number(old)] ?? null;
    return localStorage.getItem(legacyVictory) === '1' ? completedIndex : null;
  } catch {
    return null;
  }
}

function save(index) {
  try {
    localStorage.setItem(saveName, String(index));
  } catch {
    // Storage is optional when the browser blocks it.
  }
}

function newJournal() {
  return {collection: new Set(), bow: false, weapon: 'sword'};
}

function readJournal() {
  const journal = newJournal();
  try {
    const saved = JSON.parse(localStorage.getItem(journalName) || '{}');
    if (Array.isArray(saved.collection)) journal.collection = new Set(saved.collection.filter(id => Object.hasOwn(souvenirs, id)));
    journal.bow = saved.bow === true;
    journal.weapon = journal.bow && saved.weapon === 'bow' ? 'bow' : 'sword';
  } catch {
    // Storage is optional when the browser blocks it.
  }
  return journal;
}

function saveJournal() {
  const {collection, bow, weapon} = journey.journal;
  try {
    localStorage.setItem(journalName, JSON.stringify({collection: [...collection], bow, weapon}));
  } catch {
    // The equipment and collection remain available during the current session.
  }
}

function makeLevel(index, journal = journey?.journal || readJournal(), freed = false) {
  journey = createJourney(index, journal, freed);
  const start = journey.areas[index].start;
  hero = {...start, hp: maxHealth, facing: {x: 0, y: -1}, swing: null,
    combo: 0, comboTime: 0, impact: 0, hitPause: 0, invincible: 0, dodge: 0, dodgeCooldown: 0,
    air: 0, shotCooldown: 0};
  dog = {x: hero.x + 12, y: hero.y + 5, route: [], refresh: 0};
  selectArea(journey.areas[index]);
  journey.areas.forEach(area => engine.paintTerrain(area));
  setCamera(1);
}

function selectArea(area) {
  level = area;
  screen.index = area.index;
  $('.game').dataset.scene = area.chapter.style;
  sound.scene(area.chapter.track);
}

function followRegion() {
  const area = journey.rows[Math.floor(hero.y / tileSize)];
  if (!area || area === level) return;
  selectArea(area);
  if (area.index > journey.checkpoint) {
    journey.checkpoint = area.index;
    hero.hp = Math.min(maxHealth, hero.hp + 2);
    save(area.index);
  }
}

function clearInput() {
  keyboard.clear();
  touches.clear();
  drag = undefined;
}

function setMode(mode) {
  screen.mode = mode;
  $('.game').dataset.mode = mode;
  const playing = mode === 'play';
  $('#hud').hidden = !playing;
  $('#controls').hidden = !playing;
  if (playing && screen.dialogueAnchor) {
    screen.dialogueAnchor = null;
    setCamera(1);
  }
  $('.wordmark').hidden = mode === 'title' || mode === 'prologue';
  panel.hidden = playing || mode === 'transition';
  panel.className = 'overlay';
  panel.classList.toggle('cover-overlay', mode === 'title');
  panel.removeAttribute('role');
  panel.removeAttribute('aria-label');
  panel.removeAttribute('aria-modal');
  clearInput();
}

function card(title, text, actions, heading = 'h2') {
  panel.replaceChildren();
  panel.scrollTop = 0;
  const content = document.createElement('article');
  content.className = 'card';
  const h = document.createElement(heading);
  h.textContent = title;
  if (heading === 'h1') {
    const logo = new Image();
    logo.className = 'title-logo';
    logo.alt = title;
    logo.addEventListener('error', () => { h.textContent = title; }, {once: true});
    logo.src = 'assets/art/the-legend-of-lari-logo.webp';
    h.replaceChildren(logo);
  }
  content.append(h);
  if (text) {
    const p = document.createElement('p');
    p.className = 'intro';
    p.textContent = text;
    content.append(p);
  }
  for (const [label, run, secondary, style] of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.classList.toggle('secondary', Boolean(secondary));
    if (style) button.classList.add(style);
    button.addEventListener('click', run);
    content.append(button);
  }
  panel.append(content);
  content.querySelector('button')?.focus({preventScroll: true});
  return content;
}

function title() {
  makeLevel(0);
  setMode('title');
  sound.unlock();
  const saved = readSave();
  const actions = [['Iniciar jogo', startPrologue, false, 'start-game']];
  if (saved >= reunionIndex) actions.push(['Voltar ao reencontro', () => enter(saved), true]);
  else if (saved !== null) actions.push(['Continuar aventura', () => enter(saved), true]);
  card('The Legend of Lari', '', actions, 'h1');
  preloadFirstSlide();
}

function enter(index, newGame = false) {
  if (screen.mode === 'transition') return;
  sound.unlock();
  setMode('transition');
  engine.stopTweens();
  const fade = {opacity: 0};
  const paint = () => { veil.style.opacity = fade.opacity; };
  veil.style.opacity = 0;
  const duration = motion.matches ? 1 : 210;
  engine.tween(fade, {opacity: 1, duration, ease: 'Quad.InOut', onUpdate: paint, onComplete: () => {
      const destination = Math.min(index, reunionIndex);
      const freed = destination === reunionIndex && readSave() === completedIndex;
      save(freed ? completedIndex : destination);
      makeLevel(destination, newGame ? newJournal() : journey?.journal || readJournal(), freed);
      if (newGame) saveJournal();
      setMode('play');
      updateHud();
      engine.tween(fade, {opacity: 0, duration, ease: 'Quad.InOut', onUpdate: paint});
    }});
}

function speak(speaker, line, anchor, actions) {
  setMode('dialogue');
  panel.classList.add('dialogue-overlay');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Fala de ' + speaker);
  panel.style.setProperty('--speaker-x', clamp((anchor.x - camera.x) / view.w * 100, 17, 83) + '%');

  const bubble = document.createElement('article');
  bubble.className = 'speech';
  const name = document.createElement('strong');
  name.className = 'speaker';
  name.textContent = speaker;
  const text = document.createElement('p');
  text.className = 'speech-line';
  text.textContent = line;
  const choices = document.createElement('div');
  choices.className = 'speech-actions';
  for (const [label, run, secondary] of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    const advance = label === 'Continuar';
    button.textContent = advance ? '>' : label;
    if (advance) {
      button.classList.add('dialogue-next');
      button.setAttribute('aria-label', label);
    }
    button.classList.toggle('secondary', Boolean(secondary));
    button.addEventListener('click', run);
    choices.append(button);
  }
  bubble.append(name, text, choices);
  const person = speaker.startsWith('Mago Albus') ? 'albus' :
    speaker === 'Monstro da Saudade' ? 'monstro' :
      speaker === 'Antonio' ? 'antonio' : speaker === 'Lari' ? 'lari' : null;
  if (person) {
    const conversation = document.createElement('div');
    conversation.className = 'conversation';
    const cast = document.createElement('div');
    cast.className = 'conversation-cast';
    const image = new Image();
    const portrait = person === 'lari' && !level.antonio ? 'lari-atenta' : person;
    image.src = 'assets/scenery/retrato-' + portrait + '.webp';
    image.alt = '';
    image.className = 'conversation-portrait';
    cast.append(image);
    conversation.append(cast, bubble);
    panel.classList.add('conversation-overlay');
    panel.replaceChildren(conversation);
    screen.dialogueAnchor = anchor;
    setCamera(1);
  } else {
    panel.replaceChildren(bubble);
  }
  choices.firstElementChild?.focus({preventScroll: true});
  return text;
}

function meetAntonio() {
  save(completedIndex);
  speak('Antonio', 'Eu sabia que você viria.', level.antonio, [
    ['Continuar', () => speak('Lari', 'Besta. Desde o nosso primeiro encontro, em 29 de outubro, eu sabia que você valia a aventura.', hero, [
      ['Abrir a carta', letter]
    ])]
  ]);
}

function letter() {
  setMode('letter');
  panel.classList.add('letter-overlay');
  const content = document.createElement('blockquote');
  content.className = 'letter';
  content.textContent = 'A vida é bem melhor do seu lado! Eu te amo. ♥';
  const actions = document.createElement('div');
  actions.className = 'ending-actions';
  for (const [label, run] of [
    ['Lembranças · ' + journey.journal.collection.size + '/' + Object.keys(souvenirs).length, collectionBook],
    ['Explorar trilha', () => setMode('play')], ['Jogar novamente', startPrologue]
  ]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', run);
    actions.append(button);
  }
  panel.replaceChildren(content, actions);
  actions.firstElementChild.focus({preventScroll: true});
}

function collectionBook() {
  const found = journey.journal.collection;
  const book = card('Lembranças da aventura', found.size + ' de ' + Object.keys(souvenirs).length + ' encontradas.', [
    ['Voltar à carta', letter]
  ]);
  const list = document.createElement('ul');
  list.className = 'souvenir-list';
  for (const [id, souvenir] of Object.entries(souvenirs)) {
    const row = document.createElement('li');
    const mark = document.createElement('span');
    const caption = document.createElement('div');
    const name = document.createElement('strong');
    const detail = document.createElement('small');
    const collected = found.has(id);
    mark.textContent = collected ? souvenir.icon : '◇';
    mark.setAttribute('aria-hidden', 'true');
    name.textContent = collected ? souvenir.name : 'Lembrança escondida';
    if (collected) detail.textContent = souvenir.detail;
    caption.append(name, detail);
    row.append(mark, caption);
    list.append(row);
  }
  book.insertBefore(list, book.querySelector('button'));
}

function tileAt(x, y) {
  return worldTile(journey, Math.floor(x / tileSize), Math.floor(y / tileSize));
}

function blocked(x, y, radius = 4) {
  for (const dx of [-radius, radius]) {
    for (const dy of [-radius, radius]) {
      const kind = tileAt(x + dx, y + dy);
      if (!kind || kind === '#' || kind === '~') return true;
    }
  }
  return false;
}

function move(actor, dx, dy) {
  if (!blocked(actor.x + dx, actor.y)) actor.x += dx;
  if (!blocked(actor.x, actor.y + dy)) actor.y += dy;
}

function pathTo(from, to) {
  const node = position => journey.graph.grid[Math.floor(position.x / tileSize)]?.[Math.floor(position.y / tileSize)];
  const start = node(from);
  const end = node(to);
  if (!start || !end || start === end) return [];
  const route = astar.search(journey.graph, start, end);
  // This version of javascript-astar does not reset the starting node between searches.
  journey.graph.markDirty(start);
  return route.map(({x, y}) => point([x, y]));
}

function follow(actor, target, speed, dt) {
  actor.refresh -= dt;
  if (actor.refresh <= 0) {
    actor.route = pathTo(actor, target);
    actor.refresh = .3;
  }
  const waypoint = actor.route[0];
  if (waypoint && distance(actor, waypoint) < 6) actor.route.shift();
  const next = actor.route[0] || target;
  const heading = direction(actor, next);
  const step = Math.min(distance(actor, next), speed * dt);
  const {x, y} = actor;
  move(actor, heading.x * step, heading.y * step);
  actor.moving = actor.x !== x || actor.y !== y;
  if (actor.moving) actor.facing = {x: (actor.x - x) / step, y: (actor.y - y) / step};
}

function particles(x, y, color) {
  for (let i = 0; i < 9; i++) {
    const angle = i * Math.PI * 2 / 9;
    level.sparks.push({x, y, vx: Math.cos(angle) * 36, vy: Math.sin(angle) * 36, color, life: .35});
  }
}

function damage(source) {
  if (hero.invincible > 0 || screen.mode !== 'play') return;
  hero.hp--;
  hero.invincible = 1.0;
  const push = direction(source, hero);
  move(hero, push.x * 9, push.y * 9);
  sound.effect('hit');
  particles(hero.x, hero.y - 6, '#fc919e');
  if (hero.hp > 0) return;
  setMode('failed');
  card('Tentar de novo?', 'Você retorna à entrada deste capítulo.', [
    ['Tentar novamente', () => enter(screen.index)], ['Voltar ao início', title, true]
  ]);
}

function swingAngle(swing, time) {
  const progress = clamp((time - swing.windup) / swing.active, 0, 1);
  const eased = progress * progress * (3 - 2 * progress);
  return swing.from + (swing.to - swing.from) * eased;
}

function withinSwing(target, range, from, to) {
  const gap = distance(hero, target);
  if (gap > range) return false;
  const angle = direction(hero, target);
  const relative = Math.atan2(hero.facing.x * angle.y - hero.facing.y * angle.x,
    hero.facing.x * angle.x + hero.facing.y * angle.y);
  if (gap > 9 && (relative < Math.min(from, to) - .40 || relative > Math.max(from, to) + .40)) return false;
  return lineClear(hero, target);
}

function lineClear(from, to) {
  const gap = distance(from, to);
  const heading = direction(from, to);
  for (let step = 4; step < gap; step += 4) {
    if (blocked(from.x + heading.x * step, from.y + heading.y * step, 0)) return false;
  }
  return true;
}

function attack() {
  if (screen.mode !== 'play' || hero.dodge > 0 || hero.leap) return;
  if (journey.journal.weapon === 'bow') {
    fireArrow();
    return;
  }
  if (hero.swing) {
    if (hero.swing.time > hero.swing.windup) hero.swing.queued = true;
    return;
  }
  const index = hero.comboTime > 0 ? hero.combo : 0;
  hero.swing = {...swordMoves[index], index, time: 0, queued: false, hits: new Set()};
}

function switchWeapon() {
  if (screen.mode !== 'play' || !journey.journal.bow || hero.leap) return;
  journey.journal.weapon = journey.journal.weapon === 'bow' ? 'sword' : 'bow';
  hero.swing = null;
  hero.comboTime = 0;
  saveJournal();
}

function fireArrow() {
  if (hero.shotCooldown > 0) return;
  hero.shotCooldown = .40;
  level.arrows.push({
    x: hero.x + hero.facing.x * 9, y: hero.y + hero.facing.y * 9,
    vx: hero.facing.x * 173, vy: hero.facing.y * 173, life: .85
  });
  sound.effect('bow');
}

function updateSwing(dt) {
  const swing = hero.swing;
  if (!swing) return;
  const before = swing.time;
  swing.time += dt;
  const activeDelta = clamp(swing.time - swing.windup, 0, .075) - clamp(before - swing.windup, 0, .075);
  if (activeDelta > 0) {
    const advance = swing.advance * activeDelta / .075;
    move(hero, hero.facing.x * advance, hero.facing.y * advance);
  }
  if (before < swing.windup && swing.time >= swing.windup) sound.effect(swing.index === 2 ? 'finish' : 'sword');
  if (swing.time >= swing.windup && before < swing.windup + swing.active) {
    strike(swing, swingAngle(swing, before), swingAngle(swing, swing.time));
  }
  if (swing.time < swing.end) return;
  hero.swing = null;
  hero.combo = (swing.index + 1) % swordMoves.length;
  hero.comboTime = .44;
  if (swing.queued) attack();
}

function strike(swing, from, to) {
  const hits = (target, range = swing.reach) =>
    !swing.hits.has(target) && withinSwing(target, range, from, to);
  for (const item of level.items) {
    if ((item.kind === 'crystal' || item.kind === 'rope') && !item.active && hits(item)) {
      swing.hits.add(item);
      collect(item);
    }
  }
  for (const enemy of level.foes) {
    if (enemy.hp <= 0 || !hits(enemy)) continue;
    swing.hits.add(enemy);
    if (enemy.shield) {
      if (swing.index < 2) {
        particles(enemy.x, enemy.y - 9, '#a7d3e4');
        sound.effect('locked');
        continue;
      }
      enemy.shield = false;
      enemy.attackTimer = -.7;
    }
    enemy.hp = Math.max(0, enemy.hp - (swing.index === 2 ? 2 : 1));
    enemy.flash = .18;
    hero.impact = .12;
    hero.hitPause = swing.index === 2 ? .06 : .035;
    const push = direction(hero, enemy);
    const knockback = swing.index === 2 ? 16 : 7;
    move(enemy, push.x * knockback, push.y * knockback);
    particles(enemy.x, enemy.y - 6, swing.index === 2 ? '#ffd788' : '#d4fff0');
    if (!enemy.hp && hero.hp < maxHealth && !level.items.some(item => item.kind === 'heal' && !item.active)) {
      level.items.push({x: enemy.x, y: enemy.y, kind: 'heal', active: false});
    }
  }
  checkGoal();
  const monster = level.boss;
  if (!monster || monster.hp <= 0 || !hits(monster, swing.reach + 6)) return;
  swing.hits.add(monster);
  if (monster.phase !== 'recover') {
    sound.effect('locked');
    return;
  }
  damageBoss(monster, swing.index === 2 ? 2 : 1);
}

function damageBoss(monster, amount) {
  monster.hp = Math.max(0, monster.hp - amount);
  monster.flash = .15;
  hero.impact = .16;
  hero.hitPause = .055;
  particles(monster.x, monster.y - 12, '#fff0a6');
  if (monster.hp <= 0) {
    level.shots = [];
    monster.complaining = true;
    speak('Monstro da Saudade', 'Perdi?! Que desaforo. E eu que ensaiei aquela entrada a noite toda! O Antonio está preso atrás do mirante.', monster, [
      ['Continuar', () => speak('Lari', 'Da próxima vez, ensaia pedir licença.', hero, [
        ['Continuar', () => {
          monster.complaining = false;
          finishRegion('O monstro caiu. Siga para a prisão e liberte o Antonio.');
          setMode('play');
        }]
      ])]
    ]);
  }
}

function collect(item) {
  item.active = true;
  sound.effect('pick');
  particles(item.x, item.y - 5, '#ffdda0');
  if (item.kind === 'heal') {
    hero.hp = Math.min(hero.hp + 1, maxHealth);
    return;
  }
  level.count++;
  checkGoal();
}

function pushBlock(block) {
  if (level.cleared) return;
  const dx = block.x - hero.x;
  const dy = block.y - hero.y;
  if (Math.hypot(dx, dy) < 6) return;
  const horizontal = Math.abs(dx) >= Math.abs(dy);
  const x = block.x + (horizontal ? Math.sign(dx) * tileSize : 0);
  const y = block.y + (horizontal ? 0 : Math.sign(dy) * tileSize);
  if (Math.floor(y / tileSize) <= level.top + 3 ||
    Math.floor(y / tileSize) >= level.top + level.chapter.height - 1 || blocked(x, y, 5)) {
    sound.effect('locked');
    return;
  }
  block.x = x;
  block.y = y;
  refreshRoutes(journey);
  dog.refresh = 0;
  if (level.plates.every(plate => level.blocks.some(other => distance(other, plate) < 1))) {
    finishRegion();
  } else if (level.plates.some(plate => distance(block, plate) < 1)) {
    particles(x, y - 5, '#ffe18b');
    sound.effect('pick');
  } else {
    sound.effect('push');
  }
}

function resetBlocks() {
  if (level.cleared) return;
  level.chapter.blocks.forEach(([x, y], index) => {
    Object.assign(level.blocks[index], point([x, level.top + y]));
  });
  refreshRoutes(journey);
  dog.refresh = 0;
  sound.effect('push');
}

function startLeap(stone) {
  hero.swing = null;
  hero.dodge = 0;
  hero.leap = {from: {x: hero.x, y: hero.y}, to: stone.outlet, dogFrom: {x: dog.x, y: dog.y}, time: 0};
  hero.facing = direction(hero, stone.outlet);
  sound.effect('jump');
}

function updateLeap(dt) {
  const leap = hero.leap;
  leap.time = Math.min(.46, leap.time + dt);
  const progress = leap.time / .46;
  hero.x = leap.from.x + (leap.to.x - leap.from.x) * progress;
  hero.y = leap.from.y + (leap.to.y - leap.from.y) * progress;
  hero.air = Math.sin(progress * Math.PI) * 20;
  dog.x = leap.dogFrom.x + (leap.to.x + 10 - leap.dogFrom.x) * progress;
  dog.y = leap.dogFrom.y + (leap.to.y - leap.dogFrom.y) * progress;
  dog.air = Math.sin(progress * Math.PI) * 12;
  dog.facing = hero.facing;
  dog.moving = true;
  if (progress >= 1) {
    hero.leap = null;
    hero.air = dog.air = 0;
    dog.refresh = 0;
    particles(hero.x, hero.y, '#afdbcb');
    if (leap.to.y < leap.from.y) finishRegion();
  }
}

function remainingFoes() {
  return level.foes.filter(enemy => enemy.hp > 0).length;
}

function checkGoal() {
  if (level.cleared) return;
  const ready = level.count === (level.chapter.items?.length || 0);
  if (level.chapter.clearFoes && ready && !remainingFoes()) finishRegion();
  if (level.chapter.bridge && ready) finishRegion();
  if (level.chapter.clearItems && ready) finishRegion();
}

function nearby() {
  const bonus = level.bonus && !journey.journal.collection.has(level.bonus.id) ? level.bonus : null;
  const equipment = journey.journal.bow ? null : level.equipment;
  const finale = level.cellOpen ? level.antonio : level.cell;
  const vent = level.cellKey || dog.task ? null : level.vent;
  const blocks = level.cleared ? [] : level.blocks;
  const digs = dog.task ? [] : level.digs.filter(dig => !dig.active);
  return [...(level.cleared ? [] : level.signs), level.mage, finale, vent, bonus, equipment, ...blocks, ...level.leaps, ...digs]
    .filter(target => target && distance(hero, target) < (target.kind === 'leap' ? 15 : 22))
    .sort((a, b) => distance(hero, a) - distance(hero, b))[0];
}

function canDodge() {
  return journey.checkpoint > albusIndex || journey.areas[albusIndex].cleared;
}

function dodge() {
  if (screen.mode !== 'play' || !canDodge() || hero.dodgeCooldown > 0 || hero.leap) return;
  hero.swing = null;
  hero.dodge = .17;
  hero.dodgeCooldown = .47;
  hero.invincible = Math.max(hero.invincible, .21);
  particles(hero.x, hero.y, '#e8d8aa');
}

function interact() {
  if (screen.mode !== 'play' || hero.leap || dog.task) return;
  const target = nearby();
  if (!target) {
    dodge();
    return;
  }
  switch (target.kind) {
    case 'sign':
      resetBlocks();
      break;
    case 'mage':
      if (!level.cleared) {
        speak('Mago Albus', 'O Monstro da Saudade passou por aqui. Antes de ir atrás dele, quero ver se você sabe escapar de um ataque.', target, [
          ['Continuar', askDodge]
        ]);
      } else if (!level.quizReward) {
        speak('Mago Albus', 'Quer responder ao meu desafio antes de seguir?', target, [
          ['Responder ao desafio', ask], ['Seguir viagem', () => setMode('play'), true]
        ]);
      } else {
        speak('Mago Albus', 'O caminho continua ao norte. Confie no Loki!', target, [['Continuar', () => setMode('play')]]);
      }
      break;
    case 'antonio':
      meetAntonio();
      break;
    case 'cell':
      if (!level.cellKey) {
        sound.effect('locked');
        break;
      }
      if (level.gateOpening) break;
      level.gateOpening = true;
      sound.effect('key');
      break;
    case 'vent':
      dog.task = {area: level, target, path: [target, level.prisonKey, target], step: 0};
      sound.effect('pick');
      break;
    case 'dig':
      dog.task = {area: level, target, path: [target], step: 0, digTime: .55};
      sound.effect('pick');
      break;
    case 'bonus':
      journey.journal.collection.add(target.id);
      saveJournal();
      particles(target.x, target.y - 6, '#ffd88d');
      sound.effect('key');
      break;
    case 'equipment':
      journey.journal.bow = true;
      journey.journal.weapon = 'bow';
      hero.swing = null;
      saveJournal();
      particles(target.x, target.y - 6, '#ffd88d');
      sound.effect('key');
      break;
    case 'block':
      pushBlock(target);
      break;
    case 'leap':
      startLeap(target);
      break;
  }
}

function askDodge() {
  const [question, answers, correct] = dodgeQuestions[level.dodgeQuestion];
  const line = speak('Mago Albus', question, level.mage, answers.map((answer, index) => [answer, () => {
    if (index !== correct) {
      line.textContent = 'Pense mais um pouco. ' + question;
      sound.effect('locked');
      return;
    }
    sound.effect('pick');
    level.dodgeQuestion++;
    if (level.dodgeQuestion < dodgeQuestions.length) {
      askDodge();
      return;
    }
    speak('Mago Albus', 'Pronto, Lari. No celular, B faz você rolar quando não há nada por perto para interagir. No teclado, use Shift.', level.mage, [
      ['Continuar', () => { finishRegion(); setMode('play'); }]
    ]);
  }]));
  line.setAttribute('aria-live', 'polite');
}

function ask() {
  const [question, answers, correct] = quizData[level.quiz];
  let line;
  const actions = answers.map((answer, index) => [answer, () => {
    if (index !== correct) {
      line.textContent = 'Tente outra vez. ' + question;
      sound.effect('locked');
      return;
    }
    sound.effect('pick');
    level.quiz++;
    if (level.quiz === 1) {
      speak('Mago Albus', 'Isso mesmo! Vocês se encontraram em 29 de outubro, 29/10.', level.mage, [
          ['Continuar', ask]
      ]);
    } else if (level.quiz < quizData.length) ask();
    else {
      speak('Mago Albus', 'Você acertou, Lari. Descanse um pouco antes de seguir.', level.mage, [
        ['Recuperar corações', () => {
          level.quizReward = true;
          hero.hp = maxHealth;
          sound.effect('key');
          setMode('play');
        }]
      ]);
    }
  }]);
  actions.push(['Conversar depois', () => setMode('play'), true]);
  line = speak('Mago Albus · ' + (level.quiz + 1) + '/' + quizData.length, question, level.mage, actions);
  line.setAttribute('aria-live', 'polite');
}

function updateBoss(dt) {
  const boss = level.boss;
  if (!boss || boss.hp <= 0) return;
  boss.timer -= dt;
  boss.flash = Math.max(0, boss.flash - dt);
  switch (boss.phase) {
    case 'wait':
      if (distance(hero, boss) < 110) {
        boss.phase = 'hunt';
        boss.timer = 1.15;
      }
      break;
    case 'hunt': {
      if (distance(boss, hero) > 29) {
        const heading = direction(boss, hero);
        const speed = boss.hp <= 4 ? 53 : 38;
        move(boss, heading.x * speed * dt, heading.y * speed * dt);
      }
      if (boss.timer <= 0) {
        boss.phase = 'warn';
        boss.timer = boss.hp <= 4 ? .60 : .85;
        boss.target = {x: hero.x, y: hero.y};
      }
      break;
    }
    case 'warn':
      if (boss.timer <= 0) {
        boss.phase = 'burst';
        boss.timer = .23;
        const count = boss.hp <= 4 ? 8 : 5;
        const aim = Math.atan2(boss.target.y - boss.y, boss.target.x - boss.x);
        for (let i = 0; i < count; i++) {
          const angle = aim + i * Math.PI * 2 / count;
          level.shots.push({x: boss.x, y: boss.y, vx: Math.cos(angle) * 95, vy: Math.sin(angle) * 95, life: 1.5});
        }
      }
      break;
    case 'burst':
      if (distance(hero, boss.target) < 38) damage(boss.target);
      if (boss.timer <= 0) {
        boss.phase = 'recover';
        boss.timer = 1.65;
      }
      break;
    case 'recover':
      if (boss.timer <= 0) {
        boss.phase = 'hunt';
        boss.timer = boss.hp <= 4 ? .9 : 1.3;
      }
      break;
  }
}

function updateProjectiles(dt) {
  function fly(shot, overWater = false) {
    shot.life -= dt;
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    const tile = tileAt(shot.x, shot.y);
    return shot.life > 0 && tile && tile !== '#' && (overWater || tile !== '~');
  }
  level.shots = level.shots.filter(shot => {
    if (!fly(shot)) return false;
    if (distance(hero, shot) < 9) {
      damage(shot);
      return false;
    }
    return true;
  });
  level.arrows = level.arrows.filter(arrow => {
    if (!fly(arrow, true)) return false;
    const target = level.targets.find(target => !target.active && distance(target, arrow) < 9);
    if (target) {
      target.active = true;
      particles(target.x, target.y, '#ffd787');
      if (level.targets.every(target => target.active)) finishRegion();
      else sound.effect('pick');
      return false;
    }
    const enemy = level.foes.find(foe => foe.hp > 0 && distance(foe, arrow) < 10);
    if (enemy) {
      if (enemy.shield) {
        sound.effect('locked');
      } else {
        enemy.hp--;
        enemy.flash = .17;
        particles(enemy.x, enemy.y - 6, '#ffe0a0');
        checkGoal();
      }
      return false;
    }
    const boss = level.boss;
    if (boss?.hp > 0 && distance(boss, arrow) < 16) {
      if (boss.phase === 'recover') damageBoss(boss, 1);
      else sound.effect('locked');
      return false;
    }
    return true;
  });
}

function updateArcher(enemy, dt) {
  if (enemy.attackTimer > 0) {
    enemy.attackTimer -= dt;
    if (enemy.attackTimer <= 0) {
      const aim = enemy.aim;
      level.shots.push({x: enemy.x, y: enemy.y, vx: aim.x * 111, vy: aim.y * 111, life: 1.2, arrow: true});
      enemy.attackTimer = -1.0;
    }
    return true;
  }
  enemy.attackTimer = Math.min(0, enemy.attackTimer + dt);
  if (distance(enemy, hero) > 122 || !lineClear(enemy, hero)) return false;
  if (enemy.attackTimer === 0) {
    enemy.aim = direction(enemy, hero);
    enemy.attackTimer = .58;
  }
  return true;
}

function updateGuard(enemy, dt) {
  if (enemy.attackTimer > 0) {
    enemy.attackTimer -= dt;
    if (enemy.attackTimer <= 0) {
      enemy.attackTimer = -.9;
      if (distance(enemy, hero) < 23) damage(enemy);
    }
    return true;
  }
  enemy.attackTimer = Math.min(0, enemy.attackTimer + dt);
  if (enemy.attackTimer === 0 && distance(enemy, hero) < 19) {
    enemy.attackTimer = .43;
    return true;
  }
  return false;
}

function updateLoki(dt) {
  dog.moving = false;
  const task = dog.task;
  if (!task) {
    if (distance(dog, hero) > 16) follow(dog, hero, 84, dt);
    return;
  }
  const {target, area} = task;
  const waypoint = task.path[task.step];
  if (waypoint && distance(dog, waypoint) > 2) {
    const step = Math.min(distance(dog, waypoint), 105 * dt);
    dog.facing = direction(dog, waypoint);
    dog.x += dog.facing.x * step;
    dog.y += dog.facing.y * step;
    dog.moving = true;
    return;
  }
  if (waypoint) {
    task.step++;
    if (waypoint === area.prisonKey) {
      dog.carrying = true;
      sound.effect('pick');
    }
    if (task.step < task.path.length) return;
  }
  if (target.kind === 'dig') {
    task.digTime -= dt;
    dog.moving = true;
    if (task.digTime > 0) return;
    target.active = true;
    if (area === level) particles(target.x, target.y, '#ffd787');
    if (area.digs.every(dig => dig.active)) finishRegion(area);
    else sound.effect('pick');
  } else {
    dog.carrying = false;
    area.cellKey = true;
    sound.effect('key');
  }
  dog.task = null;
  dog.refresh = 0;
}

function trapPhase(trap) {
  const cycle = (screen.time + trap.offset) % 2.4;
  return cycle < 1.1 ? 'rest' : cycle < 1.8 ? 'warn' : 'fire';
}

function update(dt) {
  if (hero.hitPause > 0) {
    hero.hitPause -= dt;
    return;
  }
  if (hero.leap) {
    updateLeap(dt);
    setCamera(1 - Math.exp(-dt * 10));
    return;
  }
  const held = [...touches.values()];
  const pressed = name => keyboard.has(name) || held.includes(name);
  const dx = drag?.dx || Number(pressed('right')) - Number(pressed('left'));
  const dy = drag?.dy || Number(pressed('down')) - Number(pressed('up'));
  hero.moving = Boolean(dx || dy);
  if (hero.dodge > 0) {
    move(hero, hero.facing.x * 224 * dt, hero.facing.y * 224 * dt);
  } else if (hero.moving) {
    const length = Math.hypot(dx, dy);
    const liveFacing = {x: dx / length, y: dy / length};
    if (!hero.swing) hero.facing = liveFacing;
    const speed = hero.swing ? 32 : 88;
    move(hero, liveFacing.x * speed * dt, liveFacing.y * speed * dt);
  }
  for (const timer of ['comboTime', 'impact', 'invincible', 'dodge', 'dodgeCooldown', 'shotCooldown']) {
    hero[timer] = Math.max(0, hero[timer] - dt);
  }
  followRegion();
  updateSwing(dt);
  if (screen.mode !== 'play') return;
  updateLoki(dt);
  if (level.gateOpening && !level.cellOpen) {
    level.gateLift = Math.min(1, level.gateLift + dt * 2.4);
    if (level.gateLift === 1) {
      level.cellOpen = true;
      refreshRoutes(journey);
      dog.refresh = 0;
    }
  }
  for (const trap of level.traps) {
    if (trapPhase(trap) === 'fire' && Math.abs(hero.y - trap.y) < 10 && Math.abs(hero.x - trap.x) < 25) damage(trap);
  }
  if (level.traps.length && hero.y < (level.top + 7) * tileSize) finishRegion();
  for (const item of level.items) {
    if (!item.active && item.kind !== 'crystal' && item.kind !== 'rope' && distance(item, hero) < 13) collect(item);
  }
  for (const enemy of level.foes) {
    if (enemy.hp <= 0) continue;
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.moving = false;
    if (enemy.kind === 'guard' && updateGuard(enemy, dt)) continue;
    if (enemy.kind === 'archer' && updateArcher(enemy, dt)) continue;
    const target = distance(enemy, hero) < 91 ? hero : enemy.home;
    if (distance(enemy, target) > 5) follow(enemy, target, enemy.kind === 'bat' ? 59 : 33, dt);
    if ((enemy.kind === 'shade' || enemy.kind === 'bat') && distance(enemy, hero) < 11) damage(enemy);
  }
  updateBoss(dt);
  updateProjectiles(dt);
  level.sparks = level.sparks.filter(spark => {
    spark.life -= dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    return spark.life > 0;
  });
  setCamera(1 - Math.exp(-dt * 10));
}

function setCamera(weight) {
  const anchor = screen.mode === 'dialogue' ? screen.dialogueAnchor : null;
  const focusX = anchor ? (hero.x + anchor.x) / 2 : hero.x;
  const focusY = anchor ? (hero.y + anchor.y) / 2 : hero.y;
  const x = clamp(focusX - view.w / 2, 0, worldWidth * tileSize - view.w);
  const availableHeight = journey.height * tileSize - view.h;
  const y = availableHeight < 0 ? availableHeight / 2 : clamp(focusY - view.h * (anchor ? .31 : .5), 0, availableHeight);
  camera.x += (x - camera.x) * weight;
  camera.y += (y - camera.y) * weight;
}

function updateHud() {
  const {chapter} = level;
  const health = $('#health');
  if (health.dataset.hp !== String(hero.hp)) {
    health.dataset.hp = hero.hp;
    health.setAttribute('aria-label', hero.hp + ' de ' + maxHealth + ' corações de vida');
    health.replaceChildren(...Array.from({length: maxHealth}, (_, index) => {
      const heart = document.createElement('span');
      heart.textContent = index < hero.hp ? '♥' : '♡';
      heart.classList.toggle('lost', index >= hero.hp);
      return heart;
    }));
  }
  $('#area').textContent = chapter.name;
  let inventory = '';
  if (level.index === 0) inventory = 'Corações ' + level.count + '/8\nSombras ' + (5 - remainingFoes()) + '/5';
  if (chapter.bridge) inventory = 'Cordas ' + level.count + '/2';
  if (chapter.clearFoes && level.index !== 0) inventory = 'Inimigos ' + (level.foes.length - remainingFoes()) + '/' + level.foes.length;
  if (chapter.clearItems) inventory = 'Cristais ' + level.count + '/3';
  if (level.plates.length) inventory = 'Placas ' + level.plates.filter(plate => level.blocks.some(block => distance(plate, block) < 1)).length + '/2';
  if (level.targets.length) inventory = 'Lanternas ' + level.targets.filter(target => target.active).length + '/' + level.targets.length;
  if (level.digs.length) inventory = 'Selos ' + level.digs.filter(dig => dig.active).length + '/' + level.digs.length;
  if (level.boss?.hp > 0 && level.boss.phase !== 'wait') inventory = 'Monstro ' + level.boss.hp + '/' + level.boss.maxHp;
  if ($('#inventory').textContent !== inventory) $('#inventory').textContent = inventory;
  const target = nearby();
  const verbs = {sign: 'Repor', mage: 'Falar', antonio: 'Falar', cell: level.cellKey ? 'Abrir cela' : 'Cela',
    bonus: 'Abrir baú', equipment: 'Abrir baú', block: 'Empurrar', leap: 'Saltar', vent: 'Loki', dig: 'Farejar'};
  $('#interact-label').textContent = target ? verbs[target.kind] || 'Interagir' : canDodge() ? 'Esquiva' : 'Interagir';
  const bowEquipped = journey.journal.weapon === 'bow';
  const attackLabel = $('#attack-label');
  const weapon = bowEquipped ? 'Arco' : 'Espada';
  if (attackLabel.textContent !== weapon) attackLabel.textContent = weapon;
  const gear = $('#equip');
  gear.hidden = !journey.journal.bow;
  if (gear.getAttribute('aria-pressed') !== String(bowEquipped)) {
    gear.textContent = bowEquipped ? '↻ Espada' : '↻ Arco';
    gear.setAttribute('aria-pressed', String(bowEquipped));
  }
}

function drawRegion(area, ctx, actors) {
  const {chapter} = area;
  if (!motion.matches) scenery.ripples(ctx, area.water, screen.time);
  if (chapter.style === 'forest' || chapter.style === 'grove') {
    for (let i = 0; i < 21; i++) {
      const u = 23 + i * 197 % 432;
      const v = area.top * tileSize + 23 + i * 113 % (chapter.height * tileSize - 46);
      if (tileAt(u, v) === '.') art.firefly(u, v, screen.time, i);
    }
  }
  if (area.barrier && !area.cleared) art.brambles(area.barrier.x, area.barrier.y);
  if (chapter.bridge && !area.cleared) {
    const [left, top, width, height] = chapter.bridge;
    const sill = point([left + (width - 1) / 2, area.top + top + height]);
    art.raisedBridge(sill.x, sill.y);
  }
  if (area.boss?.hp > 0 || area.boss?.complaining) art.boss(area.boss, screen.time);
  if (area.cell) art.cell(area.cell.x, area.cell.y, area.gateLift);
  if (area.vent) art.vent(area.vent.x, area.vent.y - tileSize, !area.cellKey, screen.time);
  if (area.prisonKey && !area.cellKey && !dog.carrying) art.key(area.prisonKey.x, area.prisonKey.y, screen.time);
  for (const target of area.targets) art.arrowTarget(target, screen.time);
  for (const trap of area.traps) art.trap(trap, trapPhase(trap), screen.time);
  for (const dig of area.digs) art.dig(dig, screen.time);
  const {collection, bow} = journey.journal;
  if (area.bonus) art.bonusChest(area.bonus.x, area.bonus.y, collection.has(area.bonus.id), screen.time, false);
  if (area.equipment) art.bonusChest(area.equipment.x, area.equipment.y, bow, screen.time, true);
  for (const plate of area.plates) art.plate(plate.x, plate.y, area.blocks.some(block => distance(block, plate) < 1));
  for (const block of area.blocks) actors.push({...block, draw: () => art.block(block.x, block.y)});
  for (const stone of area.leaps) art.leapStone(stone.x, stone.y, screen.time);
  for (const item of area.items) {
    if (!item.active || item.kind === 'crystal') art.item(item.kind, item.x, item.y, screen.time, item.active);
  }
  for (const lantern of area.lanterns) art.lantern(lantern.x, lantern.y, screen.time);
  for (const sign of area.signs) art.sign(sign.x, sign.y);
  if (area.mage) actors.push({...area.mage,
    draw: () => art.mage(area.mage.x, area.mage.y, screen.time, screen.mode === 'dialogue' && area === level)});
  if (area.antonio) actors.push({...area.antonio,
    draw: () => art.antonio(area.antonio.x, area.antonio.y, screen.mode === 'dialogue' && area === level)});
  for (const enemy of area.foes) {
    if (enemy.hp > 0) actors.push({...enemy, draw: () => art.foe(enemy, screen.time)});
  }
  for (const shot of area.shots) {
    if (shot.arrow) art.projectile(shot, '#f5a179');
    else art.oval(shot.x, shot.y, 4, 4, '#ef9be8');
  }
  for (const arrow of area.arrows) art.projectile(arrow, '#f5dfa3');
  for (const spark of area.sparks) art.box(spark.x, spark.y, 2, 2, spark.color);
}

function draw() {
  const x = Math.round(camera.x);
  const y = Math.round(camera.y);
  const shake = motion.matches ? 0 : Math.round(hero.impact * Math.sin(screen.time * 108) * 24);
  const ctx = engine.paintActors(x, y, shake);
  ctx.save();
  ctx.translate(-x - shake, -y);
  const actors = [
    {y: dog.y, draw: () => {
      art.loki(dog.x, dog.y - (dog.air || 0), screen.time, dog.facing || direction(dog, hero), dog.moving);
      if (dog.carrying) art.key(dog.x + dog.facing.x * 6, dog.y - 7, screen.time);
    }},
    {y: hero.y, draw: () => {
      if (hero.dodge > 0 || !hero.invincible || motion.matches || Math.floor(screen.time * 18) % 2) {
        art.hero(hero, screen.time, journey.journal.weapon);
      }
    }}
  ];
  for (const area of journey.areas) {
    if ((area.top + area.chapter.height) * tileSize < y - 36 || area.top * tileSize > y + view.h + 36) continue;
    drawRegion(area, ctx, actors);
  }
  actors.sort((a, b) => a.y - b.y).forEach(actor => actor.draw());
  if (hero.swing) art.sword(hero, motion.matches);
  ctx.restore();
}

function frame(now, delta) {
  const dt = Math.min(delta, .04);
  screen.time = now / 1000;
  if (screen.mode === 'play') {
    update(dt);
    if (screen.mode === 'play') updateHud();
  }
  draw();
}

window.addEventListener('keydown', event => {
  if (screen.mode !== 'play') return;
  if (keyMap[event.code]) {
    event.preventDefault();
    keyboard.add(keyMap[event.code]);
  } else if (event.code === 'Space' && !event.target.closest?.('button')) {
    event.preventDefault();
    if (!event.repeat) attack();
  } else if (event.code === 'KeyE' && !event.repeat) interact();
  else if ((event.code === 'ShiftLeft' || event.code === 'ShiftRight') && !event.repeat) dodge();
  else if (event.code === 'KeyQ' && !event.repeat) switchWeapon();
});
window.addEventListener('keyup', event => keyboard.delete(keyMap[event.code]));
window.addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', clearInput);
canvas.addEventListener('pointerdown', event => {
  if (screen.mode !== 'play' || drag || event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  drag = {id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0};
});
canvas.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const x = event.clientX - drag.x;
  const y = event.clientY - drag.y;
  drag.dx = Math.abs(x) > 9 ? Math.sign(x) : 0;
  drag.dy = Math.abs(y) > 9 ? Math.sign(y) : 0;
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(type, event => {
    if (drag?.id === event.pointerId) drag = undefined;
  });
}
for (const button of document.querySelectorAll('[data-key]')) {
  button.addEventListener('pointerdown', event => {
    button.setPointerCapture(event.pointerId);
    touches.set(event.pointerId, button.dataset.key);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, event => touches.delete(event.pointerId));
  }
}
$('#attack').addEventListener('click', attack);
$('#interact').addEventListener('click', interact);
$('#equip').addEventListener('click', switchWeapon);
sound.bindControl($('#music'));
function resizeView() {
  const world = $('#world');
  const ratio = world.clientWidth && world.clientHeight ? world.clientWidth / world.clientHeight : 224 / 332;
  const height = portrait.matches ? Math.min(360, Math.round(224 / ratio)) :
    handheldLandscape.matches ? Math.min(208, Math.round(worldWidth * tileSize / ratio)) : 208;
  const width = portrait.matches || handheldLandscape.matches ? Math.max(1, Math.round(height * ratio)) : 320;
  if (view.w === width && view.h === height) return;
  view.w = width;
  view.h = height;
  engine.resize(view.w, view.h);
  if (level) setCamera(1);
}
portrait.addEventListener('change', resizeView);
handheldLandscape.addEventListener('change', resizeView);
