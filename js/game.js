const tileSize = 16;
const view = {w: 320, h: 208};
const baseHealth = 5;
const $ = selector => document.querySelector(selector);
const game = $('.game');
const panel = $('#panel');
const veil = $('#veil');
const saveName = 'lari-v15-checkpoint';
const journalName = 'lari-v14-extras';
const legacyVictory = 'lari-v11-victory';
const reunionIndex = chapters.length;
const completedIndex = reunionIndex + 1;
const albusIndex = chapters.findIndex(chapter => chapter.mage);
const gardenIndex = chapters.findIndex(chapter => chapter.equipment?.[0] === 'bow');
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
const appDisplay = matchMedia('(display-mode: standalone)');
const reunionImage = 'assets/prologue/reencontro-abraco.webp';
const pushDuration = .4;
const dodgeDuration = .17;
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
  return {collection: new Set(), secrets: new Set(), discoveries: new Set(), bow: false, weapon: 'sword', waterLow: false, sluiceKey: false, dodgeUnlocked: false};
}

function readJournal() {
  const journal = newJournal();
  try {
    const saved = JSON.parse(localStorage.getItem(journalName) || '{}');
    if (Array.isArray(saved.collection)) journal.collection = new Set(saved.collection.filter(id => Object.hasOwn(souvenirs, id)));
    if (Array.isArray(saved.secrets)) journal.secrets = new Set(saved.secrets.filter(id => Object.hasOwn(souvenirs, id)));
    if (Array.isArray(saved.discoveries)) journal.discoveries = new Set(saved.discoveries.filter(id =>
      ['relay', 'maintenance', 'trailStones', 'orchardTracks', 'maca', 'fita'].includes(id)));
    journal.bow = saved.bow === true;
    journal.weapon = journal.bow && saved.weapon === 'bow' ? 'bow' : 'sword';
    journal.waterLow = saved.waterLow === true;
    journal.sluiceKey = saved.sluiceKey === true;
    journal.dodgeUnlocked = saved.dodgeUnlocked === true;
  } catch {
    // Storage is optional when the browser blocks it.
  }
  return journal;
}

function saveJournal() {
  const {collection, secrets, discoveries, bow, weapon, waterLow, sluiceKey, dodgeUnlocked} = journey.journal;
  try {
    localStorage.setItem(journalName, JSON.stringify({collection: [...collection], secrets: [...secrets],
      discoveries: [...discoveries], bow, weapon, waterLow, sluiceKey, dodgeUnlocked}));
  } catch {
    // The equipment and collection remain available during the current session.
  }
}

function makeLevel(index, journal = journey?.journal || readJournal(), freed = false) {
  const needsBow = index > gardenIndex && !journal.bow;
  const previouslyPassedAlbus = index > albusIndex && !journal.dodgeUnlocked;
  if (needsBow) journal.bow = true;
  if (previouslyPassedAlbus) journal.dodgeUnlocked = true;
  journey = createJourney(index, journal, freed);
  if (needsBow || previouslyPassedAlbus) saveJournal();
  const start = journey.areas[index].start;
  const maxHp = baseHealth + Number(journal.collection.has('coracao'));
  hero = {...start, hp: maxHp, maxHp, facing: {x: 0, y: -1}, swing: null,
    combo: 0, comboTime: 0, hitPause: 0, invincible: 0, dodge: 0, dodgeCooldown: 0, runTime: 0,
    air: 0, shotCooldown: 0};
  dog = {x: hero.x + 12, y: hero.y + 5, route: [], refresh: 0};
  selectArea(journey.areas[index]);
  journey.areas.forEach(area => engine.paintTerrain(area));
  if (index >= miranteIndex) {
    const preload = new Image();
    preload.src = reunionImage;
  }
  setCamera(1);
}

function selectArea(area) {
  if (dog.task && ['dogPlate', 'sluiceVent', 'scentTrail'].includes(dog.task.target.kind)) dog.task = null;
  dog.waiting = null;
  level = area;
  screen.index = area.index;
  $('.game').dataset.scene = area.chapter.style;
  playAreaMusic();
}

function followRegion() {
  const area = journey.rows[Math.floor(hero.y / tileSize)];
  if (!area || area === level) return;
  selectArea(area);
  if (area.index > journey.checkpoint) {
    journey.checkpoint = area.index;
    hero.hp = Math.min(hero.maxHp, hero.hp + 2);
    save(area.index);
  }
}

function crossSidePassage(inputX) {
  const passage = inputX === level.sideIn?.heading ? level.sideIn :
    sideExitOpen(level, journey) && inputX === level.sideOut?.heading ? level.sideOut : null;
  if (!passage || Math.abs(hero.y - passage.y) >= tileSize || Math.abs(hero.x - passage.x) >= 8) return false;
  travelTo(passage.destination, inputX);
  return true;
}

function travelTo(destination, inputX = 0) {
  setMode('transition');
  hero.swing = null;
  hero.dodge = 0;
  hero.runTime = 0;
  const fade = {opacity: 0};
  const duration = motion.matches ? 1 : 115;
  const paint = () => { veil.style.opacity = fade.opacity; };
  engine.tween(fade, {opacity: 1, duration, onUpdate: paint, onComplete: () => {
    hero.x = destination.x;
    hero.y = destination.y;
    if (inputX) hero.facing = {x: inputX, y: 0};
    Object.assign(dog, {x: hero.x - inputX * 7, y: hero.y + (inputX ? 0 : 8), task: null, refresh: 0});
    if (blocked(dog.x, dog.y)) Object.assign(dog, {x: hero.x, y: hero.y});
    followRegion();
    setMode('play');
    setCamera(1);
    updateHud();
    engine.tween(fade, {opacity: 0, duration, onUpdate: paint});
  }});
}

function clearInput() {
  keyboard.clear();
  touches.clear();
  $('.dpad').removeAttribute('data-held');
  drag = undefined;
}

function setMode(mode) {
  screen.mode = mode;
  if (mode !== 'rope-cut') screen.ropeCut = null;
  $('.game').dataset.mode = mode;
  const playing = mode === 'play';
  $('#hud').hidden = !playing;
  $('#controls').hidden = !playing;
  $('#pause').hidden = !playing;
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
    logo.src = 'assets/art/the-legend-of-lari-logo-alinhado.webp';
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

function isAppWindow() {
  return appDisplay.matches || navigator.standalone === true;
}

function isGameFullscreen() {
  return (document.fullscreenElement || document.webkitFullscreenElement) === game;
}

function updateFullscreen() {
  const fullscreen = isGameFullscreen();
  const app = isAppWindow();
  game.classList.toggle('is-fullscreen', fullscreen || app);
  const button = $('.fullscreen-toggle');
  if (button) {
    button.hidden = app;
    button.textContent = fullscreen ? 'Sair da tela cheia' : 'Tela cheia';
  }
  if (fullscreen) {
    const status = $('.fullscreen-status');
    if (status) status.hidden = true;
  }
  requestAnimationFrame(resizeView);
}

async function toggleFullscreen() {
  const status = $('.fullscreen-status');
  if (status) status.hidden = true;
  try {
    if (isGameFullscreen()) {
      if (document.exitFullscreen) await document.exitFullscreen();
      else await document.webkitExitFullscreen();
    } else if (game.requestFullscreen && document.fullscreenEnabled) {
      await game.requestFullscreen({navigationUI: 'hide'});
    } else if (game.webkitRequestFullscreen && document.webkitFullscreenEnabled) {
      await game.webkitRequestFullscreen();
    } else {
      throw new Error('Fullscreen unavailable');
    }
  } catch {
    if (!status?.isConnected) return;
    status.textContent = /iPhone|iPad|iPod/.test(navigator.userAgent) ?
      'No Safari, toque em Compartilhar, Adicionar à Tela de Início e Abrir como App da Web.' :
      'O navegador não liberou a tela cheia. Se estiver numa prévia, abra o jogo em outra aba.';
    status.hidden = false;
  }
}

function addFullscreenControl(menu) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary fullscreen-toggle';
  button.addEventListener('click', toggleFullscreen);
  const status = document.createElement('p');
  status.className = 'fullscreen-status';
  status.setAttribute('role', 'status');
  status.hidden = true;
  menu.append(button, status);
  updateFullscreen();
}

