const PRODUCTS=[{id:"kiss",icon:"💋",name:"Поцелуй",price:10,desc:"Один нежный поцелуй — без срока годности."},{id:"hug",icon:"🫂",name:"Обнимашки",price:15,desc:"Крепкие объятия на две минуты. Можно дольше."},{id:"coffee",icon:"☕",name:"Кофе вместе",price:15,desc:"Сходим за кофе и побудем вдвоём."},{id:"walk",icon:"🌆",name:"Прогулка",price:20,desc:"Маршрут выбираешь ты."},{id:"massage",icon:"💆",name:"Массаж плеч",price:25,desc:"Немного расслабления от меня."},{id:"cook",icon:"🍝",name:"Любимое блюдо",price:30,desc:"Приготовлю для тебя что-нибудь вкусное."},{id:"movie",icon:"🎬",name:"Киновечер",price:15,desc:"Фильм, уют и никаких спешек."},{id:"wish",icon:"✨",name:"Выполнение желания",price:100,desc:"Любое желание в разумных пределах."}];

PRODUCTS.unshift({id:'letter', icon:'💌', name:'Отправить послание', price:35, desc:'Напиши мне письмо, сложи в конверт и бросай!'});

const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const API = localHost ? '/api' : 'https://sonya-love-notifications.pborovikov065.workers.dev/api';
const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
let token = localStorage.getItem('sonya_session') || '';
let wallet;
let toastTimer;
let revision = 0;
let refreshSequence = 0;
let lastRenderedRefresh = 0;
let busyBonus = false;
let pendingTaps = Number(sessionStorage.getItem('sonya_queued_taps')) || 0;
let sendingTaps = false;
const walletListeners = new Set();
const wardrobeChannel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('sonya-wardrobe') : null;

export function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function go(id) {
  const next = wallet || id === 'login' ? id : 'login';
  $$('.screen').forEach(screen => screen.classList.toggle('active', screen.id === next));
  window.scrollTo({top:0, behavior:'smooth'});
  if (next === 'wardrobe') refresh().catch(error => toast(error.message));
}

export function onWalletChange(listener) {
  walletListeners.add(listener);
  listener(wallet);
}

function renderWallet(state, fromRefresh = false) {
  wallet = state;
  if (!fromRefresh) revision++;
  $$('[data-balance]').forEach(el => el.textContent = state.balance);
  const claimed = state.bonusDate === state.today;
  $('#bonusBtn').disabled = claimed || busyBonus;
  $('#bonusStatus').textContent = claimed ? 'Уже забран сегодня' : 'Доступен раз в день';
  const earned = state.earnDay === state.today ? state.earnedToday : 0;
  $('#earnedToday').textContent = earned;
  $('#earnProgress').style.width = (earned / 200 * 100) + '%';
  $('#heartTap').disabled = earned >= 200;
  walletListeners.forEach(listener => listener(state));
}

async function request(path, body) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  let response, result;
  try {
    response = await fetch(API + path, {
      method: body ? 'POST' : 'GET', headers, cache:'no-store',
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20000)
    });
    result = await response.json();
  } catch {
    throw new Error('Не удалось связаться с архивом. Проверь интернет и попробуй ещё раз.');
  }
  if (response.ok && result.ok) return result;
  if (response.status === 401 && path !== '/login') {
    token = '';
    wallet = undefined;
    revision++;
    localStorage.removeItem('sonya_session');
    go('login');
    walletListeners.forEach(listener => listener(undefined));
  }
  if (result.state) renderWallet(result.state);
  const error = new Error(result.error || 'Сервер не подтвердил действие. Попробуй ещё раз.');
  // A session may expire while recovering a request whose first reply was lost.
  // Keep the original ID through reauthentication and rate limiting.
  error.final = [400, 409, 422].includes(response.status);
  throw error;
}

async function refresh() {
  if (!token) return;
  const current = revision;
  const sequence = ++refreshSequence;
  const result = await request('/state');
  if (revision === current && sequence > lastRenderedRefresh) {
    lastRenderedRefresh = sequence;
    renderWallet(result.state, true);
  }
}

let actionQueue = Promise.resolve();
function queueWalletRequest(path, payload) {
  const run = async () => {
    const result = await request(path, payload);
    renderWallet(result.state);
    return result;
  };
  const job = actionQueue.then(run);
  actionQueue = job.catch(() => {});
  return job;
}

function act(payload, requestId) {
  return queueWalletRequest('/action', {...payload, requestId});
}

// An interrupted purchase keeps its operation ID when the button is pressed again.
async function rememberedAction(key, payload) {
  const storageKey = 'sonya_pending_' + key;
  const id = sessionStorage.getItem(storageKey) || crypto.randomUUID();
  sessionStorage.setItem(storageKey, id);
  try {
    const result = await act(payload, id);
    sessionStorage.removeItem(storageKey);
    return result;
  } catch (error) {
    if (error.final) sessionStorage.removeItem(storageKey);
    throw error;
  }
}

export async function sendLoveLetter(text, requestId) {
  const result = await act({type:'letter', text}, requestId);
  return {...result, notified: result.delivered === true};
}

export async function buyWardrobeItem(itemId) {
  const result = await rememberedAction('wardrobe_' + itemId, {type:'wardrobe-buy', itemId});
  wardrobeChannel?.postMessage('changed');
  return result;
}

export async function saveWardrobeLooks(looks) {
  const result = await queueWalletRequest('/wardrobe/look', {looks});
  wardrobeChannel?.postMessage('changed');
  return result;
}

