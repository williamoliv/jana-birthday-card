const balcony = document.querySelector('#balcony');
const whisper = document.querySelector('#whisper');
const radio = document.querySelector('#radio');
const lamp = document.querySelector('#lamp');
const moon = document.querySelector('#moon');
const message = document.querySelector('#message');
const messageText = document.querySelector('#message-text');
const messageThings = [...document.querySelectorAll('[data-message]')];

// The same "random" street every time.
let seed = 11;
function chance() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const between = (low, high) => low + chance() * (high - low);
const pick = (list) => list[Math.floor(chance() * list.length)];

function building(x, width, height, layer) {
  const ground = 520;
  const top = ground - height;
  const [wall, edge, litChance] = layer;
  let art = `<path fill="${wall}" d="M${x} ${top}h${width}v${height}h-${width}z"/><path fill="${edge}" d="M${x} ${top}h${width}v5h-${width}z"/>`;
  const roof = x + between(12, width - 50);
  art += pick([
    `<path fill="${wall}" d="M${roof} ${top - 26}h28v20h-28zM${roof + 3} ${top - 8}h3v8h-3zM${roof + 22} ${top - 8}h3v8h-3z"/>`,
    `<path d="M${roof} ${top}v-14" stroke="${wall}" stroke-width="3"/><path fill="${edge}" d="M${roof - 13} ${top - 28}q2 20 24 20z"/><path d="M${roof - 1} ${top - 17}l9-10" stroke="${edge}" stroke-width="2"/>`,
    `<path d="M${roof} ${top}v-34M${roof - 9} ${top - 30}h18M${roof - 6} ${top - 23}h12" stroke="${wall}" stroke-width="2.500"/>`,
  ]);
  const columns = Math.floor((width - 14) / 32);
  const margin = (width - columns * 32) / 2;
  for (let row = 0; top + 20 + row * 40 < ground - 20; row++) {
    for (let column = 0; column < columns; column++) {
      const wx = x + margin + column * 32 + 7;
      const wy = top + 20 + row * 40;
      const lit = chance() < litChance;
      const glass = lit ? pick(['#ffc06a', '#ffd796', '#ff9d6b', '#f58a95']) : edge;
      const blink = lit && chance() < 0.12 ? ` class="window-blink" style="animation-delay:-${between(0, 11).toFixed(1)}s"` : '';
      art += `<rect${blink} x="${wx}" y="${wy}" width="18" height="21" fill="${glass}"/><path d="M${wx + 9} ${wy}v21" stroke="${wall}" stroke-width="1.500"/>`;
      const extra = chance();
      if (extra < 0.24) {
        art += `<path fill="${edge}" d="M${wx - 5} ${wy + 21}h28v3h-28z"/><path d="M${wx - 4} ${wy + 13}h26M${wx - 4} ${wy + 13}v9M${wx + 2} ${wy + 13}v9M${wx + 9} ${wy + 13}v9M${wx + 16} ${wy + 13}v9M${wx + 22} ${wy + 13}v9" stroke="${edge}" stroke-width="1.400"/>`;
      } else if (extra < 0.36) {
        art += `<path fill="${edge}" d="M${wx + 2} ${wy + 24}h13v8h-13z"/>`;
      } else if (extra < 0.45 && litChance > 0.35) {
        art += `<path d="M${wx - 5} ${wy + 24}h28" stroke="#d8b2a6" stroke-width="1"/>`;
        ['#c9213f', '#ffe3c8', '#e98295'].forEach((colour, i) => {
          art += `<rect class="laundry" style="animation-delay:-${i * 0.7}s" x="${wx - 4 + i * 9}" y="${wy + 24}" width="7" height="${9 + (i % 2) * 3}" fill="${colour}"/>`;
        });
      }
    }
  }
  return art;
}

function drawCity() {
  let art = '';
  for (let x = -20; x < 1620; x += 0) {
    const width = between(70, 130);
    art += building(x, width, between(190, 330), ['#7d2c43', '#94394d', 0.2]);
    x += width;
  }
  for (let x = -30; x < 1620; x += 0) {
    const width = between(100, 165);
    art += building(x, width, between(140, 250), ['#4b1930', '#64253b', 0.3]);
    x += width + between(0, 22);
  }
  // The closest blocks are taller at the sides, so the middle opens like a street.
  for (let x = -40; x < 1620; x += 0) {
    const width = between(130, 190);
    const side = Math.abs(x + width / 2 - 800) / 800;
    art += building(x, width, 100 + side * 250 + between(-20, 30), ['#220d1a', '#3a1728', 0.44]);
    x += width + between(4, 30);
  }
  document.querySelector('#city').innerHTML = art;
}

