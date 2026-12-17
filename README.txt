THE LEGEND OF LARI · V12

Abra index.html no navegador. Para jogar no celular, publique a pasta inteira
em um servidor estático. Todas as dependências acompanham o jogo.

Toque em Iniciar jogo para ver o prólogo ilustrado. Use o botão > para avançar
pelas cinco cenas no seu ritmo. Pular prólogo abre a floresta.

CONTROLES
WASD ou setas — mover
Espaço — atacar na direção em que Lari está olhando
E — ação do local, como conversar, abrir baú, empurrar bloco ou saltar
Q — trocar entre espada e arco depois de encontrar o baú do equipamento
Esc — pausar ou voltar da bolsa
No celular, use o direcional ou arraste no cenário. A ataca e B faz a ação
indicada na tela. Use ↻ perto do botão A para trocar de arma.
Segure o direcional enquanto toca em A para atacar em movimento.
Enquanto arma a flecha, ajuste a direção ou deslize o dedo no botão A para mirar.
Toque em Ⅱ para conferir o equipamento e as lembranças encontradas.
Na bolsa, abra o Mapa e toque nos pontos da trilha para ver os objetivos e as
lembranças que faltam. Os pontos com ↔ mostram para onde vai o atalho e como abrir.
No rio, toque na corda ou use B perto dela. Acerte a faixa verde três vezes.
No celular, toque entre duas setas do direcional para andar na diagonal.
O botão B executa a ação indicada, mesmo enquanto anda. Fora do alcance de
uma interação, mantenha a direção pressionada e toque em B para rolar.
Na correnteza, mantenha a direção rumo à rampa para correr e pular, ou use B.
Toque três vezes para fazer dois cortes e um golpe giratório que quebra escudos.
Albus libera a esquiva após um quiz. Depois disso, pressione Shift ou use B
quando não houver uma ação por perto. Algumas trilhas seguem pela lateral
e permitem voltar pela mesma passagem. Na Encosta, procure a inscrição
antes de tocar nos cristais. Em certos pontos, B chama Loki ou pede que fique.
Com o arco, as pedras de trilha ligam o Jardim das Estátuas à floresta.
No Aqueduto, Loki passa pelo duto para liberar o alvo da comporta. Depois,
o volante alterna entre a passarela elevada e o túnel drenado até a Cisterna.
No Pomar, peça para Loki farejar a marca de patas e siga as pegadas.

O jogo registra a região mais distante alcançada no navegador, quando o
armazenamento está disponível. Ao continuar ou tentar novamente, você retorna
à entrada dessa região. Equipamentos e lembranças encontradas ficam registrados
na mesma aventura. As passagens secretas descobertas ficam abertas.

ARQUIVOS
maps/chapters.js — cenários, posições e objetivos
js/world.js — montagem das regiões ligadas e colisões da trilha
js/game.js — movimento, combate, progressão e interface
js/engine.js — cena, câmera, renderização e animações no Phaser 3.90.0
js/art.js — desenho dos personagens, itens e efeitos de combate
js/scenery.js — texturas, iluminação e objetos dos cenários
assets/scenery/ — texturas, objetos, sprites e retratos das conversas
assets/art/capa-mirante.webp — ilustração da abertura
assets/art/the-legend-of-lari-logo-alinhado.webp — logo da abertura
assets/prologue/ — ilustrações das cinco cenas do prólogo
js/prologue.js — roteiro e navegação entre as cenas
js/audio.js e js/music-data.js — trilha e efeitos sintetizados via Web Audio
js/vendor/ — Phaser 3.90.0 e javascript-astar 0.4.1 (rotas de Loki e dos
inimigos). As licenças acompanham os arquivos.
