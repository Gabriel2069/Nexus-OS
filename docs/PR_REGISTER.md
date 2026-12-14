# NexOS — registro e recuperação de PRs

Revisão: 11 de outubro de 2026. Só três PRs estavam abertos: #14, #15 e #17. Branches preservadas; fechamento de PR supersedido não apaga código nem histórico.

| PR                                                     | Head auditado                              | Destino                                                | Razão                                                                                  |
| ------------------------------------------------------ | ------------------------------------------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| [#17](https://github.com/Gabriel2069/Nexus-OS/pull/17) | `refactor/nexos-foundations`               | F01 integrado na main; squash `3d1a901`                | Propriedade, correções funcionais, lockfile, testes e mapa de produção                 |
| [#14](https://github.com/Gabriel2069/Nexus-OS/pull/14) | `d2f4fdbe1312de12acd7057b5baed5d2e5bb7fc2` | Encerrado como supersedido por F01; recuperação abaixo | 6 commits exclusivos; import global antigo e conflito com navegação/estilos atuais     |
| [#15](https://github.com/Gabriel2069/Nexus-OS/pull/15) | `e0bb2455b0dcb19a2c16a70c01c74249cafa0312` | Encerrado como supersedido por F01; recuperação abaixo | 3 commits exclusivos; duas folhas globais concorrentes e conflito com ponto de entrada |

## Mapa de recuperação — não é cherry-pick integral

| Origem                     | Proposta preservada                              | Situação atual ou destino                                                                    |
| -------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| #14 Sidebar `aria-current` | Semântica da rota ativa                          | Já presente no Sidebar atual; manter                                                         |
| #14 tons de navegação      | Acentos por seção consistentes no desktop e dock | V01; usar os tons de `data/navigation`, sem uma segunda paleta                               |
| #14 estados de sheet       | Material, press, safe areas e scroll de diálogo  | ModalSurface/shell já organizados; V01 revisa o material nos proprietários atuais            |
| #14 superfícies/hero       | Borda especular, sombra, halo e órbita           | D01/V01 definem contrato; distribuir entre components/environment/page owner                 |
| #15 botões/ícones/tabs     | Feedback de pressão, seleção e resposta local    | V01/V04; reconciliar com estados existentes; não animar ícone/formulário indiscriminadamente |
| #15 continuidade/menus     | Entrada de página e inspector/drawer             | V01/V03; um autor de transform e foco preservado                                             |
| #15 atmosfera/tipografia   | Campos de fundo e identidade de seção            | D01; manter Inter/Space Grotesk/Oxanium até decisão formal e prova de legibilidade           |
| #15 motion reduzido        | Estados estáticos utilizáveis                    | Política global já presente; cada lote visual valida o resultado                             |

Os diffs exclusivos foram confrontados com a base atual. “Já presente” refere-se à capacidade observada, não à equivalência de cada valor CSS. A recuperação futura reimplementa a intenção no proprietário atual e registra comparação antes/depois. Não reabrir os PRs antigos para fundi-los à nova cascata.

## Direção e implementação atual

A [PR #19](https://github.com/Gabriel2069/Nexus-OS/pull/19) integrou D01 na main (`965c426`). V01 parte dessa base e recupera seletivamente materiais e feedback dos PRs supersedidos, mantendo os proprietários atuais. Evidência e fronteira estão em [V01_REVIEW.md](design/V01_REVIEW.md); o link da entrega corrente fica no issue #18.

V02 (`feat/v02-daily-observatory`) é dependente de V01 (`feat/v01-cosmic-shell`, PR #20); seu PR aponta para essa branch até a integração de V01. Não mesclar V02 antes da base. Após integrar V01, retarget para main e verificar novo merge/head/CI. Registro corrente no issue #18.

A próxima entrega (`feat/v03-orbital-workspace`) depende da PR #21 (`01129e4`). Contém V07 e fases de V03/V04, conforme a prioridade do usuário; não representa conclusão de Foco ou dos demais domínios. Ordem de integração: #20 → #21 → entrega de visor/Calendário/Inbox/Estudos. Retarget e CI devem ser revistos após cada integração. Revisão em [V03_REVIEW.md](design/V03_REVIEW.md); links correntes ficam no issue #18.

V04 (`feat/v04-stellar-actions`) depende da [PR #22](https://github.com/Gabriel2069/Nexus-OS/pull/22), head `aa94121`. Integra a assinatura estelar e os recortes restantes de Missões/Rotinas/Foco/Projetos; não incorpora validação autenticada nem reconciliação entre dispositivos. Evidências em [V04_REVIEW.md](design/V04_REVIEW.md).

V05/V06 (`feat/v05-complete-observatory`) depende da [PR #23](https://github.com/Gabriel2069/Nexus-OS/pull/23), head `fdd9cbe`. Conclui as onze áreas restantes e revisa controles/menus/pop-ups, preservando o cronômetro. Integração: #20 → #21 → #22 → #23 → esta entrega. Após cada base integrada, retarget e verificar head/merge/CI. [Relatório](design/V05_REVIEW.md); link e status corrente no issue #18. B01/B02/P01/R01 não são encerrados por capturas.

N01 (`feat/n01-connected-observatory`) parte da [PR #24](https://github.com/Gabriel2069/Nexus-OS/pull/24), head `9a9b441`. Reorganiza início e navegação e conecta entidades, com drafts em memória e indicador local de Foco. Mantém a fila anterior e não abre uma base concorrente. [Revisão](design/N01_REVIEW.md); link/status corrente no issue #18. Retarget e novo head/merge/CI após cada integração.

A01 (`feat/nex-intelligence`) depende da [PR #25](https://github.com/Gabriel2069/Nexus-OS/pull/25), head `ecd3b2a`, e preserva a fila #20 → #21 → #22 → #23 → #24 → #25. Backend/SQL próprios de N.E.X não certificam ativação remota. [Contrato e evidências](NEX_INTELLIGENCE.md); PR/CI corrente no #18. Retarget e verificar novo head/merge/CI após integrar cada base.

A02 — feat/nex-orbital-command, base main 0889060. Central orbital, dock recolhível e ferramentas confirmadas/Google incremental. O SQL remoto existente é versionado sem reaplicação. Provedores/OAuth reais continuam com limites explícitos em NEX_INTELLIGENCE.md; não encerra I01/B02 integralmente.

A02 integrada pela PR #28 (main 9f475a6), CI #34 aprovado. A03 — feat/nex-holographic-bridge, base 9f475a6: nova composição conforme referências do usuário, constelação projetada, telemetria real e consentimento Google agrupado. Ativação de segredos no runtime permanece bloqueada pelo acesso Cloudflare; documentação não confunde interface com integração ativa.

A04 — fix/nex-runtime-activation, base main 8ad507d (PR #29 integrada): promoção dos secrets já salvos em Build para bindings ausentes do runtime, callback legado protegido e marcador de publicação. Não altera frontend/Supabase nem declara consentimento Google realizado; evidência e condições em NEX_INTELLIGENCE.md.

A04 ativada pela PR #30 (main 604c6fe, CI #38): chat real recebeu OK pela Groq. Continuação fix/nex-oauth-minimal-response corrige retorno 201 vazio do PostgREST em core.ts; nenhum frontend ou SQL. Não confundir presença de Gemini com inferência nem state gravado com consentimento Google concluído.

A05 — feat/nex-compact-command, base main 2913202: responde ao novo pedido de densidade/sobriedade, voz contínua e conexões do N.E.X. Proprietários e evidência em [A05_REVIEW.md](design/A05_REVIEW.md); nenhum merge de propostas antigas, alteração de SQL/login ou provedor pago.

A06 — feat/nex-local-desktop, base main 4b489f2 (PRs #32/#33 integradas). Desktop modeless, comandos determinísticos e instrumentos conectados; não altera login, SQL, scopes, cotas ou motor de Foco. Relatório em [A06_REVIEW.md](design/A06_REVIEW.md); PR/CI e publicação no issue #18.

A07 — feat/a07-workspace-motion, base main 856f3d3 (PR #34 integrada). Organização do desktop, atalhos/resize por teclado, busca determinística e motion de presença/geometria. Fronteira e evidência em [A07_REVIEW.md](design/A07_REVIEW.md); sem alterações de login, Worker, SQL, scopes ou cotas. Status/CI/publicação no issue #18.

A08 — feat/a08-connected-execution, base main 6bc094eb1ebdf7b8b7820c5b6a438191bb05e2af (PR #35 integrada). Conecta Planejamento/Hoje/N.E.X com Missões, Projetos, Entrada e Foco; expande consultas e propostas locais, sem novo backend ou permissões. [Revisão](design/A08_REVIEW.md); PR, CI e publicação correntes no issue #18. Não reintroduz branches antigas nem encerra B01/B02/I01.

A09 — feat/a09-final-craft, base main 492411125d6a981d256c7130deffcf9b0b84feca (PR #36 integrada). Última rodada: menu móvel, resposta óptica, biblioteca de comandos e rotina exata; sem novo backend, SQL ou scope. [Revisão](design/A09_REVIEW.md); execução/CI/publicação no issue #18.

## Consolidação A20–A33 · 13/12/2026 (São Paulo)

Base main imutável durante a revisão: `b4df60b95aea1fdca6767424f60db24cd0eb16d0`. A comparação da A32 `b1f1ff63e97d6d13b03fd6a1f48ee01a77639078` mostrou 82 commits à frente, zero atrás, 66 arquivos; a cadeia #43–#54 é ancestral da mesma entrega, não doze versões concorrentes. A #54 passa a ser a candidata acumulada sobre main. PRs #43–#53 e suas branches ficam preservadas, sem merge independente; não fechar nem apagar antes de decisão de integração.

| Escopo | PR histórica | Head com verificações aprovadas |
| --- | --- | --- |
| A20–A21 | #43 | `3dac97f483a46f6ff3a83c1be4a4b74338827631` |
| A22 | #44 | `57b8ed4cf3bc1c692b9c429e8cbf235bcd57ac9f` |
| A23 | #45 | `feb2c7de6b2c79f870b7a12f261967387f52b439` |
| A24 | #46 | `05ee69c229ce4b388542e530c79490e1e85cf8a2` |
| A25 | #47 | `665a46e5fcefb04d2fa91cb359cd578321f698c1` |
| A26 | #48 | `8093f75bf5dcf04baddaa6b092023749c2f23d4a` |
| A27 | #49 | `3505bc2bf77aa066c8d009d539f16f8af6be1103` |
| A28 | #50 | `e2001e47a8904fa205a6b3ebcdf794d69fdfc5a6` |
| A29 | #51 | `69fe781ce6501a9d46b429653a02b4575a796944` |
| A30 | #52 | `d396d5bfff9b1bab6ade5b0fde7fff6f5a8aced3` |
| A31 | #53 | `13d9643d38ebae01b7ec62697895618e6cdbf4c0` |
| A32 | #54 | `b1f1ff63e97d6d13b03fd6a1f48ee01a77639078` |

Verificações de A32: [verify](https://github.com/Gabriel2069/Nexus-OS/actions/runs/49186076419/job/151309929803), [demo-browser](https://github.com/Gabriel2069/Nexus-OS/actions/runs/49186076383/job/151309929477), [Workers](https://github.com/Gabriel2069/Nexus-OS/runs/151310457078). A33 adiciona descoberta de comandos Mac/Orbit, confirmação exclusiva e fluxos de navegador no modo demo isolado para Recall e Acervo. Novo head requer checks próprios. Não certifica comportamento autenticado, cotas de contas externas, OAuth real, sincronização, Mac físico, identidade de binários, nem operação concorrente de resgate. Nenhuma alteração de banco ou dependência no lote. B01/I01/R01 e aceite físico continuam abertos; merge/publicação dependem de autorização explícita.
