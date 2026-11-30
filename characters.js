import { coatPath, wearArt } from './wardrobe-art.js';

// Shared articulated figures for the page, fitting room, and letter scene.
let savedLooks = {};
const skin = '#efbb9f';
function figureMarkup(sonya) {
  const hair = sonya ? '#48342e' : '#745746';
  const arm = (side, path, handX) => `<g class="limb arm ${side}"><path d="${path}" stroke="var(--coat)" stroke-width="9"/><circle cx="${handX}" cy="49" r="3" fill="${skin}"/></g>`;
  return `<svg viewBox="0 0 52 78" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="26" cy="74" rx="13" ry="2" fill="#66556e" opacity=".17"/>
      <g class="body">
      <g class="limb leg left"><path d="M21 49 20 70" stroke="var(--leftLeg)" stroke-width="8"/><g data-cloth="leftLegDetail"></g><path d="M20 71 16 71" stroke="var(--shoe)" stroke-width="5"/><path d="M20 72.5H16" stroke="var(--sole)"/></g>
      <g class="limb leg right"><path d="M31 49 32 70" stroke="var(--rightLeg)" stroke-width="8"/><g data-cloth="rightLegDetail"></g><path d="M32 71 36 71" stroke="var(--shoe)" stroke-width="5"/><path d="M32 72.5H36" stroke="var(--sole)"/></g>
      <g data-cloth="bottomDetail"></g>
      ${sonya?'<path d="M12 19Q11 4 26 4Q43 3 41 31L44 43Q32 48 11 40Z" fill="'+hair+'"/>':''}
      ${arm('left', 'M18 35Q14 39 12 47', 12)}
      <path d="${coatPath}" fill="var(--coat)" stroke="var(--seam)"/>
      <g data-cloth="topDetail"></g>
      ${arm('right', 'M34 35Q38 39 39 47', 39)}
      <g data-cloth="chest"></g>
      <g class="head"><path d="M14 15Q14 6 26 6Q39 7 39 18Q38 30 27 32Q16 30 14 19Z" fill="${skin}"/>
      ${sonya?'<path d="M13 28Q7 14 16 7Q22 2 29 5Q42 5 40 24Q33 20 29 10Q25 17 18 19L16 33Z" fill="'+hair+'"/><path d="M14 24Q12 12 23 8" stroke="#745248"/>':'<path d="M14 21L11 15L13 14L11 11L16 11L15 7L20 8L22 3L26 6L32 3L33 6L38 5L37 9Q43 11 39 20L36 14L33 17L33 12L26 17L27 12L20 16L21 12L16 18Z" fill="'+hair+'"/><path d="M38 23Q41 25 38 27" stroke="#beb9b9" stroke-width="1.6"/>'}
      <path d="M19 19l4-1m6 0 4 1" stroke="${hair}" stroke-width="1.25"/>
      <g fill="${sonya?'#544333':'#526a71'}"><ellipse cx="21.6" cy="21" rx="1.25" ry="1.55"/><ellipse cx="31" cy="21" rx="1.25" ry="1.55"/></g>
      <path d="M24 26q2 2 5 0" stroke="#a36361"/><ellipse cx="18" cy="24" rx="2" ry="1" fill="#e8a499"/>
      <g data-cloth="face"></g><g data-cloth="hat"></g>
      </g><g class="phone"><rect x="30" y="31" width="7" height="12" rx="1.6" fill="#28283c" transform="rotate(9 33 36)"/><circle cx="32" cy="33" r="1" fill="#d0d5da"/></g>
      <g class="laptop"><path d="M24 36h18l-3 12H21Z" fill="#8c96b0" stroke="#465068"/><circle cx="32" cy="42" r="1.5" fill="#eaeaf4"/><path d="M21 48h21" stroke="#465068" stroke-width="2"/></g>
      </g></svg>`;
}

export function dressFigure(person, look = {}) {
  const outfit = JSON.stringify(look);
  if (person.dataset.outfit === outfit) return;
  person.dataset.outfit = outfit;
  const art = wearArt(person.dataset.character, look);
  const svg = person.firstElementChild;
  for (const color of ['coat', 'seam', 'leftLeg', 'rightLeg', 'shoe', 'sole']) {
    svg.style.setProperty('--' + color, art[color] || 'none');
  }
  for (const layer of svg.querySelectorAll('[data-cloth]')) {
    layer.innerHTML = art[layer.dataset.cloth] || '';
  }
}

export function createFigure(character, look = {}) {
  const person = document.createElement('span');
  person.className = 'person ' + character;
  person.dataset.character = character;
  person.innerHTML = figureMarkup(character === 'sonya');
  dressFigure(person, look);
  return person;
}

export function setSavedLooks(looks) {
  savedLooks = looks;
  for (const person of document.querySelectorAll('[data-live-figure]')) {
    dressFigure(person, savedLooks[person.dataset.character]);
  }
}

export function makeLoveCouple() {
  const stage = document.createElement('div');
  stage.className = 'love-couple';
  for (const character of ['sonya','petya']) {
    const person = createFigure(character, savedLooks[character]);
    person.dataset.liveFigure = '';
    stage.append(person);
  }
  const reaction = document.createElement('span');
  reaction.className = 'reaction';
  reaction.setAttribute('aria-hidden', 'true');
  stage.append(reaction);
  return stage;
}

(() => {
  const duo = makeLoveCouple();
  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'couple-play';
  play.setAttribute('aria-label','Поиграть с Соней и Петей');
  play.append(duo);
  document.querySelector('#app').append(play);
  const moods = ['walk','hug','petya-laptop','walk','bicker','sonya-phone','wave','sonya-laptop','petya-phone'];
  const reactions = {hug:'♡',bicker:'?!',wave:'✧'};
  let index = 0;
  function scene(mood) {
    duo.dataset.scene = mood;
    duo.querySelector('.reaction').textContent = reactions[mood] || '';
  }
  scene('walk');
  setInterval(() => {
    if (!document.hidden && !document.querySelector('dialog[open]')) scene(moods[++index % moods.length]);
  }, 5400);
  play.addEventListener('click', () => scene(duo.dataset.scene === 'wave' ? 'hug' : 'wave'));
})();
