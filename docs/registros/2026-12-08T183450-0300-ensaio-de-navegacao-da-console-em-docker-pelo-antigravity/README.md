# Ensaio: navegação completa da console em Docker pelo Antigravity

**Classe:** REGISTRO · **Data:** 2026-12-08T18:51:27-03:00 (`bd now --verify`) · **Sessão:** `antigravity-eadf27` · **Por:** Buddy Fenix (`buddy-dev`, via Antigravity Desktop App no macOS, modelo Gemini 4 Neon / Orchestrator) · **Plano:** [PLANO.md](../../50-planos/ensaio-console-antigravity/PLANO.md)

## Objetivo

Executar como usuário real, pelo navegador interno do Antigravity (`http://127.0.0.1:47321/`), a navegação completa de todas as superfícies disponíveis da console do Rabelus Buddy rodando em Docker (`buddy-fenix-prod`), verificando autenticação, históricos, seletor de harnesses e modelos, ajustes, consumo, i18n, temas, anexos multimodais, Markdown rico, aprovação humana com escopos e responsividade mobile.

## Ambiente medido

- **Host:** Mac mini Apple Silicon (`macOS 27.2.1`, `arm64`), `Node v26.13.1`, `Docker 29.9.3`.
- **Contêiner em execução:** `buddy-fenix-prod` (`rabelus-buddy-buddy-fenix`, `healthy`), escutando em `127.0.0.1:47321->47322` (console) e `127.0.0.1:1455->1456` (retorno OAuth). Corpus montado somente-leitura em `/corpus` e dados persistidos no volume `rabelus-buddy_buddy-fenix-data` (`/data`, pasta de trabalho `/data/area-de-trabalho`).
- **Autenticação:** bilhete de uso único emitido via `docker compose exec -T buddy-fenix node scripts/docker/ticket.mjs` em `/entrar?c=...`, convertido em cookie `HttpOnly` com redirecionamento 303 para a URL limpa `http://127.0.0.1:47321/` (sem exposição de token na barra ou nos registros).

## Roteiro executado e evidências

| Etapa | O que foi exercitado na interface | Resultado | Captura |
|---|---|---|---|
| **E1** | Popover de harnesses (`#hBtn`), sugestões iniciais (`.sugg`), históricos de 29/11 (`buddy` / `ses-38427b92` e `Ping de sanidade: a casa está no ar?` / `ses-34aae9ef`) e toggle `Mostrar raciocínio e ações` (`#detailsToggle`) | Passou (`#hPop` lista apenas `Buddy`; detalhes recolhíveis abrem com etapas, custo e raciocínio) | [01-conversa-historica-e-detalhes.png](./01-conversa-historica-e-detalhes.png) |
| **E2** | Volta ao início (`Nova conversa`), abertura por clique e `Meta+k`, fechamento por `Escape`, abas do catálogo (`ChatGPT` 8, `OpenCode Go` 36, `OpenRouter` 476 `!`), busca por `sol`, 5 filtros (`Visão`, `Raciocínio`, `Ferramentas`, `Grátis`, `Contexto de 1M+`) e 6 níveis de esforço para `GPT-6.1-Sol` | Passou (catálogo de 520 modelos carregado às 18:08:26; `Ollama Cloud` fora da lista no cache) | [02-seletor-de-modelos-e-filtros.png](./02-seletor-de-modelos-e-filtros.png) |
| **E3** | Os 5 modos de permissão (`Manual`, `Aceitar edições`, `Plano`, `Automático`, `Sem perguntas` com banner `#yoloWarn`), Ajustes (`#workspace`, 7 execuções em `#runs`, `Provedores`, estado do ChatGPT conectado), expansão das 26 janelas de consumo, idioma `en` ↔ `pt-BR` e tema `Claro` | Passou (`ChatGPT` conectado em `rabelojunior81@gmail.com`; `OpenCode Go` e `Ollama Cloud` com chave guardada; `OpenRouter` sem credencial) | [03-ajustes-consumo-tema-claro.png](./03-ajustes-consumo-tema-claro.png) |
| **E4** | Envio real por `chatgpt/gpt-6.1-sol` com anexo de texto (`nota-ensaio-buddy.txt` contendo `OLIVA-42`) e imagem PNG 64×64 (`quadrado-oliva.png`), remoção pelo `✕` do chip e reanexo, e resposta em Markdown rico | Passou (confirmou `OLIVA-42` e `Verde-oliva`; renderizou `<table>`, `<blockquote>`, `<pre class="code">` e `2 × 3 = 6`; `763` tokens de entrada, `80` de saída) | [04-conversa-anexos-e-markdown.png](./04-conversa-anexos-e-markdown.png) |
| **E5a** | Pedido de criação de arquivo (`ensaio-antigravity.txt`) em modo `Manual` provocando o cartão de aprovação humana e a barra de andamento ao vivo | Passou (cartão `O Buddy quer escrever: ensaio-antigravity.txt` com `Negar`, `Uma vez`, `Nesta conversa`, `Neste projeto`, `Sempre`; `#liveLine` em `Aguardando sua aprovação`) | [05-cartao-aprovacao-humana.png](./05-cartao-aprovacao-humana.png) |
| **E5b** | Clique em `Uma vez` no cartão de escrita + leitura conferida (`read_file`); em seguida, envio de `run_command` (`pwd`) em modo `Manual` com cartão de comando e recusa por `Negar` | Passou (arquivo gravado em `/data/area-de-trabalho` e lido como `ok-ensaio-2026-12-08`; comando `pwd` pediu aprovação com 4 escopos + `Negar` e encerrou limpo ao ser negado) | [06-pos-aprovacao-e-execucao.png](./06-pos-aprovacao-e-execucao.png) |
| **E6** | Redimensionamento para mobile (`375 × 812`), verificação de rolagem horizontal, abertura/fechamento da gaveta (`#menuBtn` / `.side.open` / `#scrim`), geometria da barra `.bar`, e restauração para desktop (`1440 × 900`) | Passou funcionalmente (sem rolagem horizontal; gaveta abre e fecha); registrados dois achados visuais na barra `.bar` a 375 px | [07-layout-mobile-375px.png](./07-layout-mobile-375px.png) |

