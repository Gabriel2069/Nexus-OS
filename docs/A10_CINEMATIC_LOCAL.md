# A10 · N.E.X Cinematic e ponte Mac

Base: `1c8b7c1065f1790d4307a4764718f2d7fc2bae35`. Fronteira: N.E.X visual, comandos de consulta existentes, material comum, ponte local opcional. Não altera autenticação, Supabase, cotas, permissões Google ou progressão. Depende de A09; B01 bloqueia a validação autenticada de produção.

## Entrega em revisão

- Cockpit e conversa, seis instrumentos que chamam o parser local já existente.
- Núcleo orbital projetado com camadas, satélites e hélice; preserva pausa, estados, tema e dados reais do microfone.
- Conteúdo mais sólido, navegação óptica e menos blur nas superfícies comuns.
- Ponte Mac loopback, token aleatório de sessão, origem exata, sem servidor pago, sem shell arbitrário. Consulta por instrumento ou comando local de voz/texto de arquitetura, núcleos disponíveis, memória total/livre e uptime; abertura de quatro apps desativada por padrão e com confirmação na UI. Não é controle remoto, não envia dados à IA.

## Uso local

Com Node.js 22+ e o repositório atualizado, no Mac:
```sh
node scripts/nex-mac-bridge.mjs
```
A chave efêmera aparece no Terminal. Abra N.E.X, expanda Mac · Ponte local e cole a chave. Pode ser necessário permitir rede local no navegador. A ponte só escuta 127.0.0.1:41789. Para permitir a abertura de apps, encerre a ponte e execute `node scripts/nex-mac-bridge.mjs --allow-open`. Para Vite local, use `NEX_BRIDGE_ORIGIN=http://localhost:5173 node scripts/nex-mac-bridge.mjs`. Ctrl+C encerra o processo e invalida a chave. Não use túneis ou encaminhamento de porta.

Com a ponte pareada, diga ou digite “estado do Mac”, “abra a Calculadora”, “abra o Finder”, “abrir calendário do Mac” ou “abrir notas do Mac”. O roteamento é local mesmo com IA ativada, e a abertura exige confirmação na UI. Fechar a página N.E.X encerra o pareamento da página.

## Referências e limites

