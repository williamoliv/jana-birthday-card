// Midnight on 1 January in Cairo (UTC+2 in winter), the same instant everywhere.
// TEMPORARY phone test: opens at this time, then goes back to the real birthday an hour later.
const PHONE_TEST = Date.parse('2026-12-29T18:45:00.000Z');
const BIRTHDAY = Date.now() < PHONE_TEST + 3600000
  ? PHONE_TEST
  : Date.parse('2027-01-01T00:00:00+02:00');
const gift = document.querySelector('#gift');
const giftBox = document.querySelector('#gift-box');
const giftTitle = document.querySelector('#gift-title');
const giftReply = document.querySelector('#gift-reply');
const countdown = document.querySelector('#countdown');
const card = document.querySelector('main');
const replies = [
  'Did you hear that? Something moved.',
  'No.',
  'Não.',
  'لأ.',
  'La. Não. No. Pick your favourite.',
  'Careful! You don’t know what’s in there.',
  'لسه بدري يا جنى!',
  'It could be sweet corn. It could also not be.',
  'Still no.',
  'Ainda não!',
  'لأ يعني لأ!',
  'Shaking it won’t open it. Nice try, though.',
  'You’re very curious, mashallah.',
  'Não, não e não.',
  'No, asking nicely won’t work either.',
  'The box says la.',
  'Okay, one more shake. But still no.',
];
let clockOffset = 0;
let shakes = 0;
let ready = false;
let shaking = false;
let struggling = false;
let holding = false;
let lastTouch = 0;
let effort = 0;
let shakeSound;
let shakeAnimations = [];
let audio;

// Local testing only: ?now=2026-12-31T21:59:50Z pretends that it is that time.
const testing = ['localhost', '127.0.0.1'].includes(location.hostname);
const pretend = testing && Date.parse(new URLSearchParams(location.search).get('now'));
if (pretend) clockOffset = pretend - Date.now();

// Use the web server's clock, so a wrong phone clock can't open the gift early or late.
async function syncClock() {
  if (pretend) return;
  try {
    const response = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' });
    const serverTime = Date.parse(response.headers.get('date'));
    if (serverTime) clockOffset = serverTime - Date.now();
  } catch {
    // Offline: the device clock is good enough.
  }
}

function tick() {
  if (ready) return;
  const left = Math.max(0, Math.ceil((BIRTHDAY - Date.now() - clockOffset) / 1000));
  const parts = {
    days: Math.floor(left / 86400),
    hours: Math.floor(left / 3600) % 24,
    minutes: Math.floor(left / 60) % 60,
    seconds: left % 60,
  };
  for (const [unit, value] of Object.entries(parts)) {
    document.querySelector(`#${unit}`).textContent = String(value).padStart(2, '0');
  }
  if (left > 0) return;
  ready = true;
  clearInterval(timer);
  countdown.hidden = true;
  giftTitle.textContent = 'It’s your day, Jana!';
  giftReply.textContent = 'Now you can open it. Tap the box!';
  giftBox.setAttribute('aria-label', 'Open your gift');
}

// Each shake is a list of swings, in milliseconds: a first burst, a pause to listen,
// a second burst, then the drop. Movement, sound and vibration all read these times,
// so they always match.
const LIFT = 130;
const SETTLE = 400;
const shakePatterns = [
  { first: [310, 395, 480, 565, 650], second: [930, 1000, 1070, 1140, 1210, 1280], land: 1500 },
  { first: [310, 380, 450, 520, 590, 660], second: [], land: 880 },
  { first: [340, 560, 780], second: [1080, 1145, 1210, 1275, 1340, 1405, 1470], land: 1690 },
];
// What seems to be inside. Four of these and three patterns make twelve different shakes.
const contents = ['wood', 'marbles', 'bells', 'squeaky toy'];

function makeNoise(context, seconds, fade) {
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** fade;
  }
  return buffer;
}

