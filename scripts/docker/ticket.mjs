// Executado dentro do contêiner. O chamador entrega o bilhete diretamente ao navegador.
import { endpointFor } from '@rabelus-buddy/core';
import { call } from '@rabelus-buddy/client/ipc';
const { url } = await call(endpointFor(process.env.RBUDDY_HOME), 'console.ticket', {});
process.stdout.write(url);
