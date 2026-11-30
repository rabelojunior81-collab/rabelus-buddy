# Casa do buddy-dev (Rabelus Fenix) em contêiner, no padrão do Seldon do LARS:
# mínimo de infra, dependências do lockfile, corpu montado só-leitura, dados em volume.
FROM node:26-bookworm-slim
WORKDIR /app

RUN mkdir -p packages/cli packages/client packages/core
COPY package.json package-lock.json ./
COPY packages/cli/package.json packages/cli/package.json
COPY packages/client/package.json packages/client/package.json
COPY packages/core/package.json packages/core/package.json
RUN npm ci --no-audit --no-fund && npm cache clean --force

COPY . .

ENV NODE_ENV=production \
    RBUDDY_HOME=/data

RUN mkdir -p /data && chown -R node:node /data && chown -R node:node /app
USER node
EXPOSE 47321

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.RBUDDY_CONSOLE_PORT || 47321) + '/').then((r) => process.exit(0)).catch(() => process.exit(1))"

CMD ["sh", "-c", "node scripts/docker/bridge.mjs & exec node scripts/docker/house.mjs"]