function playShake(context, { first, second, land: landing }, inside) {
  const start = context.currentTime + 0.02;
  const output = context.createDynamicsCompressor();
  const room = context.createConvolver();
  const roomLevel = context.createGain();
  room.buffer = makeNoise(context, 0.7, 4);
  roomLevel.gain.value = 0.22;
  const master = context.createGain();
  master.connect(context.destination);
  output.connect(master);
  output.connect(room).connect(roomLevel).connect(master);
  const paper = makeNoise(context, 0.3, 1);

  const fadeOut = (at, length, volume) => {
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(volume, at + 0.004);
    level.gain.exponentialRampToValueAtTime(0.0001, at + length);
    level.connect(output);
    return level;
  };
  const tone = (type, from, to, at, length, volume) => {
    const wave = context.createOscillator();
    wave.type = type;
    wave.frequency.setValueAtTime(from, at);
    wave.frequency.exponentialRampToValueAtTime(to, at + length);
    wave.connect(fadeOut(at, length, volume));
    wave.start(at);
    wave.stop(at + length);
  };
  const rustle = (at, length, volume, pitch) => {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = paper;
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = 0.8;
    source.connect(filter).connect(fadeOut(at, length, volume));
    source.start(at);
    source.stop(at + length);
  };
  const knock = (at, volume) => {
    if (inside === 'marbles') {
      const pitch = 1500 + Math.random() * 900;
      tone('sine', pitch, pitch * 0.9, at, 0.05, volume * 0.6);
      tone('triangle', pitch * 0.4, pitch * 0.3, at, 0.03, volume * 0.6);
    } else if (inside === 'squeaky toy') {
      tone('sine', 210 + Math.random() * 60, 90, at, 0.1, volume);
    } else {
      const pitch = 330 + Math.random() * 260;
      tone('triangle', pitch, pitch * 0.6, at, 0.08, volume);
      tone('sine', pitch * 2.7, pitch * 2.2, at, 0.035, volume * 0.5);
    }
  };
  const jingle = (at, volume) => {
    [2637, 3520, 4435, 5588].forEach((pitch) => {
      const bell = pitch * (0.98 + Math.random() * 0.04);
      tone('sine', bell, bell * 0.998, at + Math.random() * 0.03, 0.28, volume);
    });
  };
  // The box hits your hand first; what's inside hits the wall just after.
  const hit = (ms, strength) => {
    const at = start + ms / 1000;
    tone('sine', 170, 70, at, 0.11, 0.5 * strength);
    rustle(at, 0.08, 0.35 * strength, 2600);
    knock(at + 0.022, 0.5 * strength);
    knock(at + 0.05 + Math.random() * 0.012, 0.3 * strength);
    if (inside === 'bells') jingle(at + 0.02, 0.07 * strength);
  };

  rustle(start + LIFT / 1000, 0.2, 0.4, 1700);
  first.forEach((ms) => hit(ms, 0.8));
  // Something keeps rolling while the box is held still.
  if (second.length) {
    [70, 125, 195].forEach((ms, i) => knock(start + (first.at(-1) + ms) / 1000, 0.24 - i * 0.07));
  }
  second.forEach((ms) => hit(ms, 1));
  if (inside === 'squeaky toy') {
    [first[1], (second.length ? second : first).at(-1)].forEach((ms) => {
      tone('triangle', 720, 1250, start + ms / 1000, 0.09, 0.22);
      tone('triangle', 1200, 640, start + ms / 1000 + 0.09, 0.11, 0.18);
    });
  }
  const land = start + landing / 1000;
  tone('sine', 130, 42, land, 0.24, 0.95);
  rustle(land, 0.14, 0.4, 900);
  [0.03, 0.11, 0.18, 0.235].forEach((delay, i) => knock(land + delay, 0.45 - i * 0.1));
  return master;
}

function getAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  audio ??= new Context();
  audio.resume();
  return audio;
}

function rattle(pattern, inside) {
  const context = getAudio();
  if (context) shakeSound = playShake(context, pattern, inside);
}

