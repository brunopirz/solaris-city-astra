// All positions are in world metres, with north toward -Z. Missions describe
// intent; simulation supplies one frame of input, the map and HUD read current().
const make = (title, contact, reward, intro, steps, ending, alternateEnding) =>
  ({ title, contact, reward, intro, steps, ending, alternateEnding })

const point = (type, radius) => (x, z, text, message, extra) =>
  ({ type, x, z, text, radius, message, ...extra })

const talk = point('talk', 3.5)
const use = point('use', 3.5)
const go = point('go', 6)
const drive = point('drive', 10)
const stop = (x, z, text, message, limit) =>
  drive(x, z, text + ' · Pare na marca', message, { maxSpeed: 3.5, limit })
const fast = (x, z, text, limit) =>
  drive(x, z, text + ' · Mín. 36 km/h', 'Marca registrada.', { minSpeed: 10, limit })
const fight = (x, z, count, text, message) => ({ type: 'fight', x, z, count, text, message, radius: 24 })
const escape = (x, z, heat) => ({
  type: 'escape', x, z, heat, text: 'Despiste a polícia', message: 'Você saiu do radar.'
})
const decide = (x, z, text, ...options) => ({
  type: 'choice', x, z, text, options, radius: 3.5, message: 'Decisão tomada.'
})
// Keep the default route readable by the map even before a decision is made.
const fork = (id, primary, alternate) => ({ ...primary, dependsOn: id, alternate })

