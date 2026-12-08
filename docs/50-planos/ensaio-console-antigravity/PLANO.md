# Plano — Ensaio de uso real e navegação completa da console no Antigravity

**SPEC:** [0002-orquestrador-e-multimodal](../../40-specs/0002-orquestrador-e-multimodal/SPEC.md) · **Estado:** em execução · **Aprovado por:** Pai, 2026-12-08 (por voz)
**Branch(es):** `chore/despertar-antigravity` · **Atualizado em:** 2026-12-08T18:34:50-03:00

## Objetivo

Executar como usuário real, pelo navegador interno do Antigravity, uma navegação completa de todas as superfícies e fluxos disponíveis na console do Rabelus Buddy em Docker (`http://127.0.0.1:47321/`), registrando evidências, capturas de tela e eventuais achados segundo o [Método](../../30-governanca/METODO.md) e o mapa de [Superfícies](../../30-governanca/SUPERFICIES.md).

## Fronteiras de preservação e segurança

- Não encerrar nem alterar credenciais reais já conectadas (não desconectar o ChatGPT nem remover/sobrescrever chaves em Ajustes).
- Não registrar nem expor valores de bilhetes de autenticação, tokens de console, cookies ou segredos de `.env.local` em capturas, arquivos ou ledger.
- Todo upload de teste para anexos deve ocorrer a partir do sandbox isolado de uploads do navegador, sem alterar arquivos versionados desnecessariamente.

## TODO

Cada item representa uma etapa verificável com captura datada no registro da missão.

- [ ] **E1 — Histórico, detalhes recolhíveis, sugestões e popover de harnesses** — navegar lista de conversas, abrir histórico de 29/11, testar alternância de detalhes recolhíveis, testar sugestões iniciais e popover de seleção de harness.
- [ ] **E2 — Seletor de modelos, busca, filtros por capacidade e níveis de esforço** — testar abertura por clique e atalho de teclado, navegação por abas de provedores, busca textual, filtros por capacidade (`Visão`, `Raciocínio`, etc.) e atualização dinâmica dos níveis de esforço.
- [ ] **E3 — Modos de permissão, painel de Ajustes, consumo, idioma e tema claro** — percorrer os 5 modos de permissão, abrir Ajustes, expandir todas as janelas de consumo, alternar idioma (`en` ↔ `pt-BR`) e validar o tema claro.
- [ ] **E4 — Conversa real com anexo de texto e imagem, andamento ao vivo e Markdown rico** — anexar arquivo de texto e imagem PNG via interface, testar remoção e reanexo de chip, enviar tarefa real, acompanhar andamento ao vivo e conferir renderização de tabela, citação, bloco de código e matemática.
- [ ] **E5 — Fluxo de aprovação humana (cartão com escopos), escrita aprovada e comando/política** — disparar pedido de escrita em modo `Manual`, capturar o cartão de aprovação com os escopos, aprovar `Uma vez` e exercitar pedido de comando (`pwd`) para observar aprovação/política/negação.
- [ ] **E6 — Responsividade mobile (375 px) e restauração limpa para desktop (1440 px)** — validar layout mobile sem rolagem horizontal, testar gaveta lateral e barra compacta de pílulas, e restaurar a console em desktop (1440 px) pronta para uso do Pai.

## Dependências e bloqueios

- Serviço `buddy-fenix-prod` saudável em Docker (`127.0.0.1:47321`).
- Nenhum agente externo instalado dentro do contêiner (`Orquestrador · 0 harnesses encontrados`); os 5 agentes do Mac aparecem apenas como inventário informativo do host.

## Paralelismo

- Sessão `antigravity-eadf27` executando isoladamente no worktree paralelo `../rabelus-buddy--antigravity`, preservando as sessões abertas `codex-desktop-d8f7b2` e `opencode-tui-a0a6e9` documentadas em [STATUS.md](../../../.buddy-dev/STATUS.md).
- Recursos com claim: `docs/50-planos/ensaio-console-antigravity/PLANO.md` (e `.buddy-dev/STATUS.md` no fechamento documental).

## Fechamento

- [ ] Registro completo em `docs/registros/` com todas as capturas referenciadas
- [ ] Portões locais `bd` limpos (`names-check`, `orfaos`, `surfaces`, `claims`, `validacoes`, `guard`, `verifica`)
- [ ] `STATUS.md`, `BOOTSTRAP.md`, diário e `CHANGELOG.md` de desenvolvimento atualizados e sincronizados por push