function animateShake({ first, second, land }) {
  const length = land + SETTLE;
  const frame = (ms, x, y, turn, wide = 1, tall = 1) => ({
    offset: ms / length,
    transform: `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${wide}, ${tall})`,
  });
  const swing = (times, x, turn) => times.map((ms, i) => {
    const side = i % 2 ? 1 : -1;
    return frame(ms, side * x, -40 - (i % 2) * 7, side * turn);
  });
  const timing = { duration: length, easing: 'linear' };
  shakeAnimations = [];
  const box = document.querySelector('#whole-box').animate([
    frame(0, 0, 0, 0),
    frame(LIFT, 0, 0, 0, 1.07, 0.9),
    frame(240, 0, -44, 0, 0.96, 1.06),
    ...swing(first, 14, 9),
    ...(second.length ? [
      frame(first.at(-1) + 80, 0, -40, 3),
      frame(second[0] - 70, 0, -43, 4),
      ...swing(second, 18, 12),
    ] : []),
    frame(land - 130, 0, -50, 0, 0.98, 1.03),
    frame(land, 0, 0, 0, 1.1, 0.86),
    frame(land + 110, 0, -9, 0, 0.98, 1.03),
    frame(land + 210, 0, 0, 0, 1.03, 0.97),
    frame(length, 0, 0, 0),
  ], timing);
  // The bow and the tag flop a moment behind the box.
  const flop = (selector, turn) => {
    const beats = [...first, ...second];
    shakeAnimations.push(document.querySelector(selector).animate([
      { transform: 'none' },
      ...beats.map((ms, i) => ({
        offset: (ms + 35) / length,
        transform: `rotate(${i % 2 ? -turn : turn}deg)`,
      })),
      { offset: (land + 60) / length, transform: `rotate(${turn * 0.6}deg)` },
      { offset: (land + 200) / length, transform: `rotate(${turn * -0.3}deg)` },
      { transform: 'none' },
    ], timing));
  };
  flop('#bow', 5);
  flop('#tag', 17);
  const away = { transform: 'scale(.72)', opacity: 0.16 };
  shakeAnimations.push(box, document.querySelector('#shadow').animate([
    { transform: 'none', opacity: 0.3 },
    { ...away, offset: 240 / length },
    { ...away, offset: (land - 130) / length },
    { transform: 'scale(1.06)', opacity: 0.36, offset: land / length },
    { transform: 'none', opacity: 0.3 },
  ], timing));
  return box.finished;
}

// Vibrate/pause pairs, one short buzz per swing and a longer one for the drop (Android only).
function vibration({ first, second, land }) {
  const pattern = [];
  let time = 0;
  for (const [ms, buzz] of [...[...first, ...second].map((swing) => [swing, 35]), [land, 90]]) {
    pattern.push(ms - time, buzz);
    time = ms + buzz;
  }
  return [0, ...pattern];
}

async function shake() {
  if (shaking) return;
  shaking = true;
  const pattern = shakePatterns[shakes % shakePatterns.length];
  rattle(pattern, contents[shakes % contents.length]);
  navigator.vibrate?.(vibration(pattern));
  try {
    await animateShake(pattern);
  } catch {
    return; // She kept going, so the struggle took over.
  }
  shaking = false;
  // The birthday may have arrived in the middle of a shake.
  if (!ready) giftReply.textContent = replies[shakes++ % replies.length];
}

function confetti() {
  const colors = ['#c4284f', '#ee8ba6', '#fff5f6', '#fff3cf', '#8f1035'];
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  for (let i = 0; i < 70; i++) {
    const piece = document.createElement('i');
    piece.style.background = colors[i % colors.length];
    piece.style.left = Math.random() * 100 + '%';
    layer.append(piece);
    const drift = Math.random() * 180 - 90;
    piece.animate([
      { transform: 'translateY(-20px)' },
      { transform: `translate(${drift}px, 105vh) rotate(${drift * 10}deg)` },
    ], { duration: 1250 + Math.random() * 850, delay: Math.random() * 330, fill: 'both' });
  }
  setTimeout(() => layer.remove(), 2500);
}

