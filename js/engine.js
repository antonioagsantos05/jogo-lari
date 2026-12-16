const engine = {
  scene: null,

  start() {
    const width = portrait.matches ? 224 : 320;
    const height = portrait.matches ? 332 : 208;
    new Phaser.Game({
      type: Phaser.CANVAS,
      canvas,
      width,
      height,
      pixelArt: true,
      backgroundColor: '#213627',
      audio: {noAudio: true},
      render: {roundPixels: true},
      scale: {mode: Phaser.Scale.NONE},
      scene: {
        create() {
          engine.scene = this;
          this.landscape = [...chapters, reunion].map((_, index) => {
            const image = this.textures.createCanvas('region-' + index, 1, 1);
            return {image, object: this.add.image(0, 0, image.key).setOrigin(0)};
          });
          this.actionLayer = this.textures.createCanvas('action-layer', width, height);
          this.actionImage = this.add.image(0, 0, 'action-layer').setOrigin(0).setScrollFactor(0);
          resizeView();
          new ResizeObserver(resizeView).observe(document.querySelector('#world'));
          scenery.listen(() => journey.areas.forEach(area => engine.paintTerrain(area)));
          title();
        },
        update(time, delta) {
          frame(time, delta / 1000);
        }
      }
    });
  },

  resize(width, height) {
    if (!this.scene) return;
    const {scale, actionLayer, actionImage} = this.scene;
    scale.resize(width, height);
    actionLayer.setSize(width, height);
    actionImage.setSizeToFrame();
  },

  paintTerrain(area) {
    const {image, object} = this.scene.landscape[area.index];
    image.setSize(worldWidth * tileSize, area.chapter.height * tileSize);
    image.context.imageSmoothingEnabled = false;
    scenery.paint(image.context, area.tiles, area.chapter);
    object.setY(area.top * tileSize).setSizeToFrame();
  },

  snapshotTerrain(area) {
    const source = this.scene.landscape[area.index].image.canvas;
    const copy = document.createElement('canvas');
    copy.width = source.width;
    copy.height = source.height;
    copy.getContext('2d').drawImage(source, 0, 0);
    return copy;
  },

  paintActors(x, y) {
    const {actionLayer, cameras} = this.scene;
    cameras.main.setScroll(x, y);
    const ctx = actionLayer.context;
    ctx.clearRect(0, 0, actionLayer.width, actionLayer.height);
    ctx.imageSmoothingEnabled = false;
    art.use(ctx);
    return ctx;
  },

  tween(target, properties) {
    return this.scene.tweens.add({targets: target, ...properties});
  },

  stopTweens() {
    this.scene.tweens.killAll();
  }
};

engine.start();
