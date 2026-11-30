import { characters, clothingSlots, items, slots } from '../wardrobe-catalog.js';

const ORIGIN = 'https://pborovikov065-dot.github.io';
const products = new Map([
  ['kiss', ['Поцелуй', 10]], ['hug', ['Обнимашки', 15]],
  ['coffee', ['Кофе вместе', 15]], ['walk', ['Прогулка', 20]],
  ['massage', ['Массаж плеч', 25]], ['cook', ['Любимое блюдо', 30]],
  ['movie', ['Киновечер', 15]], ['wish', ['Выполнение желания', 100]],
]);
const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Novosibirsk', year: 'numeric', month: '2-digit', day: '2-digit',
});
const now = () => Math.floor(Date.now() / 1000);
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
const digest = async text => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const fail = (status, error, state) => Response.json({ok:false, error, state}, {status});

async function readState(db, day) {
  const row = await db.prepare(`SELECT
    (SELECT balance_after FROM actions ORDER BY rowid DESC LIMIT 1) AS balance,
    MAX(CASE WHEN kind='bonus' THEN day ELSE '' END) AS bonusDate,
    COALESCE(SUM(CASE WHEN kind='earn' AND day=? THEN delta ELSE 0 END),0) AS earnedToday,
    (SELECT json_group_array(product) FROM actions WHERE kind='wardrobe-buy') AS owned,
    (SELECT json_group_object(character, json(outfit)) FROM wardrobe_looks) AS looks
    FROM actions`).bind(day).first();
  const {owned, looks, ...wallet} = row;
  return {...wallet, earnDay:day, today:day,
    wardrobe:{owned:JSON.parse(owned), looks:JSON.parse(looks)}};
}

async function login(request, env, body, day) {
  if (!env.APP_PASSWORD) return fail(503, 'Вход пока не настроен.');
  const address = await digest(request.headers.get('CF-Connecting-IP') || 'local');
  const time = now();
  const rate = await env.DB.prepare(`INSERT INTO login_attempts VALUES(?,?,1)
    ON CONFLICT(address) DO UPDATE SET
    attempts=CASE WHEN started<=?-600 THEN 1 ELSE attempts+1 END,
    started=CASE WHEN started<=?-600 THEN excluded.started ELSE started END
    RETURNING attempts`).bind(address,time,time,time).first();
  if (rate.attempts > 12) return fail(429, 'Слишком много попыток. Попробуй через 10 минут.');
  if (String(body.login).trim().toLowerCase() !== 'соня' || body.password !== env.APP_PASSWORD)
    return fail(401, 'Проверь логин и пароль.');
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires<=?').bind(time),
    env.DB.prepare('DELETE FROM login_attempts WHERE address=? OR started<?').bind(address,time-600),
    env.DB.prepare('INSERT INTO sessions VALUES(?,?)').bind(await digest(token),time+30*86400),
  ]);
  return Response.json({ok:true, token, state:await readState(env.DB,day)});
}

function parseAction(body) {
  switch (body.type) {
    case 'bonus': return {delta:5};
    case 'earn': {
      const amount = body.amount ?? 1;
      if (Number.isInteger(amount) && amount >= 1 && amount <= 200) return {delta:amount};
      break;
    }
    case 'purchase': {
      const product = products.get(body.productId);
      if (product) return {delta:-product[1], product:body.productId};
      break;
    }
    case 'wardrobe-buy': {
      const item = items.get(body.itemId);
      if (item?.price > 0) return {delta:-item.price, product:item.id};
      break;
    }
    case 'letter': {
      const letter = typeof body.text === 'string' && body.text.trim();
      if (letter && letter.length <= 3000) return {delta:-35, letter};
      break;
    }
  }
  return null;
}