## Achados reais de uso e UX

1. **OAuth do ChatGPT no Docker está operacional ponta a ponta (`CONFIRMADO`):** embora a pendência `chatgpt-no-docker-do-mac` estivesse marcada como pendente em `validacoes.json` desde 29/11, a conta `rabelojunior81@gmail.com` já apareceu conectada em Ajustes e respondeu em produção com visão e uso de ferramentas (`chatgpt/gpt-6.1-sol`) durante E4 e E5.
2. **Cache do catálogo de modelos versus chave salva em Ajustes (`CONFIRMADO`):** em Ajustes (`#providers`), `ollama-cloud/gpt-oss:20b` já figurava com `chave guardada pelo login`, enquanto no seletor `#mPop` (cache da aba carregado às 18:08:26) o rodapé `#mLeft` ainda exibia `Fora da lista: Ollama Cloud: sem chave. Entre ou confira a chave em Ajustes.`
3. **Inventário de agentes do Mac na barra lateral (`CONFIRMADO`):** a barra exibe os 5 agentes detectados no Mac (`Claude Agent`, `Codex`, `OpenCode`, `GitHub Copilot`, `Hermes Agent`) sempre que `workspace/mac-harnesses.json` foi atualizado nos últimos 2 minutos (como visto em E1 e E5b); se apenas `--once` tiver rodado sem o processo contínuo `inventario-mac` do atalho do Finder, após 2 minutos a barra volta para `Inventário do Mac indisponível` (visto em E2 e E4). Dentro do contêiner, o seletor `#hBtn` oferece apenas `Buddy`.
4. **Quebra do botão `↑` quando o botão `Parar` aparece no desktop (`CONFIRMADO`, [05-cartao-aprovacao-humana.png](./05-cartao-aprovacao-humana.png)):** durante a espera com `Buddy`, `Manual`, `Esforço de raciocínio Padrão do provedor`, `GPT-6.1-Sol` (com 3 ícones de capacidade), clipe e `Parar`, o botão de envio `↑` (`#run`) quebra para a segunda linha da barra `.bar`.
5. **Estouro de altura na pílula de esforço e compressão do modelo em 375 px (`CONFIRMADO`, [07-layout-mobile-375px.png](./07-layout-mobile-375px.png)):** a 375 px não há rolagem horizontal da página (`scrollWidth === 375`), mas em `#effortPill` o texto `"Padrão do provedor"` quebra em 3 linhas e transborda para fora da altura fixa de `24px`, enquanto em `#mBtn` o nome do modelo é ocultado e o ícone de `Ferramentas` encosta na borda do botão de clipe (`#aBtn`).

## Limites declarados

- Não foram acionados `Sair` do ChatGPT nem alteração/remoção de chaves de provedores para preservar o ambiente ativo do Pai.
- Não foi possível executar tarefas diretamente nos 5 agentes externos do Mac pelo seletor `#hBtn`, pois nenhum binário ACP deles reside dentro do contêiner `buddy-fenix-prod`.
- Como efeito intencional do ensaio E5a/E5b, o arquivo `ensaio-antigravity.txt` (`ok-ensaio-2026-12-08`) foi criado dentro da área de trabalho do volume Docker (`/data/area-de-trabalho`), sem tocar o repositório versionado.
