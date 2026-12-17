// Coordinates live in each region. The passage at the north edge lines up with the next trail.
const chapters = [
  {
    name: 'Floresta dos Corações', style: 'forest', track: 'opening', height: 24,
    start: [14, 21], north: 19, clearFoes: true,
    cabin: {front: [10, 21], doorway: [10, 20], footprint: [8, 18, 5, 3]},
    scenery: [['blossom', 5, 21], ['blossom', 10, 12], ['blossom', 25, 8], ['blossom', 4, 4]],
    paths: [[13, 13, 3, 10], [8, 21, 7, 2], [5, 16, 18, 3], [5, 7, 3, 11], [6, 6, 16, 3], [18, 0, 3, 8], [19, 10, 3, 8]],
    walls: [[3, 3, 4, 2], [9, 10, 5, 4], [16, 11, 2, 3], [23, 5, 5, 4], [24, 12, 3, 4],
      [4, 20, 4, 2], [2, 18, 4, 1], [2, 19, 1, 2], [3, 20, 1, 1], [28, 15, 1, 1], [28, 21, 1, 2]],
    water: [[2, 11, 2, 6], [24, 16, 4, 5]],
    items: [['heart', 14, 18], ['heart', 21, 15], ['heart', 19, 10], ['heart', 8, 17],
      ['heart', 6, 12], ['heart', 10, 8], ['heart', 16, 6], ['heart', 22, 4]],
    foes: [['shade', 12, 17], ['shade', 20, 12], ['shade', 6, 14], ['shade', 11, 6], ['shade', 18, 5]],
    bonus: ['folha', 4, 19],
    secret: {door: [5, 19], kind: 'thicket'},
    bowBridge: {beacon: [28, 20], span: [24, 19, 4, 1], chest: ['medalhao', 28, 17]},
    trailStone: [22, 21],
    marker: [21, 19, 'Sinais na margem', 'Uma flecha no braseiro da outra margem revela a ponte.']
  },
  {
    name: 'Rio da Bruma', style: 'river', track: 3, height: 23,
    scenery: [['moor', 3, 8], ['moor', 25, 11], ['reeds', 4, 18], ['reeds', 26, 16]],
    start: [19, 21], north: 10,
    paths: [[18, 15, 3, 8], [6, 15, 18, 3], [14, 13, 3, 5], [14, 6, 3, 4], [9, 5, 8, 3], [9, 0, 3, 7]],
    walls: [[3, 17, 3, 3], [25, 14, 3, 4], [3, 3, 3, 3], [22, 4, 4, 2]],
    water: [[1, 9, 28, 5], [1, 8, 5, 1], [23, 14, 6, 1]],
    bridge: [14, 9, 3, 5],
    items: [['rope', 7, 15], ['rope', 23, 15]],
    bonus: ['concha', 26, 20]
  },
  {
    name: 'Pedras da Correnteza', style: 'current', track: 'current', height: 21,
    scenery: [['ramp', 8, 12], ['ramp', 22, 9], ['reeds', 4, 14], ['ramp', 25, 15]],
    start: [10, 19], north: 10,
    paths: [[9, 14, 4, 7], [19, 4, 5, 3], [9, 4, 13, 2], [9, 0, 3, 6]],
    walls: [[3, 14, 4, 2], [24, 14, 4, 3], [24, 3, 3, 3]],
    water: [[1, 7, 28, 3], [1, 10, 14, 2], [20, 10, 9, 2], [1, 12, 28, 2]],
    leaps: [[[10, 14], [15, 11]], [[19, 10], [22, 6]]]
  },
  {
    name: 'Clareira do Albus', style: 'grove', track: 5, height: 22,
    scenery: [['study', 15, 6], ['study', 5, 8], ['blossom', 26, 8]],
    start: [10, 20], north: 23,
    paths: [[9, 11, 3, 11], [9, 10, 16, 3], [22, 0, 3, 12]],
    walls: [[3, 5, 4, 5], [3, 15, 4, 3], [14, 4, 4, 3], [26, 5, 2, 5], [19, 15, 5, 3],
      [3, 3, 2, 1], [3, 4, 6, 1]],
    water: [[15, 15, 3, 5]],
    mage: [12, 10],
    bonus: ['vagaLume', 6, 3],
    secret: {door: [8, 3], kind: 'moss'},
    lanterns: [[8, 11], [15, 12], [21, 9], [24, 4]]
  },
  {
    name: 'Jardim das Estátuas', style: 'terrace', track: 'garden', height: 22,
    scenery: [['statue', 5, 8], ['statue', 13, 6], ['statue', 10, 19], ['blossom', 26, 5]],
    start: [23, 20], sideExit: {out: [28, 10], in: [1, 20]},
    paths: [[22, 9, 3, 13], [7, 13, 17, 3], [17, 8, 3, 7], [23, 9, 7, 3]],
    walls: [[3, 6, 4, 4], [8, 18, 6, 2], [12, 5, 4, 2], [25, 4, 3, 3], [3, 15, 2, 2]],
    blocks: [[10, 14], [18, 12]], plates: [[12, 14], [18, 9]],
    equipment: ['bow', 26, 10],
    trailStone: [25, 19],
    resetStone: [22, 18],
    lanterns: [[12, 15], [20, 9]]
  },
  {
    name: 'Ruínas do Vento', style: 'ruins', track: 4, height: 24,
    scenery: [['vane', 5, 16], ['vane', 15, 13], ['vane', 20, 10], ['vane', 26, 11]],
    start: [2, 20], north: 8,
    paths: [[22, 15, 3, 8], [8, 15, 17, 3], [7, 0, 3, 20], [8, 6, 13, 3], [0, 19, 10, 3]],
    walls: [[4, 15, 2, 4], [11, 12, 6, 2], [13, 5, 2, 1], [19, 6, 2, 2], [19, 9, 3, 3], [25, 9, 3, 4]],
    foes: [['guard', 19, 15], ['guard', 8, 7]],
    windDials: [[8, 16, 1, 3], [22, 8, 0, 2]],
    marker: [5, 20, 'Inscrição do vento', 'O vento âmbar segue para oeste. O vento azul segue para o sul.'],
    bonus: ['colher', 24, 4],
    lanterns: [[20, 17], [10, 14], [6, 7]]
  },
  {
    name: 'Encosta dos Cristais', style: 'foothills', track: 'runes', height: 25,
    start: [8, 23], north: 17, clearItems: true,
    landmark: [15, 10],
    scenery: [['crystal', 4, 11], ['crystal', 12, 10], ['crystal', 15, 19], ['crystal', 27, 12]],
    paths: [[7, 14, 3, 11], [6, 13, 18, 3], [21, 5, 3, 10], [11, 5, 12, 3], [16, 0, 3, 6]],
    walls: [[3, 5, 3, 9], [11, 9, 8, 2], [11, 17, 6, 4], [26, 5, 2, 11], [3, 17, 2, 4]],
    water: [[1, 2, 4, 3]],
    items: [['crystal', 7, 10], ['crystal', 22, 15], ['crystal', 19, 6]],
    runeSeal: {stone: [10, 16], order: [2, 0, 1]},
    foes: [['shade', 9, 10], ['guard', 20, 13], ['shade', 22, 6]],
    bonus: ['pedra', 8, 4],
    lanterns: [[6, 15], [19, 8], [16, 4]]
  },
  {
    name: 'Galeria dos Ecos', style: 'grotto', track: 'echoes', height: 24,
    scenery: [['cave', 4, 6], ['cave', 10, 19], ['cave', 22, 10], ['cave', 24, 16]],
    start: [17, 22], sideExit: {out: [1, 11], in: [28, 21]}, clearFoes: true,
    paths: [[16, 15, 3, 8], [6, 14, 15, 3], [6, 5, 3, 11], [7, 5, 12, 3], [0, 10, 7, 3]],
    water: [[11, 9, 5, 4]],
    walls: [[3, 4, 2, 5], [9, 17, 3, 4], [20, 8, 4, 3], [23, 15, 4, 4], [26, 5, 2, 5],
      [22, 3, 6, 1], [22, 7, 6, 1], [22, 4, 1, 1], [22, 6, 1, 1], [27, 4, 1, 3]],
    sideSecrets: [{door: [22, 5], chest: ['quartzo', 25, 5], chimes: [[19, 12], [21, 6]]}],
    foes: [['archer', 20, 13], ['bat', 12, 15], ['bat', 7, 10], ['archer', 12, 6]],
    bonus: ['pena', 25, 8],
    marker: [17, 20, 'Marca de Albus', 'Os morcegos voam acima do alcance da espada. Acerte as asas deles com o arco.']
  },
  {
    name: 'Cisterna das Lanternas', style: 'cistern', track: 'marsh', height: 24,
    maintenance: [5, 6],
    scenery: [['basin', 5, 5], ['basin', 25, 8], ['basin', 23, 17], ['basin', 12, 9]],
    start: [27, 21], north: 21,
    paths: [[16, 14, 3, 9], [6, 13, 16, 3], [6, 5, 3, 10], [7, 5, 16, 3], [20, 0, 3, 7], [17, 20, 13, 3]],
    water: [[10, 8, 11, 5], [1, 9, 4, 8]],
    walls: [[4, 3, 3, 3], [24, 6, 4, 4], [22, 16, 5, 3]],
    targets: [[13, 7], [18, 7], [21, 10]],
    relay: {plate: [8, 16], target: 2},
    foes: [['bat', 19, 15], ['archer', 8, 7]],
    lanterns: [[13, 13], [18, 13], [9, 10]]
  },
  {
    name: 'Aqueduto das Sombras', style: 'aqueduct', track: 'aqueduct', height: 23,
    scenery: [['pipe', 16, 19], ['pipe', 25, 18], ['pipe', 14, 8], ['pipe', 24, 6]],
    start: [21, 21], north: 9,
    paths: [[20, 16, 3, 7], [8, 15, 15, 3], [8, 0, 3, 17]],
    water: [[1, 8, 7, 3], [11, 8, 18, 3], [1, 12, 7, 2], [11, 12, 18, 2], [12, 4, 4, 4], [8, 3, 3, 2]],
    walls: [[15, 18, 3, 2], [24, 17, 4, 3], [12, 3, 4, 1], [12, 8, 4, 1], [22, 4, 6, 1],
      [22, 6, 6, 1], [27, 5, 1, 1], [4, 3, 3, 1], [4, 4, 1, 1], [4, 5, 4, 1]],
    traps: [[9, 13], [9, 9]],
    marker: [7, 6, 'Inscrição da comporta', 'Só as patas do Loki passam pelo duto. Com ele na placa, acerte o alvo de cobre do corredor sul. A passarela alta ainda leva à trava da grade.'],
    items: [['heal', 14, 16], ['heal', 9, 5]],
    foes: [['guard', 18, 15]],
    bonus: ['engrenagem', 24, 5],
    secret: {door: [22, 5], kind: 'moss'},
    sluice: {valve: [10, 6], latch: [19, 5], span: [12, 6, 4, 1], drain: [8, 3, 3, 2],
      chest: ['pluma', 6, 4], tunnel: [7, 3], relay: {vent: [6, 7], plate: [6, 10], target: [16, 11]}}
  },
  {
    name: 'Pomar dos Rastros', style: 'cloister', track: 'orchard', height: 24,
    landmark: [15, 8],
    scenery: [['apple', 5, 18], ['apple', 15, 16], ['apple', 8, 8], ['apple', 25, 10]],
    scentTrail: [[12, 12], [12, 10], [11, 8], [11, 5], [8, 5], [7, 5]],
    start: [9, 22], north: 17,
    paths: [[8, 13, 3, 11], [9, 12, 13, 3], [20, 6, 3, 8], [16, 0, 3, 8]],
    walls: [[4, 16, 3, 3], [13, 15, 6, 3], [13, 6, 4, 3], [24, 8, 4, 3], [7, 6, 4, 4],
      [2, 4, 5, 1], [2, 6, 5, 1], [2, 5, 1, 1], [1, 15, 4, 1], [1, 20, 4, 1],
      [24, 16, 5, 1], [24, 21, 5, 1], [24, 17, 1, 1], [24, 19, 1, 2]],
    sideSecrets: [
      {door: [4, 19], chest: ['maca', 2, 18], path: [[7, 21], [6, 21], [5, 20], [5, 19]], tint: '#ffbe88'},
      {door: [24, 18], chest: ['fita', 27, 18], path: [[20, 16], [21, 17], [22, 17], [23, 18]], tint: '#dec0fa'}
    ],
    water: [[1, 9, 4, 4]],
    digs: [[5, 14], [24, 5]],
    pairedPlates: {loki: [5, 10], lari: [22, 9]},
    foes: [['shade', 12, 13], ['bat', 21, 8], ['archer', 22, 19]],
    bonus: ['pinha', 3, 5],
    secret: {door: [6, 5], kind: 'scent'},
    rabbit: [5, 5]
  },
  {
    name: 'Mirante da Saudade', style: 'arena', track: 2, height: 23,
    scenery: [['obelisk', 4, 16], ['obelisk', 5, 7], ['obelisk', 25, 6], ['obelisk', 24, 16]],
    start: [17, 21], north: 14,
    paths: [[16, 15, 3, 8], [8, 6, 14, 11], [13, 0, 3, 7]],
    walls: [[2, 4, 4, 5], [3, 14, 3, 4], [24, 5, 4, 4], [23, 15, 4, 5], [10, 19, 2, 2]],
    boss: [14, 9],
    bossHearts: [[11, 11], [17, 11]],
    braziers: [[10, 8], [19, 8], [10, 13]],
    pots: [[9, 16], [21, 14], [18, 6]]
  }
];