async function deliver(env, id) {
  if (!env.BOT_TOKEN || !env.CHAT_ID) return;
  // Claim before the external request. Telegram has no sendMessage idempotency key.
  const order = await env.DB.prepare(`UPDATE actions SET delivery='unknown'
    WHERE request_id=? AND delivery='pending' AND retry_after<=? RETURNING *`).bind(id,now()).first();
  if (!order) return;
  const title = order.kind === 'letter' ? '💌 Письмо от Сони\n\n' + order.letter
    : '💜 Соня выбрала «' + products.get(order.product)[0] + '»';
  const text = title + '\n\nСтоимость: ' + (-order.delta) + ' сонек. Баланс: ' + order.balance_after + '.';
  const response = await fetch('https://api.telegram.org/bot'+env.BOT_TOKEN+'/sendMessage', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({chat_id:env.CHAT_ID, text}), signal:AbortSignal.timeout(12500),
  });
  const result = await response.json();
  if (result.ok === true) {
    await env.DB.prepare("UPDATE actions SET delivery='sent' WHERE request_id=?").bind(id).run();
  } else if (result.ok === false) {
    const delay = Math.max(300, Number(result.parameters?.retry_after) || 0);
    await env.DB.prepare("UPDATE actions SET delivery='pending', retry_after=? WHERE request_id=?")
      .bind(now()+delay,id).run();
  }
}

async function apply(env, body, day) {
  const act = parseAction(body);
  const id = body.requestId;
  if (!act || typeof id !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))
    return fail(400, 'Некорректные данные действия.');
  const {delta, product='', letter=''} = act;
  const kind = body.type;
  const notify = kind === 'purchase' || kind === 'letter';
  // A wardrobe purchase is both the debit and the ownership record.
  // The partial unique index also blocks duplicate purchases with a different request ID.
  const inserted = await env.DB.prepare(`INSERT INTO actions(request_id,kind,day,delta,product,letter,delivery,balance_after)
    SELECT ?,?,?,?,?,?,?,balance_after+? FROM (SELECT balance_after FROM actions ORDER BY rowid DESC LIMIT 1)
    WHERE balance_after+?>=0
      AND (?!='bonus' OR NOT EXISTS(SELECT 1 FROM actions WHERE day=? AND kind='bonus'))
      AND (?!='earn' OR ?+(SELECT COALESCE(SUM(delta),0) FROM actions WHERE day=? AND kind='earn')<=200)
    ON CONFLICT DO NOTHING`).bind(id,kind,day,delta,product,letter,
      notify?'pending':'none',delta,delta,kind,day,kind,delta,day).run();
  const row = await env.DB.prepare('SELECT * FROM actions WHERE request_id=?').bind(id).first();
  if (!row && kind === 'wardrobe-buy' && await env.DB.prepare(
    "SELECT 1 FROM actions WHERE kind='wardrobe-buy' AND product=?"
  ).bind(product).first()) {
    return Response.json({ok:true, state:await readState(env.DB,day), purchased:false});
  }
  if (!row || row.kind!==kind || row.delta!==delta || row.product!==product || row.letter!==letter) {
    const error = row ? 'Этот запрос уже использован.' : kind==='bonus' ? 'Бонус уже получен.'
      : kind==='earn' ? 'Достигнут дневной лимит.' : 'Недостаточно сонек.';
    return fail(409,error,await readState(env.DB,day));
  }
  let notification;
  if (notify) {
    if (row.delivery==='pending') await deliver(env,id).catch(() => {});
    notification = await env.DB.prepare('SELECT delivery FROM actions WHERE request_id=?').bind(id).first('delivery');
  }
  return Response.json({ok:true,state:await readState(env.DB,day),notification,
    purchased:kind==='wardrobe-buy' ? inserted.meta.changes > 0 : undefined,
    delivered:notification===undefined?undefined:notification==='sent'});
}

const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);

