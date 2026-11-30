# Ensaio da console em Docker no Mac

Em 29/11/2026, a PR #98 tratou os três problemas do [diagnóstico](../2026-11-29T214637-0300-deteccao-dos-agentes-do-mac-pelo-buddy-em-docker/README.md). A composição foi reconstruída no Mac preservando o volume de dados. A suíte local passou nos 494 testes e a checagem de tipos passou.

- O atalho de abertura do Finder emitiu um bilhete e abriu o Chrome na página autenticada, com endereço limpo e conexão com o núcleo. A mesma entrada devolveu 401 quando reutilizada. Um acesso direto sem credencial recebeu instruções de abertura.
- A barra lateral no Chrome e no navegador interno do Codex mostrou Claude Agent, Codex, OpenCode, GitHub Copilot e Hermes Agent. O inventário é atualizado a cada 30 segundos no Mac. A página consulta o núcleo a cada minuto. Uma leitura com mais de dois minutos fica indisponível. Os agentes detectados apenas no host ficam fora do seletor de execução.
- Uma autorização iniciada na console gerou retorno em 127.0.0.1:1455. Um retorno controlado de recusa com o estado da autorização chegou do Mac ao núcleo no Docker. O estado pendente terminou e a interface mostrou a recusa. O êxito com uma conta real depende da autorização do titular.
