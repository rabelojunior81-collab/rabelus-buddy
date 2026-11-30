# Herdr (app novo) e harnesses em painéis

**Classe:** CONHECIMENTO · **Última verificação:** 2026-11-29T22:42:45-03:00 (`bd now --verify`) · **Estado:** vigente (produto jovem, versões 0.1.x; reverificar a cada mudança de versão)

## O que importa para o buddy

- O Herdr é onde o buddy-dev passou a viver no Mac: cada agente roda num terminal que sobrevive ao fechamento da janela.
- Um agente consegue abrir outro agente num painel ao lado, esperar o fim por um marcador e fechá-lo. Foi medido com quatro harnesses ([registro](../registros/2026-11-29T224250-0300-ensaio-de-agentes-em-paineis-do-herdr-com-quatro-harnesses/README.md)).
- Existem **dois Herdr diferentes**, e o corpus só descreve o novo: o app (`herdr-app` + `hc`) e o Herdr TUI (`herdr`). Eles não compartilham agentes.
- Spawn de filho **não é contenção**: nenhum dos quatro harnesses nasce somente-leitura por padrão; só o prompt segura, a menos que se passe a trava por flag (tabela abaixo).

## Fatos verificados

| Fato | Fonte (tier) | Data |
|---|---|---|
| O Herdr tem dois produtos: o app nativo (sobre `herdr-core`) e o Herdr TUI; não compartilham agentes | herdr.dev, FAQ "How is it different from Herdr TUI?" (0) | 2026-11-29 |
| O app é gratuito e de código aberto; macOS (Apple Silicon), Linux e Windows | herdr.dev e `herdrdev/herdr-app` (0, 1) | 2026-11-29 |
| Versões medidas na máquina do Pai: `hc` 0.1.22, `herdr-app` 0.1.18, `herdr-core` 0.1.22 | `--version` de cada um (medição) | 2026-11-29 |
| Dentro de um terminal do app, o ambiente traz `HC_TERMINAL_SOCKET` e `__CFBundleIdentifier=dev.herdr.app` | `env` no terminal do buddy-dev (medição) | 2026-11-29 |
| `hc run --bg <programa>` cria um terminal **sem painel** (sub-agente), filho de quem o criou | `hc run --help` e ensaio (medição) | 2026-11-29 |
| `herdr-app do pane.split --direction right --pane <id> --argv '[...]'` cria um terminal **num painel visível ao lado** | `herdr-app commands` e ensaio (medição) | 2026-11-29 |
| `herdr-app do pane.close --pane <id>` fecha o painel e encerra o terminal | ensaio (medição) | 2026-11-29 |
| `herdr-app do terminal.keep` dá painel a um sub-agente que não tem | `~/.config/herdr-app/AGENTS.md` (0, guia local do produto) | 2026-11-29 |
| `pane.split` **não aceita pasta de trabalho**: o painel novo herda a pasta do espaço, e não a do painel que o criou | ensaio: o filho caiu na pasta do Codex (medição) | 2026-11-29 |
| `cd <pasta> && exec <harness>` dentro de `sh -c` resolve; `hc get` continua mostrando a pasta do spawn, mas o processo está na pasta certa | ensaio com `pwd` impresso pelo filho (medição) | 2026-11-29 |
| `hc wait <t> --output X` casa também com o texto do próprio prompt na tela | ensaio: o marcador estava no prompt (medição) | 2026-11-29 |
| `hc read` traz só a tela; o histórico exige `--lines N` | `hc read --help` e ensaio (medição) | 2026-11-29 |
| O estado do Herdr atrasa: depois do marcador final o painel ainda disse `working` por alguns segundos antes de `done` | ensaio com agy e Claude (medição) | 2026-11-29 |
| `blocked` traz o motivo em `kind`: `question` ou `permission` | `hc get` durante o ensaio do Copilot (medição) | 2026-11-29 |
| Filho morre com o pai por padrão (`die_with_parent`); `--outlive-parent` muda isso | `hc run --help` e `hc get` (medição) | 2026-11-29 |

## Mapa dos harnesses testados

Todos abertos no mesmo painel, na pasta do worktree, com a mesma tarefa de leitura.