const campaign = [
  // 0 · Prólogo
  make('Maré de chegada', 'Téo', 350, [
    'Caio — Desci do ônibus com uma mala e a chave da casa que minha avó me deixou.',
    'Téo — Primo, guarda a chave. Tem uma ordem de despejo na porta.'
  ], [
    talk(370, 39, 'Fale com Téo no calçadão', 'Téo — Pega meu carro ali atrás. A casa fica ao norte.'),
    drive(365, -95, 'Entre no carro com F e siga pela orla', 'Caio — A tinta azul ainda é a mesma.'),
    use(370, -111, 'Saia com E e recolha o aviso de despejo')
  ], 'A construtora Áurea comprou a quadra. Caio tem sete dias para contestar.'),

  // 1
  make('Frete por fora', 'Téo', 450, [
    'Téo — Um advogado cobra caro. Conheço um cara que paga em espécie.',
    'Caio — E o que eu levo?',
    'Téo — Envelopes. A turma do Cardume só pergunta se chegou.'
  ], [
    use(280, -119, 'Retire o envelope na entrada de serviço', 'O envelope traz o selo da Áurea.'),
    drive(94, -42, 'Faça a entrega em Downtown', 'Téo — Procura o Nilo na esquina.', { limit: 120 }),
    talk(100, -26, 'Entregue o envelope a Nilo')
  ], 'Nilo — Sua rua vale uma fortuna. Quer saber quem assinou a venda?'),

  // 2
  make('Caixa 041', 'Nilo', 700, [
    'Nilo — Roubaram uma caixa nossa no porto. Papelada da Áurea. Traz pra mim.',
    'Caio — E se os caras ainda estiverem lá?',
    'Nilo — Abre o inventário e escolhe uma boa resposta.'
  ], [
    drive(-230, 86, 'Chegue ao porto com um veículo', 'Nilo — Dois vigias do grupo Ferrão. Cuidado.'),
    fight(-261, 90, 2, 'Derrote os dois vigias do Ferrão', 'O acesso ao lote está livre.'),
    use(-280, 117, 'Abra a caixa 041', 'Caio — É a assinatura da minha avó. Do mês passado.'),
    escape(-280, 117, 1),
    talk(-169, 204, 'Mostre o contrato a Nilo')
  ], 'Caio — Ela morreu há três anos, Nilo. Quem assinou isso?'),

  // 3
  make('Frequência pirata', 'Bia', 520, [
    'Bia — Aqui é a Bia, da Rádio Várzea. O Téo me contou da sua avó.',
    'Caio — Quantas casas têm a mesma história?',
    'Bia — Vamos perguntar. Me ajuda a colocar a rádio no ar.'
  ], [
    talk(-32, 190, 'Procure Bia em Little Havana', 'Bia — Liga os dois repetidores.'),
    use(11, 233, 'Ligue o repetidor da praça', 'Bia — Testando, um, dois…'),
    use(79, 296, 'Ligue a antena do bairro', 'O telefone da rádio começa a tocar.'),
    go(126, 278, 'Confira o sinal no fim da rua')
  ], 'Bia — Quarenta e sete contratos. Todos no mesmo cartório de Rich Hills.'),

  // 4 · The owner of the duplicate gives access to a different contact in 5.
  make('Papel carbono', 'Bia', 800, [
    'Bia — O cartório guardou uma cópia do livro no arquivo externo.',
    'Nilo — A rádio faz barulho. O Cardume te põe dentro da festa do dono da Áurea.',
    'Caio — Só tenho uma cópia. Pra quem vai?'
  ], [
    drive(-265, -31, 'Encontre o arquivo em Rich Hills', 'O cartório já fechou.'),
    use(-280, -49, 'Retire o livro do arquivo', 'Há um convite para a festa entre as folhas.'),
    decide(-280, -49, 'Escolha quem recebe o livro', 'Confiar na Bia', 'Fazer negócio com Nilo'),
    fork(4, talk(55, 169, 'Entregue o livro à Rádio Várzea'),
      talk(-169, 33, 'Leve o livro ao Cardume'))
  ], 'Bia — Minha fonte trabalha no bufê da festa. Fala com a Lia.',
  'Nilo — O manobrista da festa é dos nossos. Procura o Dico.'),

  // 5
  make('Pulseira branca', 'Téo', 900, [
    'Téo — Bento Lins, dono da Áurea, vai anunciar um resort hoje.',
    'Caio — A entrada do resort fica na sala de casa.',
    'Téo — Acha a gravação do discurso. Quero ouvir o que ele prometeu aos investidores.'
  ], [
    fork(4,
      talk(-226, -100, 'Pegue a pulseira com Lia no bufê', 'Lia — Diz que veio buscar as sobras.'),
      talk(-316, -80, 'Pegue a pulseira com Dico na garagem', 'Dico — A vaga do patrão está livre.')),
    go(-301, -169, 'Chegue à entrada dos convidados', 'Bento — Esta cidade nasceu para o turismo!'),
    use(-260, -139, 'Copie o áudio da mesa de som', 'Uma voz ao fundo pede que apaguem a gravação.'),
    drive(-93, -135, 'Saia de Rich Hills de carro', null, { limit: 105 })
  ], 'Bento, na fita — O pessoal do Ferrão entrega a praia limpa até sexta.'),

  // 6
  make('Onda verde', 'Téo', 1000, [
    'Téo — Tem uma viatura do Bento na porta da rádio. A Bia precisa sair.',
    'Caio — As câmeras da avenida ainda mandam alerta de corrida?',
    'Téo — Passa voando na frente de duas e eles vão atrás de você.'
  ], [
    stop(-55, 4, 'Alinhe na avenida central', 'Téo — Pisa fundo. Segue reto para leste.'),
    fast(55, 4, 'Passe pela câmera do banco', 45),
    fast(229, 4, 'Passe pela câmera da praia', 45),
    escape(229, 4, 2)
  ], 'Bia — Saí com a fita. Identifiquei a outra voz. É o auditor, Otávio Reis.'),

  // 7
  make('Testemunha ocular', 'Bia', 850, [
    'Bia — Otávio se escondeu no campo. Ele auditava a Áurea até descobrir as fraudes.',
    'Caio — E agora?',
    'Bia — Agora vende ovos. Pede uma dúzia e espera.'
  ], [
    drive(86, -225, 'Pegue a estrada para o interior', 'Bia — Procure o posto na estrada do norte.'),
    talk(56, -280, 'Peça uma dúzia de ovos a Otávio', 'Otávio — Deixei as contas num lugar seco.'),
    use(-79, -328, 'Recolha os extratos escondidos', 'Um cheque traz o símbolo do Cardume.'),
    talk(56, -280, 'Pergunte sobre o cheque')
  ], 'Otávio — Nilo vendeu os nomes dos mortos ao Bento. E agora quer apagar o rastro.'),

  // 8
  make('Duas saídas', 'Otávio', 1400, [
    'Otávio — O Ferrão cercou meu depósito. Tem gente lá dentro!',
    'Caio — Onde está o livro-caixa original?',
    'Otávio — No cofre. Dá tempo de tirar o livro ou me levar pra longe.'
  ], [
    drive(-266, -230, 'Corra até o depósito rural', 'Otávio — Estão na entrada oeste.'),
    fight(-294, -270, 3, 'Abra caminho entre os homens do Ferrão', 'O alarme do cofre disparou.'),
    decide(-281, -246, 'Escolha a prioridade', 'Proteger Otávio', 'Salvar o livro-caixa'),
    fork(8,
      stop(-176, -52, 'Leve Otávio ao esconderijo', null, 120),
      use(-325, -260, 'Recupere o livro do cofre', null, { limit: 65 }))
  ], 'Otávio — O livro queimou, mas eu decorei o número da conta.',
  'Bia — O livro está inteiro. Otávio fugiu da cidade no primeiro ônibus.'),

  // 9
  make('Conta de passagem', 'Bia', 1150, [
    'Bia — O dinheiro das vendas passa por um clube de pesca. O mesmo clube que patrocina a polícia.',
    'Caio — E como a gente prova isso?'
  ], [
    fork(8,
      talk(-190, -63, 'Anote a conta com Otávio', 'Otávio — Tem um recibo por mês no clube.'),
      use(11, -134, 'Confira o número do livro no banco', 'O último depósito foi feito pelo clube.')),
    drive(355, 138, 'Chegue ao clube da orla', 'Uma via do recibo foi parar na lixeira.'),
    use(370, 151, 'Recupere o comprovante', 'Bia — A patrulha está vindo!'),
    escape(370, 151, 2)
  ], 'Bia — Pagamento por “limpeza costeira”. Eles compraram até a sirene.'),

  // 10
  make('Última parcela', 'Nilo', 1450, [
    'Nilo — O Bento não pagou pelo serviço. Quero a última parcela no meu bolso.',
    'Caio — Me dá a lista dos contratos que você vendeu e a gente conversa.',
    'Nilo — Entrega a pasta lacrada no cais.'
  ], [
    talk(280, 234, 'Receba a pasta do caixa da Áurea', 'O lacre tem uma marca de agulha.'),
    stop(-132, 274, 'Chegue ao cais', 'Nilo não veio sozinho.', 135),
    fight(-180, 247, 3, 'Sobreviva à emboscada do Cardume', 'Nilo escapou e deixou o telefone.'),
    use(-190, 221, 'Recolha o telefone de Nilo')
  ], 'Mensagem de Bento — Queime a lista. A ordem de demolição sai ao amanhecer.'),

  // 11
  make('A lista', 'Téo', 1050, [
    'Téo — O celular tem a rota de um motoboy. Três entregas para o mesmo endereço.',
    'Caio — Então alguém ainda está imprimindo os contratos.'
  ], [
    use(-279, 316, 'Leia o primeiro protocolo no porto', 'Papel de segurança. Lote 41.'),
    use(-145, 349, 'Confira a remessa da tinta', 'Tinta azul, igual à do contrato.'),
    go(-32, 279, 'Siga a rota até a gráfica', 'A última caixa está na rua.'),
    use(-10, 243, 'Leve a lista antes da coleta', null, { limit: 60 })
  ], 'Téo — São 312 nomes. A casa da mãe está no meio.'),

  // 12
  make('O preço do silêncio', 'Bento', 1850, [
    'Bento — Posso retirar a casa da sua avó da lista. Preciso de uma coisa em troca.',
    'Caio — Aposto que pesa pouco e tem 312 nomes.',
    'Bento — Escolhe bem a quem entregar.'
  ], [
    talk(79, 41, 'Encontre Bento em Downtown', 'Bento — O carro da empresa sai em instantes.'),
    decide(79, 41, 'Decida o destino da lista', 'Distribuir cópias', 'Fazer o acordo'),
    fork(12,
      use(34, 190, 'Imprima cópias na associação', 'O Ferrão seguiu você.'),
      stop(-266, -107, 'Leve o original à mansão', 'Bento deixou uma via assinada.')),
    fork(12,
      fight(8, 212, 2, 'Defenda a distribuição dos contratos'),
      use(-280, -126, 'Retire o termo de exclusão da casa'))
  ], 'Bia — Tem uma cópia em cada porta. O bairro inteiro vai à audiência.',
  'Caio — Minha casa está salva. Não consegui olhar na cara do Téo.'),

  // 13
  make('A última linha', 'Téo', 1250, [
    'Téo — Cortaram o ônibus da praia até o tribunal. A audiência começa daqui a pouco.',
    'Caio — Faz uma lista de quem está sem carona. Eu dirijo.'
  ], [
    stop(355, 49, 'Busque os moradores da orla', 'Téo — Um deles trouxe a escritura original.'),
    stop(224, 86, 'Pegue a testemunha do clube', 'Passageiros a bordo.', 90),
    stop(42, 4, 'Deixe o grupo no tribunal', 'Téo — A fila dá a volta no prédio.', 100),
    fork(12,
      talk(30, -11, 'Junte os depoimentos da associação'),
      use(11, -49, 'Protocole o acordo como prova de suborno'))
  ], 'Bia — O juiz aceitou ouvir a gravação. Precisamos colocar a fita no ar.'),

  // 14
  make('Sem retorno', 'Bia', 2100, [
    'Bia — Nilo e o Ferrão se entenderam. Estão indo derrubar o transmissor.',
    'Caio — Quanto tempo você precisa?',
    'Bia — O bastante pra dizer o nome de todo mundo que eles compraram.'
  ], [
    drive(-40, 176, 'Volte à Rádio Várzea', 'Bia — Protege a entrada!'),
    fight(-11, 206, 3, 'Afaste o Cardume e o Ferrão', 'O transmissor precisa de energia.'),
    use(36, 169, 'Religue o gerador de emergência', 'A gravação de Bento ecoa na cidade.'),
    escape(36, 169, 3)
  ], 'Téo — Todo mundo ouviu. O Bento quer negociar na praia.'),

  // 15
  make('A casa azul', 'Caio', 3500, [
    'Bento — Posso parar as máquinas. Assume a direção do projeto e cuida dos seus.',
    'Bia — O tribunal está esperando o áudio original. A escolha é sua, Caio.',
    'Caio — A primeira coisa que eu trouxe pra cá foi uma chave.'
  ], [
    drive(365, -60, 'Volte à casa da sua avó', 'Téo está esperando com a fita original.'),
    talk(370, -111, 'Pegue a fita com Téo', 'Téo — Você ainda lembra como ela cantava?'),
    decide(370, -111, 'Qual será o futuro da orla?', 'Entregar a fita ao juiz', 'Assumir o negócio'),
    fork(15,
      stop(43, 4, 'Leve a gravação ao tribunal', 'O juiz ainda está na sala.', 130),
      stop(-310, -86, 'Siga para a reunião da Áurea', 'A caneta de Bento está na mesa.')),
    fork(15,
      use(30, -11, 'Junte a fita ao processo'),
      use(-325, -100, 'Assine a sociedade com Bento'))
  ], 'O despejo foi suspenso. Na primeira noite em casa, Caio abre a janela e ouve a rádio dos vizinhos.',
  'O resort abre no verão. Na sala da diretoria, Caio guarda a chave de uma casa que já não existe.')
]

