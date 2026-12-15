// Coordinates live in each region. The passage at the north edge lines up with the next trail.
const chapters = [
  {
    name: 'Floresta dos Corações', style: 'forest', track: 'opening', height: 24,
    start: [14, 21], north: 19, goal: 'Reúna os corações e derrote as cinco sombras.', clearFoes: true,
    passage: 'Suba pela trilha entre as árvores.',
    paths: [[13, 13, 3, 10], [5, 16, 18, 3], [5, 7, 3, 11], [6, 6, 16, 3], [18, 0, 3, 8], [19, 10, 3, 8]],
    walls: [[3, 3, 4, 2], [9, 10, 5, 4], [16, 11, 2, 3], [23, 5, 5, 4], [24, 12, 3, 4], [4, 20, 4, 2]],
    water: [[2, 11, 2, 6], [24, 16, 4, 5]],
    items: [['heart', 14, 18], ['heart', 21, 15], ['heart', 19, 10], ['heart', 8, 17],
      ['heart', 6, 12], ['heart', 10, 8], ['heart', 16, 6], ['heart', 22, 4]],
    foes: [['shade', 12, 17], ['shade', 20, 12], ['shade', 6, 14], ['shade', 11, 6], ['shade', 18, 5]],
    bonus: ['folha', 4, 19],
    signs: [[13, 20, 'Use A para cortar as sombras. Encaixe três golpes para fazer um corte giratório. Explore os desvios para achar baús de lembranças.']]
  },
  {
    name: 'Rio da Bruma', style: 'river', track: 3, height: 23,
    start: [19, 21], north: 10, goal: 'Corte as duas cordas que prendem a ponte.',
    passage: 'Atravesse a ponte e siga pela margem norte.',
    paths: [[18, 15, 3, 8], [6, 15, 18, 3], [14, 13, 3, 5], [14, 6, 3, 4], [9, 5, 8, 3], [9, 0, 3, 7]],
    walls: [[3, 17, 3, 3], [25, 14, 3, 4], [3, 3, 3, 3], [22, 4, 4, 2]],
    water: [[1, 9, 28, 5], [1, 8, 5, 1], [23, 14, 6, 1]],
    bridge: [14, 9, 3, 5],
    items: [['rope', 7, 15], ['rope', 23, 15]],
    bonus: ['concha', 26, 20],
    signs: [[19, 19, 'A ponte está presa por duas cordas, uma em cada lado desta margem. Corte as duas com a espada.']]
  },
  {
    name: 'Pedras da Correnteza', style: 'river', track: 'current', height: 19,
    start: [10, 17], north: 10, goal: 'Use B nas pedras claras para saltar por cima da correnteza.',
    passage: 'Siga pela margem até a clareira de Albus.',
    paths: [[9, 11, 3, 8], [9, 0, 3, 8], [10, 13, 11, 2], [18, 11, 3, 5], [10, 6, 11, 2]],
    walls: [[3, 13, 4, 2], [23, 13, 4, 3], [22, 3, 4, 3]],
    water: [[1, 8, 28, 3]],
    leaps: [[[10, 11], [10, 7]], [[19, 11], [19, 7]]]
  },
  {
    name: 'Clareira do Albus', style: 'grove', track: 5, height: 22,
    start: [10, 20], north: 23, goal: 'Encontre Albus na clareira para aprender a esquiva.',
    passage: 'Siga a trilha para leste, depois suba pelas ruínas.',
    paths: [[9, 11, 3, 11], [9, 10, 16, 3], [22, 0, 3, 12]],
    walls: [[3, 5, 4, 5], [3, 15, 4, 3], [14, 4, 4, 3], [26, 5, 2, 5], [19, 15, 5, 3]],
    water: [[15, 15, 3, 5]],
    mage: [12, 10],
    bonus: ['vagaLume', 6, 3],
    lanterns: [[8, 11], [15, 12], [21, 9], [24, 4]]
  },
  {
    name: 'Jardim das Estátuas', style: 'ruins', track: 'garden', height: 22,
    start: [23, 20], north: 23, goal: 'Empurre os dois blocos para cima das placas douradas.',
    passage: 'A passagem das estátuas está aberta. Siga para as ruínas.',
    paths: [[22, 9, 3, 13], [7, 13, 17, 3], [17, 8, 3, 7], [22, 0, 3, 9]],
    walls: [[3, 6, 4, 4], [8, 18, 6, 2], [12, 5, 4, 2], [25, 4, 3, 3], [3, 15, 2, 2]],
    blocks: [[10, 14], [18, 12]], plates: [[12, 14], [18, 9]],
    equipment: ['bow', 8, 7],
    signs: [[22, 18, 'Fique atrás de um bloco e use B para empurrar. As placas acendem quando o bloco chega.']],
    lanterns: [[12, 15], [20, 9]]
  },
  {
    name: 'Ruínas do Vento', style: 'ruins', track: 4, height: 24,
    start: [23, 22], north: 8, goal: 'Quebre a guarda e derrote os dois sentinelas.', clearFoes: true,
    passage: 'Siga os marcos de pedra para noroeste.',
    paths: [[22, 15, 3, 9], [8, 15, 17, 3], [7, 0, 3, 17], [8, 6, 13, 3]],
    walls: [[4, 15, 2, 4], [11, 12, 6, 2], [13, 5, 2, 1], [19, 6, 2, 2], [19, 9, 3, 3], [25, 9, 3, 4]],
    foes: [['guard', 19, 15], ['guard', 8, 7]],
    bonus: ['colher', 24, 4],
    signs: [[22, 19, 'A seguir: use o terceiro golpe para quebrar o escudo. Pressione B longe de placas e personagens para esquivar.']],
    lanterns: [[20, 17], [10, 14], [6, 7]]
  },
  {
    name: 'Encosta dos Cristais', style: 'castle', track: 6, height: 25,
    start: [8, 23], north: 17, goal: 'Ative os três cristais com a espada.', clearItems: true,
    passage: 'Siga o brilho dos cristais até o mirante.',
    paths: [[7, 14, 3, 11], [6, 13, 18, 3], [21, 5, 3, 10], [11, 5, 12, 3], [16, 0, 3, 6]],
    walls: [[3, 5, 3, 9], [11, 9, 8, 2], [11, 17, 6, 4], [26, 5, 2, 11], [3, 17, 2, 4]],
    water: [[1, 2, 4, 3]],
    items: [['crystal', 7, 10], ['crystal', 22, 15], ['crystal', 19, 6]],
    foes: [['shade', 9, 10], ['guard', 20, 13], ['shade', 22, 6]],
    bonus: ['pedra', 8, 4],
    lanterns: [[6, 15], [19, 8], [16, 4]]
  },
  {
    name: 'Bosque dos Ecos', style: 'grove', track: 'echoes', height: 24,
    start: [17, 22], north: 17, goal: 'Encontre e derrote os arqueiros e morcegos do bosque.', clearFoes: true,
    passage: 'O último trecho leva ao mirante.',
    paths: [[16, 15, 3, 9], [6, 14, 15, 3], [6, 5, 3, 11], [7, 5, 12, 3], [16, 0, 3, 6]],
    water: [[11, 9, 5, 4]],
    walls: [[3, 4, 2, 5], [9, 17, 3, 4], [20, 8, 4, 3], [23, 15, 4, 4], [26, 5, 2, 5]],
    foes: [['archer', 20, 13], ['bat', 12, 15], ['bat', 7, 10], ['archer', 12, 6]],
    bonus: ['pena', 25, 8],
    signs: [[17, 20, 'A esquiva passa pelos disparos. Se achou o arco no jardim, troque a arma pelo botão ao lado de A.']]
  },
  {
    name: 'Brejo das Lanternas', style: 'river', track: 'marsh', height: 24,
    start: [17, 22], north: 21,
    paths: [[16, 14, 3, 10], [6, 13, 16, 3], [6, 5, 3, 10], [7, 5, 16, 3], [20, 0, 3, 7]],
    water: [[10, 8, 11, 5], [1, 9, 4, 8]],
    walls: [[4, 3, 3, 3], [24, 6, 4, 4], [22, 16, 5, 3]],
    equipment: ['bow', 19, 19],
    targets: [[13, 7], [18, 7], [21, 10]],
    foes: [['bat', 19, 15], ['archer', 8, 7]],
    lanterns: [[13, 13], [18, 13], [9, 10]]
  },
  {
    name: 'Aqueduto das Sombras', style: 'castle', track: 'aqueduct', height: 23,
    start: [21, 21], north: 9,
    paths: [[20, 16, 3, 7], [8, 15, 15, 3], [8, 0, 3, 17]],
    water: [[1, 8, 7, 3], [11, 8, 18, 3], [1, 12, 7, 2], [11, 12, 18, 2]],
    walls: [[15, 18, 3, 2], [24, 17, 4, 3], [14, 4, 6, 3]],
    traps: [[9, 13], [9, 9]],
    items: [['heal', 14, 16], ['heal', 9, 5]],
    foes: [['guard', 18, 15]],
    bonus: ['engrenagem', 24, 5]
  },
  {
    name: 'Pomar dos Rastros', style: 'grove', track: 'orchard', height: 24,
    start: [9, 22], north: 17,
    paths: [[8, 13, 3, 11], [9, 12, 13, 3], [20, 6, 3, 8], [16, 0, 3, 8]],
    walls: [[4, 16, 3, 3], [13, 15, 6, 3], [13, 6, 4, 3], [24, 8, 4, 3], [7, 6, 4, 4]],
    water: [[1, 9, 4, 4]],
    digs: [[5, 14], [24, 5]],
    foes: [['shade', 12, 13], ['bat', 21, 8], ['archer', 22, 19]],
    bonus: ['pinha', 4, 5]
  },
  {
    name: 'Mirante da Saudade', style: 'arena', track: 2, height: 23,
    start: [17, 21], north: 14, goal: 'Encontre o Monstro da Saudade no mirante.',
    passage: 'Siga além do mirante até a prisão.',
    paths: [[16, 15, 3, 8], [8, 6, 14, 11], [13, 0, 3, 7]],
    walls: [[2, 4, 4, 5], [3, 14, 3, 4], [24, 5, 4, 4], [23, 15, 4, 5], [10, 19, 2, 2]],
    boss: [14, 9],
    lanterns: [[10, 8], [19, 8], [10, 13], [19, 13]]
  }
];

