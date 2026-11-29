// Local adapter for the Cloudflare Worker. Requires Node 24+.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../worker/index.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dataDir = resolve(process.env.SONYA_DATA_DIR || resolve(root, '.local'));
await mkdir(dataDir, { recursive: true });
const db = new DatabaseSync(resolve(dataDir, 'wallet.sqlite'));
db.exec(await readFile(resolve(root, 'worker/schema.sql'), 'utf8'));

class Statement {
  constructor(sql, args = []) { this.sql = sql; this.args = args; }
  bind(...args) { return new Statement(this.sql, args); }
  async first(column) {
    const row = db.prepare(this.sql).get(...this.args);
    return (column && row ? row[column] : row) ?? null;
  }
  async all() {
    return { success: true, results: db.prepare(this.sql).all(...this.args) };
  }
  async run() {
    const stmt = db.prepare(this.sql);
    if (stmt.columns().length) return this.all();
    const { changes, lastInsertRowid } = stmt.run(...this.args);
    return { success: true, results: [], meta: { changes, last_row_id: lastInsertRowid } };
  }
}
const DB = {
  prepare: sql => new Statement(sql),
  async batch(statements) {
    db.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      db.exec('COMMIT');
      return results;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  },
};
const port = Number(process.env.PORT || 8787);
const origin = 'http://127.0.0.1:' + port;
const password = process.env.APP_PASSWORD || randomUUID();
const env = { DB, ALLOWED_ORIGIN: origin, APP_PASSWORD: password, BOT_TOKEN: 'local', CHAT_ID: 'local' };
let telegramMessage = 0;
globalThis.fetch = async (url) => {
  if (String(url) !== 'https://api.telegram.org/botlocal/sendMessage') throw Error('Unexpected external request');
  if (process.env.SONYA_TELEGRAM_FAILURE === '1') return Response.json({ ok: false }, {status: 503});
  console.log('Тестовый Telegram принял сообщение №' + ++telegramMessage);
  return Response.json({ok: true, result: {message_id: telegramMessage}});
};
setInterval(() => worker.scheduled({}, env).catch(error => console.error(error.message)), 300_000).unref();
const mime = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json'};
const server = createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, origin);
    if (url.pathname.startsWith('/api/')) {
      const body = [];
      for await (const chunk of incoming) body.push(chunk);
      const request = new Request(url, {method: incoming.method, headers: incoming.headers, body: body.length ? Buffer.concat(body) : undefined});
      const response = await worker.fetch(request, env, {waitUntil: promise => promise.catch(console.error)});
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      return outgoing.end(Buffer.from(await response.arrayBuffer()));
    }
    const pathname = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const path = resolve(root, '.' + pathname);
    if (!path.startsWith(resolve(root) + sep) || !mime[extname(path)] || /\/(?:worker|tools|\.local)\//.test(pathname)) {
      outgoing.writeHead(404); return outgoing.end();
    }
    const content = await readFile(path);
    outgoing.writeHead(200, {'Content-Type': mime[extname(path)]});
    outgoing.end(content);
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(error.message);
    outgoing.writeHead(error.code === 'ENOENT' ? 404 : 500);
    outgoing.end();
  }
});
server.listen(port, '127.0.0.1', () => {
  console.log('Локальный сайт ' + origin);
  if (!process.env.APP_PASSWORD) console.log('Вход: соня / ' + password);
});