const run = (x, z, text, limit) => go(x, z, text, 'Parcial registrada.', { limit, onFoot: true })
const cleanRide = (x, z, text) => ({
  ...stop(x, z, text + ' sem atrair a polícia', 'Viagem discreta.'), clean: true
})

const activities = [
  // 16–19 · Clubes esportivos
  make('Milha de sal', 'Mara', 550, [
    'Mara — Dá pra ouvir o motor da sua máquina da minha janela. Vamos ver se anda também.'
  ], [
    stop(364, 309, 'Alinhe na orla', 'Largada! Reta ao norte.'),
    fast(364, 115, 'Cruze o primeiro radar', 35),
    fast(364, -54, 'Cruze o segundo radar', 30),
    fast(364, -248, 'Cruze a chegada', 32)
  ], 'Mara — Ouvi você chegar antes de te ver.'),

  make('Revezamento', 'Íris', 380, [
    'Íris — Nosso último corredor torceu o pé. Calça um tênis e vem com a gente.'
  ], [
    talk(370, 214, 'Receba o bastão de Íris', 'Íris — A pé até o final!'),
    run(370, 119, 'Corra a pé até a primeira marca', 45),
    run(370, 14, 'Passe a pé pela segunda marca', 45),
    run(370, -58, 'Termine a corrida a pé', 32)
  ], 'Íris — Medimos o tempo em picolés. O seu ainda não derreteu.'),

  make('Curvas de nível', 'Mara', 850, [
    'Mara — Um retângulo nas colinas, quatro curvas fechadas. Eu pago a gasolina.'
  ], [
    stop(-175, 31, 'Largue rumo ao norte', 'Primeira curva à esquerda.'),
    drive(-184, -176, 'Contorne a primeira esquina', 'Oeste, até o final.', { limit: 35 }),
    drive(-356, -176, 'Faça a segunda curva', 'Agora siga para o sul.', { limit: 35 }),
    drive(-356, 1, 'Contorne a terceira esquina', 'Última reta!', { limit: 35 }),
    fast(-219, 4, 'Cruze a faixa de chegada', 32)
  ], 'Mara — Estou mandando o tempo pro pessoal da orla.'),

  make('Último freio', 'Dico', 620, [
    'Dico — Manobrista bom sabe a hora de parar. Ganha se estacionar nos três pontos a tempo.'
  ], [
    stop(95, 219, 'Inicie o teste rumo ao norte', 'Dico — Fica de olho no freio.'),
    stop(95, 59, 'Primeira vaga', 'Segue na mesma direção.', 32),
    stop(95, -120, 'Segunda vaga', 'Agora dobra à esquerda.', 30),
    stop(-42, -176, 'Última vaga', null, 45)
  ], 'Dico — Pago em dinheiro e gorjeta de hóspede.'),

  // 20–24 · Serviços
  make('Duas sem cebola', 'Lia', 420, [
    'Lia — Dois pedidos, os dois sem cebola. A gorjeta é sua se chegar quente.'
  ], [
    talk(78, 190, 'Retire os pedidos com Lia', 'Primeira parada na gráfica.'),
    use(-10, 244, 'Entregue o primeiro pacote', 'Agora a sobremesa da rádio.', { limit: 90 }),
    use(-56, 169, 'Deixe a sobremesa na portaria', null, { limit: 75 })
  ], 'Lia — Adivinha o que faltou? Talheres.'),

  make('Passageira incógnita', 'Zora', 750, [
    'Zora — Fugi da estreia do meu próprio filme. Me deixa em casa sem chamar atenção.'
  ], [
    talk(190, -53, 'Busque Zora sem atrair a polícia', 'Zora — Sem polícia no caminho, por favor.'),
    cleanRide(-233, -86, 'Chegue às colinas'),
    cleanRide(-355, -143, 'Leve Zora para casa')
  ], 'Zora — Fica com o ingresso. O final surpreende.'),

  make('Por um fio', 'Jaci', 540, [
    'Jaci — A rede do interior caiu de novo. Tenho três pontos de manutenção e duas mãos.'
  ], [
    use(-135, -259, 'Reative o quadro da estrada', 'A primeira fazenda voltou à rede.'),
    use(-234, -350, 'Substitua o fusível do norte', 'Jaci — Está quase. Falta o último poste.'),
    use(-349, -312, 'Feche o circuito oeste')
  ], 'Jaci — Acordei até o galo com esse clarão.'),

  make('Flores na pista', 'Vivi', 650, [
    'Vivi — O casamento é na praia. O buquê ainda está na fazenda. Pode buscar?'
  ], [
    talk(40, -350, 'Pegue o buquê na fazenda', 'Vivi — A noiva já saiu de casa!'),
    drive(267, -205, 'Pegue a entrada da costa', 'Vivi — Falta uma música.', { limit: 85 }),
    use(370, -45, 'Deixe o buquê no altar', null, { limit: 75 })
  ], 'Vivi — A noiva jogou o buquê. Caiu em cima do fotógrafo.'),

  make('Hora da chapa', 'Lia', 580, [
    'Lia — Peixe fresco desembarcando. Quem chegar primeiro escolhe o lote.'
  ], [
    talk(-280, 214, 'Compre o lote no cais', 'A caixa de gelo está pronta.'),
    stop(-42, 265, 'Descarregue na cozinha', 'Lia — Confere a nota no balcão.', 85),
    use(-21, 259, 'Receba o pagamento do restaurante')
  ], 'Lia — Seu prato fica por conta da casa.'),

  // 25–29 · Histórias do bairro
  make('Ruídos de família', 'Bia', 390, [
    'Bia — Minha mãe colecionava sons da cidade. Quero refazer uma das fitas.'
  ], [
    use(370, 309, 'Grave as ondas do sul', 'A primeira faixa está pronta.'),
    use(100, 229, 'Capte a música do bairro', 'Bia — Essa ela cantava comigo.'),
    use(-259, 108, 'Grave a sirene do cais')
  ], 'Bia — Vou tocar a fita antes do jornal das seis.'),

  make('Quem perdeu?', 'Olga', 360, [
    'Olga — Alguém esqueceu uma mala no ponto. A etiqueta só diz “para o menino da banca”.'
  ], [
    use(225, 100, 'Recolha a mala no ponto', 'Dentro há bolinhas de gude.'),
    talk(53, 11, 'Pergunte na banca do centro', 'O menino agora tem oitenta anos.'),
    talk(-54, 79, 'Entregue a mala a Seu Tito')
  ], 'Tito — Meu irmão jurou que ia devolver um dia.'),

  make('Foto de capa', 'Zora', 460, [
    'Zora — Vou dirigir um curta. Preciso de duas locações com a mesma luz.'
  ], [
    use(-217, -10, 'Marque o enquadramento das colinas', 'Zora — Agora corre pro centro!'),
    use(11, -143, 'Registre a esquina do centro', 'Zora — Qual das duas fica na capa?', { limit: 120 }),
    decide(11, -143, 'Escolha a locação', 'A casa nas colinas', 'O centro vazio')
  ], 'Zora — A casa vai ficar linda na estreia.', 'Zora — O centro tem a nossa cara.'),

  make('Caderno de campo', 'Jaci', 550, [
    'Jaci — O rio está mudando de cor. Preciso conferir os medidores antes de denunciar.'
  ], [
    use(100, -314, 'Leia o sensor da nascente', 'Amostra limpa.'),
    use(-170, -221, 'Confira o sensor da estrada', 'Há traços de óleo.'),
    use(-349, 45, 'Registre a saída da fábrica', 'O vazamento vem daqui.'),
    talk(-324, 100, 'Entregue os dados a Jaci')
  ], 'Jaci — O sindicato vai levar isso à prefeitura.'),

  make('Voto de confiança', 'Olga', 510, [
    'Olga — O bairro juntou dinheiro para uma obra. Falta um voto pra desempatar.'
  ], [
    talk(132, 190, 'Ouça a proposta de Olga', 'Olga — Jardim comunitário ou quadra?'),
    decide(132, 190, 'Aplique o fundo do bairro', 'Plantar um jardim', 'Equipar a quadra'),
    fork(29, use(55, 280, 'Entregue as sementes ao jardim'),
      use(-80, 309, 'Entregue as redes na quadra'))
  ], 'Olga — Quando florescer, a primeira muda é sua.', 'Olga — Você está escalado pro jogo de sábado.'),

  // 30–35 · Fora da lei
  make('Pneu furado', 'Dico', 700, [
    'Dico — O Ferrão tomou minha oficina e quer cobrar aluguel de mim. Me dá uma força?'
  ], [
    go(-226, 100, 'Confira a entrada da oficina', 'Dico — Estão no pátio.'),
    fight(-269, 135, 2, 'Expulse os dois cobradores', 'Dico — Agora posso voltar.'),
    talk(-235, 101, 'Devolva a chave a Dico')
  ], 'Dico — Hoje a oficina volta a abrir.'),

  make('Carga sem dono', 'Soraia', 900, [
    'Soraia — Desviaram o dinheiro da cooperativa. Um dos caras do porto sabe onde está.'
  ], [
    talk(-325, 169, 'Pergunte ao estivador sobre o cofre', 'O dinheiro está no armazém sul.'),
    fight(-354, 231, 3, 'Tome o pátio dos seguranças', 'Acesso livre ao cofre.'),
    use(-349, 250, 'Recupere o caixa da cooperativa', 'Soraia — Sai daí, rápido.'),
    escape(-349, 250, 1)
  ], 'Soraia — Amanhã tem pagamento no cais.'),

  make('Vidro fumê', 'Dico', 920, [
    'Dico — Levei uma pasta errada no fim do turno. Agora tem polícia até na minha garagem.'
  ], [
    stop(-223, -86, 'Recolha a pasta', 'Dico — Acho que viram você.'),
    escape(-223, -86, 2),
    cleanRide(125, -94, 'Devolva a pasta')
  ], 'Dico — Agora posso voltar pra casa sem escolta.'),

  make('Volta por cima', 'Mara', 1250, [
    'Mara — A corrida clandestina acabou, mas o troféu ficou no posto policial.'
  ], [
    use(79, -124, 'Recupere a taça apreendida', 'O alarme disparou.'),
    escape(79, -124, 3),
    fast(364, 228, 'Faça uma volta de honra na orla'),
    talk(370, 288, 'Entregue a taça a Mara')
  ], 'Mara — Mandei gravar seu nome no verso.'),

  make('Plantão dobrado', 'Soraia', 1350, [
    'Soraia — Duas equipes do Ferrão fecharam as entradas. O pessoal do turno da noite não consegue sair.'
  ], [
    fight(-186, 136, 2, 'Libere a entrada norte', 'Soraia — Ainda tem gente no sul.'),
    fight(-269, 315, 3, 'Abra a passagem sul', 'O turno está liberado.'),
    use(-259, 331, 'Acione a sirene de saída')
  ], 'Soraia — A gente passa a vida esperando esse barulho.'),

  make('Cidade em alerta', 'Bia', 2000, [
    'Bia — Achei o arquivo da corregedoria. Se tirar essa pasta de lá, metade da cidade vai atrás de você.',
    'Caio — E a outra metade?',
    'Bia — Vai estar ouvindo.'
  ], [
    use(-45, -11, 'Retire a pasta da corregedoria', 'A central recebeu um alerta geral.'),
    escape(-45, -11, 4),
    cleanRide(310, -266, 'Chegue ao ponto de encontro'),
    talk(331, -280, 'Entregue os documentos a Bia')
  ], 'Bia — Está no ar o especial que o chefe da polícia tentou comprar.')
]