function drawLights() {
  const wire = [[-20, 30, 1620, 20, 135], [-20, 120, 1620, 60, 75]];
  document.querySelector('#lights').innerHTML = wire.map(([x1, y1, x2, y2, sag], line) => {
    const at = (t) => [
      (x1 + (x2 - x1) * t).toFixed(1),
      (y1 + (y2 - y1) * t + sag * 4 * t * (1 - t)).toFixed(1),
    ];
    const points = Array.from({ length: 41 }, (_, i) => at(i / 40).join(' '));
    const bulbs = Array.from({ length: 26 }, (_, i) => {
      const [x, y] = at((i + 0.5) / 26);
      const delay = ((i * 1.3 + line) % 4).toFixed(1);
      return `<g transform="translate(${x} ${y})"><path fill="#0d070b" d="M-4-1h8v9h-8z"/><g class="string-bulb" style="animation-delay:-${delay}s"><circle class="halo" cy="15" r="23"/><circle class="bulb" cy="15" r="8"/></g></g>`;
    });
    return `<path d="M${points.join('L')}" fill="none" stroke="#0d070b" stroke-width="2.5"/>${bulbs.join('')}`;
  }).join('');
}

function drawStars() {
  document.querySelector('#stars').innerHTML = Array.from({ length: 55 }, () => {
    const delay = between(0, 4).toFixed(1);
    return `<circle class="star" style="animation-delay:-${delay}s" cx="${between(1, 99).toFixed(1)}%" cy="${between(2, 96).toFixed(1)}%" r="${between(0.6, 1.7).toFixed(1)}" fill="#ffe9cf"/>`;
  }).join('');
}

function say(html) {
  whisper.innerHTML = html;
}

// ---- Fireworks, drawn behind the buildings ----
const canvas = document.querySelector('#fireworks');
const pen = canvas.getContext('2d');
let sparks = [];
let drawing = false;
let lastFrame = 0;

const FUSE = 0.65;
const fireworkKinds = ['boom', 'crackle', 'whistle', 'double', 'sparkle'];

// Every sound is also pitched and timed slightly differently each time it plays.
function playFirework(context, kind, side) {
  const start = context.currentTime + 0.02;
  const vary = 0.8 + Math.random() * 0.4;
  const output = context.createGain();
  output.gain.value = 0.58;
  if (context.createStereoPanner) {
    const pan = context.createStereoPanner();
    pan.pan.value = side;
    output.connect(pan).connect(context.destination);
  } else {
    output.connect(context.destination);
  }
  const noise = makeNoise(context, 1.4, 3);
  const envelope = (at, length, volume) => {
    const level = context.createGain();
    level.gain.setValueAtTime(volume, at);
    level.gain.exponentialRampToValueAtTime(0.0001, at + length);
    level.connect(output);
    return level;
  };
  const blast = (at, length, volume, type, frequency) => {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise;
    filter.type = type;
    filter.frequency.value = frequency * vary;
    source.connect(filter).connect(envelope(at, length, volume));
    source.start(at);
    source.stop(at + length);
  };
  const sweep = (at, length, volume, from, to) => {
    const wave = context.createOscillator();
    wave.frequency.setValueAtTime(from * vary, at);
    wave.frequency.exponentialRampToValueAtTime(to * vary, at + length);
    wave.connect(envelope(at, length, volume));
    wave.start(at);
    wave.stop(at + length);
  };
  const thump = (at, volume) => {
    sweep(at, 0.45, volume, 120, 34);
    blast(at, 0.9, volume, 'lowpass', 520);
  };

  if (kind === 'boom') {
    thump(start, 0.8);
    blast(start + 0.28, 1.1, 0.16, 'lowpass', 260);
  } else if (kind === 'crackle') {
    thump(start, 0.4);
    for (let i = 0; i < 26; i++) {
      blast(start + 0.12 + Math.random() * 1.1, 0.03, 0.12 + Math.random() * 0.25, 'highpass', 2600);
    }
  } else if (kind === 'whistle') {
    sweep(start, FUSE, 0.07, 700, 2300);
    thump(start + FUSE, 0.6);
  } else if (kind === 'double') {
    thump(start, 0.5);
    thump(start + 0.17, 0.7);
  } else {
    blast(start, 0.35, 0.8, 'bandpass', 1300);
    for (let i = 0; i < 12; i++) {
      const pitch = 1800 + Math.random() * 2600;
      sweep(start + 0.1 + i * 0.07 + Math.random() * 0.04, 0.3, 0.07, pitch, pitch * 0.92);
    }
  }
}