const reunion = {
  name: 'Prisão das Sombras', style: 'prison', track: 7, height: 19,
  scenery: [['chain', 5, 6], ['chain', 24, 6], ['chain', 6, 14], ['chain', 22, 14]],
  start: [14, 17], antonio: [14, 5], cell: [14, 8], vent: [17, 9], prisonKey: [17, 6],
  paths: [[13, 4, 3, 15], [7, 10, 15, 3]],
  walls: [[10, 3, 9, 1], [10, 4, 1, 5], [18, 4, 1, 5], [11, 8, 2, 1], [16, 8, 2, 1],
    [4, 5, 3, 4], [23, 5, 3, 4], [4, 13, 4, 3], [21, 13, 4, 3]],
  lanterns: [[12, 9], [16, 9], [11, 14], [17, 14]]
};

const souvenirs = {
  folha: {sprite: 0, sheet: 'achados', name: 'Folha em forma de coração', detail: 'Caiu de uma árvore particularmente romântica.'},
  concha: {sprite: 1, sheet: 'achados', name: 'Conchinha desafinada', detail: 'Se encostar no ouvido, ela canta baixinho fora do tom.'},
  vagaLume: {sprite: 2, sheet: 'achados', name: 'Pote de brilho de vaga-lume', detail: 'O vaga-lume já foi embora. O brilho ficou de lembrança.'},
  colher: {sprite: 3, sheet: 'achados', name: 'Colher do sentinela', detail: 'A arma secreta para atacar a sobremesa.'},
  pedra: {sprite: 4, sheet: 'achados', name: 'Pedrinha que parece queijo', detail: 'O Loki cheirou duas vezes para ter certeza.'},
  pena: {sprite: 5, sheet: 'achados', name: 'Pena do susto', detail: 'O morcego garante que era de outra pessoa.'},
  engrenagem: {sprite: 6, sheet: 'achados', name: 'Engrenagem que sobrou', detail: 'Recolocá-la no aqueduto pareceu uma péssima ideia.'},
  pinha: {sprite: 7, sheet: 'achados', name: 'Pinha favorita do Loki', detail: 'Ele escolheu esta entre vinte iguais.'},
  medalhao: {sprite: 1, name: 'Medalhão da varanda', detail: 'Antonio gravou um ramo no verso para lembrar as tardes que vocês passaram na varanda.'},
  coracao: {sprite: 0, name: 'Coração do Pomar', detail: 'O coelhinho deixou este amuleto. Ele aumenta sua vida máxima em um coração.'},
  pluma: {sprite: 2, name: 'Pluma da Brisa', detail: 'A leveza da pluma permite esquivar de novo mais cedo.'},
  quartzo: {sprite: 0, sheet: 'rastros-e-ecos', name: 'Quartzo do eco', detail: 'Até na bolsa ele guarda o último som da caverna.'},
  maca: {sprite: 1, sheet: 'rastros-e-ecos', name: 'Maçã do pomar', detail: 'Loki escolheu a mais vermelha para levar para casa.'},
  fita: {sprite: 2, sheet: 'rastros-e-ecos', name: 'Fita do Loki', detail: 'O Loki reconheceu o cheiro da fita antes de ver a cor.'}
};

