#!/usr/bin/env node
// O bilhete é emitido apenas na abertura da console, sem ficar nos logs do Docker.
import { startOwner } from '@rabelus-buddy/core';
const owner = await startOwner(process.env.RBUDDY_HOME ?? '/data');
await owner.closed;
