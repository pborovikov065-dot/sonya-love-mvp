import { catalog, categories, characters, clothingSlots, items, slots } from './wardrobe-catalog.js';
import { createFigure, dressFigure, setSavedLooks } from './characters.js';
import { garmentArt } from './wardrobe-art.js';
import { buyWardrobeItem, onWalletChange, saveWardrobeLooks, toast } from './wallet.js';

const screen = document.querySelector('#wardrobe');
const find = selector => screen.querySelector(selector);
const names = {petya:'Петя', sonya:'Соня'};
const categoryNames = new Map(categories);
const stage = find('.wardrobe-preview .love-couple');
const preview = find('.wardrobe-preview');
const caption = find('.wardrobe-caption');
const filters = find('.wardrobe-categories');
const grid = find('.wardrobe-grid');
const confirm = find('.wardrobe-confirm');
const cancel = find('.wardrobe-cancel');
const remove = find('.wardrobe-remove');
const status = find('.wardrobe-status');

let character = 'petya';
let category = 'top';
let wallet;
let saved = {};
let owned = new Set();
let draft;
let busy = false;
let animationTimer;
let cards = [];
const isOwned = item => !item.price || owned.has(item.id);
const hasSameLook = (a, b) => slots.every(slot => a?.[slot] === b?.[slot]);
const choose = values => values[Math.floor(Math.random() * values.length)];
const fittingCast = () => category === 'pair' ? characters : [character];

for (const [key, name] of categories) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.category = key;
  button.textContent = name;
  filters.append(button);
}

function renderedLooks() {
  if (draft) return draft.looks;
  if (category === 'pair') return {sonya:saved.sonya, petya:saved.petya};
  return {[character]:saved[character]};
}

function renderPreview() {
  const looks = renderedLooks();
  const cast = Object.keys(looks);
  if (stage.dataset.cast !== cast.join(',')) {
    clearTimeout(animationTimer);
    stage.dataset.scene = '';
    stage.dataset.cast = cast.join(',');
    stage.dataset.pair = String(cast.length > 1);
    stage.replaceChildren(...cast.map(member => createFigure(member, looks[member])));
  } else {
    for (const person of stage.children) dressFigure(person, looks[person.dataset.character]);
  }

  const members = cast.map(member => names[member]).join(' и ');
  const pair = cast.length > 1;
  const pairItem = saved.petya?.costume === saved.sonya?.costume ? items.get(saved.petya?.costume) : undefined;
  const title = draft?.title || (pair ? (pairItem?.category === 'pair' ? pairItem.name : 'Текущие образы')
    : Object.keys(saved[character] || {}).length ? 'Сохранённый образ' : 'Стандартный образ');
  const label = draft ? 'Примерка' : pair ? 'На персонажах' : 'На персонаже';
  for (const [selector, value] of [
    ['.wardrobe-caption-label', label],
    ['.wardrobe-look-name', title],
    ['.wardrobe-cast', members],
  ]) {
    const el = caption.querySelector(selector);
    if (el.textContent !== value) el.textContent = value;
  }
}

function renderCatalog() {
  find('.wardrobe-category-name').textContent = categoryNames.get(category);
  for (const button of filters.children) {
    button.setAttribute('aria-pressed', String(button.dataset.category === category));
  }
  cards = catalog.filter(item => item.category === category).map(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wardrobe-item';
    button.style.setProperty('--garment-color', item.color);
    button.innerHTML = '<span class="wardrobe-art" aria-hidden="true"></span><strong></strong><span class="wardrobe-item-status"></span>';
    button.querySelector('strong').textContent = item.name;
    const art = button.querySelector('.wardrobe-art');
    if (category === 'pair' || category === 'costume') {
      art.classList.add('wardrobe-art-costume');
      const cast = category === 'pair' ? characters : [character];
      art.append(...cast.map(member => createFigure(member, {costume:item.id}).firstElementChild));
    } else {
      art.innerHTML = garmentArt(item, character);
    }
    button.addEventListener('click', () => tryItem(item));
    return {button,item};
  });
  grid.replaceChildren(...cards.map(card => card.button));
}

function isWearing(item) {
  if (item.category === 'pair') return characters.every(member => saved[member]?.costume === item.id);
  const look = saved[character] || {};
  if (item.standard) return !look.costume && !look[item.category];
  return look[item.category] === item.id;
}

function render() {
  renderPreview();
  const count = catalog.filter(isOwned).length;
  find('.wardrobe-count').textContent = count + ' из ' + catalog.length + ' вещей';
  const unavailable = busy || !wallet?.wardrobe;
  for (const button of screen.querySelectorAll('[data-character-choice]')) {
    button.setAttribute('aria-pressed', String(button.dataset.characterChoice === character));
    button.disabled = busy;
  }
  for (const button of filters.children) button.disabled = busy;
  for (const button of screen.querySelectorAll('[data-wardrobe-tool]')) button.disabled = unavailable;
  for (const {button,item} of cards) {
    button.disabled = unavailable;
    button.setAttribute('aria-pressed', String(draft?.item === item));
    const equipped = isWearing(item);
    button.classList.toggle('is-worn', equipped);
    button.querySelector('.wardrobe-item-status').textContent = equipped ? '✓ Надето'
      : !item.price ? 'Бесплатно' : isOwned(item) ? '✓ В коллекции' : '💜 ' + item.price;
  }
  const removable = ['hat', 'accessory', 'costume'].includes(category);
  remove.hidden = !removable || !renderedLooks()[character]?.[category];
  remove.disabled = unavailable;

  find('.wardrobe-actions').hidden = !draft;
  if (!draft) return;
  const needsPurchase = draft.item && !isOwned(draft.item);
  const unchanged = Object.entries(draft.looks).every(([member,look]) => hasSameLook(look, saved[member]));
  const affordable = !needsPurchase || wallet?.balance >= draft.item.price;
  confirm.disabled = unavailable || unchanged || !affordable;
  cancel.disabled = busy;
  confirm.textContent = busy ? (needsPurchase ? 'Покупаем…' : 'Сохраняем…') : unchanged ? 'Уже надето' : needsPurchase
    ? affordable ? 'Купить за 💜 ' + draft.item.price : 'Не хватает сонек'
    : 'Надеть образ';
}

