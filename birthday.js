const slider = document.querySelector('#slider');
const strip = document.querySelector('.strip');
const label = document.querySelector('#label');
const opener = document.querySelector('#open-card');
const inside = document.querySelector('#inside');
const wish = document.querySelector('#wish');
const wishMessage = document.querySelector('#wish-message');
const flame = document.querySelector('#flame');
const openLetter = document.querySelector('#open-letter');
const letter = document.querySelector('#letter');
const lantern = document.querySelector('#lantern');
const lanternButton = document.querySelector('#light-lantern');
const lanternMessage = document.querySelector('#lantern-message');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function confetti() {
  if (reducedMotion.matches || !Element.prototype.animate) return;
  const colors = ['#e9769b', '#f5c842', '#486eaf', '#76c5bd', '#9b7bd8'];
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

function openCard() {
  if (!inside.hidden) return;
  strip.hidden = opener.hidden = true;
  inside.hidden = wish.hidden = false;
  wish.focus({ preventScroll: true });
  confetti();
  wish.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}

function updateSlider() {
  const position = slider.valueAsNumber;
  strip.style.setProperty('--position', position / 100);
  if (position >= 95) return openCard();
  label.textContent = position > 65 ? 'Happy birthday!' :
    position > 30 ? 'صديقة ظريفة' : '• a witty friend •';
}

slider.addEventListener('input', updateSlider);
opener.addEventListener('click', openCard);
wish.addEventListener('click', () => {
  flame.style.visibility = 'hidden';
  wish.hidden = true;
  wishMessage.textContent = 'Everyone thinks the fireworks are for New Year’s. We know they’re for you, Jana.';
  confetti();
});
document.querySelector('#close-card').addEventListener('click', () => {
  inside.hidden = wish.hidden = true;
  strip.hidden = opener.hidden = false;
  wishMessage.textContent = '';
  flame.style.visibility = '';
  slider.value = 0;
  updateSlider();
  window.scrollTo(0, 0);
  slider.focus({ preventScroll: true });
});

const lanternOn = new Audio('assets/lantern-on.wav');
const lanternOff = new Audio('assets/lantern-off.wav');

function playLanternSound(lit) {
  const sound = lit ? lanternOn : lanternOff;
  const previous = lit ? lanternOff : lanternOn;
  previous.pause();
  sound.currentTime = 0;
  sound.play().catch(() => {
    // The lantern still works when the device blocks playback.
  });
}

openLetter.addEventListener('click', () => letter.showModal());
const souvenir = letter.querySelector('.souvenir');
souvenir.addEventListener('toggle', () => {
  if (souvenir.open && letter.open) {
    souvenir.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }
});
letter.addEventListener('close', () => {
  souvenir.open = false;
  letter.scrollTop = 0;
});

lanternButton.hidden = false;
lanternMessage.hidden = true;
lanternButton.addEventListener('click', () => {
  const lit = lanternMessage.hidden;
  lanternMessage.hidden = !lit;
  lantern.classList.toggle('lantern-lit', lit);
  lanternButton.setAttribute('aria-expanded', String(lit));
  playLanternSound(lit);
  lanternButton.innerHTML = lit
    ? 'Dim the lantern <span aria-hidden="true">✦</span>'
    : 'Light the lantern <span aria-hidden="true">✧</span>';
});

letter.addEventListener('click', (event) => {
  if (event.target !== letter) {
    return;
  }

  const bounds = letter.getBoundingClientRect();
  const outside = event.clientX < bounds.left || event.clientX > bounds.right
    || event.clientY < bounds.top || event.clientY > bounds.bottom;

  if (outside) {
    letter.close();
  }
});