async function saveLooks(db, body, day) {
  if (!isRecord(body.looks) || !Object.keys(body.looks).length)
    return fail(400, 'Выбери образ для сохранения.');
  const looks = {};
  const paid = new Set();
  for (const [character, outfit] of Object.entries(body.looks)) {
    if (!characters.includes(character) || !isRecord(outfit))
      return fail(400, 'Неизвестный персонаж или образ.');
    if (Object.hasOwn(outfit, 'costume') && clothingSlots.some(slot => Object.hasOwn(outfit, slot)))
      return fail(400, 'Костюм занимает слоты верха, низа и обуви.');
    looks[character] = {};
    for (const [slot, id] of Object.entries(outfit)) {
      const item = items.get(id);
      if (!slots.includes(slot) || !item || (item.category !== slot && !(slot === 'costume' && item.category === 'pair')))
        return fail(400, 'В образе есть неизвестная вещь или неверный слот.');
      if (item.price) paid.add(id);
      if (!item.standard) looks[character][slot] = id;
    }
  }
  // One upsert saves a pair together. The ownership check is part of the same statement.
  const saved = await db.prepare(`INSERT INTO wardrobe_looks(character,outfit)
    SELECT key,value FROM json_each(?)
    WHERE NOT EXISTS (
      SELECT 1 FROM json_each(?) AS wanted
      WHERE NOT EXISTS (
        SELECT 1 FROM actions WHERE kind='wardrobe-buy' AND product=wanted.value
      )
    )
    ON CONFLICT(character) DO UPDATE SET outfit=excluded.outfit
    RETURNING character`).bind(JSON.stringify(looks),JSON.stringify([...paid])).all();
  const state = await readState(db,day);
  if (!saved.results.length) return fail(409, 'Сначала купи вещи для этого образа.', state);
  return Response.json({ok:true,state});
}

async function route(req,env) {
  const path = new URL(req.url).pathname;
  const day = clock.format(new Date());
  if (req.method==='OPTIONS') return new Response(null,{status:204});
  if (path==='/api/login' && req.method==='POST') return login(req,env,await json(req),day);
  const header = req.headers.get('Authorization') || '';
  if (!/^Bearer [a-f0-9]{64}$/.test(header) ||
      !await env.DB.prepare('SELECT 1 FROM sessions WHERE digest=? AND expires>?').bind(await digest(header.slice(7)),now()).first())
    return fail(401,'Войди в аккаунт.');
  if (path==='/api/state' && req.method==='GET') return Response.json({ok:true,state:await readState(env.DB,day)});
  if (path==='/api/action' && req.method==='POST') return apply(env,await json(req),day);
  if (path==='/api/wardrobe/look' && req.method==='POST') return saveLooks(env.DB,await json(req),day);
  return fail(404,'Маршрут не найден.');
}

async function json(req) {
  const data = await req.json().catch(()=>null);
  if (!data || typeof data!=='object' || Array.isArray(data)) throw new SyntaxError();
  return data;
}

export default {
  async fetch(req,env) {
    const origin=req.headers.get('Origin');
    const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
    let allowed = origin === null || origin === ORIGIN;
    if (!allowed && localHosts.has(new URL(req.url).hostname)) {
      try { allowed = localHosts.has(new URL(origin).hostname); } catch {}
    }
    if (!allowed) return fail(403, 'Недопустимый источник запроса.');
    let response;
    try { response = await route(req,env); }
    catch (err) { response = err instanceof SyntaxError ? fail(400,'Некорректный JSON.') : fail(503,'Сервис временно недоступен.'); }
    response.headers.set('Access-Control-Allow-Origin',origin || ORIGIN);
    response.headers.set('Vary','Origin');
    response.headers.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers','Authorization, Content-Type');
    response.headers.set('Cache-Control','no-store');
    return response;
  },
  async scheduled(controller,env) {
    const rows=await env.DB.prepare("SELECT request_id FROM actions WHERE delivery='pending' AND retry_after<=? ORDER BY rowid LIMIT 10").bind(now()).all();
    for(const row of rows.results) await deliver(env,row.request_id).catch(()=>{});
  },
};