// ---- Struggle: while she keeps tapping or holding, the locked box keeps fighting back ----
const TUG = 400;
const TRYING = 650;
const HOLD = 320;
const struggleReplies = [
  'It’s stuck!',
  'Pull harder!',
  'لأ! لأ! لأ!',
  'It moved! No, it didn’t.',
  'Não, não, não!',
  'You’re strong, mashallah. The box is stronger.',
  'No! It knows what day it is.',
  'Almost! Just kidding.',
];
let struggleLine = 0;

function tug(count, from) {
  const power = Math.min(1, effort / 12);
  const side = count % 2 ? 1 : -1;
  const lean = side * (4 + power * 6);
  const timing = { duration: TUG, easing: 'ease-in-out', fill: 'forwards' };
  const pull = document.querySelector('#whole-box').animate([
    { transform: from },
    { transform: `translate(${side * 5}px, ${-10 - power * 16}px) rotate(${lean}deg) scale(.96, 1.07)`, offset: 0.3 },
    { transform: `translate(${side * -6}px, ${-8 - power * 12}px) rotate(${-lean}deg) scale(.98, 1.04)`, offset: 0.55 },
    { transform: `translate(${side * 3}px, ${-3 - power * 4}px) rotate(${lean / 2}deg)`, offset: 0.75 },
    { transform: 'translate(0, 0) rotate(0deg) scale(1.05, .93)' },
  ], timing);
  // The lid gives a little, some light gets out, and it snaps shut.
  const crack = 5 + power * 11;
  return [
    pull,
    document.querySelector('#lid').animate([
      { transform: 'none' },
      { transform: `translateY(${-crack}px) rotate(${side * (1 + power * 3)}deg)`, offset: 0.35 },
      { transform: `translateY(${-crack * 0.7}px) rotate(${side * (-1 - power * 2)}deg)`, offset: 0.6 },
      { transform: 'none', offset: 0.78 },
      { transform: 'none' },
    ], timing),
    document.querySelector('#seam').animate([
      { opacity: 0 },
      { opacity: 0.3 + power * 0.6, offset: 0.4 },
      { opacity: 0, offset: 0.78 },
      { opacity: 0 },
    ], timing),
    document.querySelector('#tag').animate([
      { transform: 'none' },
      { transform: `rotate(${-lean * 2.2}deg)`, offset: 0.4 },
      { transform: `rotate(${lean * 1.6}deg)`, offset: 0.7 },
      { transform: 'none' },
    ], timing),
  ];
}

async function struggle() {
  struggling = true;
  shaking = true;
  const box = document.querySelector('#whole-box');
  // Carry on from wherever the box is, so there is no jump.
  let from = getComputedStyle(box).transform;
  shakeAnimations.forEach((animation) => animation.cancel());
  if (shakeSound) shakeSound.gain.setTargetAtTime(0, audio.currentTime, 0.03);
  let running = [];
  for (let count = 0; !ready && (count === 0 || holding || performance.now() - lastTouch < TRYING); count++) {
    if (holding) effort += 0.7;
    const swings = effort > 6 ? [40, 115, 190, 265] : [50, 150, 250];
    rattle({ first: swings, second: [], land: TUG - 60 }, contents[Math.floor(count / 4) % contents.length]);
    navigator.vibrate?.(30);
    if (count % 4 === 0) giftReply.textContent = struggleReplies[struggleLine++ % struggleReplies.length];
    const previous = running;
    running = tug(count, from);
    previous.forEach((animation) => animation.cancel());
    from = 'translate(0, 0) rotate(0deg) scale(1.05, .93)';
    await running[0].finished;
  }
  const settle = box.animate([
    { transform: from },
    { transform: 'translateY(-7px) scale(.98, 1.03)', offset: 0.35 },
    { transform: 'scale(1.03, .97)', offset: 0.7 },
    { transform: 'none' },
  ], { duration: 420, easing: 'ease-out' });
  running.forEach((animation) => animation.cancel());
  await settle.finished;
  effort = 0;
  struggling = false;
  shaking = false;
  if (!ready) giftReply.textContent = replies[shakes++ % replies.length];
}

