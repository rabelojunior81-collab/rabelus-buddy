# ACP: registro oficial de agentes, SDK e o modelo do AionUi

**Classe:** CONHECIMENTO · **Última verificação:** 2026-11-29T20:30:45-03:00 · **Estado:** vigente (reverificar a cada marco e a cada 30 dias; o registro muda toda semana)

## O que importa para o buddy

- Existe um **registro oficial de agentes ACP**: o repositório `agentclientprotocol/registry` (Apache-2.0), atualizado em 2026-10-17. Ele publica um `registry.json` agregado numa CDN. Em 2026-10-17 eram **42 agentes**. Cada um traz:
  - `id`, `name`, `version`, `description`, `license` e `license_url`;
  - `icon` (SVG servido pela mesma CDN);
  - `distribution` por `npx` (pacote + args), `uvx` ou `binary` (arquivo por plataforma com `sha256`, `cmd` e `args`).
- Isso entrega a integração **"sem configuração, com ícone"** que o Pai pediu. Para cada entrada, o binário no PATH denuncia a instalação, e o registro diz como iniciá-lo em ACP. O ícone vem pronto.
- Para entrar no registro, o agente **precisa autenticar sozinho**: por "Agent Auth" (o agente abre o navegador e recebe o callback OAuth num servidor local) ou por "Terminal Auth". O cliente só dispara o fluxo. Isso casa com o SIWC do M0, que já faz o mesmo.
- O **SDK oficial em TypeScript** é o `@agentclientprotocol/sdk`: 1.9.0, Apache-2.0, publicado em 2026-10-16. Não tem dependências de runtime, mas exige `zod` como par (^3.25 ou ^4). Pesa cerca de 6 MB desempacotado.
- O **AionUi** (`iOfficeAI/AionUi`, Apache-2.0, 33,6 mil estrelas, v2.2.2 de 2026-09-09, push em 2026-10-14) é o modelo de "orquestrador": um agente embutido (o engine `aionrs`) **mais** os agentes CLI detectados (Claude Code, Codex, OpenCode, Gemini, Qwen, Goose, Copilot, Pi, Hermes e outros), todos por ACP. A detecção vive no backend `iOfficeAI/AionCore`, em Rust e também Apache-2.0:
  - um **catálogo** de agentes (tabela `agent_metadata`): ícone, nome, `backend`, `binary_name` a procurar, comando e args de ACP;
  - uma **sonda de disponibilidade** por agente (online, comando não encontrado, erro de conexão), com verificação manual como saída de emergência;
  - Claude Code e Codex rodam por adaptadores ACP gerenciados (`@agentclientprotocol/claude-agent-acp` e `@agentclientprotocol/codex-acp`), não pelo binário direto;
  - o catálogo foi sincronizado com 18 agentes do registro oficial (migração 025);
  - logos monocromáticos (`currentColor`) são pintados por máscara CSS para seguir o tema.
- O "modo time" do AionUi tem um **líder** que divide a tarefa e delega a colegas por um servidor MCP interno, com caixa de mensagens e quadro de tarefas. Cada agente tem o próprio diálogo de permissão.

## Fatos verificados

| Fato | Fonte (tier) | Data |
|---|---|---|
| `registry.json` em `https://cdn.agentclientprotocol.com/registry/v1/latest/registry.json`, versão 1.0.0, 42 agentes | CDN oficial, baixado (0) | 2026-10-17 |
| Formato: `id`, `name`, `version`, `description`, `repository`, `website`, `authors`, `license`, `license_url`, `icon`, `distribution.{binary,npx,uvx}`; canal `preview` opcional | `registry/FORMAT.md` (1) | 2026-10-17 |
| Exigência de autenticação: Agent Auth ou Terminal Auth (o Environment Variable Auth da especificação não é aceito no registro) | `registry/AUTHENTICATION.md` (1) | 2026-10-17 |
| Exemplos de lançamento no registro: `opencode` binário `opencode.exe acp`; `claude-acp` por npx `@agentclientprotocol/claude-agent-acp@0.93.0`; `codex-acp` por npx `@agentclientprotocol/codex-acp@2.2.2`; `gemini` por npx `@google/gemini-cli@0.64.0 --acp`; `github-copilot-cli` por npx `@github/copilot@1.0.98 --acp`; `pi-acp` por npx `pi-acp@0.0.34`; `goose` binário `goose.exe acp` | `registry.json` (0) | 2026-10-17 |
| Distribuição medida no catálogo do núcleo: npx 23, binário 19 (2 deles também npx), uvx 2; plataformas `darwin-aarch64`, `darwin-x86_64`, `linux-aarch64`, `linux-x86_64`, `windows-x86_64`, `windows-aarch64`; `uvx` pode trazer `env`; ícones servidos como `image/svg+xml` | CDN oficial, pelo `refreshRegistry` (0) | 2026-10-18 |
| **Hermes fala ACP:** `hermes acp` (ou `hermes-acp`) sobe um servidor ACP em stdio (`acp_adapter/entry.py`, `prog="hermes-acp"`); licença MIT; repositório `NousResearch/hermes-agent` | instalação local, só leitura, e `LICENSE` (1) | 2026-10-18 |
| Checagem real do catálogo e da detecção: 42 agentes, 42 ícones; encontrados no PATH do Pai: Claude, Codex, Copilot, OpenCode, pi e Hermes; 37 não instalados ([registro](../registros/2026-10-18T142205-0300-checagem-real-do-catalogo-e-da-deteccao-de-harnesses/README.md)) | núcleo contra a CDN e o PATH reais (0) | 2026-10-18 |
| `@agentclientprotocol/sdk` 1.9.0, Apache-2.0, sem dependências, `zod` como par | registro do npm (1) | 2026-10-17 |
| AionCore: catálogo `agent_metadata` com `binary_name`, `command` e `args` (ex.: `qwen --acp`, `goose acp`, `opencode acp`); sonda de disponibilidade | `iOfficeAI/AionCore`, migrações 001, 009 e 025, `services/availability` (1) | 2026-10-17 |
| Na máquina do Pai, pelo PATH: `claude`, `codex`, `opencode`, `copilot`, `pi`, `hermes`, além de `npx`, `uvx` e `bun` | medição local, só leitura (—) | 2026-10-17 |
| Imagem na entrada: ChatGPT `gpt-6.1-sol` aceita `input_image`; OpenRouter `nemotron-3.5-super-vl:free` aceita `image_url`; Ollama `gpt-oss:20b` recusa (400, "does not support image input"); Ollama `qwen3-vl:235b` foi aposentado em 2026-06-16 (410) | medição própria, `workspace/diag-imagem.ts` (—) | 2026-10-17 |

