const sound = (() => {
  let context, channel, music, button, next = 0, step = 0, track = 'opening', enabled = true;
  const roots = {2: 196, 3: 293.66, 4: 329.63, 5: 220, 6: 246.94, 7: 261.63};
  const beats = {2: .27, 3: .31, 4: .33, 5: .44, 6: .39, 7: .42};

  function updateControl() {
    if (!button) return;
    button.setAttribute('aria-pressed', String(enabled));
    button.textContent = enabled ? '♫ Som ligado' : '♫ Som desligado';
  }

  function unlock() {
    if (!enabled || context?.state === 'running') return;
    try {
      if (!context) {
        context = new (window.AudioContext || window.webkitAudioContext)();
        channel = context.createGain();
        channel.gain.value = Number(enabled);
        channel.connect(context.destination);
        music = context.createGain();
        music.connect(channel);
        context.addEventListener('statechange', scheduleMusic);
      }
      context.resume().catch(() => {});
    } catch {
      // The adventure still works when Web Audio is unavailable.
    }
  }

  function bindControl(control) {
    button = control;
    button.addEventListener('click', () => {
      if (enabled && context?.state === 'running') {
        enabled = false;
        channel.gain.value = 0;
      } else {
        enabled = true;
        if (channel) channel.gain.value = 1;
        unlock();
      }
      updateControl();
    });
    const unlockOnGesture = event => {
      if (event.isTrusted && !button.contains(event.target)) unlock();
    };
    document.addEventListener('click', unlockOnGesture, true);
    document.addEventListener('keydown', unlockOnGesture, true);
    updateControl();
  }

  function note(frequency, when, duration, volume, type = 'triangle', output = channel, attack = .015) {
    if (!context || !output) return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(.001, when);
    envelope.gain.exponentialRampToValueAtTime(volume, when + attack);
    envelope.gain.exponentialRampToValueAtTime(.001, when + duration);
    oscillator.connect(envelope).connect(output);
    oscillator.start(when);
    oscillator.stop(when + duration);
  }

  function scheduleMusic() {
    if (!enabled || context?.state !== 'running' || document.hidden) return;
    if (next < context.currentTime) next = context.currentTime + .03;
    const cue = storyTracks[track];
    const melody = cue?.melody || tracks[track];
    const root = cue?.root || roots[track];
    while (next < context.currentTime + .15) {
      const pitch = melody[step % melody.length];
      if (pitch !== null) note(root * 2 ** (pitch / 12), next, cue?.duration || .41,
        cue?.volume || .045, cue?.voice || 'sine', music, .048);
      const bassEvery = cue?.bassEvery || 4;
      const bassPitch = cue ? cue.bass[Math.floor(step / bassEvery) % cue.bass.length] : 0;
      const bass = root / 2 * 2 ** (bassPitch / 12);
      const beat = step % bassEvery;
      if (beat === 0) {
        note(bass, next, cue?.duration || .54, .035, 'sine', music, .065);
      } else if (cue?.harmony) {
        note(bass * 2 ** (cue.harmony[beat - 1] / 12), next, .67, .022, 'sine', music, .06);
      }
      step++;
      next += cue?.beat || beats[track];
    }
  }

  function scene(number) {
    if (track === number) return;
    track = number;
    step = 0;
    if (!context || !music) return;

    const previous = music;
    const now = context.currentTime;
    previous.gain.setValueAtTime(previous.gain.value, now);
    previous.gain.linearRampToValueAtTime(0, now + .075);
    setTimeout(() => previous.disconnect(), 150);
    music = context.createGain();
    music.connect(channel);
    next = now + .025;
    if (number === 'capture' && enabled && context.state === 'running') {
      const root = storyTracks.capture.root;
      note(root / 2, next, .63, .065, 'sine', music, .07);
      note(root * Math.SQRT2, next + .07, .42, .025, 'sine', music, .08);
    }
    scheduleMusic();
  }

  setInterval(scheduleMusic, 70);

  return {
    bindControl,
    unlock,
    scene,
    rune(index) {
      if (!enabled || context?.state !== 'running') return;
      const pitch = [523.25, 659.25, 783.99][index];
      note(pitch, context.currentTime, .75, .11, 'sine');
      note(pitch * 2, context.currentTime + .035, .4, .024, 'sine');
    },
    echo(index, proximity) {
      if (!enabled || context?.state !== 'running') return;
      const pitch = [392, 523.25, 659.25][index];
      const volume = .025 + proximity * .08;
      const now = context.currentTime;
      note(pitch, now, .34, volume, 'sine', channel, .02);
      note(pitch * 1.5, now + .16, .31, volume * .33, 'sine', channel, .04);
    },
    effect(name) {
      if (!enabled || context?.state !== 'running') return;
      const effects = {sword: [280, 170], finish: [390, 245, 130], bow: [460, 260], jump: [300, 530],
        push: [95, 70], hit: [118], pick: [520, 780], key: [392, 523, 659, 784], locked: [180, 145],
        secret: [523, 659, 784, 1047, 1319], sluice: [110, 147, 131, 196]};
      effects[name].forEach((pitch, index) => note(pitch, context.currentTime + index * .07, .1, .14));
    }
  };
})();
