const wishButton = document.querySelector('#wish');
const wishMessage = document.querySelector('#wish-message');
const cake = document.querySelector('#cake');
const cakeScene = document.querySelector('#cake-scene');
const letter = document.querySelector('#letter');
const openLetter = document.querySelector('#open-letter');
const experience = document.querySelector('#card-experience');
const stage = document.querySelector('#card-stage');
const openCardButton = document.querySelector('#open-card');
const closeCardButton = document.querySelector('#close-card');
const inside = document.querySelector('#card-inside');
const birthdayTitle = document.querySelector('#birthday-title');
const details = document.querySelector('#card-details');
const footer = document.querySelector('#card-footer');
const lantern = document.querySelector('#lantern');
const lanternButton = document.querySelector('#light-lantern');
const lanternMessage = document.querySelector('#lantern-message');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const originalWish = wishButton.innerHTML;
const litCakeLabel = cake.getAttribute('aria-label');
const stageLights = cakeScene.querySelectorAll('.stage-light');

stageLights.forEach(light => {
  light.addEventListener('click', () => {
    const lit = light.getAttribute('aria-pressed') === 'true';
    light.setAttribute('aria-pressed', String(!lit));
  });
});

function closeCard(restoreFocus) {
  experience.dataset.state = 'closed';
  inside.inert = true;
  details.hidden = true;
  footer.hidden = true;
  stage.hidden = false;
  openCardButton.disabled = false;

  if (restoreFocus) {
    cakeScene.classList.remove('wish-made');
    cake.setAttribute('aria-label', litCakeLabel);
    wishButton.removeAttribute('aria-disabled');
    wishButton.innerHTML = originalWish;
    wishMessage.textContent = '';
    cakeScene.querySelector('.fireworks')?.remove();
    window.scrollTo({ top: 0, behavior: 'instant' });
    openCardButton.focus({ preventScroll: true });
  }
}

async function openCard() {
  if (experience.dataset.state !== 'closed') {
    return;
  }

  experience.dataset.state = 'opening';
  openCardButton.disabled = true;

  if (!reducedMotion.matches && typeof cakeScene.getAnimations === 'function') {
    await Promise.allSettled(cakeScene.getAnimations().map((animation) => animation.finished));
  }

  stage.hidden = true;
  inside.inert = false;
  details.hidden = false;
  footer.hidden = false;
  experience.dataset.state = 'open';
  birthdayTitle.focus({ preventScroll: true });
}

function celebrate() {
  if (cakeScene.classList.contains('wish-made')) {
    return;
  }

  cakeScene.classList.add('wish-made');
  cake.setAttribute('aria-label', 'An illustrated cherry birthday cake with five blown-out candles');
  wishButton.setAttribute('aria-disabled', 'true');
  wishButton.innerHTML = '<span aria-hidden="true">♡</span> Wish made!';
  wishMessage.textContent = 'Everyone thinks the fireworks are for New Year’s. We know they’re for you, Jana.';

  if (reducedMotion.matches || typeof Element.prototype.animate !== 'function') {
    return;
  }

  const fireworks = document.createElement('div');
  fireworks.className = 'fireworks';
  fireworks.setAttribute('aria-hidden', 'true');
  cakeScene.append(fireworks);
  const radius = cakeScene.clientWidth * 0.14;
  const bursts = [
    { x: 18, y: 32, color: '#ffcf68' },
    { x: 81, y: 23, color: '#a4ffda' },
    { x: 33, y: 17, color: '#ffab98' },
    { x: 73, y: 51, color: '#ffe198' },
    { x: 25, y: 56, color: '#ffdb88' },
  ];
  bursts.forEach(({ x, y, color }, order) => {
    for (let ray = 0; ray < 22; ray++) {
      const spark = document.createElement('i');
      spark.style.left = x + '%';
      spark.style.top = y + '%';
      spark.style.color = color;
      fireworks.append(spark);
      const angle = ray * Math.PI / 11;
      const distance = radius * (0.55 + Math.random() * 0.45);
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      spark.animate([
        { transform: 'scale(.4)', opacity: 0 },
        { opacity: 1, offset: .08 },
        { transform: `translate(${dx * .8}px, ${dy * .8}px)`, opacity: 1, offset: .48 },
        { transform: `translate(${dx}px, ${dy + radius * .48}px) scale(.25)`, opacity: 0 },
      ], { delay: order * 260, duration: 920 + Math.random() * 330, fill: 'both' });
    }
  });
  window.setTimeout(() => fireworks.remove(), 2400);
}

closeCard(false);
closeCardButton.hidden = false;
openCardButton.addEventListener('click', openCard);
closeCardButton.addEventListener('click', () => closeCard(true));
wishButton.addEventListener('click', celebrate);
openLetter.addEventListener('click', () => letter.showModal());

lanternButton.hidden = false;
lanternMessage.hidden = true;
lanternButton.addEventListener('click', () => {
  const lit = lanternMessage.hidden;
  lanternMessage.hidden = !lit;
  lantern.classList.toggle('lantern-lit', lit);
  lanternButton.setAttribute('aria-expanded', String(lit));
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