function tryToOpen() {
  lastTouch = performance.now();
  effort += 1;
  if (struggling) return;
  if (shaking) struggle();
  else shake();
}

giftBox.addEventListener('pointerdown', () => {
  if (ready) return;
  holding = true;
  setTimeout(() => {
    if (holding && !struggling && !ready) struggle();
  }, HOLD);
});
['pointerup', 'pointercancel', 'blur'].forEach((name) => window.addEventListener(name, () => { holding = false; }));
// A long press should hold the box, not open the phone's menu.
giftBox.addEventListener('contextmenu', (event) => event.preventDefault());

// ---- Opening: two taps crack the lid, the third bursts it ----
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const STRAIN = 1250;
const THROW_GAP = 200;
const openingReplies = ['Oh! Something’s glowing in there.', 'It’s almost open. One more!'];
let openingTaps = 0;

function playOpening(context, stage) {
  const start = context.currentTime + 0.02;
  const output = context.createDynamicsCompressor();
  const volumeKnob = context.createGain();
  volumeKnob.gain.value = 0.66;
  output.connect(volumeKnob).connect(context.destination);
  const noise = makeNoise(context, 1, 0);
  const shape = (at, length, volume) => {
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(volume, at + 0.003);
    level.gain.exponentialRampToValueAtTime(0.0001, at + length);
    level.connect(output);
    return level;
  };
  const tone = (type, from, to, at, length, volume) => {
    const wave = context.createOscillator();
    wave.type = type;
    wave.frequency.setValueAtTime(from, at);
    wave.frequency.exponentialRampToValueAtTime(to, at + length);
    wave.connect(shape(at, length, volume));
    wave.start(at);
    wave.stop(at + length);
  };
  const hiss = (at, length, volume, frequency, sharpness = 1) => {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = sharpness;
    source.connect(filter).connect(shape(at, length, volume));
    source.start(at, Math.random() * 0.4);
    source.stop(at + length);
  };

  // Egyptian tabla: a deep "dum" in the middle of the skin, a dry "tek" on the rim.
  const dum = (at, volume) => {
    tone('sine', 175, 82, at, 0.26, volume);
    hiss(at, 0.03, volume * 0.4, 700);
  };
  const tek = (at, volume) => {
    tone('triangle', 760, 610, at, 0.05, volume * 0.6);
    hiss(at, 0.045, volume, 3100, 2);
  };
  // Brazilian samba drums: a low surdo and a tight tamborim.
  const surdo = (at, volume) => tone('sine', 98, 56, at, 0.42, volume);
  const tamborim = (at, volume) => {
    tone('triangle', 1120, 930, at, 0.035, volume * 0.5);
    hiss(at, 0.03, volume, 4300, 3);
  };
  const ribbon = (at, length) => {
    for (let i = 0; i < 16; i++) {
      hiss(at + (length * i) / 16, 0.022, 0.1 + i * 0.014, 1500 + i * 170, 3);
    }
  };

  if (stage === 1) {
    ribbon(start, 0.26);
    dum(start, 0.8);
    [[0.17, 0.5], [0.3, 0.35], [0.36, 0.5]].forEach(([at, volume]) => tek(start + at, volume));
    dum(start + 0.49, 0.75);
    return;
  }
  if (stage === 2) {
    ribbon(start, 0.2);
    surdo(start, 0.9);
    [0.1, 0.2, 0.25, 0.35, 0.45].forEach((at, i) => tamborim(start + at, i % 2 ? 0.35 : 0.55));
    dum(start + 0.3, 0.6);
    tek(start + 0.4, 0.45);
    surdo(start + 0.52, 0.9);
    return;
  }

  // Both drum kits roll faster and louder, then stop dead just before the burst.
  let at = 0;
  for (let i = 0; at < STRAIN / 1000 - 0.17; i++) {
    const power = at / (STRAIN / 1000);
    if (i % 4 === 0) dum(start + at, 0.4 + power * 0.45);
    else if (i % 2) tek(start + at, 0.22 + power * 0.4);
    else tamborim(start + at, 0.2 + power * 0.4);
    at += 0.15 - power * 0.108;
  }

  const burst = start + STRAIN / 1000;
  surdo(burst, 1);
  dum(burst, 0.9);
  tone('sine', 120, 34, burst, 0.6, 0.9);
  hiss(burst, 0.16, 0.8, 1100, 0.5);

  // Each thing makes its own noise as it leaves the box, in the order they are thrown.
  const thrown = [
    (t) => {
      // Radio: static while someone turns the dial.
      [900, 1900, 1300, 2600].forEach((dial, i) => hiss(t + i * 0.055, 0.06, 0.4, dial, 5));
      tone('square', 420, 760, t + 0.05, 0.13, 0.05);
    },
    (t) => {
      // Bepsi: the tab clicks, then it fizzes.
      tek(t, 0.7);
      hiss(t + 0.045, 0.5, 0.5, 6200, 0.7);
    },
    (t) => {
      // Corn: a handful of pops.
      [0, 0.06, 0.1, 0.17].forEach((delay, i) => {
        tone('sine', 380 + i * 90, 900 + i * 120, t + delay, 0.045, 0.5);
      });
    },
    (t) => {
      // Letter: paper flapping open.
      [0, 0.05, 0.095, 0.135, 0.17].forEach((delay) => hiss(t + delay, 0.04, 0.55, 2100, 0.8));
    },
    (t) => {
      // Tea: a quick pour, bubbling up as the glass fills.
      for (let i = 0; i < 9; i++) {
        const pitch = 330 + i * 45 + Math.random() * 60;
        tone('sine', pitch, pitch * 1.35, t + i * 0.05, 0.055, 0.32);
      }
    },
  ];
  thrown.forEach((play, i) => play(burst + 0.06 + (i * THROW_GAP) / 1000));

  // The two drums finish together: dum, tek, tek, dum.
  const end = burst + 0.06 + (thrown.length * THROW_GAP) / 1000 + 0.25;
  dum(end, 0.8);
  tek(end + 0.2, 0.55);
  tamborim(end + 0.3, 0.5);
  dum(end + 0.42, 0.9);
  surdo(end + 0.42, 0.9);
}

