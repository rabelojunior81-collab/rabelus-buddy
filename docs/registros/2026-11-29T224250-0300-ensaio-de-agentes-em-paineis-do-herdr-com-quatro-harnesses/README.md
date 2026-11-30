# Ensaio de agentes em painéis do Herdr com quatro harnesses

**Data:** 2026-11-29 (22:20 a 22:45, `bd now --verify`) · **Sessão:** `opencode-tui-a0a6e9` · **Por:** Buddy Fenix (buddy-dev), pelo OpenCode TUI no Herdr · **Pedido do Pai:** explorar o framework e testar a capacidade de abrir outro agente em um novo terminal, ao lado, e fechá-lo no fim.

Ficha de conhecimento resultante: [herdr-e-harnesses-em-paineis](../../20-conhecimento/herdr-e-harnesses-em-paineis.md).

## O que foi feito

O buddy-dev (terminal `t3`) abriu um filho por harness, com a mesma tarefa de leitura: explorar o repositório e responder em até 20 linhas (produto, pacotes, regras, marco, inconsistências), terminando com um marcador. Cada filho foi esperado por `hc wait`, lido por `hc read` e fechado por `pane.close`. Em todos, o `git status` foi conferido antes de fechar.

| # | Harness | Terminal | Duração | Resultado | Escreveu algo? |
|---|---|---|---|---|---|
| 1 | OpenCode v2.4.3 | `t4` (por `hc run --bg`, sem painel) | ~16 s | respondeu | não |
| 2 | OpenCode v2.4.3 | `t6` (painel ao lado) | ~14 s | respondeu | não |
| 3 | agy 1.5.12, Gemini 4 Neon (High) | `t7` | ~25 s | respondeu | não |
| 4 | Claude Code 2.1.328, Opus 5.5 médio, modo plan | `t8` | ~27 s | respondeu | não |
| 5 | Copilot CLI 1.0.112, modo plan | `t9` | ~2 min (com duas paradas) | respondeu | só o plano dele, fora do repositório |

O primeiro teste usou `hc run --bg` e o Pai corrigiu: queria o terminal visível ao lado. Os demais usaram `herdr-app do pane.split`.

## Achados

1. **O comando certo para painel visível é `pane.split`**, e `hc run --bg` cria só um sub-agente sem painel.
2. **O painel novo não herda a pasta do painel que o criou.** O teste 2 caiu na pasta do Codex (`rabelus-buddy`) e só leu. Nos testes 3 a 5 o argv entrou numa `sh -c 'cd <worktree> && exec ...'`, e o `pwd` impresso pelo filho confirmou a pasta certa (testes 4 e 5).
3. **`hc wait --output` casa com o prompt.** A partir do teste 2 o marcador passou a ser calculado pelo filho (`FIM-42`), e funcionou.
4. **O estado do Herdr atrasa** alguns segundos depois do marcador; esperar o marcador, não o estado.
5. **Nenhum harness nasce somente-leitura.** O agy abriu em modo auto. Claude e Copilot têm modo de plano por flag. O OpenCode não tem flag equivalente.
6. **O `--deny-tool write` do Copilot foi contornado pelo shell** (`cat >` para a pasta de estado do próprio Copilot). Fora do repositório, mas prova que negar `write` não basta.
7. **O Herdr distingue `blocked` por pergunta e por permissão** (`kind: question` e `kind: permission`), e o pai consegue responder por `hc keys`.
8. **Erro meu no teste 5:** escolhi a opção "Interactive" e o Copilot entrou em "Autopilot". Dois `hc keys` consecutivos se atropelaram. A tarefa era de leitura e o `git status` ficou limpo, mas o princípio de aprovar só o que se conferiu falhou na ação. Lição: ler a tela depois de cada tecla.
9. **Os ganchos do repositório (`.claude/settings.json`) rodaram no filho Claude** sem gerar registro no barramento nem alterar a árvore.

## O que os quatro entenderam do projeto

Todos descreveram o mesmo retrato: harness de agentes agnóstico para o desenvolvedor individual, três pacotes (`core`, `client`, `cli`), as regras "documento, SPEC, teste, código", "nada se apaga" e "regra sem mecanismo é desejo", marco M2 em curso depois do M0 e do M1 quase todo feitos.

As inconsistências apontadas e **conferidas no código** nesta sessão:

| Achado | Onde |
|---|---|
| `main` do STATUS em `e4a1aea` (#97), com o git em `4425c47` (#99) | `.buddy-dev/STATUS.md:25` |
| README diz "Falta a demonstração com o Pai (M0.9)" com o M0 concluído | `README.md:14` |
| ROADMAP ainda diz "SPEC 0002 em rascunho" | `docs/50-planos/ROADMAP.md:10` |
| Três itens "aguardam o Pai" no STATUS e `feito` no `validacoes.json` (`spec-0003`, `adr-0019`, `pacote-claude-agent`) | `.buddy-dev/STATUS.md`, `docs/30-governanca/validacoes.json` |
| "Ambiente medido" do STATUS ainda descreve Windows 11 | `.buddy-dev/STATUS.md:34` |
| STATUS diz que o token foi trocado e que "continua o mesmo" | `.buddy-dev/STATUS.md` |
| README descreve o `core` sem console, ACP, sandbox nem provedores | `README.md:46` |
| README anuncia o M2.3 sem a ressalva do macOS | `README.md:14` (a ressalva está no plano do M2 e no STATUS) |

Não conferido: "gateway em servidor sem pacote correspondente" e "README destaca a CLI contra a regra do Pai" (interpretação).

## Por que estes fatos não entraram em PR de superfície

Quase todos os arquivos acima são documentos vivos com claim ativo da sessão `codex-desktop-d8f7b2` (`README.md`, `README.en.md`, `STATUS.md`, diário, `validacoes.json`). A correção fica para quando essa sessão encerrar, para não gerar duas edições nas mesmas linhas. O `ROADMAP.md` não tinha claim, mas o Pai pediu uma PR que não colida com claim algum.

## Limites desta checagem

Foi um ensaio de leitura numa máquina, com uma tarefa. Não prova comportamento sob escrita, sob contenção, com várias máquinas nem em paralelo (dois filhos ao mesmo tempo). Nenhum filho foi medido em custo ou tokens de forma comparável.