function startTrial(looks, title, item, base) {
  draft = {looks,title,item,base};
  status.textContent = '';
  render();
}

function baseLook() {
  if (!draft || !Object.hasOwn(draft.looks, character) || Object.keys(draft.looks).length > 1) {
    return saved[character] || {};
  }
  return draft.item && !isOwned(draft.item) ? draft.base : draft.looks[character];
}

function tryItem(item) {
  if (item.category === 'pair') {
    startTrial(Object.fromEntries(characters.map(member => [member, {costume:item.id}])), item.name, item);
    return;
  }
  const base = baseLook();
  const look = {...base};
  if (item.category === 'costume') {
    for (const slot of clothingSlots) delete look[slot];
  } else if (clothingSlots.includes(item.category)) {
    delete look.costume;
  }
  if (item.standard) delete look[item.category];
  else look[item.category] = item.id;
  startTrial({[character]:look}, item.name, item, base);
}

function cancelTrial() {
  draft = undefined;
  status.textContent = '';
  render();
}

function playPreview() {
  const pair = stage.dataset.pair === 'true';
  const scene = pair ? 'hug' : 'wave';
  stage.dataset.scene = stage.dataset.scene === scene ? 'walk' : scene;
  clearTimeout(animationTimer);
  animationTimer = setTimeout(() => { stage.dataset.scene = ''; }, 1500);
}

function celebrate() {
  const sparkles = find('.wardrobe-sparkles');
  sparkles.classList.remove('celebrate');
  void sparkles.offsetWidth;
  sparkles.classList.add('celebrate');
  playPreview();
}

filters.addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (!button || button.dataset.category === category) return;
  const changeCast = category === 'pair' || button.dataset.category === 'pair';
  category = button.dataset.category;
  renderCatalog();
  if (changeCast) cancelTrial();
  else render();
});

for (const button of screen.querySelectorAll('[data-character-choice]')) {
  button.addEventListener('click', () => {
    if (button.dataset.characterChoice === character && category !== 'pair') return;
    character = button.dataset.characterChoice;
    if (category === 'pair') category = 'top';
    renderCatalog();
    cancelTrial();
  });
}

function randomLook(member) {
  let look = {};
  for (const slot of slots) {
    const available = catalog.filter(item => !item.standard && item.category === slot && isOwned(item));
    const item = choose([null, ...available]);
    if (item) look[slot] = item.id;
  }
  if (look.costume) for (const slot of clothingSlots) delete look[slot];
  if (hasSameLook(look, saved[member])) {
    look = hasSameLook({}, saved[member]) ? {top:'cloud-hoodie'} : {};
  }
  return look;
}

find('[data-wardrobe-tool="random"]').addEventListener('click', () => {
  const cast = fittingCast();
  const pairs = cast.length > 1 ? catalog.filter(item => item.category === 'pair' && isOwned(item) && !isWearing(item)) : [];
  const pair = choose([null, ...pairs]);
  const looks = Object.fromEntries(cast.map(member => [member, pair ? {costume:pair.id} : randomLook(member)]));
  startTrial(looks, pair?.name || (cast.length === 1 ? 'Случайный образ' : 'Случайные образы'));
});

find('[data-wardrobe-tool="reset"]').addEventListener('click', () => {
  const cast = fittingCast();
  const looks = Object.fromEntries(cast.map(member => [member, {}]));
  startTrial(looks, cast.length === 1 ? 'Стандартный образ' : 'Стандартные образы');
});

remove.addEventListener('click', () => {
  const look = {...baseLook()};
  delete look[category];
  startTrial({[character]:look}, 'Без выбранной вещи');
});

preview.addEventListener('click', playPreview);
cancel.addEventListener('click', cancelTrial);
confirm.addEventListener('click', async () => {
  if (!draft || busy) return;
  const {item, looks} = draft;
  busy = true;
  status.textContent = '';
  render();
  try {
    let message;
    if (item && !isOwned(item)) {
      const result = await buyWardrobeItem(item.id);
      message = result.purchased ? 'Новая вещь в коллекции!' : 'Эта вещь уже в коллекции.';
    } else {
      await saveWardrobeLooks(looks);
      draft = undefined;
      message = Object.keys(looks).length > 1 ? 'Образы сохранены.' : 'Образ сохранён.';
    }
    status.textContent = message;
    if (!screen.classList.contains('active')) toast(message);
    celebrate();
  } catch (error) {
    status.textContent = error.message;
    if (!screen.classList.contains('active')) toast(error.message);
  } finally {
    busy = false;
    render();
  }
});

renderCatalog();
onWalletChange(state => {
  const wasUnavailable = wallet && !wallet.wardrobe;
  wallet = state;
  saved = state?.wardrobe?.looks || {};
  owned = new Set(state?.wardrobe?.owned || []);
  setSavedLooks(saved);
  if (!state?.wardrobe) {
    draft = undefined;
    status.textContent = state ? 'Гардероб пока недоступен. Попробуй зайти позже.' : '';
  } else if (wasUnavailable) {
    status.textContent = '';
  }
  render();
});
