# A22 · Expansão do ecossistema NexOS
Registro de decisão e pesquisa · 13/12/2026 · Ordem NEXOS-ECO-20261213
Status: direção aprovada pelo usuário; implementação incremental autorizada, publicação não presumida.
Base: A21, PR #43, 3dac97f483a46f6ff3a83c1be4a4b74338827631; main b4df60b. Não alterar a branch da PR #43. 
Fontes normativas: [Constituição NexOS](https://docs.google.com/document/d/1R75RrGGmG31W3FtNaDE6ET4XpdkkrwpUuZDehWLrwIs/edit), [Oficina](https://github.com/Gabriel2069/Oficina), DESIGN.md, PRODUCTION_MAP.md e NEX_INTELLIGENCE.md.

## Decisão de produto
NexOS é um sistema pessoal integrado, não um portal de aplicativos independentes. N.E.X articula calendário, missões, projetos, estudos, rotinas, finanças, conhecimento, evolução, saúde e dispositivos. Preservar a identidade orbital, materiais de precisão, tema adaptativo, movimento reduzido, layout móvel e mostrador de Foco. Priorizar utilidade, não outro redesign. R$ 0 adicional; sem billing, API tarifada, dados pessoais em Git ou mudança de escopo OAuth sem consentimento. Comandos determinísticos primeiro; inferência opcional e limitada. Nenhuma movimentação bancária automática. Aprovação explícita de alterações externas; recibos, idempotência, RLS, isolamento por identidade. Não confundir demonstração com dados reais.

## Catálogo de fontes
Estrelas observadas na consulta anterior de 13/12/2026, não números garantidos hoje. Licença do repositório não substitui auditoria por arquivo, dependência, modelo e asset. P1 = prioridade, P2 = avaliação posterior, P3 = opcional. "Referência" significa estudar comportamento e reimplementar de modo autoral, não copiar código sem licença compatível. Fixar SHA e avisos antes de qualquer importação; não criar fork até demonstrar necessidade de manter divergência upstream.

| Área | Repositório | Estrelas | Licença observada | Direção |
| --- | --- | ---: | --- | --- |
| N.E.X | [OpenClaw](https://github.com/openclaw/openclaw) | 396119 | MIT | P1 ferramentas, sessões, habilidades, permissões |
| N.E.X | [OpenJarvis](https://github.com/open-jarvis/OpenJarvis) | 21695 | Apache-2.0 | P1 ferramentas locais, roteamento |
| N.E.X | [Microsoft JARVIS](https://github.com/microsoft/JARVIS) | 25904 | MIT | P2 planejamento/delegação |
| N.E.X | [Leon](https://github.com/leon-ai/leon) | 17777 | MIT | P1 habilidades |
| N.E.X | [Mem0](https://github.com/mem0ai/mem0) | 70440 | Apache-2.0 | P1 memória contextual |
| N.E.X | [Letta](https://github.com/letta-ai/letta) | 25732 | Apache-2.0 | P2 agentes com estado |
| N.E.X | [Khoj](https://github.com/khoj-ai/khoj) | 38440 | AGPL-3.0 | P2 referência de segundo cérebro |
| N.E.X | [Browser Use](https://github.com/browser-use/browser-use) | 123391 | MIT | P2 ponte opcional, respeitar autorização |
| N.E.X | [Home Assistant](https://github.com/home-assistant/core) | 92846 | Apache-2.0 | P2 dispositivos locais |
| N.E.X | [n8n](https://github.com/n8n-io/n8n) | 214050 | própria | P2 referência de workflows |
| N.E.X | [Activepieces](https://github.com/activepieces/activepieces) | 26069 | revisar por arquivo | P2 referência de automação |
| N.E.X | [Sukeesh/Jarvis](https://github.com/sukeesh/Jarvis) | 3859 | MIT | P2 comandos macOS |
| N.E.X | [Priler/Jarvis](https://github.com/Priler/jarvis) | 3036 | revisar | P2 voz offline |
| N.E.X | [Jarvis AI](https://github.com/eadmin2/jarvis_ai) | 220 | MIT | P2 instrumentos |
| N.E.X | [OpenUltron](https://github.com/codeWithNitish01/OpenUltron) | 216 | Apache-2.0 | P2 HUD e voz |
| N.E.X | [FRIDAY](https://github.com/missingus3r/friday-showcase) | 196 | não identificada | referência |
| Estudos | [Friday Class Manager](https://github.com/avinashkranjan/Friday) | 112 | MIT | referência acadêmica |
| Visual | [eDEX-UI](https://github.com/GitSquared/edex-ui) | 45032 | GPL-3.0, arquivado | referência visual |
| Local | [Ollama](https://github.com/ollama/ollama) | 190116 | MIT | P3 inferência sob demanda |
| Local | [llama.cpp](https://github.com/ggml-org/llama.cpp) | 139142 | MIT | P3 inferência opcional |
| Local | [Whisper.cpp](https://github.com/ggml-org/whisper.cpp) | 56148 | MIT | P2 transcrição |
| Local | [Piper](https://github.com/OHF-Voice/piper1-gpl) | 6625 | GPL-3.0 | referência/integração separada |
| Tempo | [Super Productivity](https://github.com/super-productivity/super-productivity) | 24603 | MIT | P1 ampliar motor já adaptado em A12 |
| Tempo | [FullCalendar](https://github.com/fullcalendar/fullcalendar) | 20838 | MIT núcleo | P1 biblioteca padrão; excluir premium |
| Tempo | [Schedule-X](https://github.com/schedule-x/schedule-x) | 2624 | MIT núcleo | P2 alternativa, não duplicar |
| Projetos | [Plane](https://github.com/makeplane/plane) | 64198 | AGPL-3.0 | P2 referência |
| Projetos | [Vikunja](https://github.com/go-vikunja/vikunja) | 6356 | AGPL-3.0 | P2 referência |
| RPG | [Habitica](https://github.com/HabitRPG/habitica) | 14372 | GPL-3.0 código; assets distintos | P1 referência funcional |
| RPG | [Loop Habit Tracker](https://github.com/iSoron/uhabits) | 10516 | GPL-3.0 | P1 referência |
| RPG | [LifeUp](https://github.com/Ayagikei/LifeUp) | 312 | não identificada | P2 referência |
| Finanças | [Actual Budget](https://github.com/actualbudget/actual) | 30842 | MIT | P1 motor financeiro |
| Finanças | [Firefly III](https://github.com/firefly-iii/firefly-iii) | 25482 | AGPL-3.0 | P2 referência |
| Finanças | [Maybe Finance](https://github.com/maybe-finance/maybe) | 54156 | AGPL-3.0, arquivado | P2 referência |
| Finanças | [Wealthfolio](https://github.com/wealthfolio/wealthfolio) | 9977 | AGPL-3.0 | P2 referência |
| Finanças | [Ghostfolio](https://github.com/ghostfolio/ghostfolio) | 9864 | AGPL-3.0 | P3 referência |
| Finanças | [Money Manager Ex](https://github.com/moneymanagerex/moneymanagerex) | 2302 | GPL-2.0 | referência |
| Acervo | [AppFlowy](https://github.com/AppFlowy-IO/AppFlowy) | 80377 | AGPL-3.0 | P2 referência |
| Acervo | [Memos](https://github.com/usememos/memos) | 65076 | MIT | P2 notas/linha do tempo |
| Acervo | [Joplin](https://github.com/laurent22/joplin) | 57600 | revisar | referência |
| Acervo | [SiYuan](https://github.com/siyuan-note/siyuan) | 47681 | AGPL-3.0 | referência |
| Acervo | [Logseq](https://github.com/logseq/logseq) | 45873 | AGPL-3.0 | P2 referência |
| Estudos | [Anki](https://github.com/ankitects/anki) | 33483 | revisar | P1 referência de repetição espaçada |
| Painéis | [ECharts](https://github.com/apache/echarts) | 67937 | Apache-2.0 | P1 biblioteca modular sob demanda |
| Painéis | [Recharts](https://github.com/recharts/recharts) | 27919 | MIT | P2 alternativa |
| Painéis | [Dashy](https://github.com/lissy93/dashy) | 27205 | MIT | P2 widgets configuráveis |
| Painéis | [Plotly.js](https://github.com/plotly/plotly.js) | 18409 | MIT | alternativa, não empilhar motores |
| Contexto | [ActivityWatch](https://github.com/ActivityWatch/activitywatch) | 20066 | MPL-2.0 | P2 integração local opcional |
| Contexto | [Personal Management System](https://github.com/Volmarg/personal-management-system) | 4204 | MIT | referência |
| Contexto | [Flow Dashboard](https://github.com/onejgordon/flow-dashboard) | 1688 | MIT, não mantido | referência |

## Frentes funcionais (escopo de produto aprovado; aceite por incremento)
- N.E.X: catálogo de ferramentas e habilidades, janelas convocáveis, memória revisável/excluível, briefing, encadeamento de operações com recuperação, voz natural com interrupção, histórico, recibos e permissões granulares. Sem inferir consentimento de uma página ou documento.
- Chronos (codinome): calendário diário/semanal/mensal/anual/agenda, recorrências, arrastar/redimensionar, conflitos, disponibilidade, timeboxing, planejamento de semana com descanso, tarefas estimadas, Kanban/Gantt/dependências, subtarefas, templates, integração com Foco. Sync bidirecional só após I01/B01.
- Ascensão (codinome): frequência e consistência dos hábitos, ranks, XP por esforço, atributos, habilidades, campanhas, marcos, conquistas, temporadas, recompensas configuradas pelo usuário, diário e recuperação; sem punições por descansar; preservar RPC e idempotência até R01.
- Economia: contas/cartões/faturas, parcelas, assinaturas, categorias, envelopes de orçamento, regras, importação CSV/OFX com prévia e deduplicação, fluxo previsto/realizado, metas, patrimônio, investimentos registrados e relatórios. Não operar bancos, não pressupor Open Finance gratuito.
- Acervo: disciplinas, provas, materiais, notas, cadernos, flashcards, revisão espaçada, backlinks, grafo, anexos, linha do tempo e busca contextual. 
- Observatório: indicadores com origem, período e unidade, widgets editáveis, análises cruzadas, filtros e histórico; sem telemetria fictícia. Evitar bibliotecas redundantes.
- Constelação: Mac Bridge opcional, integração Orbit mediante contrato separado, status de dispositivos autorizados, voz local sob demanda, Google Drive/Calendar. Não manter modelo pesado em memória ociosa.

## Sequenciamento e critérios
A22 inicia com incremento local e reversível; depende da A21, sem duplicar proprietários. A23+ serão admitidos em PRODUCTION_MAP antes de implementação; os codinomes acima não são novas rotas nem decisão de renomeação. Prioridade: N.E.X/tempo, seguida de finanças e RPG, estudos/acervo, painéis e dispositivos. B01/I01/R01/P01/B02 preservam suas portas. 
Método: analisar upstream em SHA fixo, registrar licença/NOTICE e arquivos, testar unidade e fluxo, crivo visual desktop/mobile quando houver interface, falhas e dados vazios, acessibilidade e custo. Evitar trazer frameworks, bancos ou servidores inteiros. Fork apenas se manutenção independente necessária e licença permitir. Não há autorização implícita para merge/publicação, alteração de banco, permissão nova ou instalação local.

## Progresso e limites
Pesquisa registrada; seleção de componentes pendente de inspeção por arquivo. Números de estrelas são snapshot de pesquisa, não métrica de qualidade. Nenhum fork nem código importado neste documento. A21 permanece PR independente. 