function burst(x, y, kind) {
  const colours = ['#ff3b5c', '#ff9fae', '#ffd27a', '#fff0d8'];
  const colour = pick(colours);
  const ring = kind === 'double' || kind === 'sparkle';
  for (let i = 0; i < 70; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = ring ? 3 + Math.random() * 0.5 : 1 + Math.random() * 3.6;
    sparks.push({
      x,
      y,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed,
      life: 1,
      colour: kind === 'crackle' ? pick(colours) : colour,
    });
  }
}

function drawSparks(now) {
  // Move by elapsed time, so 60 Hz and 120 Hz phones look the same.
  const step = Math.min(3, (now - lastFrame) / 16.7);
  lastFrame = now;
  pen.clearRect(0, 0, canvas.width, canvas.height);
  sparks = sparks.filter((spark) => spark.life > 0);
  for (const spark of sparks) {
    spark.x += spark.dx * step;
    spark.y += spark.dy * step;
    spark.dx *= 0.98 ** step;
    spark.dy = spark.dy * 0.98 ** step + 0.035 * step;
    spark.life -= 0.012 * step;
    pen.globalAlpha = Math.max(0, spark.life);
    pen.fillStyle = spark.colour;
    pen.fillRect(spark.x, spark.y, 3, 3);
  }
  drawing = sparks.length > 0;
  if (drawing) requestAnimationFrame(drawSparks);
}

function fireworks() {
  canvas.width = balcony.clientWidth;
  canvas.height = balcony.clientHeight;
  // Each kind plays twice: one shuffled round, then the same order again, so none repeats back to back.
  const round = [...fireworkKinds].sort(() => Math.random() - 0.5);
  [...round, ...round].forEach((launched, i) => {
    const across = 0.12 + Math.random() * 0.76;
    const height = 0.1 + Math.random() * 0.26;
    setTimeout(() => {
      const context = getAudio();
      if (context) playFirework(context, launched, across * 1.4 - 0.7);
      // A whistling rocket is heard climbing before it bursts.
      setTimeout(() => {
        burst(canvas.width * across, canvas.height * height, launched);
        if (drawing) return;
        drawing = true;
        lastFrame = performance.now();
        requestAnimationFrame(drawSparks);
      }, launched === 'whistle' ? FUSE * 1000 : 0);
    }, i * 480 + Math.random() * 220);
  });
}

// ---- Radio: lo-fi, then our bailão, then off ----
// The lo-fi is played live by the browser. The bailão is our own version, in assets/bailao.mp3.
const song = new Audio();
song.preload = 'none';
song.loop = true;
song.src = 'assets/bailao.mp3';
const BEAT = 60 / 74;
const chords = [
  { bass: 45, notes: [60, 64, 67, 71] },
  { bass: 38, notes: [60, 65, 69, 76] },
  { bass: 43, notes: [59, 65, 69, 76] },
  { bass: 48, notes: [59, 64, 67, 74] },
];
const melody = [76, 74, 72, 69, 67, 72, 79];
const music = { station: 'off', output: null, noise: null, timer: 0, nextBar: 0, bar: 0 };
const pitch = (note) => 440 * 2 ** ((note - 69) / 12);

function playNote(context, note, at, length, volume, type = 'triangle') {
  const wave = context.createOscillator();
  const level = context.createGain();
  wave.type = type;
  wave.frequency.value = pitch(note);
  wave.detune.value = Math.random() * 14 - 7;
  level.gain.setValueAtTime(0.0001, at);
  level.gain.linearRampToValueAtTime(volume, at + 0.03);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  wave.connect(level).connect(music.output);
  wave.start(at);
  wave.stop(at + length);
}

function playDrum(context, at, kind) {
  const level = context.createGain();
  level.connect(music.output);
  if (kind === 'kick') {
    const wave = context.createOscillator();
    wave.frequency.setValueAtTime(115, at);
    wave.frequency.exponentialRampToValueAtTime(42, at + 0.13);
    level.gain.setValueAtTime(0.55, at);
    level.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
    wave.connect(level);
    wave.start(at);
    wave.stop(at + 0.25);
    return;
  }
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  source.buffer = music.noise;
  filter.type = kind === 'snare' ? 'bandpass' : 'highpass';
  filter.frequency.value = kind === 'snare' ? 1500 : 5500;
  level.gain.value = kind === 'snare' ? 0.3 : 0.1;
  source.connect(filter).connect(level);
  source.start(at, 0, kind === 'snare' ? 0.2 : 0.05);
}

