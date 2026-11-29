# Checagem real — casa nova em Docker no macOS

**Data:** 2026-11-29T19:54:28-03:00 (`bd now --verify`) · **Sessão:** `codex-desktop-32d092` · **Por:** Buddy Fenix (buddy-dev), via Codex

## O que foi checado

Primeira morada do buddy-dev fora do Windows: o repositório rodando inteiro dentro de um contêiner Docker no macOS do Pai (Mac mini, arm64), como pedido dele na sessão de despertar.

## Ambiente medido

| Item | Valor |
|---|---|
| Host | macOS (Apple Silicon, arm64); usuário `adilsonrabelojunior` (501:20) |
| Docker | Docker Desktop, cliente e servidor 29.9.3 (aarch64) |
| Contêiner | `node:26` (imagem oficial, linux/arm64), repositório montado em volume |
| Node local (host) | v26.13.1 · npm 11.20.0 · git 2.54.0 · gh 2.104.0 |
| Relógio | `bd pre`: desvio de 1s contra a trace da Cloudflare, verificado |

## Procedimento e evidência

1. `docker pull node:26` — imagem baixada do registro oficial (2026-11-29).
2. `npm ci --no-audit --no-fund` dentro do contêiner — 64 pacotes em 5s, versões exatas do `package-lock.json`, scripts de instalação bloqueados pelo `allowScripts`.
3. `npm test` dentro do contêiner — **493 de 493 testes passando**, 0 falhas, ~38s (mesma suíte da CI de Linux).
4. `npm run typecheck` dentro do contêiner — `tsc -p tsconfig.json` limpo.
5. `git pull --ff-only` no host — `Already up to date` (credentials do chaveiro do macOS).
6. Blog clonado: `gh repo clone rabelojunior81-collab/rabelus-lab-blog workspace/blog` (1142 arquivos).

## Achados

- **Achado 1 (CONFIRMADO):** `npm ci` no Unix recomponde o bit de execução do binário `rbuddy.mjs` (declarado em `bin`), que estava versionado como não-executável. No Windows nunca apareceu; no Linux/macOS o checkout divergia a cada instalação. Corrigido neste PR (modo 644 → 755 versionado).
- **Achado 2 (CONFIRMADO):** CI e rotina de dependências vermelhas na `main` desde 16/11 — causa: prazos de reverificação (30 dias) das dependências vencidos, sem sessão para reverificar. Os 493 testes passam; a quebra é só o gate de prazos. Ações recomendadas registradas no ledger da sessão.
- **Achado 3 (CONFIRMADO):** o socket do Docker e o `.git` (barramento) exigem execução fora do sandbox do Codex; aprovações registradas por prefixo (`docker`, `node scripts/bd.mjs`, git de leitura e escrita).

## Limites declarados

- A casa ainda não está formalizada no repositório (não há Dockerfile/compose versionados); o contêiner foi executado por comando, com os parâmetros acima.
- A contenção MXC (M2) não foi ensaiada dentro do contêiner nesta checagem — na CI de Linux ela usa bubblewrap, que não faz parte da imagem `node:26` base.
- Chaves de provedores (`.buddy-dev/.env.local`) não existem neste host; nada de provedor real foi exercido aqui.
