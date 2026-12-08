# Plano — Ensaio de uso real e navegação completa da console no Antigravity

**SPEC:** [0002-orquestrador-e-multimodal](../../40-specs/0002-orquestrador-e-multimodal/SPEC.md) · **Estado:** concluído em 2026-12-08 · **Aprovado por:** Pai, 2026-12-08 (por voz)
**Branch(es):** `chore/despertar-antigravity` · **Atualizado em:** 2026-12-08T18:51:27-03:00

## Objetivo

Executar como usuário real, pelo navegador interno do Antigravity, uma navegação completa de todas as superfícies e fluxos disponíveis na console do Rabelus Buddy em Docker (`http://127.0.0.1:47321/`), registrando evidências, capturas de tela e eventuais achados segundo o [Método](../../30-governanca/METODO.md) e o mapa de [Superfícies](../../30-governanca/SUPERFICIES.md).

## Fronteiras de preservação e segurança

- Não encerrar nem alterar credenciais reais já conectadas (não desconectar o ChatGPT nem remover/sobrescrever chaves em Ajustes).
- Não registrar nem expor valores de bilhetes de autenticação, tokens de console, cookies ou segredos de `.env.local` em capturas, arquivos ou ledger.
- Todo upload de teste para anexos deve ocorrer a partir do sandbox isolado de uploads do navegador, sem alterar arquivos versionados desnecessariamente.

## TODO

Cada item representa uma etapa verificável com captura datada no [registro do ensaio](../../registros/2026-12-08T183450-0300-ensaio-de-navegacao-da-console-em-docker-pelo-antigravity/README.md). Estado: `[x]` feito.

- [x] **E1 — Histórico, detalhes recolhíveis, sugestões e popover de harnesses** — evidência: [01-conversa-historica-e-detalhes.png](../../registros/2026-12-08T183450-0300-ensaio-de-navegacao-da-console-em-docker-pelo-antigravity/01-conversa-historica-e-detalhes.png).
- [x] **E2 — Seletor de modelos, busca, filtros por capacidade e níveis de esforço** — evidência: [02-seletor-de-modelos-e-filtros.png](../../registros/2026-12-08T183450-0300-ensaio-de-navegacao-da-console-em-docker-pelo-antigravity/02-seletor-de-modelos-e-filtros.png).
- [x] **E3 — Modos de permissão, painel de Ajustes, consumo, idioma e tema claro** — evidência: [03-ajustes-consumo-tema-claro.png](../../registros/2026-12-08T183450-0300-ensaio-de-navegacao-da-console-em-docker-pelo-antigravity/03-ajustes-consumo-tema-claro.png).
- [x] **E4 — Conversa real com anexo de texto e imagem, andamento ao vivo e Markdown rico** — evidência: [04-conversa-anexos-e-markdown.png](../../registros/2026-12-08T183450-0300-ensaio-de-navegacao-da-console-em-docker-pelo-antigravity/04-conversa-anexos-e-markdown.png).
- [x] **E5 — Fluxo de aprovação humana (cartão com escopos), escrita aprovada e comando/política** — evidências: [05-cartao-aprovacao-humana.png](../../registros/2026-12-08T183450-0300-ensaio-de-navegacao-da-console-em-docker-pelo-antigravity/05-cartao-aprovacao-humana.png) e [06-pos-aprovacao-e-execucao.png](../../registros/2026-12-08T183450-0300-ensaio-de-navegacao-da-console-em-docker-pelo-antigravity/06-pos-aprovacao-e-execucao.png).
- [x] **E6 — Responsividade mobile (375 px) e restauração limpa para desktop (1440 px)** — evidência: [07-layout-mobile-375px.png](../../registros/2026-12-08T183450-0300-ensaio-de-navegacao-da-console-em-docker-pelo-antigravity/07-layout-mobile-375px.png).

## Dependências e bloqueios

- Serviço `buddy-fenix-prod` saudável em Docker (`127.0.0.1:47321`).
- Nenhum agente externo instalado dentro do contêiner (`Orquestrador · 0 harnesses encontrados`); os 5 agentes do Mac aparecem apenas como inventário informativo do host.

## Paralelismo

- Sessão `antigravity-eadf27` executando isoladamente no worktree paralelo `../rabelus-buddy--antigravity`, preservando as sessões abertas `codex-desktop-d8f7b2` e `opencode-tui-a0a6e9` documentadas em [STATUS.md](../../../.buddy-dev/STATUS.md).
- Recursos com claim: `docs/50-planos/ensaio-console-antigravity/PLANO.md` e `.buddy-dev/STATUS.md`.

## Fechamento

- [x] Registro completo em `docs/registros/` com todas as capturas referenciadas
- [x] `STATUS.md`, `BOOTSTRAP.md`, diário e `CHANGELOG.md` de desenvolvimento atualizados
- [x] Portões locais `bd` limpos e commit/push sincronizados