async function crackGift(stage) {
  shaking = true;
  const context = getAudio();
  if (context) playOpening(context, stage);
  navigator.vibrate?.(40 * stage);
  gift.dataset.crack = stage;
  giftReply.textContent = openingReplies[stage - 1];
  const turn = stage * 4;
  await document.querySelector('#whole-box').animate([
    { transform: 'none' },
    { transform: 'scale(1.09, .88)', offset: 0.15 },
    { transform: `translateY(${-12 * stage}px) rotate(${-turn}deg) scale(.97, 1.06)`, offset: 0.35 },
    { transform: `translateY(${-10 * stage}px) rotate(${turn}deg)`, offset: 0.52 },
    { transform: `rotate(${-turn / 2}deg)`, offset: 0.68 },
    { transform: 'scale(1.05, .95)', offset: 0.84 },
    { transform: 'none' },
  ], { duration: 620, easing: 'ease-out' }).finished;
  shaking = false;
}

// Copies of the things on the balcony table leap out of the box.
function throwTreasures() {
  const box = giftBox.getBoundingClientRect();
  const size = Math.min(150, window.innerWidth * 0.34);
  const spots = [[-0.31, -0.3], [0.3, -0.33], [-0.27, 0.04], [0.29, 0.02], [0, -0.42]];
  document.querySelectorAll('#balcony .thing > svg').forEach((drawing, i) => {
    const item = document.createElement('div');
    item.className = 'treasure';
    item.setAttribute('aria-hidden', 'true');
    item.append(drawing.cloneNode(true));
    item.style.width = `${size}px`;
    item.style.left = `${box.left + box.width / 2 - size / 2}px`;
    item.style.top = `${box.top + box.height * 0.42}px`;
    gift.append(item);
    const x = spots[i][0] * Math.min(window.innerWidth, 760);
    const y = spots[i][1] * window.innerHeight * 0.8;
    const spin = i % 2 ? 16 : -16;
    item.animate([
      { transform: 'translate(0, 30px) scale(.1)', opacity: 0, easing: 'cubic-bezier(.1, .7, .3, 1)' },
      { transform: `translate(${x * 0.8}px, ${y - 70}px) scale(1.15) rotate(${spin}deg)`, opacity: 1, offset: 0.45, easing: 'ease-in-out' },
      { transform: `translate(${x}px, ${y}px) scale(1) rotate(${spin / 3}deg)`, opacity: 1, offset: 0.7, easing: 'ease-in-out' },
      { transform: `translate(${x}px, ${y - 8}px) scale(1.02) rotate(0deg)`, opacity: 1 },
    ], { duration: 1500, delay: i * THROW_GAP, fill: 'both' });
  });
}

