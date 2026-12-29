# Solaris City • Maré Alta

Um jogo 3D original de ação em terceira pessoa, em português e para um jogador. Caio chega à cidade para ocupar a casa da avó. Uma ordem de despejo o coloca entre o grupo do Cardume, a construtora Áurea e os jornalistas da Rádio Várzea.

## Jogar sem instalar

Extraia o ZIP. Abra **dist/index.html** com dois cliques em um computador com teclado, mouse, WebGL 2 e aceleração gráfica. O arquivo contém o jogo inteiro e funciona offline. Use um navegador atualizado. A primeira inicialização compila os shaders e pode levar alguns segundos.

1. Clique em **Iniciar jogo** e avance as falas com Enter. Esc pula a introdução.
2. Siga pelo calçadão até o losango amarelo, a cerca de 21 metros. Use E para falar com Téo.
3. Volte até o esportivo turquesa. Aproxime-se da porta e pressione F. Dirija pela orla até o círculo amarelo. Freie, saia com E e recolha o aviso na casa azul.
4. Em qualquer missão, M abre o mapa e J permite reiniciar a missão ou escolher uma atividade. Ao terminar a campanha, a cidade fica disponível para exploração.

O mouse controla a câmera. Se o navegador pedir permissão para capturá-lo, permita. Se a captura não estiver disponível, mova o ponteiro sobre o jogo. Esc abre a pausa. Ao perder o foco da janela, o jogo pausa.

## Comandos

| Tecla | A pé | No veículo |
| --- | --- | --- |
| W A S D | Mover | Acelerar, virar, frear e dar ré |
| Shift / X | Sprint / andar devagar | |
| Espaço | Pular | Freio de mão |
| E | Interagir, conversar ou entrar | Sair abaixo de 25 km/h |
| F | Entrar no veículo próximo | |
| Mouse direito / esquerdo | Mirar / atacar | Mirar / disparar com arma equipada |
| 1 / 2 / 3 | Punhos / Faísca 9 / Raio K | Selecionar equipamento |
| R | Recarregar | Recarregar |
| C / T | | Alternar câmera / estação de rádio |
| Tab | Inventário, roupa, cura e reparo | Inventário e reparo |
| M / J / Esc | Mapa / missões / pausa | Mapa / missões / pausa |

Os símbolos no mapa indicam o objetivo em amarelo, veículos pessoais em verde, inimigos em vermelho e polícia em azul. Clique em um comércio ou no mapa para definir uma rota. Limpe a rota manual para voltar a seguir a missão. As estrelas ficam azuis quando a polícia perde você de vista. Mantenha distância e saia do campo de visão para perder a procura.

Nas lojas, entre pela porta e use E junto ao diamante verde. Na Pista é possível retirar veículos próprios, comprá-los, reparar e pintar o veículo retirado. O apartamento no Maré rende $150 por missão, com retirada no hotel. Há cinco caixas escondidas, além de eventos de carteira perdida que aparecem com um ponto de interrogação.

## Salvamento

Há uma partida por origem e perfil de navegador. **Esc → Salvar partida** grava manualmente. O salvamento automático ocorre a cada 20 segundos de jogo, nas transições da campanha e nas compras. **Continuar** recupera o progresso. Iniciar nova partida pede confirmação e substitui a anterior.

Mantenha o HTML no mesmo caminho e use o mesmo navegador. O armazenamento local de arquivos pode variar conforme as permissões. Uma janela privada, a limpeza de dados ou a troca entre arquivo local e servidor podem tornar o progresso indisponível. O jogo recria o trânsito e os pedestres ao carregar. A posição e o estado dos veículos próprios e do veículo em uso são salvos. Configurações ficam em uma chave separada.

## Desenvolvimento

Use Node.js 22 ou posterior com npm. Os comandos são executados na raiz do projeto.

```sh
npm install
npm run dev
npm run build
npm run preview
```

O servidor de desenvolvimento abre o navegador. Para gerar a versão portátil basta usar o comando de build. O Vite incorpora JavaScript, CSS, fontes e o WebAssembly do Rapier no arquivo dist/index.html. O index.html da raiz é a entrada de desenvolvimento.

| Módulo em src | Responsabilidade |
| --- | --- |
| main, session, input | Loop, transições, controles, persistência |
| world, atelier, terrain, coast, sky | 64 setores, seis regiões, texturas, iluminação, mar e clima |
| models, motion, physics | Personagens articulados, modelos de veículos, câmera e Rapier |
| fleet, navigation, people, combat | Direção, trânsito, rotas, NPCs, polícia, danos e equipamentos |
| story, economy | Prólogo, 15 capítulos, 20 atividades, ramificações e lojas |
| ui, icons, style, map | Menus, indicadores, inventário e GPS |
| sound | Música adaptativa, três rádios e efeitos sintetizados por Web Audio |

Modelos, texturas, identidade visual, diálogos e composições foram criados para o projeto. A música é gerada em tempo real por código, sem amostras de terceiros. As licenças de Three.js, Rapier e das famílias tipográficas estão em THIRD-PARTY.txt e na build.

## Verificação

```sh
npm test
npx playwright install chromium
npm run smoke
npm run campaign
npm run campaign:alternate
npm run activities
```

Os testes unitários cobrem objetivos, decisões, retomada, animações, movimento, câmera e colisões. O teste de integração usa teclado e interface com população normal e configura cenários de lojas e polícia pelo código de teste. Para reproduzir os percursos, os testes de campanha executam a simulação acelerada no Chromium com tráfego civil e pedestres aleatórios desligados. Eles enviam comandos de jogo, controlam a direção da câmera e pulam os diálogos. Os confrontos, a polícia, os prazos e as colisões continuam ativos. Os dois percursos principais tomam decisões opostas. Cada atividade é testada separadamente, com o carro estacionado próximo ao início.

O teste do HTML local usa `node tests/platform.js chromium` após o build. Para Firefox, instale o navegador de testes com `npx playwright install firefox` e execute `node tests/platform.js firefox`. Para Edge, use `node tests/platform.js edge` com Edge já disponível. As variáveis CHROME_PATH e EDGE_PATH permitem apontar para executáveis locais. Esses pacotes são opcionais para desenvolvimento e testes.

## Escopo

Esta versão tem uma cidade compacta, estilizada em low poly, com ruas em grade e relevo plano. Dez estabelecimentos têm interior acessível. O mar, a marina e a roda-gigante são cenográficos. Alguns elementos decorativos pequenos não têm colisão. A condução é arcade, com colisões físicas, aderência lateral e danos simplificados. Os NPCs usam estados locais e podem encontrar dificuldades no trânsito. As cenas são dirigidas pela câmera do jogo com diálogo escrito e sem dublagem. A mira tem assistência horizontal. As atividades reutilizam mecânicas de direção, entrega, exploração, combate e fuga.

Em computadores mais lentos, abra Configurações e reduza a qualidade, a quantidade de veículos ou os pedestres. A opção adaptável ajusta a resolução, a distância de detalhes e as sombras conforme a taxa de quadros.

## Registros da entrega

A pasta qa contém as saídas de validação. alpha e beta registram os dois percursos completos. sides registra as vinte atividades. smoke contém uma amostra curta na RTX 3060, em 1366 × 768, com trânsito e pedestres. A amostra mede cerca de 60 FPS durante quatro segundos, sem garantir o mesmo desempenho em toda a cidade ou em outros computadores. O registro platform cobre Firefox e Edge antes da adição dos colisores de rua. O áudio foi testado por sinal digital, sem avaliação auditiva.
O registro platform-final cobre a versão final no Chromium e no Firefox.
