#!/usr/bin/env node
// Casa do buddy-dev em contêiner: sobe o dono (núcleo + console) em primeiro plano e
// imprime no log o bilhete de uso único da console, para o Pai abrir do host.
import { startOwner, endpointFor } from '@rabelus-buddy/core';
import { call } from '@rabelus-buddy/client/ipc';

const home = process.env.RBUDDY_HOME ?? '/data';
const endpoint = endpointFor(home);
const pending = startOwner(home); // resolve só quando o dono encerrar, ou fica vivo para sempre

for (let i = 0; i < 100; i++) {
  const st = await call(endpoint, 'daemon.status', {}).catch(() => null);
  if (st?.console) {
    const tk = await call(endpoint, 'console.ticket', {});
    console.log(`CONSOLE ${tk.url}`);
    break;
  }
  if (i === 99) console.log('CONSOLE a consola ainda não subiu — conferir daemon.status');
  await new Promise((r) => setTimeout(r, 200));
}

setInterval(() => {}, 1 << 30); // mantém o contêiner vivo com o dono no ar
await pending;