export const missions = [...campaign, ...activities]

export function start(id, choices = {}) {
  if (!Number.isInteger(id) || !missions[id]) throw new RangeError('Missão desconhecida')
  // Copy so that abandoning a mission cannot change previous checkpoints.
  const state = { id, index: 0, status: 'active', choices: { ...choices } }
  state.remaining = current(state).limit ?? null
  return state
}

export function current(state) {
  const step = missions[state.id].steps[state.index]
  return step.alternate && state.choices[step.dependsOn] === 1 ? step.alternate : step
}

function reached(step, frame) {
  if (step.type === 'fight') return frame.kills >= step.count
  if (step.type === 'escape') return frame.wanted === 0

  const near = Math.hypot(step.x - frame.x, step.z - frame.z) <= step.radius
  if (!near) return false

  switch (step.type) {
    case 'go': return !step.onFoot || !frame.driving
    case 'talk':
    case 'use': return !frame.driving && frame.interact
    case 'choice': return !frame.driving && (frame.choice === 0 || frame.choice === 1)
    case 'drive':
      return frame.driving && (step.minSpeed == null || frame.speed >= step.minSpeed)
        && (step.maxSpeed == null || frame.speed <= step.maxSpeed)
    default: throw new Error('Objetivo desconhecido')
  }
}

function finish(state, event, message) {
  state.status = event
  return { event, message }
}

// Emit at most one event per tick. Terminal states stay readable by the UI
// without letting subsequent frames award the same mission twice.
export function tick(state, frame) {
  if (state.status !== 'active') return null
  const mission = missions[state.id]
  const step = current(state)
  if (frame.dead || frame.hp <= 0) {
    return finish(state, 'fail', 'Você foi derrubado.')
  }
  if (step.clean && frame.wanted > 0) {
    return finish(state, 'fail', 'A polícia descobriu a viagem.')
  }
  if (state.remaining != null) {
    state.remaining = Math.max(0, state.remaining - frame.dt)
    if (!state.remaining) return finish(state, 'fail', 'O prazo terminou.')
  }
  if (!reached(step, frame)) return null
  if (step.type === 'choice') state.choices[state.id] = frame.choice

  if (state.index === mission.steps.length - 1) {
    const alternate = state.choices[state.id] === 1 && mission.alternateEnding
    return finish(state, 'complete', alternate || mission.ending)
  }
  state.index++
  state.remaining = current(state).limit ?? null
  return { event: 'advance', message: step.type === 'choice' ? step.options[frame.choice] : step.message }
}
