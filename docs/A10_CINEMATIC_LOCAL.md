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

[ULTRON Orb UI](https://github.com/SAGAR-TAMANG/ultron-by-sagar-builds) (MIT), [JARVIS](https://github.com/adewaskar/jarvis) (MIT), [Liquid Glass React](https://github.com/rdev/liquid-glass-react) (MIT), [Super Productivity](https://github.com/super-productivity/super-productivity) (MIT) e o [Orbit Deck](https://github.com/Gabriel2069/phonebox). Nesta rodada, adaptação autoral dos padrões, sem transplante de código ou dependências de terceiros. Three.js e reconhecimento de gestos ficam para medição específica; voz existente não perde as guardas. Não há claim de autenticação, ligação com Orbit ou compatibilidade de navegador testada em dispositivo físico.

## Aceite

- `npm run check`, incluindo testes da ponte de origem, autenticação, somente leitura, allowlist, CORS e gramática local Mac.
- Testar Mac físico e navegador com conexão/recusa/desconexão, abertura explicitamente autorizada, tela pequena, tema claro/escuro, movimento reduzido e comandos locais.
- Validar conta autenticada e conexões reais após resolver B01. Sem novas despesas. Próximas fronteiras: mais ferramentas Mac com proposta/confirmar, módulos produtivos e gamificação, sem promover antes de prova.

## A11 · Continuidade operacional

Briefing local por comando e instrumento, leitura de prazos, entradas, bloqueios, agenda restante, foco e sugestão baseada em regras. Todos os números se limitam aos dados carregados. Inbox com busca normalizada, ordenação, continuidade dentro do filtro e confirmação de descarte. Life RPG com atividade registrada dos últimos sete dias e filtros de conquistas/recompensas, sem alterar XP ou recompensas no banco. Testes unitários de briefing, data civil e exclusão de tarefas não executáveis. Validação visual e conta real continuam pendentes.