[ULTRON Orb UI](https://github.com/SAGAR-TAMANG/ultron-by-sagar-builds) (MIT), [JARVIS](https://github.com/adewaskar/jarvis) (MIT), [Liquid Glass React](https://github.com/rdev/liquid-glass-react) (MIT), [Super Productivity](https://github.com/super-productivity/super-productivity) (MIT) e o [Orbit Deck](https://github.com/Gabriel2069/phonebox). Na primeira rodada, adaptação autoral dos padrões sem dependências de terceiros; a adaptação posterior do código MIT de ULTRON está registrada abaixo. Three.js e reconhecimento de gestos ficam para medição específica; voz existente não perde as guardas. Não há claim de autenticação, ligação com Orbit ou compatibilidade de navegador testada em dispositivo físico.

## Aceite

- `npm run check`, incluindo testes da ponte de origem, autenticação, somente leitura, allowlist, CORS e gramática local Mac.
- Testar Mac físico e navegador com conexão/recusa/desconexão, abertura explicitamente autorizada, tela pequena, tema claro/escuro, movimento reduzido e comandos locais.
- Validar conta autenticada e conexões reais após resolver B01. Sem novas despesas. Próximas fronteiras: mais ferramentas Mac com proposta/confirmar, módulos produtivos e gamificação, sem promover antes de prova.

## A11 · Continuidade operacional

Briefing local por comando e instrumento, leitura de prazos, entradas, bloqueios, agenda restante, foco e sugestão baseada em regras. Todos os números se limitam aos dados carregados. Inbox com busca normalizada, ordenação, continuidade dentro do filtro e confirmação de descarte. Life RPG com atividade registrada dos últimos sete dias e filtros de conquistas/recompensas, sem alterar XP ou recompensas no banco. Testes unitários de briefing, data civil e exclusão de tarefas não executáveis. Validação visual e conta real continuam pendentes.

## Adaptação de código ULTRON e telemetria ampliada

O código de coordenadas de latitude e meridiano de [ULTRON Orb UI · revisão a65306f](https://github.com/SAGAR-TAMANG/ultron-by-sagar-builds/blob/a65306f5a9568655551ec27445f773f20273223a/lib/orbScene.ts) foi adaptado para Canvas2D em `src/lib/ultron-orb-geometry.ts` (licença MIT integral em [ULTRON-MIT.txt](licenses/ULTRON-MIT.txt)). O shell 3D projetado usa 17 caminhos pré-calculados, lotes de desenho por profundidade e o único loop existente, sem instalar Three.js/MediaPipe. Preserva movimento reduzido e pausa fora da tela. Telemetria do Mac adiciona CPU por delta de contadores, bateria por `pmset -g batt` com cache de 30 s, atualização automática opcional a cada 10 s apenas com painel aberto e página visível, e quatro apps adicionais na allowlist. As medidas não são diagnósticos de pressão de memória e não são enviadas ao servidor ou à IA pelo fluxo local. Teste unitário de geometria, CPU e parsing de bateria; validação no Mac físico permanece necessária.

## A12 · Adaptações adicionais e palco

Código adaptado, com avisos MIT completos e revisões fixadas:

- [JARVIS Orbits](https://github.com/adewaskar/jarvis/blob/9ae5ec846b6b20a17b2d264e699d6234c4284b23/src/scene/Orbits.tsx): integração de ângulo por delta de tempo e órbita inclinada; adaptado para marcadores Canvas2D. Não inclui acesso a arquivos ou imagens do bridge upstream. [Licença](licenses/JARVIS-MIT.txt).
- [Liquid Glass React shader utils](https://github.com/rdev/liquid-glass-react/blob/ac48eab18d1f7f444ae30002d240cae29c863a21/src/shader-utils.ts): funções SDF/smoothstep, mapa de deslocamento limitado e estático aplicado somente à iluminação decorativa do palco. Sem filtro de texto, fallback CSS, redução de transparência. [Licença](licenses/LIQUID-GLASS-MIT.txt) e [licença upstream Shu Ding](licenses/SHUDING-LIQUID-GLASS-MIT.txt).
- [Super Productivity budget](https://github.com/super-productivity/super-productivity/blob/fce500a8bf618f217cec38fa7ebdb83f4ba6e02e/src/app/features/schedule/map-schedule-data/get-tasks-within-and-beyond-budget.ts) e [merge de bloqueios](https://github.com/super-productivity/super-productivity/blob/fce500a8bf618f217cec38fa7ebdb83f4ba6e02e/src/app/features/schedule/map-schedule-data/create-sorted-blocker-blocks.ts): capacidade sem dupla contagem, política de prioridade estrita opcional, intervalos livres e missões fora da sequência. Política padrão de encaixe preservada. [Licença](licenses/SUPER-PRODUCTIVITY-MIT.txt).

Palco cinematográfico com núcleo ampliado, modo conversa protegido durante voz ativa, prateleira funcional das janelas existentes, seleção individual sem duplicar estado. Navegação com material mais neutro. Nenhum pacote instalado, nenhum novo serviço ou escrita de agenda. Testes unitários das três adaptações e regressão do planejador. Verificação visual em Mac, Safari/Opera e mobile segue obrigatória antes da validação de produção. Não equivale a uma implementação integral do Liquid Glass nativo Apple.

## A13 · Instrumentos e finanças

Adaptação da indexação de fluxo de [Actual Budget](https://github.com/actualbudget/actual/blob/d008ef94cf275a96b6bcab13a697a1fbf167a8f9/packages/desktop-client/src/components/reports/util.ts) para categoria, tipo, competência e estado em centavos inteiros (licença [MIT](licenses/ACTUAL-BUDGET-MIT.txt)). Relatório mensal selecionável, barras de saídas por categoria, filtros de busca/tipo/estado, paginação local e confirmação explícita antes de excluir. A consulta continua limitada a 120 lançamentos; saldo registrado não equivale a saldo bancário. Sem alteração de esquema, transferências ou contas bancárias. Respostas do N.E.X ganham cabeçalhos com ícones, estados de registros, barras do progresso manual, prioridade, rank e prazo localizados. Dados e ações permanecem sob contratos existentes. Teste unitário de competência, centavos e separação planejado/realizado; QA de conta real pendente.

## A14 · Integração Flight Deck

Observatório com cinturão de nove comandos, palco e transmissão, controles de contexto preservados em todos os modos completos. Registro de instrumentos testado contra parsers local e Mac. Recomendações de próxima ação compartilham os critérios de elegibilidade do planejador Super Productivity adaptado, excluindo projetos pausados/arquivados/ausentes. O redesenho altera os 15 proprietários de página e material comum, sem remover funcionalidades. Para avaliação local sem conta: `VITE_NEXOS_DEMO=true npm run dev -- --host 127.0.0.1`. Demo explicitamente fictícia; sem validar Supabase ou Mac físico. Não publicar por esta instrução.

## A15 · Reconstrução compositiva

Modificações de estrutura React nas páginas de Agora, Hoje, Projetos, Missões, Calendário, Inbox, Foco, Finanças, Life RPG, Rotinas, Estudos, Insights, Revisão, Section e Tutorial e no ExecutionWorkbench compartilhado. N.E.X mantém palco A14. Sem mudança de esquema ou integração. Filtros das áreas contextuais operam só sobre os registros carregados; os módulos auxiliares não ganham falsa persistência. A inspeção de navegador continua requisito antes de produção.

A15 prova em navegador: workflow Flight Deck visual evidence em runner padrão público, ferramenta temporária fora do lockfile, modo demo isolado de rede externa, 21 destinos em desktop/mobile e cinco telas em tema claro. Artefato de capturas e relatório de geometria/erros com retenção de um dia. Não usa dados reais nem valida integrações. Capturas não substituem crivo humano.