const reunion = {
  name: 'Prisão das Sombras', style: 'prison', track: 7, height: 19,
  start: [14, 17], antonio: [14, 5], cell: [14, 8], vent: [17, 9], prisonKey: [17, 6],
  paths: [[13, 4, 3, 15], [7, 10, 15, 3]],
  walls: [[10, 3, 9, 1], [10, 4, 1, 5], [18, 4, 1, 5], [11, 8, 2, 1], [16, 8, 2, 1],
    [4, 5, 3, 4], [23, 5, 3, 4], [4, 13, 4, 3], [21, 13, 4, 3]],
  lanterns: [[12, 9], [16, 9], [11, 14], [17, 14]]
};

const souvenirs = {
  folha: {icon: '🍃', name: 'Folha em forma de coração', detail: 'Caiu de uma árvore particularmente romântica.'},
  concha: {icon: '🐚', name: 'Conchinha desafinada', detail: 'Se encostar no ouvido, ela canta baixinho fora do tom.'},
  vagaLume: {icon: '✨', name: 'Pote de brilho de vaga-lume', detail: 'O vaga-lume já foi embora. O brilho ficou de lembrança.'},
  colher: {icon: '🥄', name: 'Colher do sentinela', detail: 'A arma secreta para atacar a sobremesa.'},
  pedra: {icon: '🪨', name: 'Pedrinha que parece queijo', detail: 'O Loki cheirou duas vezes para ter certeza.'},
  pena: {icon: '🪶', name: 'Pena do susto', detail: 'O morcego garante que era de outra pessoa.'},
  engrenagem: {icon: '⚙', name: 'Engrenagem que sobrou', detail: 'Recolocá-la no aqueduto pareceu uma péssima ideia.'},
  pinha: {icon: '🌲', name: 'Pinha favorita do Loki', detail: 'Ele escolheu esta entre vinte iguais.'}
};

const worldWidth = 30;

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