function title() {
  makeLevel(0);
  setMode('title');
  sound.unlock();
  const saved = readSave();
  const actions = [['Iniciar jogo', startPrologue, false, 'start-game']];
  if (saved >= reunionIndex) actions.push(['Voltar ao reencontro', () => enter(saved), true]);
  else if (saved !== null) actions.push(['Continuar aventura', () => enter(saved), true]);
  addFullscreenControl(card('The Legend of Lari', '', actions, 'h1'));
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
      if (newGame && level.cabin) {
        const {x, y} = level.cabin;
        Object.assign(hero, {x, y: y - 7, facing: {x: 0, y: 1}});
        Object.assign(dog, {x: x - 10, y: y + 4, facing: hero.facing});
        setCamera(1);
      }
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
      speaker === 'Antonio' ? 'antonio' : speaker === 'Lari' ? 'lari' : speaker === 'Coelhinho' ? 'coelhinho' : null;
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

function readTablet(title, line, actions = [], glyphs = []) {
  setMode('dialogue');
  panel.classList.add('tablet-overlay');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', title);
  const tablet = card(title, line, [...actions, ['Fechar leitura', resumeGame, actions.length > 0]]);
  tablet.classList.add('tablet-card');
  if (glyphs.length) {
    const order = document.createElement('ol');
    order.className = 'tablet-order';
    const symbols = {Lua: '☾', Sol: '☀', Estrela: '✦'};
    for (const glyph of glyphs) {
      const step = document.createElement('li');
      const symbol = document.createElement('span');
      symbol.textContent = symbols[glyph];
      symbol.setAttribute('aria-hidden', 'true');
      step.append(symbol, glyph);
      order.append(step);
    }
    tablet.insertBefore(order, tablet.querySelector('button'));
  }
}

function meetAntonio(showFinalLine = false) {
  level.cleared = true;
  save(completedIndex);
  sound.scene('embrace');
  setMode('ending');
  panel.classList.add('prologue-overlay', 'ending-scene');
  const scene = document.createElement('section');
  scene.className = 'prologue';
  scene.setAttribute('aria-label', 'O reencontro');
  const picture = document.createElement('div');
  picture.className = 'prologue-picture';
  const illustration = new Image();
  illustration.src = reunionImage;
  illustration.alt = 'Lari e Antonio se abraçam no jardim ao pôr do sol, com Loki encostado nas pernas dos dois.';
  picture.style.setProperty('--slide-art', 'url("' + illustration.src + '")');
  picture.append(illustration);
  const footer = document.createElement('div');
  footer.className = 'prologue-footer';
  const quote = document.createElement('div');
  quote.className = 'prologue-narration reunion-quote';
  quote.setAttribute('aria-live', 'polite');
  const name = document.createElement('strong');
  name.textContent = 'Antonio';
  const line = document.createElement('p');
  const lines = [
    'Eu sabia que você ia me salvar, princesa! Mas você demorou um pouco... rsrsrs',
    'Mas finalmente juntos novamente, a vida é bem melhor do seu lado! Eu te amo muito. ♥'
  ];
  line.textContent = lines[0];
  quote.append(name, line);
  const actions = document.createElement('div');
  actions.className = 'prologue-nav';
  const advance = document.createElement('button');
  advance.type = 'button';
  advance.className = 'prologue-next';
  advance.textContent = '>';
  advance.setAttribute('aria-label', 'Continuar');
  function showFarewell() {
    line.textContent = lines[1];
    actions.className = 'ending-actions';
    actions.replaceChildren();
    for (const [label, run] of [
      ['Ver bolsa', () => pauseGame(null, () => meetAntonio(true))],
      ['Explorar trilha', () => { sound.scene(level.chapter.track); setMode('play'); }],
      ['Jogar novamente', startPrologue]
    ]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', run);
      actions.append(button);
    }
    actions.firstElementChild.focus({preventScroll:true});
  }
  advance.addEventListener('click', showFarewell);
  actions.append(advance);
  footer.append(quote, actions);
  scene.append(picture, footer);
  panel.replaceChildren(scene);
  if (showFinalLine) showFarewell();
  else advance.focus({preventScroll:true});
}

function resumeGame() {
  setMode('play');
}

function itemSprite(item) {
  const image = document.createElement('span');
  const columns = item.sheet === 'achados' ? 4 : 3;
  const row = Math.floor(item.sprite / columns);
  image.className = 'souvenir-sprite';
  image.dataset.sheet = item.sheet || 'reliquias';
  image.style.backgroundPosition = (item.sprite % columns) * 100 / (columns - 1) + '% ' + row * 100 + '%';
  image.setAttribute('aria-hidden', 'true');
  return image;
}

function itemList(items, className) {
  const list = document.createElement('ul');
  list.className = className;
  for (const item of items) {
    const row = document.createElement('li');
    const caption = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = item.name;
    caption.append(name);
    if (item.detail) {
      const detail = document.createElement('small');
      detail.textContent = item.detail;
      caption.append(detail);
    }
    row.append(itemSprite(item), caption);
    list.append(row);
  }
  return list;
}

function mapObjectives(area) {
  if (area.cleared) return area.equipment && !journey.journal.bow ? ['Pegue o arco no baú do jardim.'] : [];
  if (area.cell) {
    if (!area.cellKey) return ['Peça ao Loki para buscar a chave pelo duto.'];
    return [area.cellOpen ? 'Encontre o Antonio.' : 'Abra a cela.'];
  }
  const {chapter} = area;
  const goals = [];
  const count = (label, done, total) => {
    if (done < total) goals.push(label + ' · ' + done + '/' + total);
  };
  if (chapter.clearFoes) {
    if (area.items.length) count('Corações', area.count, area.items.length);
    count(area.index === 0 ? 'Sombras derrotadas' : 'Inimigos derrotados', area.foes.filter(foe => foe.hp <= 0).length, area.foes.length);
  }
  if (chapter.bridge) count('Cordas cortadas', area.count, area.items.length);
  if (chapter.leaps) goals.push('Atravesse pelas pedras da correnteza.');
  if (area.mage) count('Quiz do Albus', area.quiz, quizData.length);
  if (area.plates.length) {
    count('Blocos nas placas', area.plates.filter(plate => area.blocks.some(block => distance(plate, block) < 1)).length, area.plates.length);
    if (!journey.journal.bow) goals.push('Pegue o arco no baú do jardim.');
  }
  if (area.windDials.length) count('Ventos alinhados', area.windDials.filter(dial => dial.turn === dial.goal).length, area.windDials.length);
  if (chapter.clearItems) count('Cristais ativados', area.count, area.items.length);
  if (area.targets.length) count('Lanternas acesas', area.targets.filter(target => target.active).length, area.targets.length);
  if (area.sluice) {
    if (!area.sluice.unlocked) goals.push('Libere a comporta com Loki e o arco.');
    else if (!area.sluice.unlatched) goals.push('Pegue a trava pela passarela elevada.');
    else if (!area.sluice.low) goals.push('Baixe a água para liberar a saída.');
  }
  if (area.digs.length) {
    count('Selos farejados', area.digs.filter(dig => dig.active).length, area.digs.length);
    if (area.digs.every(dig => dig.active)) goals.push('Ative as duas placas com a Lari e o Loki.');
  }
  if (area.boss?.hp > 0) goals.push('Derrote o Monstro da Saudade.');
  return goals;
}

function mapSouvenirs(area) {
  return [area.bonus?.id, area.bowBridge?.chest.id, area.sluice?.chest.id, area.rabbit && 'coracao',
    ...area.sideSecrets.map(secret => secret.chest.id)].filter(Boolean);
}

function mapShortcut(area) {
  const {bow, discoveries} = journey.journal;
  if (area.trailStone) {
    const place = area.index === 0 ? 'Procure a pedra a leste da cabana.' : 'Procure a pedra no sudeste do jardim.';
    return {title: 'Pedras de trilha', destination: area.index === 0 ? chapters[gardenIndex].name : chapters[0].name,
      found: discoveries.has('trailStones'), status: bow ? place : 'Falta encontrar o arco no Jardim das Estátuas.'};
  }
  if (area.maintenance) {
    const sluice = area.maintenance.sluice;
    const found = discoveries.has('maintenance');
    const status = !found && !area.sluice ? 'Abra a portinhola pelo lado do Aqueduto.' :
      sluice.low ? (area.sluice ? 'Procure a portinhola perto do baú, no túnel drenado.' : 'Procure a portinhola no noroeste da Cisterna.') :
        sluice.unlocked ? 'Inundado. Baixe a água na comporta.' : 'Falta liberar a comporta.';
    const destination = area.sluice ? chapters.find(chapter => chapter.maintenance).name : chapters.find(chapter => chapter.sluice).name;
    return {title: 'Túnel da comporta', destination, found, status};
  }
  return null;
}

function openTravelMap(resume) {
  setMode('paused');
  panel.classList.add('pause-overlay');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Mapa da viagem');
  const back = () => pauseGame(null, resume);
  screen.resume = back;
  const map = card('Mapa da viagem', '', [['Voltar à bolsa', back]]);
  map.classList.add('inventory-card', 'travel-map');
  const body = document.createElement('div');
  body.className = 'map-body';
  const atlas = document.createElement('div');
  atlas.className = 'map-atlas';
  const image = document.createElement('img');
  image.src = 'assets/art/mapa-da-viagem.webp';
  image.alt = 'Mapa ilustrado da floresta, dos rios e do castelo';
  const path = document.createElement('canvas');
  path.width = 400;
  path.height = 500;
  path.setAttribute('aria-hidden', 'true');
  atlas.append(image, path);
  const details = document.createElement('div');
  details.className = 'map-details';
  details.setAttribute('aria-live', 'polite');
  const {discoveries} = journey.journal;
  const visited = journey.areas.slice(0, journey.checkpoint + 1);
  const remaining = journey.areas.length - visited.length;
  const nextArea = journey.areas[visited.length];
  const summary = document.createElement('p');
  summary.className = 'map-summary';
  const shortcutsFound = Number(discoveries.has('trailStones')) + Number(discoveries.has('maintenance'));
  summary.textContent = (remaining ? remaining + (remaining === 1 ? ' região a explorar' : ' regiões a explorar') : 'Mapa explorado') +
    ' · Lembranças ' + journey.journal.collection.size + '/' + Object.keys(souvenirs).length + ' · ↔ ' + shortcutsFound + '/2 atalhos';
  map.querySelector('h2').after(summary);
  function select(area, pin, missing, total, shortcut) {
    atlas.querySelector('.selected')?.classList.remove('selected');
    atlas.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    pin.classList.add('selected');
    pin.setAttribute('aria-pressed', 'true');
    const title = document.createElement('strong');
    title.textContent = area === nextArea ? 'Próxima região' : area.chapter.name;
    const status = document.createElement('span');
    status.textContent = area === nextArea ? 'Siga pela saída da última região visitada.' :
      area === level ? 'Você está aqui' : area.cleared ? 'Região concluída' : 'Região visitada';
    details.replaceChildren(title, status);
    if (area === nextArea) return;
    const objectives = mapObjectives(area);
    if (objectives.length) {
      const list = document.createElement('ul');
      list.className = 'map-objectives';
      list.setAttribute('aria-label', 'O que falta para avançar');
      for (const objective of objectives) {
        const row = document.createElement('li');
        row.textContent = objective;
        list.append(row);
      }
      details.append(list);
    } else if (area === level && area.cleared && !area.cell) {
      const exit = document.createElement('span');
      exit.textContent = 'Saída liberada.';
      details.append(exit);
    }
    if (total) {
      const loot = document.createElement('span');
      loot.textContent = 'Lembranças · ' + (total - missing) + '/' + total + (missing ? ' encontradas' : ' completas');
      details.append(loot);
    }
    if (shortcut) {
      const link = document.createElement('div');
      link.className = 'map-shortcut';
      const name = document.createElement('strong');
      name.textContent = '↔ ' + shortcut.title + ' · ' + (shortcut.found ? 'Descoberto' : 'Por descobrir');
      const destination = document.createElement('span');
      destination.textContent = 'Leva a ' + shortcut.destination;
      const condition = document.createElement('span');
      condition.textContent = shortcut.status;
      link.append(name, destination, condition);
      details.append(link);
    }
  }
  for (const area of journey.areas.slice(0, visited.length + 1)) {
    const upcoming = area === nextArea;
    const rewards = upcoming ? [] : mapSouvenirs(area);
    const missing = rewards.filter(id => !journey.journal.collection.has(id)).length;
    const shortcut = upcoming ? null : mapShortcut(area);
    const [x, y] = atlasPoints[area.index];
    const pin = document.createElement('button');
    pin.className = 'map-pin';
    pin.type = 'button';
    pin.style.left = x + '%';
    pin.style.top = y + '%';
    pin.setAttribute('aria-label', upcoming ? 'Próxima região' : area.chapter.name +
      (missing ? ', lembranças pendentes' : '') + (shortcut ? ', atalho' : ''));
    pin.setAttribute('aria-pressed', 'false');
    pin.classList.toggle('upcoming', upcoming);
    pin.classList.toggle('missing', missing > 0);
    pin.classList.toggle('has-shortcut', Boolean(shortcut));
    if (area === level) pin.setAttribute('aria-current', 'location');
    else if (!upcoming && area.cleared) pin.classList.add('complete');
    pin.addEventListener('click', () => select(area, pin, missing, rewards.length, shortcut));
    atlas.append(pin);
    if (area === level) select(area, pin, missing, rewards.length, shortcut);
  }
  drawAtlasRoute(path, visited, discoveries);
  body.append(atlas, details);
  map.insertBefore(body, map.querySelector('button'));
}

function drawAtlasRoute(canvas, visited, discoveries) {
  const ctx = canvas.getContext('2d');
  const pointAt = index => atlasPoints[index].map((coordinate, axis) => coordinate * (axis ? canvas.height : canvas.width) / 100);
  const outline = indices => {
    ctx.beginPath();
    for (const [offset, index] of indices.entries()) ctx[offset ? 'lineTo' : 'moveTo'](...pointAt(index));
  };
  const frontier = Math.min(...visited.map(area => atlasPoints[area.index][1])) * canvas.height / 100;
  if (visited.length < journey.areas.length) {
    const mist = ctx.createLinearGradient(0, 0, 0, Math.max(1, frontier));
    mist.addColorStop(0, '#202c40cc');
    mist.addColorStop(.78, '#202c4080');
    mist.addColorStop(1, '#202c4000');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, canvas.width, frontier);
  }
  ctx.lineJoin = ctx.lineCap = 'round';
  outline(visited.map(area => area.index));
  ctx.strokeStyle = '#493629bb';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = '#ffe2a1';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([4, 5]);
  for (const [id, kind] of [['trailStones', 'trailStone'], ['maintenance', 'maintenance']]) {
    ctx.strokeStyle = discoveries.has(id) ? '#b9fcf2' : '#b9fcf280';
    outline(visited.filter(area => area[kind]).map(area => area.index));
    ctx.stroke();
  }
}

