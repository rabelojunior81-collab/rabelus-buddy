// Console web local (ADR 0017; SPEC 0001 rev. 5, escopo 19, critérios 27, 28 e 30).
// Servida pelo dono em 127.0.0.1, sem dependência: a página (packages/core/console/) fala com a
// mesma API do IPC, por uma lista fechada de métodos. Toda requisição exige o cabeçalho Host exato (contra
// DNS rebinding e contra páginas de terceiros) e uma credencial: o cabeçalho com o token (cliente local) ou
// o cookie da console (navegador). O token não fica em endereço nenhum (SPEC 0002, critério 16): `?t=` em
// `GET /` e o bilhete de uso único do `rbuddy ui` viram o cookie e voltam para a URL limpa.

import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { checkParams } from './contract.ts';
import { iconPath } from './harness/catalog.ts';

const PAGE_DIR = join(import.meta.dirname, '..', 'console');
// Marca do Rabelus Lab (emblema da fênix, pedido do Pai na aprovação do visual v4): lista fechada de arquivos.
const BRAND_DIR = join(import.meta.dirname, '..', 'assets', 'brand');
const BRAND = new Set(['emblema-256.png', 'emblema-64.png']);
const LOCALES = join(import.meta.dirname, '..', '..', '..', 'locales');
export const DEFAULT_CONSOLE_PORT = 47321;

// O que a página pode chamar. Fora daqui (eventos crus, efeitos, reservas, daemon.stop): 404.
export const CONSOLE_METHODS = [
  'daemon.status', 'console.defaults', 'session.events', 'session.list',
  'run.get', 'run.list', 'agent.run', 'agent.resume', 'attachment.put',
  'run.live', 'agent.steer', 'agent.unqueue', 'agent.stop',
  'approval.list', 'approval.resolve', 'budget.status',
  'providers.status', 'providers.usage', 'harness.list', 'harness.probe', 'harness.options', 'harness.firstRun.reset', 'harness.login','models.list', 'keys.set', 'keys.remove',
  'auth.chatgpt.start', 'auth.chatgpt.status', 'auth.chatgpt.logout',
] as const;

export const consolePath = (home: string): string => join(home, 'console.json');

// Token estável entre reinícios (o endereço salvo pelo Pai continua valendo); arquivo só do dono.
function loadToken(home: string): string {
  const p = consolePath(home);
  if (existsSync(p)) {
    const t = (JSON.parse(readFileSync(p, 'utf8')) as { token?: string }).token;
    if (t && /^[A-Za-z0-9_-]{32,}$/.test(t)) return t;
  }
  return randomBytes(24).toString('base64url');
}