## Catálogo de modelos por provedor (medido em 2026-10-17)

| Provedor | Lista | Capacidades | Modelos / labs | Observação |
|---|---|---|---|---|
| ChatGPT (SIWC) | `GET /models` (campo `models[]`, não `data`) | `input_modalities`, `supported_reasoning_levels` (até `ultra`), `context_window`; `visibility` `list`/`hide` | 8 visíveis / 1 | todos com imagem |
| OpenCode Go | `GET /v1/models` (só ids) | nenhuma: vêm do models.dev (`attachment`, `reasoning`, `tool_call`, `modalities`, `open_weights`, `cost`, `canonical_model_id`) | 37 / 16 | models.dev tem 32 deles |
| Ollama Cloud | `GET /api/tags` | `POST /api/show` → `capabilities` (`completion`, `tools`, `thinking`, `vision`) e contexto em `model_info` | 22 / 11 | 12 com visão; `gpt-oss` sem |
| OpenRouter | `GET /api/v1/models` (público) | `architecture.input_modalities`, `supported_parameters` (`tools`, `reasoning`), `context_length`, `pricing` | 471 / 67 | 309 com visão, 19 grátis |

- **models.dev** (`sst/models.dev`, MIT, ativo em 2026-10-17): `https://models.dev/api.json`, 232 provedores (inclui `opencode-go`, `ollama-cloud`, `openrouter`, `openai`), logos dos labs em `https://models.dev/logos/<lab>.svg`.
- **Divergência:** para o `minimax-m3`, o Ollama declara `vision` e o models.dev não. Vale a declaração do provedor.

## Tabela de sinais (nossa, em `packages/core/src/harness/catalog.ts`)

O registro não diz como saber se um harness está instalado. O sinal é o executável que o denuncia no PATH; no Windows, pelas extensões do PATHEXT (o `.cmd` do npm, o `.exe`).

- **Confirmados no computador do Pai (2026-10-18):** `claude` (claude-acp), `codex` (codex-acp), `opencode`, `copilot` (github-copilot-cli), `pi` (pi-acp), `hermes` (fora do registro).
- **Pelo nome do executável de cada CLI, ainda não vistos instalados (PROVÁVEL):** `gemini`, `goose`, `cursor-agent` (cursor), `qwen` (qwen-code), `kimi`, `amp` (amp-acp), `auggie`, `cline`, `droid` (factory-droid), `vibe` (mistral-vibe).
- Entrada sem sinal aparece como não instalada. Quando um desses for instalado e não for achado, o sinal se corrige aqui, com teste.

## Reverificação do SDK e do zod (2026-11-29)

| Pacote | Registrada | `latest` no npm | Licença | Segurança | Decisão |
|---|---:|---:|---|---|---|
| `@agentclientprotocol/sdk` | 1.9.0 | 2.12.0 | Apache-2.0 | sem aviso no OSV | manter |
| `zod` | 4.6.7 | 4.6.7 | MIT | sem aviso no OSV | manter |

A mudança de linha do SDK é uma atualização por PR próprio. Fontes: registro npm e OSV.dev, 2026-11-29T20:30:45-03:00; `npm audit --package-lock-only`: 0 vulnerabilidade alta/crítica.

## Lacunas

- ~~O Hermes não está no registro oficial; falta descobrir como integrá-lo.~~ Resolvido em 2026-10-18: `hermes acp`, pela tabela própria.
- Nem todos os binários do registro rodam no Windows sem baixar o arquivo: o registro traz `sha256`, e baixar é instalar. Instalar exige aprovação (fora do M1, ou com o Pai).
- O resumo de raciocínio e o fluxo dos agentes ACP vêm por `session/update`, e o formato precisa de leitura na especificação antes da SPEC fechar.

## Histórico

- 2026-11-29T20:30:45-03:00 · buddy-dev (codex-desktop-a79f19) · reverificação do SDK do ACP e do zod: versões, licenças e avisos; sem vulnerabilidade alta/crítica

- 2026-10-17T20:26:17-03:00 · buddy-dev (claude-code-vs-code-569aca) · criada na pesquisa do M1 (ordem C aprovada pelo Pai)
- 2026-10-18T14:23:06-03:00 · buddy-dev (claude-code-vs-code-33be25) · distribuição medida, Hermes por ACP, tabela de sinais e checagem real do catálogo e da detecção (M1.1)