const equipmentItems = {
  sword: {name: 'Espada', sheet: 'equipamentos', sprite: 0},
  bow: {name: 'Arco e flechas', detail: 'Troque de arma com ↻ ou Q.', sheet: 'equipamentos', sprite: 1},
  sluice: {name: 'Trava da comporta', detail: 'Ela libera a grade do túnel quando a água baixa.', sheet: 'equipamentos', sprite: 2}
};

const worldWidth = 30;

const atlasPoints = [
  [21, 87], [42, 83], [56, 75], [80, 63], [57, 55], [35, 52], [18, 41],
  [43, 39], [68, 33], [85, 24], [59, 23], [36, 10], [69, 10]
];

function makeTiles(chapter, south) {
  const tiles = Array.from({length: chapter.height}, (_, y) => Array.from({length: worldWidth}, (_, x) =>
    x === 0 || x === worldWidth - 1 || y === 0 || y === chapter.height - 1 ? '#' : '.'));
  function paint(rectangles, tile) {
    for (const [left, top, width, height] of rectangles || []) {
      for (let y = top; y < top + height; y++) {
        for (let x = left; x < left + width; x++) tiles[y][x] = tile;
      }
    }
  }
  paint(chapter.paths, ':');
  paint(chapter.water, '~');
  paint(chapter.walls, '#');
  for (const [y, pass] of [[0, chapter.north], [chapter.height - 1, south]]) {
    for (let x = 1; x < worldWidth - 1; x++) tiles[y][x] = Math.abs(x - pass) <= 1 ? ':' : '#';
  }
  return tiles;
}
