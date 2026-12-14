# NexOS — documentos e fontes de decisão

| Documento                                                        | Autoridade e uso                                                                                                                    |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| [PRODUCTION_MAP.md](PRODUCTION_MAP.md)                           | Registro canônico de itens, ordem, dependências, proprietário e critérios de entrega. Cada item mantém o mesmo ID nos PRs e issues. |
| [ROADMAP.md](ROADMAP.md)                                         | Visão de sequência; não mantém uma segunda lista de conclusão.                                                                      |
| [PR_REGISTER.md](PR_REGISTER.md)                                 | Destino dos PRs e mapa de recuperação das propostas antigas.                                                                        |
| [ARCHITECTURE.md](ARCHITECTURE.md)                               | Código presente e limites das camadas.                                                                                              |
| [STYLE_SYSTEM.md](STYLE_SYSTEM.md)                               | Proprietários CSS e regras de cascata.                                                                                              |
| [DESIGN.md](../DESIGN.md)                                        | Contrato visual corrente e entrada para a prancheta.                                                                                |
| [FOUNDATION_REVIEW.md](FOUNDATION_REVIEW.md)                     | Evidência histórica da reestruturação, não backlog paralelo.                                                                        |
| [nexos-integrations-v1.md](nexos-integrations-v1.md)             | Contrato planejado de integrações e preferências pessoais. Não prova conexão ativa.                                                 |
| [EXTERNAL_INTEGRATIONS_SETUP.md](EXTERNAL_INTEGRATIONS_SETUP.md) | Procedimento de configuração, sem status de entrega próprio.                                                                        |
| [archive/ROADMAP_2026-10-11.md](archive/ROADMAP_2026-10-11.md)   | Snapshot histórico das intenções e declarações anteriores, sem certificação de implementação.                                       |

## Resolver divergências

Código/teste observado decide o que existe; GitHub issue/PR decide o estado de execução; `PRODUCTION_MAP.md` decide responsabilidade e dependências; `DESIGN.md` decide identidade. Documentação histórica serve de contexto. Uma especificação planejada não pode ser tratada como comportamento implantado.

Ao alterar uma decisão, atualize o proprietário e registre motivo, impacto e critério de verificação no PR. Não replique o mesmo checklist em vários mapas. Nenhum mecanismo garante ausência de todos os conflitos futuros: a disciplina torna responsabilidade, divergência e dívida detectáveis.

A execução é acompanhada no [issue #18](https://github.com/Gabriel2069/Nexus-OS/issues/18); a frente de integrações permanece no [issue #16](https://github.com/Gabriel2069/Nexus-OS/issues/16).

A direção D01 está em [docs/design](design/README.md), com prancheta, tokens propostos, fontes e plano de incorporação. Não copiar seus estilos como uma camada global de produção.

A [revisão V01](design/V01_REVIEW.md) registra a base compartilhada e o login implementados, com capturas e limites de verificação.

A [revisão V02](design/V02_REVIEW.md) registra menu, Agora/Hoje, estados e ordem de integração sobre V01.

- [V03_REVIEW.md](design/V03_REVIEW.md): visor compartilhado, menu fixo, Calendário, Caixa de entrada e Estudos; fases V03/V04 e V07.

A [revisão V04](design/V04_REVIEW.md) registra personalidade estelar, Missões/Rotinas/Foco/Projetos e preservação do cronômetro aprovado.

A [revisão V05/V06](design/V05_REVIEW.md) registra as onze áreas restantes e o acabamento compartilhado de menus, pop-ups e seletores.

A [revisão N01](design/N01_REVIEW.md) registra início, central de navegação, atalhos, relações entre itens, rascunhos e retomada local de Foco.

[NEX_INTELLIGENCE.md](NEX_INTELLIGENCE.md): A01/A02, arquitetura, variáveis, cotas, OAuth, testes e limites reais.

[A05_REVIEW.md](design/A05_REVIEW.md): densidade compartilhada, central N.E.X, voz contínua, painéis Google e evidências/limites.

[A06_REVIEW.md](design/A06_REVIEW.md): desktop de janelas, comandos locais, aprovações e pontes dos módulos/Google.

[A07_REVIEW.md](design/A07_REVIEW.md): organização de janelas, busca local, atalhos e continuidade de movimento.

[A08_REVIEW.md](design/A08_REVIEW.md): planejamento por tempo, missões filtradas, continuidade de projetos/entrada e expansão dos comandos locais.

[A09_REVIEW.md](design/A09_REVIEW.md): acabamento de vidro/menu móvel, comandos pesquisáveis e continuidade das rotinas.

## Orbit · identidade vigente

[ORBIT_MIDNIGHT.md](ORBIT_MIDNIGHT.md): decisão de rebranding, implementação inicial e distribuição macOS.