function playBar(context, at) {
  const { bass, notes } = chords[music.bar % chords.length];
  notes.forEach((note, i) => {
    playNote(context, note, at + i * 0.025, BEAT * 3.6, 0.075);
    playNote(context, note, at + BEAT * 2.5 + i * 0.02, BEAT * 1.4, 0.04);
  });
  playNote(context, bass, at, BEAT * 1.7, 0.3, 'sine');
  playNote(context, bass, at + BEAT * 2.5, BEAT * 1.3, 0.24, 'sine');
  [0, 2.5].forEach((beat) => playDrum(context, at + beat * BEAT, 'kick'));
  [1, 3].forEach((beat) => playDrum(context, at + beat * BEAT, 'snare'));
  // The off-beats arrive a little late, which gives the lazy swing.
  for (let i = 0; i < 8; i++) playDrum(context, at + (i / 2 + (i % 2) * 0.09) * BEAT, 'hat');
  for (let beat = 0.5; beat < 4; beat += 1) {
    if (Math.random() < 0.38) {
      const note = melody[Math.floor(Math.random() * melody.length)];
      playNote(context, note, at + (beat + 0.09) * BEAT, BEAT * 1.6, 0.06, 'sine');
    }
  }
  music.bar += 1;
}

function startCrackle(context) {
  const dust = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
  const samples = dust.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = Math.random() < 0.0004 ? Math.random() * 0.5 - 0.25 : (Math.random() - 0.5) * 0.008;
  }
  const crackle = context.createBufferSource();
  crackle.buffer = dust;
  crackle.loop = true;
  crackle.connect(music.output);
  crackle.start();
}

// Backup for when the song can't load: a Brazilian funk groove on a sixteen-step grid.
const FUNK_STEP = 60 / 130 / 4;
const funk = {
  kick: [0, 6, 8, 11],
  clap: [3, 6, 12],
  tom: [[10, 52], [14, 48], [15, 45]],
  riffs: [
    [[0, 69], [2, 69], [5, 72], [8, 71], [11, 64]],
    [[0, 69], [2, 69], [5, 74], [8, 72], [11, 71], [14, 68]],
    [[0, 77], [3, 76], [6, 72], [9, 74], [12, 71]],
    [[0, 69], [4, 64], [8, 69], [10, 69], [12, 69]],
  ],
};

function playFunkBar(context, at) {
  const bar = music.bar % 8;
  const when = (step) => at + step * FUNK_STEP;
  funk.kick.forEach((step) => {
    playDrum(context, when(step), 'kick');
    playNote(context, bar % 4 === 2 ? 29 : 33, when(step), FUNK_STEP * 2.6, 0.38, 'sine');
  });
  funk.clap.forEach((step) => {
    playDrum(context, when(step), 'snare');
    playDrum(context, when(step) + 0.012, 'snare');
  });
  funk.tom.forEach(([step, note]) => playNote(context, note, when(step), 0.14, 0.3, 'triangle'));
  for (let step = 2; step < 16; step += 4) playDrum(context, when(step), 'hat');
  // The first two bars are only drums, so the riff arrives as a small drop.
  if (music.bar < 2) return;
  funk.riffs[bar % 4].forEach(([step, note]) => {
    playNote(context, note, when(step), FUNK_STEP * 1.7, 0.055, 'square');
    if (bar >= 4) playNote(context, note + 12, when(step), FUNK_STEP * 1.4, 0.025, 'square');
  });
}

const stations = {
  lofi: { next: 'bailao', length: BEAT * 4, play: playBar, brightness: 2100, volume: 0.8 },
  bailao: { next: 'off', length: FUNK_STEP * 16, play: playFunkBar, brightness: 6500, volume: 0.6 },
  off: { next: 'lofi' },
};
const radioLabels = {
  off: 'Radio is off. Play lo-fi',
  lofi: 'Playing lo-fi. Switch to Parado no Bailão, our version',
  bailao: 'Playing Parado no Bailão, our version. Turn the radio off',
};

// The song must start inside her tap, or phones block it.
function playSong() {
  song.currentTime = 0;
  song.play().catch(() => {
    if (music.station === 'bailao') startStation('bailao');
  });
}