function saveConsole(home: string, data: { port: number; token: string }): void {
  const p = consolePath(home);
  mkdirSync(dirname(p), { recursive: true });
  const tmp = `${p}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
  renameSync(tmp, p);
  chmodSync(p, 0o600);
}

const same = (a: string, b: string): boolean => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

function catalog(lang: string): Record<string, unknown> | null {
  if (!/^[A-Za-z-]{2,10}$/.test(lang) || !existsSync(join(LOCALES, lang))) return null;
  const out: Record<string, unknown> = {};
  for (const f of readdirSync(join(LOCALES, lang)).filter((x) => x.endsWith('.json'))) Object.assign(out, JSON.parse(readFileSync(join(LOCALES, lang, f), 'utf8')));
  return out;
}

// Bilhete do `rbuddy ui`: uso único e 60 s; vazar o endereço aberto não abre a console de ninguém.
const TICKET_MS = 60_000;

export interface ConsoleServer { url: string; port: number; ticket: () => string; close: () => Promise<void> }

export async function startConsole({ home, methods, touch, port = Number(process.env.RBUDDY_CONSOLE_PORT ?? DEFAULT_CONSOLE_PORT), now = Date.now }: {
  home: string;
  methods: Record<string, (p: Record<string, unknown>) => unknown>;
  touch: () => void;
  port?: number;
  now?: () => number;
}): Promise<ConsoleServer> {
  const token = loadToken(home);
  // O cookie é derivado do token, nunca o próprio: o navegador não guarda o segredo do cliente local.
  const cookieValue = createHmac('sha256', token).update('rbuddy-console-cookie').digest('base64url');
  const tickets = new Map<string, number>();
  const page = readFileSync(join(PAGE_DIR, 'index.html'), 'utf8');
  const allowed = new Set<string>(CONSOLE_METHODS);
  let bound = 0;

  const send = (res: http.ServerResponse, status: number, body: string, type = 'application/json; charset=utf-8', extra: Record<string, string> = {}) => {
    res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', ...extra });
    res.end(body);
  };
  const json = (res: http.ServerResponse, status: number, obj: unknown) => send(res, status, JSON.stringify(obj));

  const server = http.createServer((req, res) => {
    touch();
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${bound}`);
    if (req.headers.host !== `127.0.0.1:${bound}`) return json(res, 403, { error: { message: 'host' } });
    const cookieName = `rbuddy_console_${bound}`;

    const denyEntry = (reason: string) => {
      if (process.env.RBUDDY_HOST_INVENTORY && req.method === 'GET' && (url.pathname === '/' || url.pathname === '/entrar') && req.headers.accept?.includes('text/html')) {
        const lang = req.headers['accept-language']?.startsWith('en') ? 'en' : 'pt-BR';
        const messages = catalog(lang)?.login as { openDockerConsole: string };
        return send(res, 401, messages.openDockerConsole, 'text/plain; charset=utf-8');
      }
      return json(res, 401, { error: { message: reason } });
    };

    // Entrada: o token (uma vez) ou o bilhete viram o cookie, e a resposta volta para a URL limpa.
    const enter = () => {
      res.writeHead(303, { location: '/', 'set-cookie': `${cookieName}=${cookieValue}; HttpOnly; SameSite=Strict; Path=/`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
      res.end();
    };
    if (req.method === 'GET' && url.pathname === '/entrar') {
      const c = url.searchParams.get('c') ?? '';
      const exp = tickets.get(c);
      tickets.delete(c);
      if (exp === undefined || now() > exp) return denyEntry('bilhete');
      return enter();
    }
    if (req.method === 'GET' && url.pathname === '/' && url.searchParams.has('t')) {
      return same(url.searchParams.get('t') ?? '', token) ? enter() : json(res, 401, { error: { message: 'token' } });
    }

    const header = req.headers['x-rbuddy-token'];
    const byHeader = typeof header === 'string' && same(header, token);
    const byCookie = !byHeader && (req.headers.cookie ?? '').split(';').some((kv) => {
      const i = kv.indexOf('=');
      return i > 0 && kv.slice(0, i).trim() === cookieName && same(kv.slice(i + 1).trim(), cookieValue);
    });
    if (!byHeader && !byCookie) return denyEntry('token');
    // O cookie vai junto em pedidos de outra porta do 127.0.0.1 (mesmo site): POST pelo cookie só da
    // própria origem e com JSON, que força o preflight num pedido de fora.
    const isJson = /^application\/json(;|$)/i.test(String(req.headers['content-type'] ?? '').trim());
    if (byCookie && req.method === 'POST' && (req.headers.origin !== `http://127.0.0.1:${bound}` || !isJson)) {
      return json(res, 403, { error: { message: 'origem' } });
    }

    if (req.method === 'GET' && url.pathname === '/') return send(res, 200, page, 'text/html; charset=utf-8');
    const m = /^\/i18n\/([A-Za-z-]+)\.json$/.exec(url.pathname);
    if (req.method === 'GET' && m) {
      const c = catalog(m[1]!);
      return c ? json(res, 200, c) : json(res, 404, { error: { message: 'idioma' } });
    }
    // Ícone de harness (SPEC 0002, escopo 1): imagem guardada localmente, servida isolada, nunca como documento.
    const ic = /^\/icons\/harness\/([a-z0-9][a-z0-9._-]{0,63})\.svg$/.exec(url.pathname);
    if (req.method === 'GET' && ic) {
      const p = iconPath(home, ic[1]!);
      if (!p || !existsSync(p)) return json(res, 404, { error: { message: 'ícone' } });
      return send(res, 200, readFileSync(p, 'utf8'), 'image/svg+xml', { 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox", 'cache-control': 'private, max-age=86400' });
    }
    const br = /^\/brand\/([a-z0-9-]+\.png)$/.exec(url.pathname);
    if (req.method === 'GET' && br && BRAND.has(br[1]!)) {
      res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' });
      return res.end(readFileSync(join(BRAND_DIR, br[1]!)));
    }
    const a = /^\/api\/([a-z.]+)$/i.exec(url.pathname);
    if (req.method !== 'POST' || !a || !allowed.has(a[1]!) || !methods[a[1]!]) return json(res, 404, { error: { message: 'não encontrado' } });

    let raw = '';
    req.setEncoding('utf8');
    // Corpo de até 1 MB; o anexo (M1.3) pode chegar a 7,5 MB (imagem de 5 MB em base64).
    const limit = a[1] === 'attachment.put' ? 7_500_000 : 1_000_000;
    req.on('data', (c: string) => { raw += c; if (raw.length > limit) req.destroy(); });
    req.on('end', () => {
      void (async () => {
        // Contrato tipado (SPEC 0002, critério 10): entrada inválida não chega ao núcleo.
        let input: unknown;
        try { input = raw ? JSON.parse(raw) : {}; } catch { return json(res, 400, { error: { code: -32602, message: 'JSON inválido', data: {} } }); }
        const checked = checkParams(a[1] as (typeof CONSOLE_METHODS)[number], input);
        if (!checked.ok) return json(res, 400, { error: { code: -32602, message: checked.message, data: {} } });
        try {
          json(res, 200, { result: await methods[a[1]!]!(checked.params) });
        } catch (e) {
          const err = e as { code?: number; message?: string; data?: unknown };
          json(res, 400, { error: { code: err.code ?? -32603, message: err.message ?? 'erro', data: err.data ?? {} } });
        }
      })();
    });
  });

  const listen = (p: number) => new Promise<number>((resolve, reject) => {
    server.once('error', reject);
    server.listen(p, '127.0.0.1', () => { server.off('error', reject); resolve((server.address() as AddressInfo).port); });
  });
  try { bound = await listen(port); } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EADDRINUSE' || port === 0) throw e;
    bound = await listen(0);
  }
  saveConsole(home, { port: bound, token });
  return {
    url: `http://127.0.0.1:${bound}/`,
    port: bound,
    ticket: () => {
      const t = now();
      for (const [c, exp] of tickets) if (t > exp) tickets.delete(c);
      const c = randomBytes(24).toString('base64url');
      tickets.set(c, t + TICKET_MS);
      return `http://127.0.0.1:${bound}/entrar?c=${c}`;
    },
    close: () => new Promise((r) => { server.close(() => r()); server.closeAllConnections(); }),
  };
}
