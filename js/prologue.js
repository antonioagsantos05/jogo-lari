const prologueSlides = [
  {
    image: 'assets/prologue/juntos-retrato.webp',
    music: 'opening',
    alt: 'Antonio e Lari riem lado a lado na varanda, com Loki entre os dois.',
    narration: 'Antonio, Lari e Loki adoravam passar as tardes juntos na varanda.'
  },
  {
    image: 'assets/prologue/noite-retrato.webp',
    music: 'opening',
    alt: 'Antonio e Lari dormem sob a colcha enquanto Loki descansa aos pés da cama.',
    narration: 'Certa noite, os três adormeceram à luz da lua.'
  },
  {
    image: 'assets/prologue/captura-retrato.webp',
    music: 'capture',
    position: '76% center',
    alt: 'O Monstro da Saudade leva Antonio por uma porta iluminada pela lua. Lari tenta alcançá-lo.',
    narration: 'O Monstro da Saudade surgiu na porta e levou Antonio.'
  },
  {
    image: 'assets/prologue/preparacao-retrato.webp',
    music: 'capture',
    alt: 'Lari fecha a bolsa sobre uma mesa com um mapa e uma espada. Loki espera ao lado.',
    narration: 'Antes do amanhecer, Lari juntou suas coisas e pegou a espada.'
  },
  {
    image: 'assets/prologue/partida-amanhecer.webp',
    music: 'capture',
    alt: 'Lari desce os degraus da cabana com a bolsa enquanto Loki corre pela trilha ao amanhecer.',
    narration: 'Ao nascer do sol, Lari e Loki partiram para resgatar Antonio.'
  }
];

const prologueImages = [];

function prologueImage(index) {
  if (!prologueImages[index]) {
    const slide = prologueSlides[index];
    const image = new Image();
    image.alt = slide.alt;
    image.decoding = 'async';
    if (slide.position) image.style.objectPosition = slide.position;
    image.src = slide.image;
    prologueImages[index] = image;
  }
  return prologueImages[index];
}

function preloadFirstSlide() {
  prologueImage(0);
}

function startPrologue() {
  sound.unlock();
  setMode('prologue');
  panel.classList.add('prologue-overlay');

  const story = document.createElement('section');
  story.className = 'prologue';
  story.setAttribute('aria-label', 'Prólogo');
  story.tabIndex = -1;
  const picture = document.createElement('div');
  picture.className = 'prologue-picture';
  const narration = document.createElement('div');
  narration.className = 'prologue-narration';
  narration.setAttribute('aria-live', 'polite');
  const transcript = document.createElement('p');
  narration.append(transcript);

  const skip = document.createElement('button');
  skip.className = 'prologue-skip';
  skip.type = 'button';
  skip.textContent = 'Pular prólogo';
  skip.addEventListener('click', () => enter(0, true));

  const progress = document.createElement('span');
  progress.className = 'prologue-progress';
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'prologue-next';
  next.textContent = '>';
  const navigation = document.createElement('nav');
  navigation.className = 'prologue-nav';
  navigation.setAttribute('aria-label', 'Cenas do prólogo');
  navigation.append(progress, next);
  const footer = document.createElement('div');
  footer.className = 'prologue-footer';
  footer.append(narration, navigation);
  story.append(picture, skip, footer);
  panel.replaceChildren(story);

  let index = 0;
  function show(number) {
    index = number;
    const slide = prologueSlides[index];
    const image = prologueImage(index);
    picture.replaceChildren(image);
    picture.style.setProperty('--slide-art', 'url("' + image.src + '")');
    transcript.textContent = slide.narration;
    sound.scene(slide.music);
    progress.textContent = (index + 1) + ' / ' + prologueSlides.length;
    next.setAttribute('aria-label', index === prologueSlides.length - 1 ? 'Começar aventura' : 'Avançar cena');
    if (index + 1 < prologueSlides.length) prologueImage(index + 1);
  }
  function advance() {
    if (index === prologueSlides.length - 1) enter(0, true);
    else show(index + 1);
  }
  next.addEventListener('click', advance);
  story.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      advance();
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      show(index - 1);
    }
  });
  show(0);
  next.focus({preventScroll: true});
}