function pauseGame(reward = null, resume = resumeGame) {
  setMode('paused');
  panel.classList.add('pause-overlay');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', reward?.name || 'Bolsa da Lari');
  screen.resume = resume;
  const found = journey.journal.collection;
  const book = card(reward?.name || 'Bolsa da Lari', reward?.detail || '', [
    [reward ? 'Guardar na bolsa' : 'Voltar', resume]
  ]);
  if (reward) {
    book.classList.add('treasure-card');
    book.prepend(itemSprite(reward));
    return;
  }
  const gear = [
    equipmentItems.sword, journey.journal.bow && equipmentItems.bow, journey.journal.sluiceKey && equipmentItems.sluice
  ].filter(Boolean).map(({detail, ...item}) => item);
  book.classList.add('inventory-card');
  const heading = document.createElement('h3');
  heading.textContent = 'Lembranças · ' + found.size + '/' + Object.keys(souvenirs).length;
  const button = book.querySelector('button');
  book.insertBefore(itemList(gear, 'equipment-list'), button);
  book.insertBefore(heading, button);
  if (found.size) {
    const list = itemList([...found].map(id => souvenirs[id]), 'souvenir-list');
    list.tabIndex = 0;
    list.setAttribute('aria-label', 'Lembranças coletadas');
    book.insertBefore(list, button);
  }
  const actions = document.createElement('div');
  actions.className = 'inventory-actions';
  actions.append(button);
  const mapButton = document.createElement('button');
  mapButton.type = 'button';
  mapButton.className = 'secondary';
  mapButton.textContent = 'Mapa';
  mapButton.addEventListener('click', () => openTravelMap(resume));
  actions.append(mapButton);
  book.append(actions);
  addFullscreenControl(actions);
}

function tileAt(x, y, solidProps = true, movingBlock = null) {
  return worldTile(journey, Math.floor(x / tileSize), Math.floor(y / tileSize), solidProps, movingBlock);
}

function blocked(x, y, radius = 4, solidProps = true, {overWater = false, movingBlock = null} = {}) {
  for (const dx of [-radius, radius]) {
    for (const dy of [-radius, radius]) {
      const kind = tileAt(x + dx, y + dy, solidProps, movingBlock);
      if (!kind || kind === '#' || (kind === '~' && !overWater)) return true;
    }
  }
  return false;
}

function move(actor, dx, dy) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
  const stepX = dx / steps;
  const stepY = dy / steps;
  for (let step = 0; step < steps; step++) {
    if (stepX && !blocked(actor.x + stepX, actor.y)) actor.x += stepX;
    if (stepY && !blocked(actor.x, actor.y + stepY)) actor.y += stepY;
  }
}

function walkableSegment(from, to, radius = 4, options) {
  const steps = Math.max(1, Math.ceil(distance(from, to) / 3));
  for (let i = 1; i <= steps; i++) {
    const fraction = i / steps;
    const x = from.x + (to.x - from.x) * fraction;
    const y = from.y + (to.y - from.y) * fraction;
    if (blocked(x, y, radius, true, options)) return false;
  }
  return true;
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
  card('Tentar de novo?', 'Você volta ao último ponto salvo.', [
    ['Tentar novamente', () => enter(journey.checkpoint)], ['Voltar ao início', title, true]
  ]);
}

function swingAngle(swing, time) {
  const progress = clamp((time - swing.windup) / swing.active, 0, 1);
  const eased = progress * progress * (3 - 2 * progress);
  return swing.from + (swing.to - swing.from) * eased;
}

function withinSwing(target, range, from, to, edge = 0) {
  const gap = distance(hero, target);
  if (gap > range) return false;
  const angle = direction(hero, target);
  const relative = Math.atan2(hero.facing.x * angle.y - hero.facing.y * angle.x,
    hero.facing.x * angle.x + hero.facing.y * angle.y);
  if (gap > 9 && (relative < Math.min(from, to) - .40 || relative > Math.max(from, to) + .40)) return false;
  return lineClear(hero, target, edge);
}

function lineClear(from, to, edge = 0) {
  const gap = distance(from, to);
  const heading = direction(from, to);
  for (let step = 4; step < gap - edge; step += 4) {
    if (blocked(from.x + heading.x * step, from.y + heading.y * step, 0, false)) return false;
  }
  return true;
}

function attack(aim) {
  if (screen.mode !== 'play' || hero.dodge > 0 || hero.leap || hero.push || level.sluice?.transition) return;
  if (journey.journal.weapon === 'bow') {
    fireArrow();
    return;
  }
  if (hero.swing) {
    if (hero.swing.time > hero.swing.windup) hero.swing.queued = true;
    return;
  }
  if (aim) hero.facing = aim;
  else aimWhileMoving();
  const index = hero.comboTime > 0 ? hero.combo : 0;
  hero.swing = {...swordMoves[index], index, time: 0, queued: false, hits: new Set()};
}

function switchWeapon() {
  if (screen.mode !== 'play' || !journey.journal.bow || hero.leap || hero.push) return;
  journey.journal.weapon = journey.journal.weapon === 'bow' ? 'sword' : 'bow';
  hero.swing = null;
  hero.bowShot = null;
  hero.comboTime = 0;
  saveJournal();
}

function fireArrow() {
  if (hero.shotCooldown > 0) return;
  aimWhileMoving();
  hero.bowFacing = hero.facing;
  hero.bowShot = {area: level, remaining: .15, aim: null};
  hero.shotCooldown = .44;
}

function aimWhileMoving() {
  const {dx, dy} = movementInput();
  const length = Math.hypot(dx, dy);
  if (length) hero.facing = {x: dx / length, y: dy / length};
}