wardrobeChannel?.addEventListener('message', () => refresh().catch(() => {}));

$('#loginForm').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('[type=submit]');
  button.disabled = true;
  $('#loginError').textContent = '';
  try {
    const result = await request('/login', {
      login: $('#loginName').value.trim(), password: $('#loginPass').value
    });
    token = result.token;
    localStorage.setItem('sonya_session', token);
    $('#loginPass').value = '';
    renderWallet(result.state);
    go('home');
    flushTaps();
  } catch (error) {
    $('#loginError').textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
$('#hintBtn').addEventListener('click', () => toast('Вспомни, как я тебя называю 💜'));
$$('[data-go]').forEach(el => el.addEventListener('click', () => go(el.dataset.go)));

$('#bonusBtn').addEventListener('click', async () => {
  busyBonus = true;
  $('#bonusBtn').disabled = true;
  try {
    await rememberedAction('bonus', {type:'bonus'});
    toast('+5 сонек уже на твоём счету 💜');
  } catch (error) { toast(error.message); }
  finally {
    busyBonus = false;
    if (wallet) $('#bonusBtn').disabled = wallet.bonusDate === wallet.today;
  }
});

async function flushTaps() {
  if (sendingTaps) return;
  sendingTaps = true;
  try {
    while (pendingTaps || sessionStorage.getItem('sonya_tap_batch')) {
      let batch = JSON.parse(sessionStorage.getItem('sonya_tap_batch') || 'null');
      if (!batch) {
        const room = 200 - (wallet.earnDay === wallet.today ? wallet.earnedToday : 0);
        const amount = Math.min(room, pendingTaps);
        pendingTaps = 0;
        sessionStorage.removeItem('sonya_queued_taps');
        if (!amount) break;
        batch = {amount, id:crypto.randomUUID()};
        sessionStorage.setItem('sonya_tap_batch', JSON.stringify(batch));
      }
      await act({type:'earn', amount:batch.amount}, batch.id);
      sessionStorage.removeItem('sonya_tap_batch');
    }
  } catch (error) {
    if (error.final) sessionStorage.removeItem('sonya_tap_batch');
    if (error.final) {
      pendingTaps = 0;
      sessionStorage.removeItem('sonya_queued_taps');
    }
    toast(error.message);
  } finally { sendingTaps = false; }
}
$('#heartTap').addEventListener('click', () => {
  pendingTaps = Math.min(200, pendingTaps + 1);
  sessionStorage.setItem('sonya_queued_taps', String(pendingTaps));
  $('#heartTap').textContent = ['♡','💗','💖','💕'][Math.floor(Math.random()*4)];
  flushTaps();
});

function showModal(icon, title, message) {
  $('#modalIcon').textContent = icon;
  $('#modalTitle').textContent = title;
  $('#modalText').textContent = message;
  $('#modalBack').classList.add('show');
}
$('#modalClose').addEventListener('click', () => $('#modalBack').classList.remove('show'));
$('#modalBack').addEventListener('click', event => {
  if (event.target === $('#modalBack')) $('#modalBack').classList.remove('show');
});

$('#productGrid').innerHTML = PRODUCTS.map(p =>
  '<article class="product"><div class="icon">' + p.icon + '</div><h3>' + p.name +
  '</h3><p>' + p.desc + '</p><div class="product-foot"><span class="price">' +
  p.price + ' сонек</span><button class="btn" data-buy="' + p.id + '">' +
  (p.id === 'letter' ? 'Написать' : 'Купить') + '</button></div></article>'
).join('');
$$('[data-buy]').forEach(button => button.addEventListener('click', async () => {
  const product = PRODUCTS.find(p => p.id === button.dataset.buy);
  if (product.id === 'letter') return window.openLoveLetter();
  button.disabled = true;
  try {
    const result = await rememberedAction(product.id, {type:'purchase', productId:product.id});
    showModal(product.icon, 'Заказ оформлен!', 'Ты выбрала «' + product.name + '». ' +
      (result.delivered ? 'Уведомление отправлено ❤️' : result.notification === 'pending'
        ? 'Заказ сохранён. Уведомление ждёт отправки.'
        : 'Заказ сохранён. Доставка уведомления пока не подтверждена.'));
  } catch (error) { toast(error.message); }
  finally { button.disabled = false; }
}));
$('#allBtn').addEventListener('click', () => toast('Ай-яй, так нельзя. Начни с малого 😏'));
const startDate = new Date(2026, 7, 26);
$('#daysCount').textContent = Math.max(0, Math.floor((Date.now() - startDate) / 86400000));
let hiddenClicks = 0;
$('#secretHeart').addEventListener('click', () => {
  if (++hiddenClicks >= 5) { hiddenClicks = 0; go('love-secret'); }
  else toast('Сердечко что-то скрывает… ' + hiddenClicks + '/5');
});
document.addEventListener('keydown', event => {
  if (event.key.toLowerCase() === 's' && event.altKey && event.shiftKey) go('love-secret');
});
window.addEventListener('online', () => {
  if (token) refresh().then(flushTaps).catch(error => toast(error.message));
});
// Keep the outfits and wallet in sync while other devices are using the account.
setInterval(() => {
  if (wallet && document.visibilityState === 'visible') refresh().catch(() => {});
}, 20000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && token) refresh().catch(error => toast(error.message));
});
if (token) refresh().then(() => {
  if (wallet) { go('home'); flushTaps(); }
}).catch(error => { $('#loginError').textContent = error.message; });
