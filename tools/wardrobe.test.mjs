import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { test } from 'node:test';
import { catalog, categories, items } from '../wardrobe-catalog.js';

const localServer = new URL('./local.mjs', import.meta.url);
const password = 'test-wardrobe';
const balanceAtStart = 1038;

async function startServer(dataDir) {
  const child = spawn(process.execPath, [localServer.pathname], {
    env:{...process.env, APP_PASSWORD:password, PORT:'0', SONYA_DATA_DIR:dataDir},
    stdio:['ignore','pipe','inherit'],
  });
  const exit = once(child, 'exit');
  const lines = createInterface({input:child.stdout});
  let origin;
  for await (const line of lines) {
    origin = line.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    if (origin) break;
  }
  assert.ok(origin, 'The local Worker started');
  return {
    async request(path, body, token) {
      const response = await fetch(origin + '/api' + path, {
        method:body ? 'POST' : 'GET',
        headers:{...(body && {'Content-Type':'application/json'}), ...(token && {Authorization:'Bearer ' + token})},
        body:body && JSON.stringify(body),
        signal:AbortSignal.timeout(5000),
      });
      return {status:response.status, ...await response.json()};
    },
    async stop() {
      child.kill();
      await exit;
    },
  };
}

const buy = (itemId, requestId = crypto.randomUUID()) => ({type:'wardrobe-buy', itemId, requestId});
const login = server => server.request('/login', {login:'соня',password});

test('the starter catalogue has unique items and covers every category', () => {
  assert.ok(catalog.length >= 20);
  assert.equal(items.size, catalog.length);
  for (const [category] of categories) assert.ok(catalog.some(item => item.category === category));
});

test('wardrobe through the authenticated Worker and SQLite', {timeout:30000}, async t => {
  const dataDir = await mkdtemp(join(tmpdir(), 'sonya-wardrobe-test-'));
  let server;
  t.after(async () => {
    await server?.stop();
    await rm(dataDir, {recursive:true, force:true});
  });
  server = await startServer(dataDir);
  const [phone, laptop] = await Promise.all([login(server), login(server)]);
  const a = phone.token;
  const b = laptop.token;
  const state = async (token = a) => (await server.request('/state', undefined, token)).state;
  const action = (body, token = a) => server.request('/action', body, token);
  const equip = (looks, token = a) => server.request('/wardrobe/look', {looks}, token);

  await t.test('requires a session and leaves the existing wallet balance intact', async () => {
    assert.equal(phone.status, 200);
    assert.equal(laptop.status, 200);
    assert.notEqual(a,b);
    assert.equal(phone.state.balance, balanceAtStart);
    assert.deepEqual(phone.state.wardrobe, {owned:[], looks:{}});
    assert.equal((await server.request('/action', buy('cat-ears'))).status, 401);
    assert.equal((await server.request('/wardrobe/look', {looks:{petya:{}}})).status, 401);
  });

  await t.test('saves free clothes and rejects unknown slots, items and unpaid looks', async () => {
    assert.equal((await equip({petya:{top:'cloud-hoodie', shoes:'pink-kicks'}})).status, 200);
    assert.deepEqual((await state(b)).wardrobe.looks.petya, {top:'cloud-hoodie', shoes:'pink-kicks'});
    for (const input of [{}, {other:{}}, {petya:[]}, {petya:{shoe:'pink-kicks'}},
      {petya:{top:'pink-kicks'}}, {petya:{top:'unknown'}}, {petya:{costume:'little-dino', top:'cloud-hoodie'}}]) {
      assert.equal((await equip(input)).status, 400);
    }
    assert.equal((await action(buy('unknown'))).status, 400);
    assert.equal((await action(buy('cloud-hoodie'))).status, 400);
    assert.equal((await equip({petya:{hat:'cat-ears'}, sonya:{top:'cloud-hoodie'}})).status, 409);
    assert.equal((await state()).wardrobe.looks.sonya, undefined);
    assert.equal((await state()).balance, balanceAtStart);
  });

  const itemId = 'cat-ears';
  const pair = 'stargazers';
  await t.test('charges only once when requests race or are retried across sessions', async () => {
    const order = {...buy(itemId), price:1};
    const replies = await Promise.all([action(order), action(order, b), action(buy(itemId), b)]);
    assert.ok(replies.every(reply => reply.status === 200 && reply.notification === undefined));
    assert.equal(replies.filter(reply => reply.purchased).length, 1);
    const account = await state();
    assert.equal(account.balance, balanceAtStart - items.get(itemId).price);
    assert.deepEqual(account.wardrobe.owned, [itemId]);
    assert.equal((await action(buy('snow-beanie', order.requestId))).status, 409);
  });

  await t.test('applies a paired look to both characters and changes them independently for free', async () => {
    assert.equal((await action(buy(pair), b)).status, 200);
    const both = {petya:{costume:pair}, sonya:{costume:pair}};
    assert.deepEqual((await equip(both)).state.wardrobe.looks, both);
    const [petya, sonya] = await Promise.all([
      equip({petya:{hat:itemId}}),
      equip({sonya:{costume:pair, hat:itemId}}, b),
    ]);
    assert.equal(petya.status, 200);
    assert.equal(sonya.status, 200);
    assert.deepEqual((await state()).wardrobe.looks, {petya:{hat:itemId},sonya:{costume:pair,hat:itemId}});
    assert.deepEqual((await equip({petya:{top:'base-top'}}, b)).state.wardrobe.looks.petya, {});
    assert.equal((await state(b)).balance, balanceAtStart - items.get(itemId).price - items.get(pair).price);
  });

  await t.test('keeps looks and ownership after restart, and refuses an unaffordable purchase', async () => {
    const beforeRestart = await state();
    await server.stop();
    server = undefined;
    server = await startServer(dataDir);
    assert.deepEqual(await state(b), beforeRestart);
    while ((await state()).balance >= 100) {
      assert.equal((await action({type:'purchase', productId:'wish', requestId:crypto.randomUUID()})).status, 200);
    }
    const before = await state();
    assert.equal((await action(buy('gala-rose'))).status, 409);
    assert.deepEqual(await state(), before);
    assert.equal((await action(buy(pair))).status, 200);
    assert.equal((await state()).balance, before.balance);
  });
});