function releaseArrow(dt) {
  const shot = hero.bowShot;
  if (!shot) return;
  if (shot.aim) hero.facing = shot.aim;
  else aimWhileMoving();
  hero.bowFacing = hero.facing;
  shot.remaining -= dt;
  if (shot.remaining > 0) return;
  hero.bowShot = null;
  if (shot.area !== level) return;
  const facing = hero.bowFacing;
  level.arrows.push({
    x: hero.x + facing.x * 5, y: hero.y + facing.y * 5,
    vx: facing.x * 173, vy: facing.y * 173, life: .85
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
  const secret = level.secret;
  if (secret?.kind === 'thicket' && !secret.open && withinSwing(secret, swing.reach, from, to, 10)) openSecret(secret);
  const hits = (target, range = swing.reach) =>
    !swing.hits.has(target) && withinSwing(target, range, from, to);
  for (const pot of level.pots) {
    if (!pot.broken && hits(pot)) {
      swing.hits.add(pot);
      breakPot(pot);
    }
  }
  for (const item of level.items) {
    if (item.kind === 'crystal' && !item.active && hits(item)) {
      swing.hits.add(item);
      collect(item);
    }
  }
  for (const enemy of level.foes) {
    if (enemy.hp <= 0 || !hits(enemy)) continue;
    swing.hits.add(enemy);
    if (enemy.kind === 'bat') {
      particles(enemy.x, enemy.y - 9, '#c5b7ec');
      sound.effect('locked');
      continue;
    }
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
    hero.hitPause = swing.index === 2 ? .06 : .035;
    const push = direction(hero, enemy);
    const knockback = swing.index === 2 ? 16 : 7;
    move(enemy, push.x * knockback, push.y * knockback);
    particles(enemy.x, enemy.y - 6, swing.index === 2 ? '#ffd788' : '#d4fff0');
    if (!enemy.hp && hero.hp < hero.maxHp && !level.items.some(item => item.kind === 'heal' && !item.active)) {
      level.items.push({x: enemy.x, y: enemy.y, kind: 'heal', active: false});
    }
  }
  checkGoal();
  const monster = level.boss;
  if (monster?.hp > 0 && monster.revealed) {
    for (const heart of monster.hearts) {
      if (heart.hp <= 0 || !hits(heart)) continue;
      swing.hits.add(heart);
      damageBossHeart(monster, heart, swing.index === 2 ? 2 : 1);
    }
    return;
  }
  if (!monster || monster.hp <= 0 || !hits(monster, swing.reach + 6)) return;
  swing.hits.add(monster);
  if (monster.stage !== 1 || monster.phase !== 'recover') {
    sound.effect('locked');
    return;
  }
  damageBoss(monster, swing.index === 2 ? 2 : 1);
}

function damageBossHeart(monster, heart, amount) {
  const hit = Math.min(heart.hp, amount);
  heart.hp -= hit;
  heart.flash = .2;
  particles(heart.x, heart.y - 7, heart.hp ? '#fbb47c' : '#ffdf9b');
  sound.effect(heart.hp ? 'pick' : 'finish');
  damageBoss(monster, hit);
}

function breakPot(pot) {
  pot.broken = true;
  level.items.push({x: pot.x, y: pot.y, kind: 'heal', active: false});
  refreshRoutes(journey);
  dog.refresh = 0;
  particles(pot.x, pot.y - 4, '#e0b3a6');
  sound.effect('push');
}

function damageBoss(monster, amount) {
  monster.hp = Math.max(0, monster.hp - amount);
  monster.flash = .15;
  hero.hitPause = .055;
  particles(monster.x, monster.y - 12, '#fff0a6');
  if (monster.stage === 1 && monster.hp <= monster.maxHp / 2) {
    monster.stage = 2;
    monster.phase = 'hunt';
    monster.timer = 1.75;
    monster.hp = monster.maxHp / 2;
    level.braziers.forEach(brazier => { brazier.lit = false; });
    level.shots = [];
    sound.effect('locked');
    return;
  }
  if (monster.hp <= 0) {
    level.shots = [];
    level.braziers.forEach(brazier => { brazier.lit = true; });
    monster.complaining = true;
    sound.scene(level.chapter.track);
    speak('Monstro da Saudade', 'Perdi?! Que desaforo. EU VOLTAREIIIIII', monster, [
      ['Continuar', () => speak('Lari', 'Sai fora coisa feia', hero, [
        ['Continuar', () => {
          monster.complaining = false;
          finishRegion();
          setMode('play');
        }]
      ])]
    ]);
  }
}

function lightBrazier(brazier) {
  brazier.lit = true;
  particles(brazier.x, brazier.y - 9, '#ffe3a0');
  const bridge = level.bowBridge;
  if (bridge?.beacon === brazier) {
    journey.journal.secrets.add(bridge.chest.id);
    saveJournal();
    lowerBridge(level, bridge.span);
    refreshRoutes(journey);
    dog.refresh = 0;
    engine.paintTerrain(level);
    sound.effect('secret');
    return;
  }
  sound.effect('pick');
  if (level.braziers.every(marker => marker.lit)) {
    level.boss.revealed = true;
    level.boss.phase = 'recover';
    level.boss.timer = 1.8;
    level.shots = [];
    for (const heart of level.boss.hearts) particles(heart.x, heart.y - 7, '#ffe2a0');
    sound.effect('key');
  }
}

function collect(item) {
  if (item.kind === 'crystal' && level.runeSeal) {
    if (item.index !== level.runeSeal.order[level.count]) {
      for (const crystal of level.items) crystal.active = false;
      level.count = 0;
      sound.effect('locked');
      particles(item.x, item.y - 10, '#cd8bb8');
      return;
    }
    sound.rune(item.index);
  } else {
    sound.effect('pick');
  }
  item.active = true;
  particles(item.x, item.y - 5, '#ffdda0');
  if (item.kind === 'heal') {
    hero.hp = Math.min(hero.hp + 1, hero.maxHp);
    return;
  }
  level.count++;
  checkGoal();
}

function openSecret(secret, area = level) {
  secret.open = true;
  journey.journal.secrets.add(secret.id);
  saveJournal();
  refreshRoutes(journey);
  dog.refresh = 0;
  if (area === level) particles(secret.x, secret.y - 5, '#edd88e');
  sound.effect('secret');
}

function takeSouvenir(id) {
  if (journey.journal.collection.has(id)) return;
  journey.journal.collection.add(id);
  if (id === 'coracao') {
    hero.maxHp++;
    hero.hp++;
  }
  saveJournal();
  sound.effect('key');
  pauseGame(souvenirs[id]);
}

function toggleSluice() {
  const sluice = level.sluice;
  if (sluice.transition) return;
  if (!motion.matches) sluice.transition = {old: engine.snapshotTerrain(level), time: 0};
  sluice.low = !sluice.low;
  journey.journal.waterLow = sluice.low;
  saveJournal();
  setSluiceTerrain(level);
  engine.paintTerrain(level);
  if (blocked(dog.x, dog.y)) Object.assign(dog, {x: hero.x, y: hero.y});
  sound.effect('sluice');
  if (!sluice.transition) settleSluice();
}

function settleSluice() {
  const sluice = level.sluice;
  sluice.transition = null;
  if (sluice.low && sluice.unlatched && !level.cleared) {
    finishRegion();
  } else {
    refreshRoutes(journey);
    dog.refresh = 0;
  }
}

function drawWaterChange(area, ctx) {
  const sluice = area.sluice;
  const {old, time} = sluice.transition;
  const progress = clamp(time / .90, 0, 1);
  for (const [left, top, width, height] of [sluice.drain, sluice.span]) {
    const x = left * tileSize;
    const y = top * tileSize;
    const w = width * tileSize;
    const h = height * tileSize;
    const gone = Math.round(h * progress);
    const offset = sluice.low ? gone : 0;
    const worldY = y + area.top * tileSize;
    if (gone < h) ctx.drawImage(old, x, y + offset, w, h - gone, x, worldY + offset, w, h - gone);
    const edge = worldY + (sluice.low ? gone : h - gone);
    for (let step = 1; step < w - 3; step += 6) {
      art.box(x + step, edge + Math.round(Math.sin(time * 21 + step) * 2), 4, 1, '#9ee8da');
    }
  }
}

function playAreaMusic() {
  const secret = level.secret;
  const inside = secret?.open && Math.abs(hero.y - secret.y) < tileSize && Math.abs(hero.x - level.bonus.x) < tileSize &&
    (hero.x - secret.x) * (level.bonus.x - secret.x) > 0;
  const hiddenBank = level.bowBridge?.beacon.lit && Math.abs(hero.x - level.bowBridge.chest.x) < 10 &&
    Math.abs(hero.y - level.bowBridge.chest.y) < 32;
  const fighting = level.boss?.hp > 0 && level.boss.phase !== 'wait';
  let cue = level.chapter.track;
  if (fighting) cue = level.boss.stage === 2 ? 'rekindle' : 'duel';
  else if (inside || hiddenBank) cue = 'hideaway';
  else if (level.sluice?.low) cue = 'lowWater';
  sound.scene(cue);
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
  const heading = direction(block, {x, y});
  const start = {x: block.x - heading.x * 13, y: block.y - heading.y * 13};
  const movingBlock = {movingBlock: block};
  const end = {x: x - heading.x * 13, y: y - heading.y * 13};
  if (!walkableSegment(hero, start) || !walkableSegment(block, {x, y}, 5, movingBlock) ||
    !walkableSegment(start, end, 4, movingBlock)) {
    sound.effect('locked');
    return;
  }
  hero.swing = null;
  hero.bowShot = null;
  hero.facing = heading;
  hero.push = {block, x, y, heading, start, from: {x: hero.x, y: hero.y}, time: 0};
}

function pushProgress(push) {
  const step = clamp((push.time - .08) / .27, 0, 1);
  return step * step * (3 - 2 * step);
}

function pushPosition(push) {
  const step = pushProgress(push);
  const approach = clamp(push.time / .08, 0, 1);
  const {from, start, heading} = push;
  return {
    x: from.x + (start.x - from.x) * approach + heading.x * tileSize * step,
    y: from.y + (start.y - from.y) * approach + heading.y * tileSize * step
  };
}

function updatePush(dt) {
  const push = hero.push;
  if (push.time < .08 && push.time + dt >= .08) sound.effect('push');
  push.time += dt;
  if (push.time < pushDuration) return;
  const {block, x, y, heading} = push;
  Object.assign(block, {x, y});
  hero.x = x - heading.x * 13;
  hero.y = y - heading.y * 13;
  hero.push = null;
  refreshRoutes(journey);
  dog.refresh = 0;
  if (level.plates.every(plate => level.blocks.some(other => distance(other, plate) < 1))) {
    finishRegion();
  } else if (level.plates.some(plate => distance(block, plate) < 1)) {
    particles(x, y - 5, '#ffe18b');
    sound.effect('pick');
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
  const to = stone.outlet;
  const overWater = {overWater: true};
  if (!walkableSegment(hero, stone) || blocked(to.x, to.y) || !walkableSegment(stone, to, 4, overWater)) {
    sound.effect('locked');
    return false;
  }
  hero.swing = null;
  hero.bowShot = null;
  hero.dodge = 0;
  const heading = direction(stone, stone.outlet);
  hero.leap = {runFrom: {x: hero.x, y: hero.y}, from: stone, to, time: 0, runTime: hero.runTime > .24 ? .09 : .18};
  hero.runTime = 0;
  hero.facing = heading;
  return true;
}

function updateLeap(dt) {
  const leap = hero.leap;
  leap.time += dt;
  if (leap.time < leap.runTime) {
    const run = leap.time / leap.runTime;
    hero.x = leap.runFrom.x + (leap.from.x - leap.runFrom.x) * run;
    hero.y = leap.runFrom.y + (leap.from.y - leap.runFrom.y) * run;
    hero.moving = true;
    updateLoki(dt);
    return;
  }
  if (!leap.dogFrom) {
    leap.dogFrom = walkableSegment(dog, leap.to, 4, {overWater: true}) ? {x: dog.x, y: dog.y} : leap.from;
    sound.effect('jump');
    particles(hero.x, hero.y, '#c1dec4');
    markSplash(leap.from, hero.facing);
  }
  const progress = Math.min(1, (leap.time - leap.runTime) / .46);
  hero.x = leap.from.x + (leap.to.x - leap.from.x) * progress;
  hero.y = leap.from.y + (leap.to.y - leap.from.y) * progress;
  hero.air = Math.sin(progress * Math.PI) * 26;
  dog.x = leap.dogFrom.x + (leap.to.x - leap.dogFrom.x) * progress;
  dog.y = leap.dogFrom.y + (leap.to.y - leap.dogFrom.y) * progress;
  dog.air = Math.sin(progress * Math.PI) * 12;
  dog.facing = hero.facing;
  dog.moving = true;
  if (progress >= 1) {
    hero.leap = null;
    hero.air = dog.air = 0;
    dog.refresh = 0;
    particles(hero.x, hero.y, '#afdbcb');
    markSplash(leap.to, {x: -hero.facing.x, y: -hero.facing.y});
    hero.runTime = 0;
    if (leap.to.y < (level.top + level.chapter.water[0][1]) * tileSize) finishRegion();
  }
}

function markSplash(bank, heading) {
  const x = bank.x + heading.x * 13;
  const y = bank.y + heading.y * 13;
  if (tileAt(x, y, false) === '~') level.splash = {x, y, start: screen.time};
}

function cutRope(rope, segment) {
  if (rope.active || distance(hero, rope) > 31 || !(rope.remaining & (1 << segment))) return;
  rope.remaining &= ~(1 << segment);
  sound.effect('sword');
  particles(rope.x, rope.y - 7 - segment * 8, '#f6c981');
  if (!rope.remaining) collect(rope);
}

function startRopeCut(rope) {
  if (rope.active || distance(hero, rope) > 31) return;
  setMode('rope-cut');
  panel.classList.add('rope-overlay');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Cortar a corda');
  const card = document.createElement('section');
  card.className = 'rope-card';
  const title = document.createElement('strong');
  title.textContent = 'Cortar a corda';
  const track = document.createElement('button');
  track.type = 'button';
  track.className = 'rope-track';
  track.setAttribute('aria-label', 'Cortar na faixa verde');
  const safe = document.createElement('span');
  safe.className = 'rope-safe';
  const pin = document.createElement('span');
  pin.className = 'rope-pin';
  track.append(safe, pin);
  const status = document.createElement('p');
  status.className = 'rope-status';
  status.setAttribute('aria-live', 'polite');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'rope-back';
  close.textContent = 'Voltar';
  close.addEventListener('click', resumeGame);
  track.addEventListener('click', attemptRopeCut);
  card.append(title, track, status, close);
  panel.replaceChildren(card);
  screen.ropeCut = {rope, safe, pin, status, start: screen.time, position: 0, retry: 0};
  resetRopeWindow();
  track.focus({preventScroll: true});
}

function resetRopeWindow() {
  const trial = screen.ropeCut;
  const left = [0, 1, 2].filter(segment => trial.rope.remaining & (1 << segment));
  const width = [.23, .26, .29][left.length - 1];
  const center = [.55, .43, .51][left.length - 1];
  trial.min = center - width / 2;
  trial.max = center + width / 2;
  trial.safe.style.left = trial.min * 100 + '%';
  trial.safe.style.width = width * 100 + '%';
  trial.status.textContent = 'Toque quando o ponteiro estiver no verde · ' + (3 - left.length) + '/3';
}

function updateRopeCut() {
  const trial = screen.ropeCut;
  if (trial.rope.active) {
    if (screen.time >= trial.retry) resumeGame();
    return;
  }
  if (screen.time < trial.retry) return;
  const elapsed = Math.max(0, screen.time - trial.start);
  const cycle = (elapsed / 1.2) % 2;
  trial.position = 1 - Math.abs(1 - cycle);
  trial.pin.style.left = trial.position * 100 + '%';
}

function attemptRopeCut() {
  const trial = screen.ropeCut;
  if (!trial || trial.rope.active || screen.time < trial.retry) return;
  if (trial.position < trial.min || trial.position > trial.max) {
    trial.status.textContent = 'Fora da faixa. Tente de novo.';
    trial.retry = screen.time + .26;
    trial.start = trial.retry;
    sound.effect('locked');
    return;
  }
  cutRope(trial.rope, Math.log2(trial.rope.remaining & -trial.rope.remaining));
  trial.retry = screen.time + .28;
  trial.start = trial.retry;
  if (trial.rope.active) trial.status.textContent = 'Corda cortada · 3/3';
  else resetRopeWindow();
}

function tapRope(event) {
  if (!level.chapter.bridge || screen.mode !== 'play') return;
  const rect = canvas.getBoundingClientRect();
  const x = Math.round(camera.x) + (event.clientX - rect.left) * view.w / rect.width;
  const y = Math.round(camera.y) + (event.clientY - rect.top) * view.h / rect.height;
  const rope = level.items.find(item => !item.active && Math.abs(item.x - x) < 15 && y > item.y - 30 && y < item.y + 6);
  if (rope) startRopeCut(rope);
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
  const bonus = !level.secret || level.secret.open ? level.bonus : null;
  const sideChests = level.sideSecrets.filter(({gate}) => gate.open).map(({chest}) => chest);
  const chests = [bonus, level.bowBridge?.beacon.lit ? level.bowBridge.chest : null, level.sluice?.low ? level.sluice.chest : null, ...sideChests]
    .filter(chest => chest && !journey.journal.collection.has(chest.id) && lineClear(hero, chest));
  const equipment = journey.journal.bow ? null : level.equipment;
  const finale = level.cellOpen ? level.antonio : level.cell;
  const vent = level.cellKey || dog.task ? null : level.vent;
  const blocks = level.cleared ? [] : level.blocks;
  const digs = dog.task ? [] : level.digs.filter(dig => !dig.active);
  const ropes = level.chapter.bridge ? level.items.filter(rope => !rope.active) : [];
  const secret = level.secret && !level.secret.open ? level.secret : null;
  const dogPlate = level.dogPlate && !level.cleared && level.digs.every(dig => dig.active) ? level.dogPlate : null;
  const trail = journey.journal.bow ? level.trailStone : null;
  const latch = level.sluice?.unlatched ? null : level.sluice?.latch;
  const relay = level.sluice?.unlocked ? null : level.sluice?.relay.vent;
  const tracks = level.secret?.open || journey.journal.discoveries.has('orchardTracks') ? null : level.scentTrail;
  const sidePaths = level.sideSecrets.filter(({gate}) => !gate.open).map(({gate, trail}) => trail || gate);
  const rabbit = level.secret?.open && !journey.journal.collection.has('coracao') ? level.rabbit : null;
  return [level.cleared ? null : level.resetStone, level.runeSeal, level.mage, finale, vent, ...chests, equipment, secret, dogPlate,
    trail, level.sluice?.valve, latch, relay, tracks, level.maintenance, rabbit, level.marker, ...(level.cleared ? [] : level.windDials),
    ...blocks, ...level.leaps, ...digs, ...ropes, ...sidePaths]
    .filter(target => target && distance(hero, target) < (target.kind === 'leap' ? 15 : 22))
    .filter(target => !['mage', 'antonio', 'block', 'echoDoor'].includes(target.kind) || lineClear(hero, target, 9))
    .sort((a, b) => distance(hero, a) - distance(hero, b))[0];
}

function canDodge() {
  return journey.journal.dodgeUnlocked;
}

function dodge() {
  if (screen.mode !== 'play' || !canDodge() || hero.dodgeCooldown > 0 || hero.leap || hero.push || level.sluice?.transition) return;
  aimWhileMoving();
  hero.bowShot = null;
  hero.swing = null;
  hero.dodge = dodgeDuration;
  hero.dodgeCooldown = journey.journal.collection.has('pluma') ? .36 : .47;
  hero.invincible = Math.max(hero.invincible, .21);
  particles(hero.x, hero.y, '#e8d8aa');
}

function interact() {
  if (screen.mode !== 'play' || hero.leap || hero.push || level.sluice?.transition) return;
  const target = nearby();
  if (!target) {
    dodge();
    return;
  }
  if (dog.task && ['scent', 'scentTrail', 'sluiceVent', 'dogPlate', 'vent', 'dig'].includes(target.kind)) return;
  switch (target.kind) {
    case 'sign':
      readTablet('Placa do jardim', 'Recoloque os blocos em suas posições iniciais.', [['Repor blocos', () => {
        resetBlocks();
        resumeGame();
      }]]);
      break;
    case 'marker':
      readTablet(target.name, target.line);
      break;
    case 'windDial':
      target.turn = (target.turn + 1) % 4;
      if (level.windDials.every(dial => dial.turn === dial.goal)) finishRegion();
      else sound.rune(target.index);
      break;
    case 'runeSeal': {
      const glyphs = ['Lua', 'Sol', 'Estrela'];
      readTablet('Inscrição dos cristais', 'Ative os cristais na ordem gravada na pedra.', [], target.order.map(index => glyphs[index]));
      break;
    }
    case 'moss':
    case 'echoDoor':
      openSecret(target);
      break;
    case 'thicket':
      if (journey.journal.weapon === 'bow') switchWeapon();
      if (lineClear(hero, target, 10)) attack(direction(hero, target));
      break;
    case 'scent':
      startLokiTask(target);
      sound.effect('pick');
      break;
    case 'scentTrail':
      startLokiTask(target, target.tracks);
      break;
    case 'trailStone':
      journey.journal.discoveries.add('trailStones');
      saveJournal();
      travelTo(target.destination);
      break;
    case 'maintenance':
      if (!target.sluice.low || (target.sluice !== level.sluice && !journey.journal.discoveries.has('maintenance'))) {
        speak('Portinhola', target.sluice.low ? 'O trinco só abre pelo aqueduto.' : 'A água cobre o túnel.', target, [['Continuar', resumeGame]]);
        break;
      }
      journey.journal.discoveries.add('maintenance');
      saveJournal();
      travelTo(target.destination);
      break;
    case 'sluiceVent':
      if (dog.waiting === level.sluice.relay.plate) {
        returnLokiFromVent(target);
      } else {
        startLokiTask(target, [level.sluice.relay.plate]);
      }
      sound.effect('pick');
      break;
    case 'valve':
      if (level.sluice.unlocked) toggleSluice();
      else speak('Comporta', 'O volante emperrou. O duto leva ao mecanismo auxiliar.', target, [['Continuar', resumeGame]]);
      break;
    case 'latch':
      level.sluice.unlatched = true;
      journey.journal.sluiceKey = true;
      saveJournal();
      sound.effect('key');
      pauseGame(equipmentItems.sluice);
      break;
    case 'rabbit':
      speak('Coelhinho', 'Eu me escondi aqui quando as sombras chegaram. Obrigado por me achar. Achei isto no pomar e queria que ficasse com você.', target, [
        ['Continuar', () => {
          target.escape = 0;
          takeSouvenir('coracao');
        }]
      ]);
      break;
    case 'dogPlate':
      if (dog.waiting) dog.waiting = null;
      else startLokiTask(target);
      sound.effect('pick');
      break;
    case 'mage':
      if (!level.cleared) {
        speak('Mago Albus', 'Acerte as perguntas do meu quiz e eu te ensino a esquivar.', target, [
          ['Responder ao quiz', ask]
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
      startLokiTask(target, [level.prisonKey, target]);
      sound.effect('pick');
      break;
    case 'dig':
      startLokiTask(target);
      sound.effect('pick');
      break;
    case 'bonus':
      particles(target.x, target.y - 6, '#ffd88d');
      takeSouvenir(target.id);
      break;
    case 'equipment':
      journey.journal.bow = true;
      journey.journal.weapon = 'bow';
      hero.swing = null;
      refreshRoutes(journey);
      dog.refresh = 0;
      saveJournal();
      particles(target.x, target.y - 6, '#ffd88d');
      sound.effect('key');
      pauseGame(equipmentItems.bow);
      break;
    case 'block':
      pushBlock(target);
      break;
    case 'leap':
      startLeap(target);
      break;
    case 'rope':
      startRopeCut(target);
      break;
  }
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
      journey.journal.dodgeUnlocked = true;
      saveJournal();
      hero.hp = hero.maxHp;
      finishRegion();
      speak('Mago Albus', 'Você aprendeu a esquiva! No celular, toque em B longe de uma interação. No teclado, use Shift.',
        level.mage, [['Continuar', resumeGame]]);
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
  for (const heart of boss.hearts) heart.flash = Math.max(0, (heart.flash || 0) - dt);
  switch (boss.phase) {
    case 'wait':
      if (distance(hero, boss) < 110) {
        boss.phase = 'hunt';
        boss.timer = 1.15;
        level.braziers.forEach(brazier => { brazier.lit = false; });
      }
      break;
    case 'hunt': {
      if (distance(boss, hero) > 29) {
        const heading = direction(boss, hero);
        boss.facing = heading;
        const speed = boss.hp <= 4 ? 53 : 38;
        move(boss, heading.x * speed * dt, heading.y * speed * dt);
      }
      if (boss.timer <= 0) {
        boss.phase = 'warn';
        boss.timer = boss.hp <= 4 ? .54 : .77;
        boss.target = {x: hero.x, y: hero.y};
      }
      break;
    }
    case 'warn':
      if (boss.timer <= 0) {
        boss.phase = 'burst';
        boss.timer = .34;
        const count = boss.stage === 2 ? 8 : 5;
        const aim = Math.atan2(boss.target.y - boss.y, boss.target.x - boss.x);
        for (let i = 0; i < count; i++) {
          const angle = aim + i * Math.PI * 2 / count;
          level.shots.push({x: boss.x, y: boss.y, vx: Math.cos(angle) * 95, vy: Math.sin(angle) * 95, life: 1.5});
        }
      }
      break;
    case 'burst':
      if (boss.stage === 1 && distance(boss, boss.target) > 9) {
        const aim = direction(boss, boss.target);
        boss.facing = aim;
        move(boss, aim.x * 100 * dt, aim.y * 100 * dt);
      }
      if (distance(hero, boss.target) < 38) damage(boss.target);
      if (boss.timer <= 0) {
        boss.phase = boss.stage === 1 ? 'recover' : 'hunt';
        boss.timer = boss.stage === 1 ? 1.47 : .98;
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
  releaseArrow(dt);
  function fly(shot, overWater = false) {
    shot.life -= dt;
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    const tile = tileAt(shot.x, shot.y, false);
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
    const sluice = level.sluice;
    if (sluice && !sluice.unlocked && distance(sluice.relay.target, arrow) < 9) {
      const target = sluice.relay.target;
      if (dog.waiting !== sluice.relay.plate) {
        sound.effect('locked');
        particles(target.x, target.y - 6, '#c0dcf8');
        return false;
      }
      sluice.unlocked = true;
      journey.journal.discoveries.add('relay');
      returnLokiFromVent(sluice.relay.vent);
      toggleSluice();
      particles(target.x, target.y - 6, '#ffd787');
      return false;
    }
    const pot = level.pots.find(target => !target.broken && distance(target, arrow) < 9);
    if (pot) {
      breakPot(pot);
      return false;
    }
    const boss = level.boss;
    const braziers = level.bowBridge ? [level.bowBridge.beacon] :
      boss?.stage === 2 && boss.hp > 0 ? level.braziers : [];
    const brazier = braziers.find(marker => !marker.lit && distance(marker, arrow) < 10);
    if (brazier) {
      lightBrazier(brazier);
      return false;
    }
    const target = level.targets.find(target => !target.active && distance(target, arrow) < 9);
    if (target) {
      if (target === level.relayTarget && dog.waiting !== level.dogPlate) {
        sound.effect('locked');
        particles(target.x, target.y - 6, '#c0dcf8');
        return false;
      }
      target.active = true;
      particles(target.x, target.y, '#ffd787');
      if (level.targets.every(target => target.active)) {
        dog.waiting = null;
        finishRegion();
      }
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
    const heart = boss?.revealed && boss.hearts.find(target => target.hp > 0 && distance(target, arrow) < 11);
    if (heart) {
      damageBossHeart(boss, heart, 1);
      return false;
    }
    if (boss?.hp > 0 && distance(boss, arrow) < 16) {
      if (boss.stage === 1 && boss.phase === 'recover') damageBoss(boss, 1);
      else sound.effect('locked');
      return false;
    }
    return true;
  });
}

function updateBat(enemy, dt) {
  const gap = distance(enemy, hero);
  enemy.attackTimer = Math.max(0, enemy.attackTimer - dt);
  if (enemy.attackPhase === 'windup') {
    if (enemy.attackTimer === 0) {
      enemy.attackPhase = 'dive';
      enemy.attackTimer = .28;
    }
    return;
  }
  if (enemy.attackPhase === 'dive') {
    const step = dt * 113;
    move(enemy, enemy.aim.x * step, enemy.aim.y * step);
    enemy.moving = true;
    if (gap < 10 || distance(enemy, hero) < 10) damage(enemy);
    if (enemy.attackTimer === 0) {
      enemy.attackPhase = 'rest';
      enemy.attackTimer = .88;
      enemy.refresh = 0;
    }
    return;
  }
  if (enemy.attackPhase === 'rest' && enemy.attackTimer > 0) {
    follow(enemy, enemy.home, 26, dt);
    return;
  }
  enemy.attackPhase = 'idle';
  if (gap < 35 && lineClear(enemy, hero)) {
    enemy.attackPhase = 'windup';
    enemy.attackTimer = .62;
    enemy.aim = direction(enemy, hero);
    if (!enemy.aim.x && !enemy.aim.y) enemy.aim = enemy.facing || {x: 0, y: 1};
    enemy.facing = enemy.aim;
  } else {
    const target = gap < 86 ? hero : enemy.home;
    if (distance(enemy, target) > 6) follow(enemy, target, 38, dt);
  }
}

function updateArcher(enemy, dt) {
  if (enemy.attackTimer > 0) {
    enemy.attackTimer -= dt;
    if (enemy.attackTimer <= 0) {
      const aim = enemy.aim;
      level.shots.push({x: enemy.x, y: enemy.y, vx: aim.x * 127, vy: aim.y * 127, life: 1.2, arrow: true});
      enemy.attackTimer = -.86;
    }
    return true;
  }
  enemy.attackTimer = Math.min(0, enemy.attackTimer + dt);
  if (distance(enemy, hero) > 122 || !lineClear(enemy, hero)) return false;
  if (enemy.attackTimer === 0) {
    enemy.aim = direction(enemy, hero);
    enemy.facing = enemy.aim;
    enemy.attackTimer = .51;
  }
  return true;
}

function updateGuard(enemy, dt) {
  if (enemy.attackTimer > 0) {
    enemy.attackTimer -= dt;
    if (enemy.attackTimer <= 0) {
      enemy.attackTimer = -.82;
      move(enemy, enemy.facing.x * 9, enemy.facing.y * 9);
      if (distance(enemy, hero) < 22) damage(enemy);
    }
    return true;
  }
  enemy.attackTimer = Math.min(0, enemy.attackTimer + dt);
  if (enemy.attackTimer === 0 && distance(enemy, hero) < 24) {
    enemy.facing = direction(enemy, hero);
    enemy.attackTimer = .39;
    return true;
  }
  return false;
}

function returnLokiFromVent(vent) {
  dog.waiting = null;
  dog.task = {area: level, target: vent, path: [vent], step: 0, returning: true};
}

function startLokiTask(target, after = []) {
  const approach = pathTo(dog, target);
  if (!approach.length && distance(dog, target) > 32) {
    dog.x = hero.x;
    dog.y = hero.y;
  }
  dog.task = {area: level, target, path: [...approach.slice(0, -1), target, ...after], step: 0, digTime: .55};
}

function updateLoki(dt) {
  dog.moving = false;
  const task = dog.task;
  if (!task) {
    if (!dog.waiting && distance(dog, hero) > 16) follow(dog, hero, 104, dt);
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
    if (!area.dogPlate && area.digs.every(dig => dig.active)) finishRegion(area);
    else sound.effect('pick');
  } else if (target.kind === 'dogPlate') {
    dog.waiting = target;
    sound.effect('pick');
  } else if (target.kind === 'scent') {
    openSecret(target, area);
  } else if (target.kind === 'scentTrail') {
    journey.journal.discoveries.add(target.gate?.id || 'orchardTracks');
    if (target.gate) openSecret(target.gate, area);
    else {
      saveJournal();
      sound.effect('secret');
    }
  } else if (target.kind === 'sluiceVent') {
    if (!task.returning) dog.waiting = area.sluice.relay.plate;
    sound.effect('pick');
  } else {
    dog.carrying = false;
    area.cellKey = true;
    sound.effect('key');
  }
  dog.task = null;
  dog.refresh = 0;
}

function trapPhase(trap) {
  const cycle = (screen.time + trap.offset) % 2.2;
  return cycle < .72 ? 'rest' : cycle < 1.35 ? 'warn' : 'fire';
}

function movementInput() {
  const touch = touches.values().next().value;
  return {
    dx: touch?.dx || drag?.dx || Number(keyboard.has('right')) - Number(keyboard.has('left')),
    dy: touch?.dy || drag?.dy || Number(keyboard.has('down')) - Number(keyboard.has('up'))
  };
}

function updateEchoes() {
  for (const secret of level.sideSecrets) {
    if (!secret.chimes || secret.gate.open) continue;
    let range = 62;
    let nearest;
    for (const [index, source] of secret.chimes.entries()) {
      const gap = distance(hero, source);
      if (gap >= range) continue;
      range = gap;
      nearest = {source, index};
    }
    if (!nearest || screen.time - (secret.echo?.time ?? -3) < 1.6) continue;
    secret.echo = {...nearest, time: screen.time};
    sound.echo(nearest.index, 1 - range / 62);
  }
}

function update(dt) {
  if (level.sluice?.transition) {
    level.sluice.transition.time += dt;
    if (level.sluice.transition.time >= .90) settleSluice();
    return;
  }
  if (hero.hitPause > 0) {
    hero.hitPause -= dt;
    return;
  }
  if (hero.leap) {
    updateLeap(dt);
    setCamera(1 - Math.exp(-dt * 10));
    return;
  }
  const {dx, dy} = movementInput();
  hero.moving = Boolean(dx || dy);
  hero.runTime = level.leaps.length && hero.moving && !hero.swing && !hero.bowShot && !hero.dodge ? hero.runTime + dt : 0;
  if (hero.push) {
    updatePush(dt);
  } else if (hero.dodge > 0) {
    move(hero, hero.facing.x * 224 * dt, hero.facing.y * 224 * dt);
  } else if (hero.moving) {
    const length = Math.hypot(dx, dy);
    const liveFacing = {x: dx / length, y: dy / length};
    if (!hero.swing && !hero.bowShot) hero.facing = liveFacing;
    const speed = hero.swing ? 74 : hero.bowShot ? 80 : hero.runTime > .24 ? 126 : 88;
    move(hero, liveFacing.x * speed * dt, liveFacing.y * speed * dt);
    const ramp = hero.runTime > .24 && level.leaps.find(stone => {
      const heading = direction(stone, stone.outlet);
      return distance(hero, stone) < 13 && heading.x * liveFacing.x + heading.y * liveFacing.y > .48;
    });
    if (ramp && startLeap(ramp)) return;
    if (dx && crossSidePassage(Math.sign(dx))) return;
  }
  for (const timer of ['comboTime', 'invincible', 'dodge', 'dodgeCooldown', 'shotCooldown']) {
    hero[timer] = Math.max(0, hero[timer] - dt);
  }
  followRegion();
  updateEchoes();
  updateSwing(dt);
  if (screen.mode !== 'play') return;
  updateLoki(dt);
  if (!level.cleared && level.heroPlate && dog.waiting === level.dogPlate && distance(hero, level.heroPlate) < 10) {
    dog.waiting = null;
    finishRegion();
  }
  if (level.gateOpening && !level.cellOpen) {
    level.gateLift = Math.min(1, level.gateLift + dt * 2.4);
    if (level.gateLift === 1) {
      level.cellOpen = true;
      refreshRoutes(journey);
      dog.refresh = 0;
    }
  }
  for (const trap of level.traps) {
    if (trapPhase(trap) === 'fire' && Math.abs(hero.y - trap.y) <= trap.halfDepth && Math.abs(hero.x - trap.x) <= trap.halfWidth) damage(trap);
  }
  if (level.rabbit?.escape !== undefined) level.rabbit.escape = Math.min(1, level.rabbit.escape + dt * 1.5);
  for (const item of level.items) {
    if (item.active || item.kind === 'crystal' || item.kind === 'rope' || (item.kind === 'heal' && hero.hp === hero.maxHp)) continue;
    if (distance(item, hero) < 13) collect(item);
  }
  for (const enemy of level.foes) {
    if (enemy.hp <= 0) continue;
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.moving = false;
    if (enemy.kind === 'bat') {
      updateBat(enemy, dt);
      continue;
    }
    if (enemy.kind === 'guard' && updateGuard(enemy, dt)) continue;
    if (enemy.kind === 'archer' && updateArcher(enemy, dt)) continue;
    const target = distance(enemy, hero) < 103 ? hero : enemy.home;
    if (distance(enemy, target) > 5) follow(enemy, target, 41, dt);
    if (enemy.kind === 'shade' && distance(enemy, hero) < 11) damage(enemy);
  }
  updateBoss(dt);
  if (screen.mode === 'play') playAreaMusic();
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
  const position = hero.push ? pushPosition(hero.push) : hero;
  const focusX = anchor ? (position.x + anchor.x) / 2 : position.x;
  const focusY = anchor ? (position.y + anchor.y) / 2 : position.y;
  const x = clamp(focusX - view.w / 2, 0, worldWidth * tileSize - view.w);
  const availableHeight = journey.height * tileSize - view.h;
  const y = availableHeight < 0 ? availableHeight / 2 : clamp(focusY - view.h * (anchor ? .31 : .5), 0, availableHeight);
  camera.x += (x - camera.x) * weight;
  camera.y += (y - camera.y) * weight;
}

function updateHud() {
  const {chapter} = level;
  const health = $('#health');
  if (health.dataset.hp !== String(hero.hp) || health.dataset.capacity !== String(hero.maxHp)) {
    health.dataset.hp = hero.hp;
    health.dataset.capacity = hero.maxHp;
    health.setAttribute('aria-label', hero.hp + ' de ' + hero.maxHp + ' corações de vida');
    health.replaceChildren(...Array.from({length: hero.maxHp}, (_, index) => {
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
  if (level.windDials.length) inventory = 'Ventos ' + level.windDials.filter(dial => dial.turn === dial.goal).length + '/2';
  if (level.sluice) inventory = level.sluice.low ? 'Nível baixo' : 'Nível alto';
  if (level.plates.length) inventory = 'Placas ' + level.plates.filter(plate => level.blocks.some(block => distance(plate, block) < 1)).length + '/2';
  if (level.targets.length) inventory = 'Lanternas ' + level.targets.filter(target => target.active).length + '/' + level.targets.length;
  if (level.digs.length) {
    inventory = 'Selos ' + level.digs.filter(dig => dig.active).length + '/' + level.digs.length;
    if (level.dogPlate && level.digs.every(dig => dig.active)) {
      inventory += '\nPlacas ' + (level.cleared ? '2' : dog.waiting === level.dogPlate ? '1' : '0') + '/2';
    }
  }
  if (level.boss?.hp > 0 && level.boss.phase !== 'wait') {
    inventory = 'Monstro ' + level.boss.hp + '/' + level.boss.maxHp;
    if (level.boss.revealed) inventory += '\nCorações ' + level.boss.hearts.filter(heart => heart.hp <= 0).length + '/2';
    else if (level.boss.stage === 2) inventory += '\nChamas ' + level.braziers.filter(brazier => brazier.lit).length + '/3';
  }
  if ($('#inventory').textContent !== inventory) $('#inventory').textContent = inventory;
  const target = nearby();
  const verbs = {sign: 'Ler', runeSeal: 'Ler', windDial: 'Girar', moss: 'Examinar', echoDoor: 'Tocar pedra', thicket: 'Cortar galhos', dogPlate: dog.waiting ? 'Chamar Loki' : 'Fica!',
    scent: 'Farejar', scentTrail: 'Farejar', rabbit: 'Ajudar', valve: !level.sluice?.unlocked ? 'Examinar' : level.sluice.low ? 'Subir água' : 'Baixar água',
    latch: 'Pegar', trailStone: 'Viajar',
    maintenance: 'Passagem', sluiceVent: dog.waiting ? 'Chamar Loki' : 'Mandar Loki',
    mage: 'Falar', antonio: 'Falar', cell: level.cellKey ? 'Abrir cela' : 'Cela',
    marker: 'Ler', bonus: 'Abrir baú', equipment: 'Abrir baú', block: 'Empurrar', leap: 'Correr e pular', rope: 'Cortar', vent: 'Loki', dig: 'Farejar'};
  $('#interact-label').textContent = canDodge() && !target ? 'Esquiva' :
    target ? verbs[target.kind] || 'Interagir' : 'Interagir';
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

function drawScentTrail(trail, discovery) {
  const task = dog.task?.target === trail ? dog.task : null;
  const {tracks, tint = '#f1d48e'} = trail;
  const revealed = journey.journal.discoveries.has(discovery) ? tracks.length : task ? task.step - task.path.length + tracks.length : 0;
  art.pawPrint(trail, tint);
  for (let i = 0; i < revealed; i++) art.pawPrint(tracks[i], tint);
}

function drawRegion(area, ctx, actors) {
  const {chapter} = area;
  if (area.cabin) actors.push({y: area.cabin.y - 9, draw: () => art.cabin(area.cabin, screen.time)});
  if (area.landmark) actors.push({y: area.landmark.y, draw: () => art.castleTower(area.landmark, chapter.style === 'cloister')});
  if (!motion.matches) {
    scenery.ripples(ctx, area.water, screen.time, Boolean(chapter.leaps));
    if (chapter.style !== 'forest') scenery.atmosphere(ctx, area, screen.time);
  }
  if (area.splash && screen.time - area.splash.start < .55) {
    art.splash(area.splash, screen.time - area.splash.start);
  }
  if (area.sluice?.transition) drawWaterChange(area, ctx);
  if (area.boss?.hp > 0 && area.boss.phase !== 'wait') {
    art.box(0, area.top * tileSize, worldWidth * tileSize, chapter.height * tileSize,
      area.boss.phase === 'recover' ? '#21193632' : '#190f3b62');
  }
  if (chapter.style === 'forest' && !motion.matches) {
    for (let i = 0; i < 21; i++) {
      const u = 23 + i * 197 % 432;
      const v = area.top * tileSize + 23 + i * 113 % (chapter.height * tileSize - 46);
      if (tileAt(u, v) === '.') art.firefly(u, v, screen.time, i);
    }
  }
  if (area.barrier && !area.sluice) art.brambles(area.barrier.x, area.barrier.y, area.cleared, chapter.style);
  if (area.sideOut) art.sidePassage(area.sideOut, sideExitOpen(area, journey));
  if (area.sideIn) art.sidePassage(area.sideIn, true);
  if (area.secret) art.secretDoor(area.secret);
  if (area.trailStone) art.trailStone(area.trailStone, journey.journal.bow, screen.time);
  if (area.maintenance) {
    const open = area.maintenance.sluice.low && (area.sluice || journey.journal.discoveries.has('maintenance'));
    art.maintenanceHatch(area.maintenance, open);
  }
  if (area.scentTrail && !area.secret.open) drawScentTrail(area.scentTrail, 'orchardTracks');
  for (const {gate, chest, trail, chimes, echo} of area.sideSecrets) {
    art.secretDoor(gate);
    if (trail && !journey.journal.collection.has(chest.id)) drawScentTrail(trail, chest.id);
    if (chimes && !gate.open) {
      for (const source of chimes) art.echoStone(source, source === echo?.source ? screen.time - echo.time : -1);
    }
  }
  if (area.sluice) {
    const {valve, latch, low, unlatched, unlocked, relay} = area.sluice;
    actors.push({y: valve.y, draw: () => {
      art.sluice(valve.x, valve.y, low, area.sluice.transition?.time);
      art.relaySigil(valve.x, valve.y - 23, unlocked);
    }});
    art.sluiceGate(area.barrier.x, area.barrier.y + 2, low && unlatched);
    if (!unlatched) art.key(latch.x, latch.y, screen.time);
    const occupied = dog.waiting === relay.plate;
    art.vent(relay.vent.x, relay.vent.y, !unlocked && !occupied && dog.task?.target !== relay.vent, screen.time);
    art.companionPlate(relay.plate, true, occupied, true);
    art.relaySigil(relay.plate.x, relay.plate.y + 3, occupied || unlocked);
    art.arrowTarget({...relay.target, active: unlocked}, screen.time, !occupied);
    art.relaySigil(relay.target.x, relay.target.y, occupied || unlocked);
  }
  if (area.rabbit && area.secret.open && (!journey.journal.collection.has('coracao') || area.rabbit.escape < 1)) {
    const {x, y, escape} = area.rabbit;
    actors.push({y, draw: () => art.rabbit(x + (escape || 0) * 35, y, escape, screen.time)});
  }
  if (area.runeSeal) art.runeStone(area.runeSeal, area.count);
  for (const dial of area.windDials) actors.push({y: dial.y, draw: () => art.windDial(dial, screen.time)});
  if (area.dogPlate) {
    const ready = area.digs.every(dig => dig.active);
    art.companionPlate(area.dogPlate, ready, area.cleared || dog.waiting === area.dogPlate, true);
    if (area.heroPlate) art.companionPlate(area.heroPlate, ready, area.cleared, false);
  }
  if (chapter.bridge && !area.cleared) {
    const [left, top, width, height] = chapter.bridge;
    const sill = point([left + (width - 1) / 2, area.top + top + height]);
    art.raisedBridge(sill.x, sill.y);
  }
  if (area.boss?.hp > 0 || area.boss?.complaining) art.boss(area.boss, screen.time);
  if (area.boss?.revealed) {
    for (const heart of area.boss.hearts) {
      if (heart.hp > 0) actors.push({y: heart.y, draw: () => art.bossHeart(heart, screen.time)});
    }
  }
  for (const brazier of area.braziers || (area.bowBridge ? [area.bowBridge.beacon] : [])) {
    actors.push({y: brazier.y, draw: () => art.brazier(brazier, screen.time)});
  }
  if (area.cell) art.cell(area.cell.x, area.cell.y, area.gateLift);
  if (area.vent) {
    const task = dog.task;
    const ventOpen = area.cellKey || (task?.target === area.vent && task.step >= task.path.length - 2);
    art.vent(area.vent.x, area.vent.y - tileSize, !ventOpen, screen.time);
  }
  if (area.prisonKey && !area.cellKey && !dog.carrying) art.key(area.prisonKey.x, area.prisonKey.y, screen.time);
  for (const target of area.targets) {
    art.arrowTarget(target, screen.time, target === area.relayTarget && dog.waiting !== area.dogPlate);
  }
  for (const trap of area.traps) art.trap(trap, trapPhase(trap), screen.time);
  for (const dig of area.digs) art.dig(dig, screen.time);
  const {collection, bow} = journey.journal;
  const sideChests = area.sideSecrets.filter(({gate}) => gate.open).map(({chest}) => chest);
  for (const chest of [area.bonus, area.bowBridge?.chest, area.sluice?.chest, ...sideChests]) {
    if (!chest || (chest === area.bonus && area.secret?.kind === 'thicket' && !area.secret.open)) continue;
    const {x, y, id} = chest;
    actors.push({y, draw: () => art.bonusChest(x, y, collection.has(id), screen.time, false)});
  }
  if (area.equipment) {
    const {x, y} = area.equipment;
    actors.push({y, draw: () => art.bonusChest(x, y, bow, screen.time, true)});
  }
  for (const plate of area.plates) art.plate(plate.x, plate.y, area.blocks.some(block => distance(block, plate) < 1));
  for (const block of area.blocks) {
    const push = hero.push?.block === block ? hero.push : null;
    const progress = push ? pushProgress(push) : 0;
    const x = push ? block.x + (push.x - block.x) * progress : block.x;
    const y = push ? block.y + (push.y - block.y) * progress : block.y;
    actors.push({y, draw: () => art.block(x, y)});
  }
  for (const stone of area.leaps) art.leapStone(stone.x, stone.y, screen.time, direction(stone, stone.outlet));
  for (const item of area.items) {
    if (!item.active || item.kind === 'crystal' || item.kind === 'rope') {
      actors.push({y: item.y, draw: () => {
        if (item.kind === 'rope') art.rope(item, distance(hero, item) <= 31);
        else {
          art.item(item.kind, item.x, item.y, screen.time, item.active);
          if (item.kind === 'crystal' && area.runeSeal) art.runeGlyph(item.x, item.y + 4, item.index, item.active);
        }
      }});
    }
  }
  for (const {x, y} of area.lanterns) actors.push({y, draw: () => art.lantern(x, y, screen.time)});
  for (const pot of area.pots) actors.push({y: pot.y, draw: () => art.pot(pot)});
  if (area.resetStone && !area.cleared) art.sign(area.resetStone.x, area.resetStone.y);
  if (area.marker) art.sign(area.marker.x, area.marker.y);
  if (area.mage) actors.push({...area.mage,
    draw: () => art.mage(area.mage.x, area.mage.y, screen.time, screen.mode === 'dialogue' && area === level)});
  if (area.antonio) actors.push({...area.antonio,
    draw: () => art.antonio(area.antonio.x, area.antonio.y, screen.mode === 'dialogue' && area === level)});
  for (const enemy of area.foes) {
    if (enemy.hp > 0) actors.push({...enemy, draw: () => art.foe(enemy, screen.time)});
  }
  for (const shot of area.shots) {
    if (shot.arrow) art.projectile(shot, '#f5a179');
    else art.shadowSpark(shot.x, shot.y, screen.time);
  }
  for (const arrow of area.arrows) art.projectile(arrow, '#f5dfa3', 10);
  for (const spark of area.sparks) art.box(spark.x, spark.y, 2, 2, spark.color);
}

function draw() {
  const x = Math.round(camera.x);
  const y = Math.round(camera.y);
  const ctx = engine.paintActors(x, y);
  ctx.save();
  ctx.translate(-x, -y);
  const actors = [
    {y: dog.y, draw: () => {
      const task = dog.task;
      if (task?.target.kind === 'sluiceVent' && dog.y > task.target.y + 4 && dog.y < task.area.sluice.relay.plate.y - 5) return;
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
  if (screen.mode === 'rope-cut') updateRopeCut();
  draw();
}

window.addEventListener('keydown', event => {
  if (screen.mode === 'rope-cut') {
    if (event.code === 'Escape') resumeGame();
    if (event.code === 'Space' || event.code === 'KeyE') {
      event.preventDefault();
      if (!event.repeat) attemptRopeCut();
    }
    return;
  }
  if (event.code === 'Escape' && !event.repeat) {
    if (screen.mode === 'paused') screen.resume();
    else if (panel.classList.contains('tablet-overlay')) resumeGame();
    else if (screen.mode === 'play') pauseGame();
    return;
  }
  if (screen.mode !== 'play') return;
  if (keyMap[event.code]) {
    event.preventDefault();
    keyboard.add(keyMap[event.code]);
  } else if (event.code === 'Space' && (keyboard.size || !event.target.closest?.('button'))) {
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
    if (drag?.id !== event.pointerId) return;
    if (type === 'pointerup' && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) <= 9) tapRope(event);
    drag = undefined;
  });
}
const dpad = $('.dpad');
function readDpad(event) {
  const bounds = dpad.getBoundingClientRect();
  const x = event.clientX - bounds.left - bounds.width / 2;
  const y = event.clientY - bounds.top - bounds.height / 2;
  const active = Math.hypot(x, y) > bounds.width * .105;
  const angle = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * (Math.PI / 4);
  const dx = active ? Math.round(Math.cos(angle)) : 0;
  const dy = active ? Math.round(Math.sin(angle)) : 0;
  touches.set(event.pointerId, {dx, dy});
  dpad.dataset.held = [dx < 0 && 'left', dx > 0 && 'right', dy < 0 && 'up', dy > 0 && 'down'].filter(Boolean).join(' ');
}
dpad.addEventListener('pointerdown', event => {
  if (screen.mode !== 'play' || touches.size || event.button !== 0) return;
  event.preventDefault();
  dpad.setPointerCapture(event.pointerId);
  readDpad(event);
});
dpad.addEventListener('pointermove', event => {
  if (touches.has(event.pointerId)) readDpad(event);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  dpad.addEventListener(type, event => {
    if (touches.delete(event.pointerId)) dpad.removeAttribute('data-held');
  });
}
const attackButton = $('#attack');
let bowPointer;
attackButton.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  event.preventDefault();
  const previousShot = hero?.bowShot;
  attack();
  if (!hero?.bowShot || hero.bowShot === previousShot) return;
  bowPointer = {id: event.pointerId, x: event.clientX, y: event.clientY, shot: hero.bowShot};
  if (event.isTrusted) attackButton.setPointerCapture(event.pointerId);
});
attackButton.addEventListener('pointermove', event => {
  if (bowPointer?.id !== event.pointerId || hero.bowShot !== bowPointer.shot) return;
  const dx = event.clientX - bowPointer.x;
  const dy = event.clientY - bowPointer.y;
  const length = Math.hypot(dx, dy);
  if (length >= 8) bowPointer.shot.aim = {x: dx / length, y: dy / length};
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  attackButton.addEventListener(type, event => {
    if (bowPointer?.id === event.pointerId) bowPointer = null;
  });
}
attackButton.addEventListener('click', event => {
  if (event.detail === 0) attack();
});
const interactButton = $('#interact');
interactButton.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  event.preventDefault();
  interact();
});
interactButton.addEventListener('click', event => {
  if (event.detail === 0) interact();
});
$('#equip').addEventListener('click', switchWeapon);
$('#pause').addEventListener('click', () => pauseGame());
sound.bindControl($('#music'));
function resizeView() {
  const world = $('#world');
  const ratio = world.clientWidth && world.clientHeight ? world.clientWidth / world.clientHeight : 224 / 332;
  const preferredHeight = handheldLandscape.matches ? Math.round(340 / ratio) :
    portrait.matches ? Math.min(300, Math.round(176 / ratio)) : 168;
  const height = Math.max(1, Math.min(preferredHeight, Math.floor(worldWidth * tileSize / ratio)));
  const width = Math.max(1, Math.round(height * ratio));
  if (view.w === width && view.h === height) return;
  view.w = width;
  view.h = height;
  engine.resize(view.w, view.h);
  if (level) setCamera(1);
}
portrait.addEventListener('change', resizeView);
handheldLandscape.addEventListener('change', resizeView);
document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('webkitfullscreenchange', updateFullscreen);
appDisplay.addEventListener('change', updateFullscreen);