function setStation(name) {
  const context = getAudio();
  if (!context) return;
  music.station = name;
  radio.dataset.station = name;
  radio.setAttribute('aria-label', radioLabels[name]);
  balcony.classList.toggle('bailao', name === 'bailao');
  clearInterval(music.timer);
  if (music.output) {
    // Notes already queued go through the old output, so fade it and let it go.
    const old = music.output;
    old.gain.setTargetAtTime(0, context.currentTime, 0.04);
    setTimeout(() => old.disconnect(), 400);
    music.output = null;
  }
  song.pause();
  // Start downloading the song while the lo-fi plays, so the next tap is instant.
  if (name === 'lofi' && song.preload === 'none') {
    song.preload = 'auto';
    song.load();
  }
  if (name === 'lofi') startStation(name);
  if (name === 'bailao') playSong();
}

function startStation(name) {
  const context = getAudio();
  const station = stations[name];
  const tone = context.createBiquadFilter();
  const limiter = context.createDynamicsCompressor();
  tone.type = 'lowpass';
  tone.frequency.value = station.brightness;
  music.output = context.createGain();
  music.output.gain.value = station.volume;
  music.output.connect(tone).connect(limiter).connect(context.destination);
  music.noise ??= makeNoise(context, 0.25, 3);
  if (name === 'lofi') startCrackle(context);
  music.bar = 0;
  music.nextBar = context.currentTime + 0.1;
  const schedule = () => {
    music.nextBar = Math.max(music.nextBar, context.currentTime + 0.05);
    while (music.nextBar < context.currentTime + 1.5) {
      station.play(context, music.nextBar);
      if (name === 'bailao') music.bar += 1;
      music.nextBar += station.length;
    }
  };
  schedule();
  music.timer = setInterval(schedule, 300);
}

// ---- Things to touch ----
function enterBalcony() {
  document.querySelector('#hello').focus({ preventScroll: true });
}

messageThings.forEach((thing) => {
  thing.addEventListener('click', () => {
    const template = document.querySelector(`#${thing.dataset.message}`);
    messageText.replaceChildren(template.content.cloneNode(true));
    thing.classList.add('seen');
    message.showModal();
    message.scrollTop = 0;
  });
});

// The moon is the finale: it lights up once every message has been read.
message.addEventListener('close', () => {
  if (moon.classList.contains('ready')) return;
  if (!messageThings.every((thing) => thing.classList.contains('seen'))) return;
  moon.classList.add('ready');
  moon.setAttribute('aria-label', 'Make a wish on the moon');
  say('<p>The moon is out for you. Close your eyes, make a wish, then tap it.</p>');
});
message.addEventListener('click', (event) => {
  if (event.target !== message) return;
  const box = message.getBoundingClientRect();
  const outside = event.clientX < box.left || event.clientX > box.right
    || event.clientY < box.top || event.clientY > box.bottom;
  if (outside) message.close();
});

lamp.addEventListener('click', () => {
  const lit = lamp.getAttribute('aria-pressed') !== 'true';
  lamp.setAttribute('aria-pressed', String(lit));
  balcony.classList.toggle('lit', lit);
  say(lit
    ? '<p lang="ar-EG" dir="rtl">ربنا يفرّح قلبك دايمًا يا جنى</p><p>May God always fill your heart with joy, Jana.</p>'
    : '<p>Look around. Tap anything you like.</p>');
});

moon.addEventListener('click', () => {
  if (!moon.classList.contains('ready')) {
    say('<p>Not yet. Open everything on the table first, then make a wish.</p>');
    return;
  }
  say('<p>Everyone thinks the fireworks are for New Year’s. We know they’re for you, Jana.</p>');
  fireworks();
});

radio.addEventListener('click', () => {
  setStation(stations[music.station].next);
  radio.classList.add('seen');
  say({
    lofi: '<p>A little lo-fi for tonight. Tap again to change the station.</p>',
    bailao: '<p>Parado no Bailão, our version. Everyone’s dancing. Except the Bepsi.</p>',
    off: '<p>Radio off. The Bepsi never moved.</p>',
  }[music.station]);
});

// Go quiet when she switches app or locks the phone, and carry on when she returns.
document.addEventListener('visibilitychange', () => {
  if (!audio) return;
  if (document.hidden) {
    audio.suspend();
    song.pause();
    return;
  }
  audio.resume();
  if (music.station === 'bailao' && !music.output) song.play().catch(() => {});
});

drawStars();
drawCity();
drawLights();