async function burstGift() {
  giftBox.disabled = true;
  shaking = true;
  giftReply.textContent = '';
  const context = getAudio();
  if (context) playOpening(context, 3);
  navigator.vibrate?.([20, 90, 25, 70, 30, 50, 40, 30, 60, 20, 160]);
  gift.dataset.crack = 3;

  // Strain: the shaking gets faster and wider until the lid can't hold.
  const strain = Array.from({ length: 19 }, (_, i) => {
    const power = i / 18;
    const side = i % 2 ? 1 : -1;
    return {
      offset: 1 - (1 - power) ** 1.5,
      transform: `translateX(${side * power * 7}px) rotate(${side * power * 4}deg) scale(${1 + power * 0.1}, ${1 - power * 0.12})`,
    };
  });
  document.querySelector('#whole-box').animate(strain, { duration: STRAIN, fill: 'forwards' });
  await wait(STRAIN);

  gift.dataset.crack = 'open';
  document.title = 'Happy Birthday, Jana! ♡';
  document.querySelector('#whole-box').animate([
    { transform: 'scale(1.1, .88)' },
    { transform: 'scale(.93, 1.1)', offset: 0.3 },
    { transform: 'scale(1.03, .97)', offset: 0.6 },
    { transform: 'none' },
  ], { duration: 520, easing: 'ease-out', fill: 'forwards' });
  document.querySelector('#lid').animate([
    { transform: 'translateY(-14px) rotate(3deg)', opacity: 1 },
    { transform: 'translate(60px, -330px) rotate(150deg)', opacity: 1, offset: 0.6 },
    { transform: 'translate(120px, -480px) rotate(260deg)', opacity: 0 },
  ], { duration: 1000, easing: 'cubic-bezier(.15, .7, .4, 1)', fill: 'forwards' });
  confetti();
  throwTreasures();
  await wait(2700);

  // The light fills the screen once, slowly, and clears to show the balcony.
  const reveal = document.querySelector('#reveal');
  reveal.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-in', fill: 'forwards' });
  await wait(620);
  gift.hidden = true;
  card.hidden = false;
  document.body.classList.remove('wrapped');
  window.scrollTo(0, 0);
  enterBalcony();
  await reveal.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1300, easing: 'ease-out', fill: 'forwards' }).finished;
  reveal.remove();
  gift.remove();
}

giftBox.addEventListener('click', () => {
  if (!ready) return tryToOpen();
  if (shaking) return undefined;
  openingTaps += 1;
  return openingTaps < 3 ? crackGift(openingTaps) : burstGift();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncClock().then(tick);
});
const timer = setInterval(tick, 250);
syncClock().then(tick);
