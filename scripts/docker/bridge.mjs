#!/usr/bin/env node
// Ponte mínima: publica a console (que só escuta no loopback, por desenho de segurança)
// numa porta do contêiner para o Docker publicar ao host. Não muda o produto.
import net from 'node:net';

const target = { host: '127.0.0.1', port: Number(process.env.RBUDDY_CONSOLE_PORT ?? 47321) };
const listen = Number(process.env.BUDDY_BRIDGE_PORT ?? 47322);
const server = net.createServer((from) => {
  const to = net.createConnection(target.port, target.host);
  from.pipe(to); to.pipe(from);
  from.on('error', () => to.destroy());
  to.on('error', () => from.destroy());
  from.on('close', () => to.destroy());
  to.on('close', () => from.destroy());
});
server.listen(listen, '0.0.0.0', () => console.log(`BRIDGE 0.0.0.0:${listen} -> 127.0.0.1:${target.port}`));
process.on('SIGTERM', () => process.exit(0));