| Harness | Versão | Como abrir (visível) | Modelo | Como o Herdr o vê | Trava de leitura por flag | Observação |
|---|---|---|---|---|---|---|
| OpenCode | v2.4.3 | `opencode --prompt "<tarefa>"` | o da configuração do Pai (a TUI do filho mostrou Sonnet 5.5) | `opencode`, reporta estado | **não há**; só `--auto` para o oposto | foi o primeiro teste; sem trava, só prompt |
| Antigravity (`agy`) | 1.5.12 | `agy --model gemini-4-neon-high -i "<tarefa>"` | Gemini 4 Neon (High); o nível vem no id do modelo | `antigravity` | `--mode plan` existe; **não testado** | abre em modo auto, que aprova edições sozinho |
| Claude Code | 2.1.328 | `claude --model claude-opus-5-5 --effort medium --permission-mode plan "<tarefa>"` | Opus 5.5, esforço médio | `claude-code` | `--permission-mode plan` (**testado**: nada alterado) | os ganchos do repositório rodam no filho; o `Stop` não gerou registro |
| GitHub Copilot CLI | 1.0.112 | `copilot --mode plan --deny-tool write --deny-tool "shell(git push)" -i "<tarefa>"` | padrão do Copilot (GPT-5.6 Luna) | `copilot` | `--mode plan` e `--deny-tool` (**testados**, com a ressalva abaixo) | pede aprovação e faz perguntas; ver achados |

### Achados do Copilot

- Parou duas vezes: uma **pergunta** (`kind: question`) sobre o critério da leitura e um **pedido de permissão** (`kind: permission`). O Herdr marcou `blocked` nas duas, e o pai respondeu por `hc keys`.
- O `--deny-tool write` barrou a ferramenta de edição, e o Copilot **contornou por `cat >` no shell** para gravar o plano dele em `~/.copilot/session-state/...`. Foi fora do repositório e é a pasta de estado do próprio Copilot, mas prova que negar `write` não impede escrita pelo shell. Para impedir de verdade seria preciso negar também `shell`.
- Ao aprovar o plano, a opção recomendada era **Autopilot**, que aprova tudo. Ela foi escolhida por engano: dois `hc keys` seguidos (`down` e `enter`) se atropelaram. `hc keys` em sequência precisa de pausa entre as teclas, ou o pai não sabe qual opção valeu.
- `--no-ask-user` existe e evitaria a pergunta; não foi testado.

## Explicação

O Herdr separa **quem roda** de **quem mostra**. Os programas rodam no `herdr-core` (comando `hc`), um servidor pequeno na máquina; o app é uma janela que arruma esses terminais em espaços, abas e painéis. Por isso fechar a janela não mata ninguém.

Um agente que roda dentro de um terminal do Herdr pode usar `hc` para falar com os outros: `run` cria, `wait` espera, `read` lê, `send` e `keys` escrevem, `kill` e `rm` limpam. Se o filho for criado só com `hc run --bg`, ele existe mas não aparece na tela; quem dá a tela é o `pane.split` do `herdr-app`.

Um filho não é isolado só por estar em outro painel. Ele enxerga a mesma máquina e a mesma pasta, com as permissões do próprio harness. Contenção é outro assunto (M2 e MXC).

## Implicações

- Tarefa de **leitura** para filho: usar o modo de plano do harness quando houver (Claude e Copilot) e conferir o `git status` antes de fechar.
- Tarefa de **escrita** para filho: o argv começa com `cd <worktree>`, e o filho trabalha num worktree próprio, nunca na pasta de outra sessão.
- O marcador de fim deve ser **calculado** pelo filho (por exemplo `FIM-` mais 6 vezes 7), nunca escrito por inteiro no prompt, e o pai deve esperar o marcador, não o estado.
- Aprovar por `hc keys` exige ler a tela antes e depois de cada tecla.
- Candidato a mecanismo (precisa de SPEC antes de código): um `bd spawn` que faça o `cd`, o modo de plano, o marcador, a espera e o fechamento. Não existe hoje.
- O quadro "Harnesses" do `STATUS.md` ainda não diz que OpenCode, Claude, Copilot e agy foram abertos em painel; a sessão dona do STATUS atualiza.

## Lacunas declaradas

Não medido: `hc run --on <máquina>` (SSH), integrações (`herdr integration`), sessões nomeadas, retomada depois de reinício do `herdr-core`, `agy --mode plan`, `copilot --no-ask-user`, Codex e Hermes em painel.

## Histórico de verificações

- 2026-11-29T22:42:45-03:00 — primeira verificação: documentação do produto (herdr.dev, `herdr-app`, guia local) e ensaio com quatro harnesses na máquina do Pai.
