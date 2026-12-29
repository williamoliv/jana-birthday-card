// Midnight on 1 January in Cairo (UTC+2 in winter), the same instant everywhere.
const BIRTHDAY = Date.parse('2027-01-01T00:00:00+02:00');
const gift = document.querySelector('#gift');
const giftBox = document.querySelector('#gift-box');
const giftTitle = document.querySelector('#gift-title');
const giftReply = document.querySelector('#gift-reply');
const countdown = document.querySelector('#countdown');
const card = document.querySelector('main');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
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
  giftReply.textContent = 'Now you can open it.';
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
  output.connect(context.destination);
  output.connect(room).connect(roomLevel).connect(context.destination);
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
}

function rattle(pattern, inside) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  audio ??= new Context();
  audio.resume();
  playShake(audio, pattern, inside);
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
    document.querySelector(selector).animate([
      { transform: 'none' },
      ...beats.map((ms, i) => ({
        offset: (ms + 35) / length,
        transform: `rotate(${i % 2 ? -turn : turn}deg)`,
      })),
      { offset: (land + 60) / length, transform: `rotate(${turn * 0.6}deg)` },
      { offset: (land + 200) / length, transform: `rotate(${turn * -0.3}deg)` },
      { transform: 'none' },
    ], timing);
  };
  flop('#bow', 5);
  flop('#tag', 17);
  const away = { transform: 'scale(.72)', opacity: 0.16 };
  document.querySelector('#shadow').animate([
    { transform: 'none', opacity: 0.3 },
    { ...away, offset: 240 / length },
    { ...away, offset: (land - 130) / length },
    { transform: 'scale(1.06)', opacity: 0.36, offset: land / length },
    { transform: 'none', opacity: 0.3 },
  ], timing);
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
  await animateShake(pattern);
  shaking = false;
  // The birthday may have arrived in the middle of a shake.
  if (!ready) giftReply.textContent = replies[shakes++ % replies.length];
}

async function openGift() {
  giftBox.disabled = true;
  document.title = 'Happy Birthday, Jana! ♡';
  if (!calm.matches) {
    confetti();
    await document.querySelector('#lid').animate([
      { transform: 'none', opacity: 1 },
      { transform: 'translate(70px, -210px) rotate(38deg)', opacity: 0 },
    ], { duration: 850, easing: 'cubic-bezier(.3, 0, .6, 1)', fill: 'forwards' }).finished;
  }
  gift.hidden = true;
  card.hidden = false;
  document.body.classList.remove('wrapped');
  window.scrollTo(0, 0);
  slider.focus({ preventScroll: true });
}

giftBox.addEventListener('click', () => (ready && !shaking ? openGift() : shake()));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncClock().then(tick);
});
const timer = setInterval(tick, 250);
syncClock().then(tick);
