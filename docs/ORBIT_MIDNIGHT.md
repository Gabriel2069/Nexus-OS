# Orbit · Midnight System

Decisão do usuário em 13/12/2026: NexOS passa a Orbit, N.E.X passa a ORB; extensão principal do ecossistema Orbit Click/Deck, preservando o universo espacial. [Referência canônica](https://github.com/Gabriel2069/Oficina/blob/26ee4406e0e1443529bc88c8aa98548269f13ca1/docs/identidade/orbit-midnight/README.md). Base ab9686a0caffa95eefb4dc4e30e5a43cb21d9d69. IDs O01/O02.

## Nesta revisão

- Navegação direta e agrupada para todos os destinos, ORB fixo no rodapé; busca e ações existentes.
- Painel ORB responsivo em Agora, Hoje e Projetos com contagens reais da workspace e acessos existentes; sem indicadores inventados ou novas chamadas de IA.
- Núcleo óptico SVG estático substitui desenho contínuo do holograma nesta superfície, mantendo o contrato de estado e ref; profundidade simulada, não render 3D.
- Paleta Midnight, Glacier, materiais e transições no proprietário CSS existente; aparência clara, preferências e movimento reduzido preservados. Home e portfólio reorganizados nos respectivos proprietários.
- Nomes e marca principais, PWA e abertura; IDs técnicos, nomes de componentes, arquivos, chaves de armazenamento, /nex e /api/nex preservados para não quebrar dados e integrações. Revisão editorial dos demais textos, ícones PNG de instalação iOS e acabamento individual de todos os módulos ainda pendentes.

## Desktop

O app nativo é um cliente WebKit do serviço existente https://nexos.gtadeusz.workers.dev, não uma cópia offline da base nem um servidor adicional. Não muda domínio, autenticação ou APIs. O DMG candidato abre a versão efetivamente implantada nesse endereço; o revisual só aparece nele após integrar e publicar o frontend. OAuth em navegador externo e retorno de sessão, notificações, voz, bridges locais e estado autenticado precisam de teste físico. Nenhuma permissão nativa adicional concedida automaticamente. Assinatura ad hoc, sem notarização paga. A CI verifica pacote universal e disponibiliza artefato candidato; release final requer validação e autorização. Custo adicional R$0.

## Crivo

Verificação de regressão existente (npm run check), renderização desktop/mobile e fluxo de sessão; macOS: compilação, assinatura, DMG e teste de abertura. Não afirmar que estas provas passaram antes de consultar resultados.

## O03 · Estações interativas

Mapa de 24 horas com intervalos reais, faixas para simultaneidade e seleção acessível; portfólio alternável entre órbitas e lista, com o mesmo inspector; painel contextual recolhível em desktop com briefing calculado pelo motor local existente; núcleo com calibração finita e estados de escuta, fala e execução. Corrigido argumento isPlanar do gerador de ícone; testes de navegação atualizados para a UI direta e cor de abertura atual. Rodada anterior: check funcional aprovado, CI visual falhou em dois seletores/contrato de animação antigos e DMG falhou no gerador de ícone. Nova validação pendente. Sem alterações de dados ou produção.

## O04 · Material óptico e constelação de trabalho

Port direto da gramática SwiftUI congelada do Click 1.5.2 para CSS: aro de quatro paradas, reflexão de canto, faces de conteúdo/estrutura distintas, cápsulas, borda de seleção e pressão 0,985/0,86. Sem filtro contínuo; fallback de transparência reduzida. Ícones de navegação e título são pictogramas reais do módulo, não códigos numéricos. Relógio de Agora com aro óptico e leitura real de hora/eventos. Portfólio recebe mapa interativo de até 12 projetos filtrados, anéis de progresso, índice sincronizado e inspector original; posição é organização espacial, não métrica. Mantém todos os projetos na lista. Base 91b59323d2f5d1895d0421d36e45842f85c2438f: três pipelines aprovados e DMG candidato disponível como artifact 16708707634. Nova rodada ainda exige CI e inspeção visual. Produção não alterada; cliente macOS abre serviço HTTPS implantado.

## O05 · Atualizador nativo

Port do atualizador Click (7d24ee2) para o bundle io.github.gabriel2069.Orbit e releases estáveis do repositório Nexus-OS. Verificação diária enquanto aberto, comando manual, opção de desligar, confirmação antes da instalação, sem cache, SHA-256 da API ou manifesto autenticado, tamanho e identidade/assinatura do app. Helper com restauração do bundle anterior em falha de substituição; sem sudo. Conserva o mesmo bundle ID, armazenamento WebKit e preferências; não garante continuidade OAuth sem teste físico. Versão 0.3.1 exige uma última instalação para quem tem 0.3.0 sem atualizador. CI de release cria draft, verifica assets e só então promove a estável; não substitui release publicada. Ad hoc não equivale a notarização Apple. Sem alterações de produção web. Validação de instalação entre versões pendente.

## O06 · Estações e material avançado

Referências reabertas: Deck 15abd05, extras/ORBIT-MIDNIGHT-FINISH.md e android/app/src/main/assets/www/orbit.css; matriz Click 1.5.2. Repositório Orbit-Link não localizado pelo nome, portanto nenhuma alegação de comparação direta com Link. Nova composição de Agora com módulos de execução ópticos e dados reais, anéis de progresso individuais, títulos simplificados, superfícies com órbitas de luz estáticas e favoritos em tiles. Painel contextual ORB abre como superfície flutuante em janelas médias, evitando estreitamento do conteúdo; em telas largas continua acoplado. Seleção e ícones da sidebar, barra de favoritos, divisórias, diálogos e feedback óptico refinados. Sem novos serviços/loops ou alteração de dados. Revisão visual final e deploy permanecem pendentes.

## O07 · Composição e elementos autorais

Inspeção real de seis capturas desktop de f9b1029 (artifact 16708589463, run 49193322064). Identificados: relógio sem leitura por sobreposição do SVG, hero desproporcional, toolbar comprimida e excesso de uniformidade nas telas. Reorganizada toolbar em dois níveis preservando ações e favoritos; reduzido hero e corrigida camada de leitura; módulos operacionais acima da trajetória no desktop. Cinco elementos SVG próprios (agenda, finanças, foco, projetos e hoje) com silhuetas distintas e materiais compartilhados, integrados aos cabeçalhos funcionais, não métricas fictícias. Revisão editorial do ORB. Referência externa de princípios: https://ifdesign.com/en/winner-ranking/project/cleanmymac-by-macpaw/767264 e https://cleanmymac.com/; sem copiar assets proprietários. Removido !important introduzido na O06, que excedia o limite 82 no check:foundations; não alterado o teste. Nova revisão requer CI e comparação das capturas. Produção web permanece separada.

## O08 · Instrumentos e composição funcional

Capturas reais O07 consultadas: artifact 16709701646, run 49194059645. O07 check geral aprovado; confirmou relógio legível e cabeçalhos autorais. Identificados foco com controles abaixo da dobra e cockpit ORB comprimido em três colunas. O08 introduz mostrador SVG óptico de progresso real (sem relógio adicional), controles do foco ao lado em desktop e abaixo em mobile; ORB em duas colunas com conversa ampliada e instrumentos secundários, mantendo comandos/voz/contexto e consentimentos; mapa interativo de projetos sobe antes dos indicadores gerais. Não altera backend, persistência, temporizador ou integrações. Validação O08 pendente, produção ainda não integrada.

## O09 · Instrumentos de dados

Base O08 c352ce4, verificação geral e visual aprovadas. Implementados fluxo financeiro radial de entradas/saídas realizadas e trajetória acumulada em degraus, com seleção de dia e valores exatos em centavos; histórico de foco de sete dias e fita de sessões concluídas por dia de início, com seleção; rede de execução por vínculo real project_id, estados e abertura de missões, constelação com tamanho por prioridade. Gráficos refletem somente registros carregados (finanças até 120), não saldo bancário ou dependência inferida. Sem alterações de backend, persistência, serviços ou temporizadores. Nova CI e inspeção visual pendentes. Produção web não integrada nesta rodada.

## O10 · Atlas temporal e contexto ORB

Base O09 d907e37: verificação geral, visual e macOS concluídas com sucesso. O10 adiciona atlas de ocupação da semana selecionada com três períodos, seleção vinculada ao inspetor de dia e navegação semanal; cálculo reutiliza calendarCapacity e exclui opcionais/eventos longos, sem somar sobreposições. ORB ganha instrumento de contexto local com as quatro leituras existentes, ações em cápsulas ópticas e palco com geometria estática própria. Preservados comandos, consentimentos, temporizadores e contratos. Nenhuma pontuação de pressão inventada; porcentagens são tempo ocupado nos períodos explicitados. Sem novas consultas externas, permissões ou serviços. O10 requer verificação e inspeção renderizada; publicação web continua pendente.

Complemento O10: legenda de intensidade correspondente à codificação real de cada célula; smoke test integrado à prova visual existente verifica 21 células, seleção, data na URL e retorno à leitura do dia. Execução pendente.

## O11 · Evolução, rituais, aprendizagem e leitura temporal

Base O10 1106398 com checks geral e visual aprovados. Constelação de atributos interativa ligada ao inspetor original (XP do nível atual, sem pré-requisitos inventados), percurso diário de rotinas por período cadastrado e etapas reais, instrumento Recall com distribuição e seleção de disciplinas do acervo local, trajetórias sincronizadas de XP e foco com escalas independentes e seleção do dia. Sem mudança de regras de XP, resgate, revisão espaçada, consultas externas ou persistência. Verificação O11 pendente. Frontend continua em branch de revisão.

## O12 · Acabamento transversal

Base O11 64cef13, checks geral e visual aprovados. Corrige a fronteira dos portais fora de .atlas-shell por classe do proprietário ModalSurface, sem modificar isolamento, foco, Escape ou descarte. Material óptico para busca, captura, perfil, notificações e janela ORB quando usa ModalSurface; cinco ilustrações vetoriais próprias de estado, busca vazia com reset, atalhos visuais, inputs, controles, inspetores e dock mobile. Animação de janela 260ms, pressão 100ms, spinner finito, movimento/transparência reduzidos. Nenhuma alteração de dados, permissões ou backend. Inspeção e CI O12 pendentes; produção web ainda separada.

## O13 · Coesão artística das estações

O12 3ecb700: checks geral, visual e macOS aprovados. Inspeção da prancha de 21 capturas desktop (run 49197669403, artifact 16711196734): entradas de estações sem elementos próprios, contraste de acabamento e nomenclatura antiga no tutorial. O13 estende a coleção de silhuetas ópticas originais a Estudos, Rotinas, Insights, Inbox, Missões, Planejamento, Tutorial, Revisão e cinco áreas contextuais; ilustrações são decorativas, não métricas. Cabeçalhos compactos, controles responsivos e texto de tutorial Orbit. Sem alterar contratos, serviços ou dados. CI e revisão renderizada O13 pendentes; publicação web não efetuada.

## O14 · Núcleo e observatório

Base O13 53f10ea, três pipelines aprovados. Inspeção de capturas Agora e ORB em claro/escuro, run 49198269466 artifact 16710548819: hero largo com área ociosa e operações abaixo da dobra, núcleo esférico simples. Refeito SVG ORB com casca óptica, reflexão, iluminação especular, faixa refrativa e órbitas dianteiras/traseiras, preservado caminho do asset em toda a família. Estado segue o processamento real, sem novos loops. Observatório reorganizado em duas colunas quando o container permite, operações compactas ao lado e atlas abaixo; botão de agenda no mostrador e validação de intervalos do relógio. Texto de estado evita redundância. Nenhuma alteração de serviços/dados. O14 requer CI e comparação renderizada; produção web não integrada.

## O15 · ORB Holographic / Jarvis

Base O14 02afca8: checks geral, visual e macOS aprovados. Direção autorizada: painel futurista holográfico, esfera O14 preservada. Central com bancos de telemetria e diagnóstico, núcleo central e canal de conversa/comandos em zonas separadas, modo Palco ampliado e modo Conversa preservado. Telemetria: ocupação 07–22h por união de intervalos obrigatórios, série de foco real de sete dias, agenda, prazos, inbox, projetos, check-in disponível, configuração de provedores (não disponibilidade medida), fase real, janelas e recomendação determinística. Não inventa latência, atividade de IA ou percentuais de sistema. Sem novas consultas, permissões, temporizadores ou loops gráficos; usa relógio existente e memoização por minuto. HUD escuro intencional dentro dos dois temas para preservar contraste holográfico; mobile em zonas empilhadas. Controles existentes e aprovações permanecem. CI e revisão renderizada O15 pendentes; frontend ainda na branch de revisão.

## O16 · ORB immersive field

Base O15 9e07638 com três pipelines aprovados. Feedback explícito: excesso de módulos permanentes, esfera deve ocupar o centro e instrumentos emergir sob demanda. O16 remove bancos fixos do campo inicial; telemetria/diagnóstico/contexto acionados por controles orbitais, conversa recolhível e reaberta ao chegar nova mensagem, entrada e comandos sempre acessíveis. Esfera O14 preservada, geometria de campo estática e foco visual dominante. Reutiliza NexDesktop/NexWindowFrame para respostas e aprovações modeless, novas janelas iniciam lateralmente em telas largas com entrada direcional finita; mantém arrasto, resize, restauração, estado dos formulários e permissões. Sem novas chamadas ou motores, nenhum autoenvio ou execução sem aprovação. Modo Conversa e compact preservados. Smoke test integrado verifica abertura e recolhimento de setores. CI e inspeção renderizada pendentes; produção ainda não integrada.

## O17 · Centering and ambient readouts

O16 0defa4f: três pipelines aprovados; inspeção da captura desktop do artifact 16714780634, run 49205175662, confirma campo vazio à direita e esfera presa na coluna esquerda. Causa no cascade: seletor de layout cockpit antigo mais específico que O16. Corrigido escopo de O16, núcleo explicitamente ocupa a largura útil e palco mantém alinhamento central sem deslocar ao abrir setores. Quatro leituras abertas na geometria do palco: ocupação real 07–22h, foco de sete dias, prazos/bloqueios e conexões/janelas. Sem novos cards, chamadas ou timers; abrem setores existentes. Mobile: leituras fluem abaixo do núcleo. Altura desktop reduzida para priorizar entrada de comando. Smoke test agora exige desvio horizontal inferior a 3px e quatro leituras. O17 pendente de CI e captura renderizada; produção não integrada.

## O18 · Holographic motion / acabamento final candidato

O17 d753927: checks geral e visual aprovados; captura desktop artifact 16714802029 confirma núcleo centralizado e quatro leituras abertas. O18 preserva esfera e dados; duas camadas vetoriais contrarrotativas, varredura angular, velocidades/cores distintas por estado real, pulso finito e resposta à energia de voz já existente. Animação exclusivamente na central imersiva, pausada fora de vista/documento oculto, controle explícito de pausa, movimento reduzido desativa as camadas. Sem timers novos, WebGL, canvas, chamadas ou permissões. Ajuste de altura para antecipar canal de comando. Smoke test de movimento, pausa, retomada e reduced-motion incorporado à prova existente. Candidato final aguardando CI e renderização; integração de produção ainda não realizada.

## O19 · Fechamento editorial e material

Base O18 75a4671: checks geral, visual e macOS aprovados; prova de movimento/pausa/redução aprovada. Prancha das 21 estações desktop (run 49206332387, artifact 16714387609) revisada: contraste e hierarquia de cabeçalhos, divisórias, estados vazios e referências antigas de marca. Refinados materiais existentes, iluminação cromática por estação, reflexo/sombra das ilustrações, hierarquia de títulos, linhas de separação, seleção e foco da barra de navegação, teclas de atalho. RPG sem atributos passa a usar leitura compacta e informativa; mapa populado permanece intacto. Corrigidas referências textuais antigas em SectionPage e NexReadout, sem renomear dados do usuário, rotas, IDs ou contratos. ORB holográfico e composições aprovadas preservados. Sem novos serviços, timers ou !important. O19 exige verificação geral e prova visual existente; publicação não efetuada nesta rodada.

## O20 · Assinatura final chapada

O19 a11a189: checks geral, visual e macOS aprovados. Usuário aprovou expressamente Orbit-Flat.svg e Orbit-Flat-Simbolo.svg; substituição das assinaturas web com geometria e cores sólidas exatas, derivados Apple Touch e construção equivalente do ICNS. Versão nativa 0.3.2 para distribuição pelo atualizador existente. Sem alteração da esfera ORB, interface, dados, permissões ou serviços. Assets originais permanecem no histórico Git. Verificações do commit O20 ainda pendentes.

## O21 · Ajustes gerais

Base O20 e61426a: três checks aprovados. Pedido: botão de ajustes do aplicativo. Central única com Geral, Aparência, ORB e conexões, Atualizações e Sobre; usa ModalSurface/useOverlay, preferências reais, atalhos existentes, perfil e conexões originais. Tema direto e movimento holográfico persistente no AppearanceProvider, sem duplicar controles. Cliente nativo 0.3.3 acrescenta menu Ajustes (Cmd+,) e canal restrito à origem HTTPS principal para consultar versão/preferência e acionar o atualizador existente; nenhuma execução genérica, credenciais ou permissões novas. Browser oferece versão web e link oficial. Verificação visual existente cobre seleção de tema, navegação, movimento e captura da janela. Publicação web e validação física no Mac permanecem pendentes.

## O22 · Recuperação de atualização

PR #55 integrada c8aece7; Verify e Workers Builds da main aprovados. Relato do usuário: atualização não aparece. Repositório renomeado para Gabriel2069/Orbit: validação literal do endereço legado no atualizador impede aceitar o asset novo após redirecionamento. Corrigida a URL oficial sem afrouxar verificação de integridade, assinatura ou versão. Botão textual Atualizar Orbit em todas as estações, abre diretamente Atualizações; ausência de ponte nativa informada explicitamente. Toolbar nativa com Atualizar e Ajustes independente do carregamento web, versão 0.3.4, release somente a partir da main. Não é possível retroinstalar a ponte em binários antigos via página web. Correção emergencial na main, autorização do usuário para publicação, CI e disponibilidade do release ainda a confirmar. Sem serviços pagos.

## O23 · Crivo 06 no ícone nativo

Base `c424cd430344750f4f6a01784a2087ecadf7aa67`, vetores oficiais aprovados no Crivo 06. Run 49215591194 compilou com sucesso, mas não publicou uma atualização porque o Info.plist continuava em 0.3.4. O gerador nativo ainda utilizava as cores e espessuras de O20. Atualizado MakeIcon.swift para reproduzir o SVG oficial: anel 110, órbita 58, degradês diagonais, satélite e fundo preservados. Versão 0.3.5 (build 6) para a distribuição existente. Sem alteração no atualizador, bundle ID, dados, permissões, assinatura ou interface web. A publicação dependerá do gate existente de build universal, ICNS, assinatura, DMG, ZIP e hashes. Validação física no Mac permanece pendente.

## O24 · Peso óptico do símbolo Orbit

Feedback do titular após a instalação 0.3.5: símbolo mais pesado que a família. Revisão localizada: anel 110 → 90, órbita 58 → 48, sem mudar geometria central, satélite, paleta ou fundo. SVGs oficiais e gerador ICNS sincronizados; 0.3.6 (build 7). Preserva atualizador e dados. Aceite físico pendente.

## O25 · Ícone de aplicativo transparente

Pedido explícito do titular: remover somente o fundo do ícone Orbit, como nos demais aplicativos. O SVG público é agora idêntico ao SVG de marca; MakeIcon.swift deixa o canvas transparente e verifica os quatro cantos de cada raster antes de gerar o ICNS. Geometria, espessura 90/48, cores, dimensões e atualizador preservados. 0.3.7 (build 8). Publicação e validação física pendentes.
