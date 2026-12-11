// =====================================================================
// Modo demonstração: simula a API do server.js dentro do navegador,
// com os mesmos dados do 02_dml.sql (incluindo especialização PF/PJ) e
// paridade completa de RN01–RN07.
// Usado automaticamente no GitHub Pages, arquivo local (file://) ou ?demo.
// Os dados ficam salvos no localStorage deste navegador.
// =====================================================================
(function () {
  const CHAVE = "pegue_e_monte_demo_v4"; // v4: especialização cliente_pf / cliente_pj + carga 30+
  const MAX_VALOR_OCORRENCIA = 99999999.99; // DECIMAL(10,2)
  const STATUS_VALIDOS = new Set(["RESERVADA", "RETIRADA", "DEVOLVIDA", "DEVOLVIDA_COM_OCORRENCIA"]);
  const MOMENTOS_VALIDOS = new Set(["ATENDIMENTO", "RETIRADA", "DEVOLUCAO"]);
  const TIPOS_OCORRENCIA = new Set(["QUEBRADA", "FALTANDO"]);
  const FORMAS_RESOLUCAO = new Set(["CONSERTADA", "REPOSTA"]);
  const TIPOS_CLIENTE = new Set(["PF", "PJ"]);
  const CONDICOES_PADRAO = "Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.";

  // Montagem programática espelhando 100% o sql/02_dml.sql
  function construirSeed() {
    const cliente = [
      // PF (1..30) — preserva IDs 1..8 originais (tel do cliente 7 já atualizado)
      { id_cliente: 1,  tipo_cliente: "PF", nome: "Mariana Souza", telefone: "(81) 99812-4501", instagram: "@mari.souza" },
      { id_cliente: 2,  tipo_cliente: "PF", nome: "João Pedro Lima", telefone: "(81) 99733-2210", instagram: null },
      { id_cliente: 3,  tipo_cliente: "PF", nome: "Carla Mendes", telefone: "(81) 98845-9012", instagram: "@carlamendes" },
      { id_cliente: 4,  tipo_cliente: "PF", nome: "Fernanda Albuquerque", telefone: "(81) 99120-7788", instagram: null },
      { id_cliente: 5,  tipo_cliente: "PF", nome: "Rafael Cavalcanti", telefone: "(81) 98567-3301", instagram: "@rafa.cav" },
      { id_cliente: 6,  tipo_cliente: "PF", nome: "Ana Beatriz Rocha", telefone: "(81) 99654-1209", instagram: null },
      { id_cliente: 7,  tipo_cliente: "PF", nome: "Lucas Ferreira", telefone: "(81) 99777-0102", instagram: "@lucasf" },
      { id_cliente: 8,  tipo_cliente: "PF", nome: "Beatriz Monteiro", telefone: "(81) 99288-6630", instagram: "@bia.monteiro" },
      { id_cliente: 9,  tipo_cliente: "PF", nome: "Camila Vasconcelos", telefone: "(81) 99411-1009", instagram: "@camilavasc" },
      { id_cliente: 10, tipo_cliente: "PF", nome: "Thiago Nogueira", telefone: "(81) 98322-1010", instagram: null },
      { id_cliente: 11, tipo_cliente: "PF", nome: "Larissa Moura", telefone: "(81) 99543-1011", instagram: "@lari.moura" },
      { id_cliente: 12, tipo_cliente: "PF", nome: "Bruno Henrique Silva", telefone: "(81) 98611-1012", instagram: "@brunohs" },
      { id_cliente: 13, tipo_cliente: "PF", nome: "Juliana Barros", telefone: "(81) 99187-1013", instagram: "@jubarros" },
      { id_cliente: 14, tipo_cliente: "PF", nome: "Diego Santana", telefone: "(81) 98455-1014", instagram: null },
      { id_cliente: 15, tipo_cliente: "PF", nome: "Patrícia Gomes", telefone: "(81) 99304-1015", instagram: "@patygomes" },
      { id_cliente: 16, tipo_cliente: "PF", nome: "Eduardo Teixeira", telefone: "(81) 98762-1016", instagram: null },
      { id_cliente: 17, tipo_cliente: "PF", nome: "Aline Correia", telefone: "(81) 99219-1017", instagram: "@aline.correia" },
      { id_cliente: 18, tipo_cliente: "PF", nome: "Gustavo Bezerra", telefone: "(81) 98590-1018", instagram: "@gustavobez" },
      { id_cliente: 19, tipo_cliente: "PF", nome: "Renata Figueiredo", telefone: "(81) 99608-1019", instagram: "@renatafig" },
      { id_cliente: 20, tipo_cliente: "PF", nome: "Felipe Arruda", telefone: "(81) 98234-1020", instagram: null },
      { id_cliente: 21, tipo_cliente: "PF", nome: "Vanessa Lins", telefone: "(81) 99741-1021", instagram: "@vanessalins" },
      { id_cliente: 22, tipo_cliente: "PF", nome: "Rodrigo Nascimento", telefone: "(81) 98899-1022", instagram: "@rodrigonasc" },
      { id_cliente: 23, tipo_cliente: "PF", nome: "Isabela Batista", telefone: "(81) 99145-1023", instagram: "@isabatista" },
      { id_cliente: 24, tipo_cliente: "PF", nome: "Matheus Queiroz", telefone: "(81) 98376-1024", instagram: null },
      { id_cliente: 25, tipo_cliente: "PF", nome: "Tatiana Medeiros", telefone: "(81) 99502-1025", instagram: "@tatimedeiros" },
      { id_cliente: 26, tipo_cliente: "PF", nome: "André Luiz Peixoto", telefone: "(81) 98643-1026", instagram: null },
      { id_cliente: 27, tipo_cliente: "PF", nome: "Débora Carneiro", telefone: "(81) 99270-1027", instagram: "@deboracarneiro" },
      { id_cliente: 28, tipo_cliente: "PF", nome: "Vinícius Tavares", telefone: "(81) 98912-1028", instagram: "@vinitavares" },
      { id_cliente: 29, tipo_cliente: "PF", nome: "Sabrina Coutinho", telefone: "(81) 99488-1029", instagram: null },
      { id_cliente: 30, tipo_cliente: "PF", nome: "Henrique Duarte", telefone: "(81) 98175-1030", instagram: "@henriqued" },
      // PJ (31..60)
      { id_cliente: 31, tipo_cliente: "PJ", nome: "Buffet Encanto Infantil", telefone: "(81) 3321-4031", instagram: "@buffetencanto" },
      { id_cliente: 32, tipo_cliente: "PJ", nome: "Cerimonial Brilho & Arte", telefone: "(81) 3321-4032", instagram: "@brilhoearte.pe" },
      { id_cliente: 33, tipo_cliente: "PJ", nome: "Colégio Horizonte Recife", telefone: "(81) 3422-4033", instagram: "@colegiohorizonte" },
      { id_cliente: 34, tipo_cliente: "PJ", nome: "Casa de Festas Alegria", telefone: "(81) 3224-4034", instagram: "@casafestasalegria" },
      { id_cliente: 35, tipo_cliente: "PJ", nome: "Studio Doce Celebrar", telefone: "(81) 99910-4035", instagram: "@docecelebrar" },
      { id_cliente: 36, tipo_cliente: "PJ", nome: "Igreja Comunidade Vida", telefone: "(81) 3441-4036", instagram: null },
      { id_cliente: 37, tipo_cliente: "PJ", nome: "Clínica Sorriso Pleno", telefone: "(81) 3301-4037", instagram: "@clinicasorriso" },
      { id_cliente: 38, tipo_cliente: "PJ", nome: "Espaço Kids Boa Viagem", telefone: "(81) 3326-4038", instagram: "@espacokidsbv" },
      { id_cliente: 39, tipo_cliente: "PJ", nome: "Confeitaria Flor de Açúcar", telefone: "(81) 99820-4039", instagram: "@flordeacucar.pe" },
      { id_cliente: 40, tipo_cliente: "PJ", nome: "Agência Pulso Eventos", telefone: "(81) 3038-4040", instagram: "@pulsoeventos" },
      { id_cliente: 41, tipo_cliente: "PJ", nome: "Escola Mundo Criativo", telefone: "(81) 3268-4041", instagram: "@mundocriativo.edu" },
      { id_cliente: 42, tipo_cliente: "PJ", nome: "Restaurante Sabores do Sul", telefone: "(81) 3465-4042", instagram: null },
      { id_cliente: 43, tipo_cliente: "PJ", nome: "Associação Moradores Jaqueira", telefone: "(81) 3241-4043", instagram: null },
      { id_cliente: 44, tipo_cliente: "PJ", nome: "Ateliê Festa Pronta", telefone: "(81) 99714-4044", instagram: "@ateliefestapronta" },
      { id_cliente: 45, tipo_cliente: "PJ", nome: "Hotel Praia Dourada", telefone: "(81) 3325-4045", instagram: "@hotelpraiadourada" },
      { id_cliente: 46, tipo_cliente: "PJ", nome: "Livraria Papel & Cor", telefone: "(81) 3423-4046", instagram: "@papelecor.recife" },
      { id_cliente: 47, tipo_cliente: "PJ", nome: "Academia Corpo em Ritmo", telefone: "(81) 3342-4047", instagram: "@corpoemritmo" },
      { id_cliente: 48, tipo_cliente: "PJ", nome: "Construtora Atlântico Sul", telefone: "(81) 3092-4048", instagram: null },
      { id_cliente: 49, tipo_cliente: "PJ", nome: "Bistrô Jardim Secreto", telefone: "(81) 99630-4049", instagram: "@bistrojardim" },
      { id_cliente: 50, tipo_cliente: "PJ", nome: "Creche Primeiros Passos", telefone: "(81) 3269-4050", instagram: "@primeiros.passos" },
      { id_cliente: 51, tipo_cliente: "PJ", nome: "Clube Náutico Social", telefone: "(81) 3243-4051", instagram: "@clubenauticosocial" },
      { id_cliente: 52, tipo_cliente: "PJ", nome: "Studio Foto Luz", telefone: "(81) 99512-4052", instagram: "@studiofotoluz" },
      { id_cliente: 53, tipo_cliente: "PJ", nome: "Café & Prosa Coworking", telefone: "(81) 3049-4053", instagram: "@cafeprosacowork" },
      { id_cliente: 54, tipo_cliente: "PJ", nome: "Espaço Terraço Eventos", telefone: "(81) 99405-4054", instagram: "@terracoeventos" },
      { id_cliente: 55, tipo_cliente: "PJ", nome: "Salão Bella Forma", telefone: "(81) 3327-4055", instagram: "@bellaforma.pe" },
      { id_cliente: 56, tipo_cliente: "PJ", nome: "Instituto Crescer Bem", telefone: "(81) 3428-4056", instagram: null },
      { id_cliente: 57, tipo_cliente: "PJ", nome: "TechNordeste Soluções", telefone: "(81) 3088-4057", instagram: "@technordeste" },
      { id_cliente: 58, tipo_cliente: "PJ", nome: "Pet Boutique Patinhas", telefone: "(81) 99318-4058", instagram: "@patinhasboutique" },
      { id_cliente: 59, tipo_cliente: "PJ", nome: "Loja Encanto Bebê", telefone: "(81) 3329-4059", instagram: "@encantobebe.pe" },
      { id_cliente: 60, tipo_cliente: "PJ", nome: "Produtora Cena Viva", telefone: "(81) 99204-4060", instagram: null },
    ];

    const nascPF = [
      "1991-03-14","1988-07-22","1993-12-05","1990-11-18","1986-05-30",
      "1995-12-19","1992-08-11","1997-02-25","1989-12-10",null,
      "1994-04-03","1987-09-16","1996-01-29",null,"1985-10-08",
      "1991-06-12","1993-12-28","1990-07-04","1998-03-21",null,
      "1992-11-09","1984-08-27","1999-05-15","1991-02-17","1988-12-02",
      null,"1994-06-30","1995-09-14",null,"1989-04-20",
    ];
    const cliente_pf = nascPF.map((dn, idx) => ({
      id_cliente: idx + 1,
      cpf: `111.222.333-${String(idx + 1).padStart(2, "0")}`,
      data_nascimento: dn,
    }));

    const pjRows = [
      [31, "Encanto Infantil Buffet e Eventos Ltda", "Cláudia Ribeiro"],
      [32, "Brilho e Arte Cerimonial ME", "Sérgio Cavalcante"],
      [33, "Instituto Educacional Horizonte S/S", "Márcia Albuquerque"],
      [34, "Alegria Casa de Festas Recife Ltda", "Paulo Roberto Lima"],
      [35, "Doce Celebrar Produções e Eventos ME", "Natália Freitas"],
      [36, "Igreja Evangélica Comunidade Vida", "Marcos Antônio Silva"],
      [37, "Sorriso Pleno Odontologia Integrada Ltda", "Dra. Helena Costa"],
      [38, "Boa Viagem Recreação Infantil EIRELI", "Priscila Andrade"],
      [39, "Flor de Açúcar Confeitaria Artesanal ME", "Luciana Martins"],
      [40, "Pulso Marketing e Eventos Corporativos Ltda", "Gabriel Azevedo"],
      [41, "Centro Educacional Mundo Criativo Ltda", "Sandra Regina Moura"],
      [42, "Sabores do Sul Gastronomia Ltda", "Ricardo Nóbrega"],
      [43, "Associação Comunitária dos Moradores Jaqueira", "Jorge Luiz Barros"],
      [44, "Ateliê Festa Pronta Decorações ME", "Daniela Vasconcelos"],
      [45, "Praia Dourada Hotelaria S/A", "Fernando Maciel"],
      [46, "Papel e Cor Comércio de Livros Ltda", "Eliane Fonseca"],
      [47, "Corpo em Ritmo Atividades Físicas Ltda", "Leandro Queiroz"],
      [48, "Atlântico Sul Engenharia e Construções Ltda", "Roberto Magalhães"],
      [49, "Jardim Secreto Bistrô e Café ME", "Carolina Pires"],
      [50, "Creche Escola Primeiros Passos Ltda", "Simone Teixeira"],
      [51, "Clube Social e Recreativo Náutico PE", "Alberto Ferreira"],
      [52, "Foto Luz Estúdio Fotográfico ME", "Tiago Mendonça"],
      [53, "Café e Prosa Espaço Colaborativo Ltda", "Raquel Siqueira"],
      [54, "Terraço Recepções e Eventos Ltda", "Fábio Gusmão"],
      [55, "Bella Forma Estética e Beleza ME", "Mônica Brito"],
      [56, "Instituto Social Crescer Bem", "Célia Maria Araújo"],
      [57, "TechNordeste Tecnologia e Sistemas Ltda", "Diego Alencar"],
      [58, "Patinhas Pet Boutique e Banho ME", "Beatriz Lacerda"],
      [59, "Encanto Bebê Enxovais Ltda", "Cristiane Braga"],
      [60, "Cena Viva Produções Audiovisuais Ltda", "Marcelo Farias"],
    ];
    const cliente_pj = pjRows.map(([id, razao, resp], idx) => ({
      id_cliente: id,
      cnpj: `10.200.300/0001-${String(idx + 1).padStart(2, "0")}`,
      razao_social: razao,
      nome_responsavel: resp,
    }));

    const peca = [
      { id_peca: 1,  descricao: "Painel redondo 1,5 m", quantidade_estoque: 4 },
      { id_peca: 2,  descricao: "Painel redondo 2 m", quantidade_estoque: 2 },
      { id_peca: 3,  descricao: "Trio de cilindros", quantidade_estoque: 3 },
      { id_peca: 4,  descricao: "Boleira de madeira", quantidade_estoque: 6 },
      { id_peca: 5,  descricao: "Bandeja espelhada", quantidade_estoque: 10 },
      { id_peca: 6,  descricao: "Vaso de cerâmica", quantidade_estoque: 12 },
      { id_peca: 7,  descricao: "Estrutura de arco de balões", quantidade_estoque: 2 },
      { id_peca: 8,  descricao: "Mesa provençal", quantidade_estoque: 3 },
      { id_peca: 9,  descricao: "Tapete verde", quantidade_estoque: 2 },
      { id_peca: 10, descricao: "Jogo de bichinhos safári", quantidade_estoque: 2 },
      { id_peca: 11, descricao: "Arranjo de flores artificiais", quantidade_estoque: 8 },
      { id_peca: 12, descricao: "Jogo de peixes decorativos", quantidade_estoque: 2 },
      { id_peca: 13, descricao: "Castelo de MDF", quantidade_estoque: 1 },
      { id_peca: 14, descricao: "Coroa decorativa", quantidade_estoque: 6 },
      { id_peca: 15, descricao: "Suporte de doces 3 andares", quantidade_estoque: 5 },
      { id_peca: 16, descricao: "Painel romano 2 m", quantidade_estoque: 6 },
      { id_peca: 17, descricao: "Trio de cubos acrílicos", quantidade_estoque: 6 },
      { id_peca: 18, descricao: "Boleira de porcelana branca", quantidade_estoque: 10 },
      { id_peca: 19, descricao: "Bandeja dourada retangular", quantidade_estoque: 12 },
      { id_peca: 20, descricao: "Cortina de LED branco quente", quantidade_estoque: 8 },
      { id_peca: 21, descricao: "Tapete pelúcia branco", quantidade_estoque: 6 },
      { id_peca: 22, descricao: "Escada para lembrancinhas", quantidade_estoque: 5 },
      { id_peca: 23, descricao: "Suporte de balão de chão", quantidade_estoque: 10 },
      { id_peca: 24, descricao: "Placa neon Parabéns", quantidade_estoque: 4 },
      { id_peca: 25, descricao: "Totem de mesa temático", quantidade_estoque: 12 },
      { id_peca: 26, descricao: "Vaso dourado alto", quantidade_estoque: 10 },
      { id_peca: 27, descricao: "Arranjo de folhagens tropicais", quantidade_estoque: 10 },
      { id_peca: 28, descricao: "Arco metálico quadrado", quantidade_estoque: 5 },
      { id_peca: 29, descricao: "Mesa cavalete madeira pinus", quantidade_estoque: 6 },
      { id_peca: 30, descricao: "Trio de bandejas rústicas", quantidade_estoque: 8 },
      { id_peca: 31, descricao: "Letreiro luminoso LED Love", quantidade_estoque: 4 },
      { id_peca: 32, descricao: "Maquete de bolo cenográfico 3 andares", quantidade_estoque: 5 },
    ];

    const nomesKits = [
      "Kit Safári", "Kit Jardim", "Kit Fundo do Mar", "Kit Princesa",
      "Kit Tropical", "Kit Boteco Chic", "Kit Chá Revelação", "Kit Batizado Branco",
      "Kit Casamento Intimista", "Kit Corporativo Clean", "Kit Neon Balada", "Kit Fazendinha",
      "Kit Circo Colorido", "Kit Unicórnio Encantado", "Kit Dinossauro Baby", "Kit Boho Terracota",
      "Kit Chá de Panela", "Kit Formatura Gold", "Kit 15 Anos Rose", "Kit Aquarela Infantil",
      "Kit Bosque Encantado", "Kit Praia Sunset", "Kit Super-Heróis", "Kit Astronauta Galáxia",
      "Kit Minnie Clássica", "Kit São João Junino", "Kit Natal Dourado", "Kit Ano Novo Glam",
      "Kit Páscoa Doce", "Kit Primavera Floral",
    ];
    const kit = nomesKits.map((nome, idx) => ({ id_kit: idx + 1, nome }));

    const compBruta = {
      1: [[1,1],[3,1],[10,1],[9,1],[4,1],[5,2]],
      2: [[2,1],[8,1],[6,4],[11,4],[5,2],[4,1]],
      3: [[1,1],[3,1],[12,1],[5,3],[15,1]],
      4: [[2,1],[13,1],[14,2],[8,1],[15,2],[6,2]],
      5: [[16,1],[17,1],[27,2],[19,2],[30,1]],
      6: [[28,1],[29,1],[30,2],[20,1],[18,1]],
      7: [[16,1],[17,1],[21,1],[18,2],[23,2]],
      8: [[16,1],[21,1],[18,2],[26,2],[20,1]],
      9: [[28,1],[29,1],[26,2],[19,2],[20,1]],
      10: [[16,1],[17,1],[19,2],[26,2]],
      11: [[28,1],[17,1],[24,1],[20,1],[23,2]],
      12: [[29,1],[30,2],[22,1],[25,2],[18,1]],
      13: [[16,1],[17,1],[23,2],[25,2],[18,1]],
      14: [[16,1],[21,1],[18,2],[23,2],[20,1]],
      15: [[28,1],[27,2],[30,1],[25,2],[22,1]],
      16: [[28,1],[29,1],[27,2],[30,2],[26,1]],
      17: [[16,1],[29,1],[18,2],[19,2],[22,1]],
      18: [[28,1],[17,1],[26,2],[19,2],[20,1]],
      19: [[16,1],[21,1],[24,1],[19,2],[26,2]],
      20: [[16,1],[17,1],[25,2],[23,2],[18,1]],
      21: [[29,1],[27,2],[30,2],[22,1],[25,1]],
      22: [[28,1],[27,2],[30,1],[20,1],[23,1]],
      23: [[16,1],[17,1],[25,2],[23,2],[19,1]],
      24: [[28,1],[17,1],[20,1],[24,1],[25,2]],
      25: [[16,1],[17,1],[18,2],[19,2],[25,1]],
      26: [[29,1],[30,2],[22,1],[23,2],[20,1]],
      27: [[28,1],[26,2],[19,2],[20,1],[21,1]],
      28: [[16,1],[21,1],[26,2],[19,2],[24,1]],
      29: [[29,1],[18,2],[30,1],[22,1],[25,1]],
      30: [[16,1],[27,2],[26,2],[18,2],[21,1]],
    };
    const item_kit = [];
    for (const [id_kit, pares] of Object.entries(compBruta)) {
      for (const [id_peca, quantidade] of pares) {
        item_kit.push({ id_kit: Number(id_kit), id_peca, quantidade });
      }
    }

    const reserva = [
      { id_reserva: 1,  id_cliente: 1,  data_pedido: "2026-10-02", data_festa: "2026-10-10", data_hora_retirada: "2026-10-09 16:00:00", data_hora_devolucao: "2026-10-11 18:00:00", status: "DEVOLVIDA" },
      { id_reserva: 2,  id_cliente: 2,  data_pedido: "2026-10-05", data_festa: "2026-10-17", data_hora_retirada: "2026-10-16 15:00:00", data_hora_devolucao: "2026-10-18 17:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 3,  id_cliente: 3,  data_pedido: "2026-10-20", data_festa: "2026-11-01", data_hora_retirada: "2026-10-31 14:00:00", data_hora_devolucao: "2026-11-02 18:00:00", status: "DEVOLVIDA" },
      { id_reserva: 4,  id_cliente: 1,  data_pedido: "2026-11-03", data_festa: "2026-11-14", data_hora_retirada: "2026-11-13 16:00:00", data_hora_devolucao: "2026-11-15 17:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 5,  id_cliente: 4,  data_pedido: "2026-11-10", data_festa: "2026-11-21", data_hora_retirada: "2026-11-20 15:00:00", data_hora_devolucao: "2026-11-22 18:00:00", status: "DEVOLVIDA" },
      { id_reserva: 6,  id_cliente: 5,  data_pedido: "2026-11-18", data_festa: "2026-11-29", data_hora_retirada: "2026-11-28 14:00:00", data_hora_devolucao: "2026-11-30 18:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 7,  id_cliente: 6,  data_pedido: "2026-11-25", data_festa: "2026-12-06", data_hora_retirada: "2026-12-05 15:00:00", data_hora_devolucao: "2026-12-07 17:00:00", status: "RETIRADA" },
      { id_reserva: 8,  id_cliente: 3,  data_pedido: "2026-11-26", data_festa: "2026-12-06", data_hora_retirada: "2026-12-05 16:00:00", data_hora_devolucao: "2026-12-07 18:00:00", status: "RETIRADA" },
      { id_reserva: 9,  id_cliente: 7,  data_pedido: "2026-11-28", data_festa: "2026-12-13", data_hora_retirada: "2026-12-12 15:00:00", data_hora_devolucao: "2026-12-14 17:00:00", status: "RESERVADA" },
      { id_reserva: 10, id_cliente: 8,  data_pedido: "2026-11-28", data_festa: "2026-12-13", data_hora_retirada: "2026-12-12 16:00:00", data_hora_devolucao: "2026-12-14 18:00:00", status: "RESERVADA" },
      { id_reserva: 11, id_cliente: 1,  data_pedido: "2026-11-29", data_festa: "2026-12-20", data_hora_retirada: "2026-12-19 14:00:00", data_hora_devolucao: "2026-12-21 18:00:00", status: "RESERVADA" },
      { id_reserva: 12, id_cliente: 2,  data_pedido: "2026-11-30", data_festa: "2026-12-27", data_hora_retirada: "2026-12-26 15:00:00", data_hora_devolucao: "2026-12-28 17:00:00", status: "RESERVADA" },
      { id_reserva: 13, id_cliente: 9,  data_pedido: "2026-01-05", data_festa: "2026-01-17", data_hora_retirada: "2026-01-16 15:00:00", data_hora_devolucao: "2026-01-18 17:00:00", status: "DEVOLVIDA" },
      { id_reserva: 14, id_cliente: 31, data_pedido: "2026-01-12", data_festa: "2026-01-24", data_hora_retirada: "2026-01-23 14:00:00", data_hora_devolucao: "2026-01-25 18:00:00", status: "DEVOLVIDA" },
      { id_reserva: 15, id_cliente: 10, data_pedido: "2026-02-02", data_festa: "2026-02-14", data_hora_retirada: "2026-02-13 15:00:00", data_hora_devolucao: "2026-02-15 17:00:00", status: "DEVOLVIDA" },
      { id_reserva: 16, id_cliente: 32, data_pedido: "2026-02-10", data_festa: "2026-02-21", data_hora_retirada: "2026-02-20 14:00:00", data_hora_devolucao: "2026-02-22 18:00:00", status: "DEVOLVIDA" },
      { id_reserva: 17, id_cliente: 11, data_pedido: "2026-03-01", data_festa: "2026-03-14", data_hora_retirada: "2026-03-13 15:00:00", data_hora_devolucao: "2026-03-15 17:00:00", status: "DEVOLVIDA" },
      { id_reserva: 18, id_cliente: 33, data_pedido: "2026-03-10", data_festa: "2026-03-21", data_hora_retirada: "2026-03-20 14:00:00", data_hora_devolucao: "2026-03-22 18:00:00", status: "DEVOLVIDA" },
      { id_reserva: 19, id_cliente: 12, data_pedido: "2026-04-02", data_festa: "2026-04-11", data_hora_retirada: "2026-04-10 15:00:00", data_hora_devolucao: "2026-04-12 17:00:00", status: "DEVOLVIDA" },
      { id_reserva: 20, id_cliente: 34, data_pedido: "2026-04-14", data_festa: "2026-04-25", data_hora_retirada: "2026-04-24 14:00:00", data_hora_devolucao: "2026-04-26 18:00:00", status: "DEVOLVIDA" },
      { id_reserva: 21, id_cliente: 13, data_pedido: "2026-05-03", data_festa: "2026-05-16", data_hora_retirada: "2026-05-15 15:00:00", data_hora_devolucao: "2026-05-17 17:00:00", status: "DEVOLVIDA" },
      { id_reserva: 22, id_cliente: 35, data_pedido: "2026-05-12", data_festa: "2026-05-23", data_hora_retirada: "2026-05-22 14:00:00", data_hora_devolucao: "2026-05-24 18:00:00", status: "DEVOLVIDA" },
      { id_reserva: 23, id_cliente: 36, data_pedido: "2026-06-05", data_festa: "2026-06-20", data_hora_retirada: "2026-06-19 15:00:00", data_hora_devolucao: "2026-06-21 18:00:00", status: "DEVOLVIDA" },
      { id_reserva: 24, id_cliente: 14, data_pedido: "2026-06-15", data_festa: "2026-06-27", data_hora_retirada: "2026-06-26 15:00:00", data_hora_devolucao: "2026-06-28 17:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 25, id_cliente: 37, data_pedido: "2026-07-01", data_festa: "2026-07-11", data_hora_retirada: "2026-07-10 14:00:00", data_hora_devolucao: "2026-07-12 18:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 26, id_cliente: 15, data_pedido: "2026-07-10", data_festa: "2026-07-18", data_hora_retirada: "2026-07-17 15:00:00", data_hora_devolucao: "2026-07-19 17:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 27, id_cliente: 38, data_pedido: "2026-07-15", data_festa: "2026-07-25", data_hora_retirada: "2026-07-24 14:00:00", data_hora_devolucao: "2026-07-26 18:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 28, id_cliente: 16, data_pedido: "2026-08-01", data_festa: "2026-08-08", data_hora_retirada: "2026-08-07 15:00:00", data_hora_devolucao: "2026-08-09 17:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 29, id_cliente: 39, data_pedido: "2026-08-08", data_festa: "2026-08-15", data_hora_retirada: "2026-08-14 14:00:00", data_hora_devolucao: "2026-08-16 18:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 30, id_cliente: 17, data_pedido: "2026-08-14", data_festa: "2026-08-22", data_hora_retirada: "2026-08-21 15:00:00", data_hora_devolucao: "2026-08-23 17:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 31, id_cliente: 40, data_pedido: "2026-08-20", data_festa: "2026-08-29", data_hora_retirada: "2026-08-28 14:00:00", data_hora_devolucao: "2026-08-30 18:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 32, id_cliente: 18, data_pedido: "2026-09-02", data_festa: "2026-09-12", data_hora_retirada: "2026-09-11 15:00:00", data_hora_devolucao: "2026-09-13 17:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 33, id_cliente: 41, data_pedido: "2026-09-10", data_festa: "2026-09-19", data_hora_retirada: "2026-09-18 14:00:00", data_hora_devolucao: "2026-09-20 18:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 34, id_cliente: 19, data_pedido: "2026-09-16", data_festa: "2026-09-26", data_hora_retirada: "2026-09-25 15:00:00", data_hora_devolucao: "2026-09-27 17:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 35, id_cliente: 42, data_pedido: "2026-10-12", data_festa: "2026-10-24", data_hora_retirada: "2026-10-23 14:00:00", data_hora_devolucao: "2026-10-25 18:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 36, id_cliente: 43, data_pedido: "2026-11-01", data_festa: "2026-11-07", data_hora_retirada: "2026-11-06 14:00:00", data_hora_devolucao: "2026-11-08 18:00:00", status: "DEVOLVIDA_COM_OCORRENCIA" },
      { id_reserva: 37, id_cliente: 31, data_pedido: "2026-11-24", data_festa: "2026-12-06", data_hora_retirada: "2026-12-05 14:00:00", data_hora_devolucao: "2026-12-07 18:00:00", status: "RETIRADA" },
      { id_reserva: 38, id_cliente: 20, data_pedido: "2026-11-25", data_festa: "2026-12-06", data_hora_retirada: "2026-12-05 15:30:00", data_hora_devolucao: "2026-12-07 17:30:00", status: "RETIRADA" },
      { id_reserva: 39, id_cliente: 44, data_pedido: "2026-11-26", data_festa: "2026-12-06", data_hora_retirada: "2026-12-05 16:30:00", data_hora_devolucao: "2026-12-07 18:30:00", status: "RETIRADA" },
      { id_reserva: 40, id_cliente: 45, data_pedido: "2026-11-29", data_festa: "2026-12-11", data_hora_retirada: "2026-12-10 14:00:00", data_hora_devolucao: "2026-12-12 12:00:00", status: "RESERVADA" },
      { id_reserva: 41, id_cliente: 21, data_pedido: "2026-11-30", data_festa: "2026-12-18", data_hora_retirada: "2026-12-17 15:00:00", data_hora_devolucao: "2026-12-19 12:00:00", status: "RESERVADA" },
      { id_reserva: 42, id_cliente: 46, data_pedido: "2026-12-01", data_festa: "2026-12-20", data_hora_retirada: "2026-12-19 15:00:00", data_hora_devolucao: "2026-12-21 18:00:00", status: "RESERVADA" },
      { id_reserva: 43, id_cliente: 47, data_pedido: "2026-12-02", data_festa: "2026-12-24", data_hora_retirada: "2026-12-23 14:00:00", data_hora_devolucao: "2026-12-25 18:00:00", status: "RESERVADA" },
      { id_reserva: 44, id_cliente: 22, data_pedido: "2026-12-03", data_festa: "2026-12-31", data_hora_retirada: "2026-12-30 15:00:00", data_hora_devolucao: "2027-01-02 17:00:00", status: "RESERVADA" },
      { id_reserva: 45, id_cliente: 48, data_pedido: "2026-12-04", data_festa: "2027-01-09", data_hora_retirada: "2027-01-08 14:00:00", data_hora_devolucao: "2027-01-10 18:00:00", status: "RESERVADA" },
    ];

    const mapaKitsReserva = [
      [1,1],[2,2],[3,3],[4,4],[6,1],[7,2],[9,3],[10,4],[11,1],[12,2],
      [13,5],[14,6],[15,7],[16,8],[17,9],[18,10],[19,11],[20,12],[21,13],[22,14],[23,15],
      [24,16],[25,17],[26,18],[27,19],[28,20],[29,21],[30,22],[31,23],[32,24],[33,25],[34,26],[35,27],[36,28],
      [37,10],[38,12],[39,9],
      [40,18],[41,14],[42,16],[43,27],[44,28],[45,5],
    ];
    const item_reserva = [];
    let idIr = 1;
    for (const [id_reserva, id_kit] of mapaKitsReserva) {
      for (const [id_peca, quantidade] of compBruta[id_kit]) {
        item_reserva.push({ id_item_reserva: idIr++, id_reserva, id_peca, id_kit, quantidade });
      }
    }
    const avulsas = [
      [5,4,2],[5,3,1],[8,4,2],[8,3,1],[8,5,4],[11,15,1],
      [14,31,1],[17,32,1],[20,32,1],[25,31,1],[27,31,1],[31,32,1],[37,31,1],[40,32,1],[43,32,1],[44,31,1],
    ];
    for (const [id_reserva, id_peca, quantidade] of avulsas) {
      item_reserva.push({ id_item_reserva: idIr++, id_reserva, id_peca, id_kit: null, quantidade });
    }

    const horasAssinatura = {
      7: "2026-12-05 15:20:00",
      8: "2026-12-05 16:15:00",
      37: "2026-12-05 14:10:00",
      38: "2026-12-05 15:35:00",
      39: "2026-12-05 16:35:00",
    };
    const contrato = [];
    let idCt = 1;
    for (const r of reserva) {
      if (r.status !== "RESERVADA") {
        contrato.push({
          id_contrato: idCt++,
          id_reserva: r.id_reserva,
          data_hora_assinatura: horasAssinatura[r.id_reserva] || r.data_hora_retirada,
          condicoes: CONDICOES_PADRAO,
        });
      }
    }

    const obsBruta = [
      [1,  "2026-10-02 10:15:00", "ATENDIMENTO", "Pedido feito pelo Instagram"],
      [2,  "2026-10-18 17:20:00", "DEVOLUCAO",   "Voltou 1 bandeja quebrada e faltou 1 vaso; valores informados ao cliente"],
      [3,  "2026-10-20 09:40:00", "ATENDIMENTO", "Cliente queria o Kit Jardim, já reservado no período; aceitou o Kit Fundo do Mar"],
      [5,  "2026-11-20 15:10:00", "RETIRADA",    "Saída conferida pela lista de reserva"],
      [6,  "2026-11-30 18:05:00", "DEVOLUCAO",   "Duas bandejas voltaram trincadas"],
      [9,  "2026-11-28 20:30:00", "ATENDIMENTO", "Pedido pelo WhatsApp; cliente pediu para retirar às 15h"],
      [10, "2026-11-28 21:00:00", "ATENDIMENTO", "Confirmada disponibilidade do Castelo de MDF para o Kit Princesa"],
      [11, "2026-11-29 11:20:00", "ATENDIMENTO", "Cliente recorrente adicionou suporte de doces avulso"],
      [13, "2026-01-16 15:10:00", "RETIRADA",    "Kit Tropical conferido completo com a cliente"],
      [14, "2026-01-23 14:15:00", "RETIRADA",    "Responsável Cláudia assinou contrato em nome do Buffet Encanto Infantil"],
      [14, "2026-01-25 18:10:00", "DEVOLUCAO",   "Devolução pontual e todas as peças intactas"],
      [16, "2026-02-20 14:05:00", "RETIRADA",    "Retirada efetuada pelo cerimonial com lista conferida"],
      [18, "2026-03-20 14:10:00", "RETIRADA",    "Evento escolar de sábado; contrato firmado pela coordenação"],
      [19, "2026-04-12 17:05:00", "DEVOLUCAO",   "Placa neon testada na devolução e funcionando perfeitamente"],
      [20, "2026-04-24 14:20:00", "RETIRADA",    "Kit Fazendinha + maquete de bolo retirados em van da casa de festas"],
      [22, "2026-05-24 18:15:00", "DEVOLUCAO",   "Tapete devolvido limpo e cortina de LED enrolada corretamente"],
      [24, "2026-06-28 17:15:00", "DEVOLUCAO",   "Uma bandeja rústica voltou lascada e faltou um arranjo tropical"],
      [25, "2026-07-12 18:10:00", "DEVOLUCAO",   "Boleira de porcelana trincada e letreiro LED com fio danificado"],
      [26, "2026-07-19 17:20:00", "DEVOLUCAO",   "Vaso dourado rachado na base e faltou uma bandeja dourada"],
      [27, "2026-07-26 18:25:00", "DEVOLUCAO",   "Placa neon apresentou mau contato e tapete voltou manchado"],
      [28, "2026-08-09 17:10:00", "DEVOLUCAO",   "Faltou 1 totem temático e 1 suporte de balão de chão"],
      [29, "2026-08-16 18:15:00", "DEVOLUCAO",   "Escada de lembrancinhas voltou com degrau solto e bandeja lascada"],
      [30, "2026-08-23 17:15:00", "DEVOLUCAO",   "Cortina de LED queimou um trecho e faltou 1 arranjo tropical"],
      [31, "2026-08-30 18:30:00", "DEVOLUCAO",   "Totem temático quebrado e maquete de bolo com arranhão profundo"],
      [32, "2026-09-13 17:25:00", "DEVOLUCAO",   "Cubo acrílico trincado na quina e faltou 1 totem"],
      [33, "2026-09-20 18:10:00", "DEVOLUCAO",   "Boleira de porcelana quebrada e faltou 1 bandeja dourada"],
      [34, "2026-09-27 17:20:00", "DEVOLUCAO",   "Escada com dobra solta e faltou 1 suporte de balão"],
      [35, "2026-10-25 18:20:00", "DEVOLUCAO",   "Vaso dourado trincado e cortina de LED em curto"],
      [36, "2026-11-08 18:15:00", "DEVOLUCAO",   "Bandeja dourada amassada e placa neon com acrílico trincado"],
      [37, "2026-12-05 14:15:00", "RETIRADA",    "Evento corporativo parceiro do Buffet Encanto Infantil"],
      [38, "2026-12-05 15:40:00", "RETIRADA",    "Cliente conferiu todos os totens do Kit Fazendinha"],
      [39, "2026-12-05 16:40:00", "RETIRADA",    "Ateliê Festa Pronta retirou Kit Casamento Intimista"],
      [40, "2026-11-29 14:00:00", "ATENDIMENTO", "Hotel Praia Dourada solicitou Kit Formatura Gold + bolo cenográfico"],
      [42, "2026-12-01 16:10:00", "ATENDIMENTO", "Livraria Papel & Cor reservou Kit Boho Terracota para lançamento"],
      [43, "2026-12-02 10:30:00", "ATENDIMENTO", "Academia Corpo em Ritmo agendou confraternização natalina"],
      [45, "2026-12-04 09:50:00", "ATENDIMENTO", "Construtora Atlântico Sul agendou abertura de ano com Kit Tropical"],
    ];
    const observacao = obsBruta.map(([id_reserva, data_hora, momento, texto], idx) => ({
      id_observacao: idx + 1, id_reserva, data_hora, momento, texto,
    }));

    const ocBruta = [
      [2,  5,  1, "QUEBRADA",  45.0, "2026-10-18", true,  "2026-10-25", "CONSERTADA"],
      [2,  6,  1, "FALTANDO",  60.0, "2026-10-18", true,  "2026-11-05", "REPOSTA"],
      [4,  14, 1, "QUEBRADA",  35.0, "2026-11-15", false, null,         null],
      [6,  5,  2, "QUEBRADA",  90.0, "2026-11-30", false, null,         null],
      [24, 30, 1, "QUEBRADA",  55.0, "2026-06-28", true,  "2026-07-04", "CONSERTADA"],
      [24, 27, 1, "FALTANDO",  40.0, "2026-06-28", true,  "2026-07-08", "REPOSTA"],
      [25, 18, 1, "QUEBRADA",  75.0, "2026-07-12", true,  "2026-07-20", "REPOSTA"],
      [25, 31, 1, "QUEBRADA", 120.0, "2026-07-12", true,  "2026-07-18", "CONSERTADA"],
      [26, 26, 1, "QUEBRADA",  85.0, "2026-07-19", true,  "2026-07-26", "CONSERTADA"],
      [26, 19, 1, "FALTANDO",  50.0, "2026-07-19", true,  "2026-07-29", "REPOSTA"],
      [27, 24, 1, "QUEBRADA", 150.0, "2026-07-26", true,  "2026-08-03", "CONSERTADA"],
      [27, 21, 1, "QUEBRADA",  95.0, "2026-07-26", true,  "2026-08-01", "CONSERTADA"],
      [28, 25, 1, "FALTANDO",  30.0, "2026-08-09", true,  "2026-08-17", "REPOSTA"],
      [28, 23, 1, "FALTANDO",  42.0, "2026-08-09", true,  "2026-08-19", "REPOSTA"],
      [29, 22, 1, "QUEBRADA",  65.0, "2026-08-16", true,  "2026-08-22", "CONSERTADA"],
      [29, 30, 1, "QUEBRADA",  55.0, "2026-08-16", true,  "2026-08-25", "CONSERTADA"],
      [30, 20, 1, "QUEBRADA",  70.0, "2026-08-23", true,  "2026-08-31", "REPOSTA"],
      [30, 27, 1, "FALTANDO",  40.0, "2026-08-23", true,  "2026-09-02", "REPOSTA"],
      [31, 25, 1, "QUEBRADA",  30.0, "2026-08-30", true,  "2026-09-06", "REPOSTA"],
      [31, 32, 1, "QUEBRADA", 110.0, "2026-08-30", true,  "2026-09-08", "CONSERTADA"],
      [32, 17, 1, "QUEBRADA", 140.0, "2026-09-13", true,  "2026-09-21", "CONSERTADA"],
      [32, 25, 1, "FALTANDO",  30.0, "2026-09-13", true,  "2026-09-24", "REPOSTA"],
      [33, 18, 1, "QUEBRADA",  75.0, "2026-09-20", true,  "2026-09-29", "REPOSTA"],
      [33, 19, 1, "FALTANDO",  50.0, "2026-09-20", true,  "2026-10-01", "REPOSTA"],
      [34, 22, 1, "QUEBRADA",  65.0, "2026-09-27", true,  "2026-10-03", "CONSERTADA"],
      [34, 23, 1, "FALTANDO",  42.0, "2026-09-27", true,  "2026-10-07", "REPOSTA"],
      [35, 26, 1, "QUEBRADA",  85.0, "2026-10-25", true,  "2026-11-02", "CONSERTADA"],
      [35, 20, 1, "QUEBRADA",  70.0, "2026-10-25", true,  "2026-11-06", "REPOSTA"],
      [36, 19, 1, "QUEBRADA",  50.0, "2026-11-08", false, null,         null],
      [36, 24, 1, "QUEBRADA", 150.0, "2026-11-08", false, null,         null],
      [35, 21, 1, "FALTANDO",  95.0, "2026-10-25", false, null,         null],
      [34, 30, 1, "FALTANDO",  55.0, "2026-09-27", false, null,         null],
    ];
    const ocorrencia = ocBruta.map(([id_reserva, id_peca, quantidade, tipo, valor_informado, data_registro, resolvida, data_resolucao, forma_resolucao], idx) => ({
      id_ocorrencia: idx + 1, id_reserva, id_peca, quantidade, tipo, valor_informado, data_registro, resolvida, data_resolucao, forma_resolucao,
    }));

    return { cliente, cliente_pf, cliente_pj, peca, kit, item_kit, reserva, item_reserva, contrato, observacao, ocorrencia };
  }

  const SEED = construirSeed();
  const copia = o => JSON.parse(JSON.stringify(o));
  let db;
  try { db = JSON.parse(localStorage.getItem(CHAVE)) || copia(SEED); } catch { db = copia(SEED); }
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(db)); } catch {} };

  const pad = n => String(n).padStart(2, "0");
  const agora = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
  };
  const hoje = () => agora().slice(0, 10);
  const novoId = (tab, campo) => Math.max(0, ...db[tab].map(r => r[campo])) + 1;
  const erro = (status, msg) => Object.assign(new Error(msg), { status });

  const paraIntPositivo = v => {
    if (v === "" || v === null || v === undefined || typeof v === "boolean") return null;
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : null;
  };
  const paraIntNaoNegativo = v => {
    if (v === "" || v === null || v === undefined || typeof v === "boolean") return null;
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 ? n : null;
  };
  const paraValorMonetario = v => {
    if (v === "" || v === null || v === undefined || typeof v === "boolean") return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > MAX_VALOR_OCORRENCIA) return null;
    const centavos = Math.round(n * 100);
    if (Math.abs(n * 100 - centavos) > 1e-6) return null;
    return centavos / 100;
  };

  const dataReal = (a, m, d) => {
    const x = new Date(Date.UTC(a, m - 1, d));
    return x.getUTCFullYear() === a && x.getUTCMonth() === m - 1 && x.getUTCDate() === d;
  };
  const paraData = v => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v ?? "").trim());
    return m && dataReal(+m[1], +m[2], +m[3]) ? m[0] : null;
  };
  const paraDataHora = v => {
    const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(v ?? "").trim());
    if (!m || !dataReal(+m[1], +m[2], +m[3]) || +m[4] > 23 || +m[5] > 59 || +(m[6] || 0) > 59) return null;
    return `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6] || "00"}`;
  };

  // Espelha vw_cliente_completo (cliente + cliente_pf + cliente_pj)
  const cliente = id => {
    const base = db.cliente.find(c => c.id_cliente === id);
    if (!base) return null;
    const pf = (db.cliente_pf || []).find(x => x.id_cliente === id) || null;
    const pj = (db.cliente_pj || []).find(x => x.id_cliente === id) || null;
    return {
      ...base,
      documento: pf?.cpf || pj?.cnpj || null,
      cpf: pf?.cpf || null,
      data_nascimento: pf?.data_nascimento || null,
      cnpj: pj?.cnpj || null,
      razao_social: pj?.razao_social || null,
      nome_responsavel: pj?.nome_responsavel || null,
    };
  };
  const peca = id => db.peca.find(p => p.id_peca === id);
  const kit = id => db.kit.find(k => k.id_kit === id);

  const digitosBr = v => {
    const s = String(v || "").trim();
    const d = s.replace(/\D/g, "");
    if ((s.startsWith("+55") || d.startsWith("55")) && (d.length === 12 || d.length === 13)) {
      return d.slice(2);
    }
    return d;
  };
  const formatarTelefoneBr = d =>
    d.length === 11
      ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
      : d.length === 10
        ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
        : d;
  const formatarCpf = d => `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}`;
  const formatarCnpj = d => `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12, 14)}`;

  function validarDadosCliente(b) {
    const tipo_cliente = String(b?.tipo_cliente || "PF").trim().toUpperCase();
    if (!TIPOS_CLIENTE.has(tipo_cliente)) throw erro(400, "Tipo de cliente inválido. Use PF ou PJ.");
    const nome = String(b?.nome || "").trim();
    const telBruto = String(b?.telefone || "").trim();
    const instagram = String(b?.instagram || "").trim() || null;
    if (!nome || !telBruto) throw erro(400, "Nome e telefone são obrigatórios.");
    if (nome.length > 100) throw erro(400, "O nome pode ter no máximo 100 caracteres.");
    if (instagram && instagram.length > 60) throw erro(400, "O Instagram pode ter no máximo 60 caracteres.");
    const dig = digitosBr(telBruto);
    if (dig.length < 10 || dig.length > 11) {
      throw erro(400, "Informe um telefone válido, com DDD (10 ou 11 dígitos).");
    }
    const telefone = telBruto.length <= 20 && !telBruto.startsWith("+55") ? telBruto : formatarTelefoneBr(dig);
    if (telefone.length > 20) throw erro(400, "O telefone pode ter no máximo 20 caracteres.");

    if (tipo_cliente === "PF") {
      const cpfDig = String(b?.cpf || "").replace(/\D/g, "");
      if (cpfDig.length !== 11) throw erro(400, "Informe um CPF válido com 11 dígitos.");
      const cpf = formatarCpf(cpfDig);
      let data_nascimento = null;
      if (b?.data_nascimento !== undefined && b?.data_nascimento !== null && String(b.data_nascimento).trim() !== "") {
        data_nascimento = paraData(b.data_nascimento);
        if (!data_nascimento || data_nascimento < "1900-01-01") {
          throw erro(400, "Informe uma data de nascimento válida (AAAA-MM-DD, a partir de 1900).");
        }
      }
      return { tipo_cliente, nome, telefone, instagram, dig, documento: cpf, cpf, data_nascimento, cnpj: null, razao_social: null, nome_responsavel: null };
    }

    const cnpjDig = String(b?.cnpj || "").replace(/\D/g, "");
    if (cnpjDig.length !== 14) throw erro(400, "Informe um CNPJ válido com 14 dígitos.");
    const cnpj = formatarCnpj(cnpjDig);
    const razao_social = String(b?.razao_social || "").trim();
    const nome_responsavel = String(b?.nome_responsavel || "").trim();
    if (!razao_social) throw erro(400, "A razão social é obrigatória para Pessoa Jurídica.");
    if (razao_social.length > 120) throw erro(400, "A razão social pode ter no máximo 120 caracteres.");
    if (!nome_responsavel) throw erro(400, "O nome do responsável é obrigatório para Pessoa Jurídica.");
    if (nome_responsavel.length > 100) throw erro(400, "O nome do responsável pode ter no máximo 100 caracteres.");
    return { tipo_cliente, nome, telefone, instagram, dig, documento: cnpj, cpf: null, data_nascimento: null, cnpj, razao_social, nome_responsavel };
  }

  function extrairNumeroBusca(texto) {
    const limpo = String(texto || "").trim();
    const m = /^(?:n[º°o]?\s*|#\s*)?0*(\d+)$/i.exec(limpo);
    return m ? Number(m[1]) : null;
  }

  function picoReservado(id_peca) {
    const ativas = db.reserva.filter(r => ["RESERVADA", "RETIRADA"].includes(r.status));
    const qtd = r => db.item_reserva.filter(ir => ir.id_reserva === r.id_reserva && ir.id_peca === id_peca).reduce((s, ir) => s + ir.quantidade, 0);
    let pico = 0;
    for (const r1 of ativas.filter(r => qtd(r) > 0)) {
      const t = ativas.filter(r2 => r2.data_hora_retirada <= r1.data_hora_retirada && r2.data_hora_devolucao > r1.data_hora_retirada)
        .reduce((s, r2) => s + qtd(r2), 0);
      pico = Math.max(pico, t);
    }
    return pico;
  }

  function emOcorrencia(id_peca) {
    return db.ocorrencia.filter(o => o.id_peca === id_peca && !o.resolvida).reduce((s, o) => s + o.quantidade, 0);
  }

  // RN01
  function saldo(inicio, fim) {
    return db.peca.map(p => {
      const reservada = db.item_reserva.filter(ir => ir.id_peca === p.id_peca).filter(ir => {
        const r = db.reserva.find(x => x.id_reserva === ir.id_reserva);
        return ["RESERVADA", "RETIRADA"].includes(r.status) && r.data_hora_retirada < fim && r.data_hora_devolucao > inicio;
      }).reduce((s, ir) => s + ir.quantidade, 0);
      const em = emOcorrencia(p.id_peca);
      return {
        id_peca: p.id_peca,
        descricao: p.descricao,
        estoque: p.quantidade_estoque,
        reservada,
        em_ocorrencia: em,
        livre: p.quantidade_estoque - reservada - em,
      };
    }).sort((a, b) => a.descricao.localeCompare(b.descricao));
  }

  function detectarReservasComprometidas(filtroPecas = null) {
    const ativas = db.reserva
      .filter(r => ["RESERVADA", "RETIRADA"].includes(r.status))
      .sort((a, b) => a.data_hora_retirada.localeCompare(b.data_hora_retirada));
    if (!ativas.length) return [];

    const filtroSet = filtroPecas?.length ? new Set(filtroPecas.map(Number)) : null;
    const qtdNaReserva = (idRes, idPeca) =>
      db.item_reserva
        .filter(ir => ir.id_reserva === idRes && ir.id_peca === idPeca)
        .reduce((s, ir) => s + ir.quantidade, 0);

    const conflitos = [];
    for (const r of ativas) {
      if (r.status !== "RESERVADA") continue;
      const idsPecasReserva = [...new Set(db.item_reserva.filter(ir => ir.id_reserva === r.id_reserva).map(ir => ir.id_peca))];
      const sobrepostas = ativas.filter(o =>
        o.data_hora_retirada < r.data_hora_devolucao && o.data_hora_devolucao > r.data_hora_retirada
      );
      const instantes = [...new Set(sobrepostas.map(o =>
        o.data_hora_retirada < r.data_hora_retirada ? r.data_hora_retirada : o.data_hora_retirada
      ))];

      const pecasEmRisco = [];
      for (const idp of idsPecasReserva) {
        if (filtroSet && !filtroSet.has(idp)) continue;
        const p = peca(idp);
        if (!p) continue;
        let pico = 0;
        for (const inst of instantes) {
          const soma = sobrepostas
            .filter(o => o.data_hora_retirada <= inst && o.data_hora_devolucao > inst)
            .reduce((acc, o) => acc + qtdNaReserva(o.id_reserva, idp), 0);
          if (soma > pico) pico = soma;
        }
        const oc = emOcorrencia(idp);
        const faltamUnidades = pico + oc - p.quantidade_estoque;
        if (faltamUnidades > 0) {
          pecasEmRisco.push({
            id_peca: idp,
            descricao: p.descricao,
            faltam: faltamUnidades,
            em_ocorrencia: oc,
          });
        }
      }
      if (pecasEmRisco.length) {
        const c = cliente(r.id_cliente);
        conflitos.push({
          id_reserva: r.id_reserva,
          cliente: c.nome,
          telefone: c.telefone,
          data_festa: r.data_festa,
          data_hora_retirada: r.data_hora_retirada,
          pecas: pecasEmRisco,
        });
      }
    }
    return conflitos;
  }

  function composicao(id_kit) {
    return db.item_kit.filter(ik => ik.id_kit === id_kit);
  }

  function normalizarPecasKit(pecas) {
    if (!Array.isArray(pecas) || pecas.length === 0) throw erro(400, "Informe o nome e ao menos uma peça.");
    const vistos = new Set();
    const lista = [];
    const avisos = [];
    for (const item of pecas) {
      const id_peca = paraIntPositivo(item?.id_peca);
      const quantidade = paraIntPositivo(item?.quantidade);
      if (!id_peca || !quantidade) throw erro(400, "Cada peça do kit precisa de identificador válido e quantidade maior que zero.");
      if (vistos.has(id_peca)) throw erro(400, "Não repita a mesma peça na composição do kit.");
      const p = peca(id_peca);
      if (!p) throw erro(400, "Peça não encontrada no cadastro.");
      if (quantidade > p.quantidade_estoque) {
        avisos.push(`${p.descricao} pede ${quantidade}× no kit, mas o estoque total atual é ${p.quantidade_estoque}×.`);
      }
      vistos.add(id_peca);
      lista.push({ id_peca, quantidade });
    }
    return { lista, avisos };
  }

  const rotas = [
    ["GET", /^\/health$/, () => ({ ok: true, database: "demo_localStorage" })],

    ["GET", /^\/resumo$/, () => {
      const cont = {};
      db.reserva.forEach(r => (cont[r.status] = (cont[r.status] || 0) + 1));
      const nome = r => cliente(r.id_cliente).nome;
      return {
        status: Object.entries(cont).map(([status, qtd]) => ({ status, qtd })),
        proximas: db.reserva.filter(r => r.status === "RESERVADA")
          .sort((a, b) => a.data_hora_retirada.localeCompare(b.data_hora_retirada)).slice(0, 5)
          .map(r => ({ id_reserva: r.id_reserva, nome: nome(r), data_hora_retirada: r.data_hora_retirada, status: r.status })),
        devolucoes: db.reserva.filter(r => r.status === "RETIRADA")
          .sort((a, b) => a.data_hora_devolucao.localeCompare(b.data_hora_devolucao)).slice(0, 5)
          .map(r => ({ id_reserva: r.id_reserva, nome: nome(r), data_hora_devolucao: r.data_hora_devolucao })),
        ocorrenciasAbertas: db.ocorrencia.filter(o => !o.resolvida).length,
        alertasConflito: detectarReservasComprometidas(),
      };
    }],

    ["GET", /^\/disponibilidade$/, (q) => {
      const inicio = paraDataHora(q.inicio), fim = paraDataHora(q.fim);
      if (!inicio || !fim) throw erro(400, "Informe início e fim do período (data e hora válidas).");
      if (fim <= inicio) throw erro(400, "A devolução precisa ser depois da retirada.");
      const pecas = saldo(inicio, fim);
      const livre = Object.fromEntries(pecas.map(p => [p.id_peca, p]));
      const kits = [...db.kit].sort((a, b) => a.nome.localeCompare(b.nome)).map(k => {
        const faltam = composicao(k.id_kit)
          .filter(c => livre[c.id_peca].livre < c.quantidade)
          .map(c => `${livre[c.id_peca].descricao} (precisa ${c.quantidade}, livre ${Math.max(0, livre[c.id_peca].livre)})`);
        return { id_kit: k.id_kit, nome: k.nome, faltam, disponivel: faltam.length === 0 };
      });
      return { pecas, kits };
    }],

    ["GET", /^\/clientes$/, () => [...db.cliente].sort((a, b) => a.nome.localeCompare(b.nome))
      .map(c => ({ ...cliente(c.id_cliente), reservas: db.reserva.filter(r => r.id_cliente === c.id_cliente).length }))],

    ["POST", /^\/clientes$/, (q, b) => {
      const dados = validarDadosCliente(b);
      const dono = db.cliente.find(c => digitosBr(c.telefone) === dados.dig);
      if (dono) throw erro(409, `Já existe cliente com esse telefone (${dono.nome}).`);
      if (dados.tipo_cliente === "PF") {
        const dup = db.cliente_pf.find(x => x.cpf === dados.cpf);
        if (dup) throw erro(409, `Já existe cliente com esse CPF (${cliente(dup.id_cliente)?.nome}).`);
      } else {
        const dup = db.cliente_pj.find(x => x.cnpj === dados.cnpj);
        if (dup) throw erro(409, `Já existe cliente com esse CNPJ (${cliente(dup.id_cliente)?.nome}).`);
      }
      const id = novoId("cliente", "id_cliente");
      db.cliente.push({ id_cliente: id, tipo_cliente: dados.tipo_cliente, nome: dados.nome, telefone: dados.telefone, instagram: dados.instagram });
      if (dados.tipo_cliente === "PF") {
        db.cliente_pf.push({ id_cliente: id, cpf: dados.cpf, data_nascimento: dados.data_nascimento });
      } else {
        db.cliente_pj.push({ id_cliente: id, cnpj: dados.cnpj, razao_social: dados.razao_social, nome_responsavel: dados.nome_responsavel });
      }
      return {
        id_cliente: id,
        tipo_cliente: dados.tipo_cliente,
        telefone: dados.telefone,
        documento: dados.documento,
        cpf: dados.cpf,
        data_nascimento: dados.data_nascimento,
        cnpj: dados.cnpj,
        razao_social: dados.razao_social,
        nome_responsavel: dados.nome_responsavel,
      };
    }],

    ["PUT", /^\/clientes\/(\d+)$/, (q, b, id) => {
      const alvo = db.cliente.find(c => c.id_cliente === id);
      if (!alvo) throw erro(404, "Cliente não encontrado.");
      const dados = validarDadosCliente(b);
      const dono = db.cliente.find(c => digitosBr(c.telefone) === dados.dig && c.id_cliente !== id);
      if (dono) throw erro(409, `Já existe cliente com esse telefone (${dono.nome}).`);
      if (dados.tipo_cliente === "PF") {
        const dup = db.cliente_pf.find(x => x.cpf === dados.cpf && x.id_cliente !== id);
        if (dup) throw erro(409, `Já existe cliente com esse CPF (${cliente(dup.id_cliente)?.nome}).`);
      } else {
        const dup = db.cliente_pj.find(x => x.cnpj === dados.cnpj && x.id_cliente !== id);
        if (dup) throw erro(409, `Já existe cliente com esse CNPJ (${cliente(dup.id_cliente)?.nome}).`);
      }
      Object.assign(alvo, { tipo_cliente: dados.tipo_cliente, nome: dados.nome, telefone: dados.telefone, instagram: dados.instagram });
      db.cliente_pf = db.cliente_pf.filter(x => x.id_cliente !== id);
      db.cliente_pj = db.cliente_pj.filter(x => x.id_cliente !== id);
      if (dados.tipo_cliente === "PF") {
        db.cliente_pf.push({ id_cliente: id, cpf: dados.cpf, data_nascimento: dados.data_nascimento });
      } else {
        db.cliente_pj.push({ id_cliente: id, cnpj: dados.cnpj, razao_social: dados.razao_social, nome_responsavel: dados.nome_responsavel });
      }
      return {
        ok: true,
        tipo_cliente: dados.tipo_cliente,
        telefone: dados.telefone,
        documento: dados.documento,
        cpf: dados.cpf,
        data_nascimento: dados.data_nascimento,
        cnpj: dados.cnpj,
        razao_social: dados.razao_social,
        nome_responsavel: dados.nome_responsavel,
      };
    }],

    ["GET", /^\/pecas$/, () => [...db.peca].sort((a, b) => a.descricao.localeCompare(b.descricao))
      .map(p => ({ ...p, em_ocorrencia: emOcorrencia(p.id_peca) }))],

    ["POST", /^\/pecas$/, (q, b) => {
      const descricao = String(b.descricao || "").trim();
      const qtd = paraIntNaoNegativo(b.quantidade_estoque);
      if (!descricao || qtd === null) throw erro(400, "Informe descrição e estoque inteiro (0 ou mais).");
      if (descricao.length > 150) throw erro(400, "A descrição da peça pode ter no máximo 150 caracteres.");
      if (db.peca.some(p => p.descricao.toLowerCase() === descricao.toLowerCase())) throw erro(409, "Já existe peça com essa descrição.");
      const id = novoId("peca", "id_peca");
      db.peca.push({ id_peca: id, descricao, quantidade_estoque: qtd });
      return { id_peca: id };
    }],

    ["PUT", /^\/pecas\/(\d+)$/, (q, b, id) => {
      const alvo = peca(id);
      if (!alvo) throw erro(404, "Peça não encontrada.");
      const descricao = String(b.descricao || "").trim();
      const qtd = paraIntNaoNegativo(b.quantidade_estoque);
      if (!descricao || qtd === null) throw erro(400, "Informe descrição e estoque inteiro (0 ou mais).");
      if (descricao.length > 150) throw erro(400, "A descrição da peça pode ter no máximo 150 caracteres.");
      if (db.peca.some(p => p.descricao.toLowerCase() === descricao.toLowerCase() && p.id_peca !== id)) {
        throw erro(409, "Já existe peça com essa descrição.");
      }
      const pico = picoReservado(id), emOc = emOcorrencia(id), minimo = pico + emOc;
      if (qtd < minimo) {
        throw erro(409, `O estoque não pode ficar abaixo de ${minimo}: há ${pico} em reservas ativas no mesmo período e ${emOc} em ocorrências em aberto.`);
      }
      Object.assign(alvo, { descricao, quantidade_estoque: qtd });
      const avisos = db.item_kit
        .filter(ik => ik.id_peca === id && ik.quantidade > qtd)
        .map(ik => ({ nome: kit(ik.id_kit)?.nome || "Kit", quantidade: ik.quantidade }))
        .sort((a, b) => a.nome.localeCompare(b.nome))
        .map(k => `${k.nome} precisa de ${k.quantidade}× desta peça (estoque atual: ${qtd}×).`);
      return { ok: true, avisos };
    }],

    ["GET", /^\/kits$/, () => [...db.kit].sort((a, b) => a.nome.localeCompare(b.nome)).map(k => ({
      id_kit: k.id_kit,
      nome: k.nome,
      pecas: composicao(k.id_kit)
        .map(c => {
          const p = peca(c.id_peca);
          return { id_peca: c.id_peca, descricao: p.descricao, quantidade: c.quantidade, estoque: p.quantidade_estoque };
        })
        .sort((a, b) => a.descricao.localeCompare(b.descricao)),
    }))],

    ["POST", /^\/kits$/, (q, b) => {
      const nome = String(b.nome || "").trim();
      if (!nome) throw erro(400, "Informe o nome e ao menos uma peça.");
      if (nome.length > 80) throw erro(400, "O nome do kit pode ter no máximo 80 caracteres.");
      const { lista, avisos } = normalizarPecasKit(b.pecas);
      if (db.kit.some(k => k.nome.toLowerCase() === nome.toLowerCase())) throw erro(409, "Já existe kit com esse nome.");
      const id = novoId("kit", "id_kit");
      db.kit.push({ id_kit: id, nome });
      lista.forEach(p => db.item_kit.push({ id_kit: id, id_peca: p.id_peca, quantidade: p.quantidade }));
      return { id_kit: id, avisos };
    }],

    ["PUT", /^\/kits\/(\d+)$/, (q, b, id) => {
      const alvo = kit(id);
      if (!alvo) throw erro(404, "Kit não encontrado.");
      const nome = String(b.nome || "").trim();
      if (!nome) throw erro(400, "Informe o nome e ao menos uma peça.");
      if (nome.length > 80) throw erro(400, "O nome do kit pode ter no máximo 80 caracteres.");
      const { lista, avisos } = normalizarPecasKit(b.pecas);
      if (db.kit.some(k => k.nome.toLowerCase() === nome.toLowerCase() && k.id_kit !== id)) {
        throw erro(409, "Já existe kit com esse nome.");
      }
      alvo.nome = nome;
      db.item_kit = db.item_kit.filter(ik => ik.id_kit !== id);
      lista.forEach(p => db.item_kit.push({ id_kit: id, id_peca: p.id_peca, quantidade: p.quantidade }));
      return { ok: true, avisos };
    }],

    ["GET", /^\/reservas$/, (q) => {
      if (q.status !== undefined && q.status !== "" && !STATUS_VALIDOS.has(q.status)) {
        throw erro(400, "Status de filtro inválido.");
      }
      let cid = null;
      if (q.id_cliente !== undefined && q.id_cliente !== "") {
        cid = paraIntPositivo(q.id_cliente);
        if (!cid) throw erro(400, "Identificador de cliente inválido.");
      }
      let dtIni = null, dtFim = null;
      if (q.inicio !== undefined && q.inicio !== "") {
        dtIni = paraData(q.inicio);
        if (!dtIni) throw erro(400, "Data inicial inválida. Use AAAA-MM-DD.");
      }
      if (q.fim !== undefined && q.fim !== "") {
        dtFim = paraData(q.fim);
        if (!dtFim) throw erro(400, "Data final inválida. Use AAAA-MM-DD.");
      }
      if (dtIni && dtFim && dtFim < dtIni) {
        throw erro(400, "A data final do filtro não pode ser anterior à data inicial.");
      }
      const termoCli = q.cliente !== undefined ? String(q.cliente).trim() : "";
      const numBusca = termoCli ? extrairNumeroBusca(termoCli) : null;

      return db.reserva
        .filter(r => !q.status || r.status === q.status)
        .filter(r => !cid || r.id_cliente === cid)
        .filter(r => {
          if (!termoCli) return true;
          const c = cliente(r.id_cliente);
          const tl = termoCli.toLowerCase();
          const matchTexto = c.nome.toLowerCase().includes(tl)
            || (c.razao_social || "").toLowerCase().includes(tl)
            || (c.documento || "").toLowerCase().includes(tl);
          return numBusca ? (matchTexto || r.id_reserva === numBusca) : matchTexto;
        })
        .filter(r => !dtIni || r.data_festa >= dtIni)
        .filter(r => !dtFim || r.data_festa <= dtFim)
        .sort((a, b) => b.data_hora_retirada.localeCompare(a.data_hora_retirada))
        .map(r => {
          const itens = db.item_reserva.filter(ir => ir.id_reserva === r.id_reserva);
          const kits = [...new Set(itens.filter(i => i.id_kit).map(i => kit(i.id_kit)?.nome).filter(Boolean))].join(", ") || null;
          const c = cliente(r.id_cliente);
          return {
            ...r,
            cliente: c.nome,
            tipo_cliente: c.tipo_cliente,
            documento: c.documento,
            razao_social: c.razao_social,
            nome_responsavel: c.nome_responsavel,
            telefone: c.telefone,
            instagram: c.instagram,
            kits,
            avulsas: itens.filter(i => !i.id_kit).length,
            total_pecas: itens.reduce((s, i) => s + i.quantidade, 0),
          };
        });
    }],

    ["GET", /^\/reservas\/(\d+)$/, (q, b, id) => {
      const r = db.reserva.find(x => x.id_reserva === id);
      if (!r) throw erro(404, "Reserva não encontrada.");
      const c = cliente(r.id_cliente);
      return {
        reserva: {
          ...r,
          cliente: c.nome,
          tipo_cliente: c.tipo_cliente,
          documento: c.documento,
          cpf: c.cpf,
          cnpj: c.cnpj,
          razao_social: c.razao_social,
          nome_responsavel: c.nome_responsavel,
          telefone: c.telefone,
          instagram: c.instagram,
        },
        itens: db.item_reserva.filter(i => i.id_reserva === id)
          .map(i => ({
            id_peca: i.id_peca,
            descricao: peca(i.id_peca).descricao,
            origem: i.id_kit ? (kit(i.id_kit)?.nome || "Kit") : "Avulsa",
            quantidade: i.quantidade,
          }))
          .sort((a, b) => a.origem.localeCompare(b.origem) || a.descricao.localeCompare(b.descricao)),
        contrato: db.contrato.find(x => x.id_reserva === id) || null,
        observacoes: db.observacao.filter(o => o.id_reserva === id).sort((a, b) => a.data_hora.localeCompare(b.data_hora)),
        ocorrencias: db.ocorrencia.filter(o => o.id_reserva === id).map(o => ({
          ...o,
          valor_informado: Number(o.valor_informado),
          resolvida: Boolean(o.resolvida),
          descricao: peca(o.id_peca).descricao,
        })),
      };
    }],

    ["POST", /^\/reservas$/, (q, b) => {
      const { id_cliente, kits = [], pecas = [], observacao } = b;
      const clienteId = paraIntPositivo(id_cliente);
      if (!clienteId || !b.data_festa || !b.retirada || !b.devolucao) {
        throw erro(400, "Preencha cliente, data da festa, retirada e devolução.");
      }
      const data_festa = paraData(b.data_festa);
      const retirada = paraDataHora(b.retirada);
      const devolucao = paraDataHora(b.devolucao);
      if (!data_festa || !retirada || !devolucao) throw erro(400, "Data ou horário inválido. Use AAAA-MM-DD e HH:MM.");
      if (devolucao <= retirada) throw erro(400, "A devolução precisa ser depois da retirada.");
      if (data_festa < retirada.slice(0, 10) || data_festa > devolucao.slice(0, 10)) {
        throw erro(400, "A data da festa precisa estar entre a retirada e a devolução.");
      }
      if (!Array.isArray(kits) || !Array.isArray(pecas)) throw erro(400, "Formato inválido para kits ou peças.");
      if (!cliente(clienteId)) throw erro(404, "Cliente não encontrado.");
      if (data_festa < hoje()) throw erro(400, "A data da festa não pode ser anterior a hoje.");
      if (retirada.slice(0, 10) < hoje()) throw erro(400, "A retirada não pode ser marcada para um dia que já passou.");
      const obsLimpa = observacao ? String(observacao).trim() : "";
      if (obsLimpa.length > 500) throw erro(400, "A observação pode ter no máximo 500 caracteres.");

      const itens = [];
      const kitsVistos = new Set();
      for (const rawKit of kits) {
        const id_kit = paraIntPositivo(rawKit);
        if (!id_kit) throw erro(400, "Kit inválido na reserva.");
        if (kitsVistos.has(id_kit)) {
          throw erro(400, "Não repita o mesmo kit na reserva; use peças avulsas para unidades extras.");
        }
        kitsVistos.add(id_kit);
        if (!kit(id_kit)) throw erro(404, `Kit nº ${id_kit} não encontrado.`);
        composicao(id_kit).forEach(c => itens.push({ id_peca: c.id_peca, id_kit, quantidade: c.quantidade }));
      }

      const avulsasMap = new Map();
      for (const p of pecas) {
        const qt = Number(p?.quantidade || 0);
        if (qt === 0) continue;
        const id_peca = paraIntPositivo(p?.id_peca);
        const quantidade = paraIntPositivo(qt);
        if (!id_peca || !quantidade) throw erro(400, "Peça avulsa com identificador ou quantidade inválida.");
        if (!peca(id_peca)) throw erro(404, "Uma ou mais peças selecionadas não foram encontradas no cadastro.");
        avulsasMap.set(id_peca, (avulsasMap.get(id_peca) || 0) + quantidade);
      }
      for (const [id_peca, quantidade] of avulsasMap.entries()) {
        itens.push({ id_peca, id_kit: null, quantidade });
      }
      if (!itens.length) throw erro(400, "Escolha ao menos um kit ou uma peça.");

      const livres = Object.fromEntries(saldo(retirada, devolucao).map(p => [p.id_peca, p]));
      const precisa = {};
      itens.forEach(i => (precisa[i.id_peca] = (precisa[i.id_peca] || 0) + i.quantidade));
      const faltam = Object.entries(precisa)
        .filter(([id, qt]) => livres[id].livre < qt)
        .map(([id, qt]) => `${livres[id].descricao} (precisa ${qt}, livre ${Math.max(0, livres[id].livre)})`);
      if (faltam.length) throw erro(409, "Itens indisponíveis no período: " + faltam.join("; "));

      const id = novoId("reserva", "id_reserva");
      db.reserva.push({
        id_reserva: id,
        id_cliente: clienteId,
        data_pedido: hoje(),
        data_festa,
        data_hora_retirada: retirada,
        data_hora_devolucao: devolucao,
        status: "RESERVADA",
      });
      itens.forEach(i => db.item_reserva.push({ id_item_reserva: novoId("item_reserva", "id_item_reserva"), id_reserva: id, ...i }));
      if (obsLimpa) {
        db.observacao.push({ id_observacao: novoId("observacao", "id_observacao"), id_reserva: id, data_hora: agora(), momento: "ATENDIMENTO", texto: obsLimpa });
      }
      return { id_reserva: id };
    }],

    ["POST", /^\/reservas\/(\d+)\/observacoes$/, (q, b, id) => {
      const res = db.reserva.find(x => x.id_reserva === id);
      if (!res) throw erro(404, "Reserva não encontrada.");
      const momento = String(b.momento || "").trim();
      const texto = String(b.texto || "").trim();
      if (!MOMENTOS_VALIDOS.has(momento)) throw erro(400, "Momento inválido. Use ATENDIMENTO, RETIRADA ou DEVOLUCAO.");
      if (momento === "RETIRADA" && res.status === "RESERVADA") throw erro(409, "A retirada ainda não aconteceu; use o momento Atendimento.");
      if (momento === "DEVOLUCAO" && ["RESERVADA", "RETIRADA"].includes(res.status)) throw erro(409, "A devolução ainda não aconteceu; use outro momento.");
      if (!texto) throw erro(400, "Escreva a observação.");
      if (texto.length > 500) throw erro(400, "A observação pode ter no máximo 500 caracteres.");
      db.observacao.push({ id_observacao: novoId("observacao", "id_observacao"), id_reserva: id, data_hora: agora(), momento, texto });
      return { ok: true };
    }],

    ["POST", /^\/reservas\/(\d+)\/retirada$/, (q, b, id) => {
      const r = db.reserva.find(x => x.id_reserva === id);
      if (!r) throw erro(404, "Reserva não encontrada.");
      const condicoes = String(b.condicoes || "").trim();
      if (!condicoes) throw erro(400, "Informe as condições do contrato.");
      if (r.status !== "RESERVADA") throw erro(409, `A reserva está ${r.status} e não pode ser retirada.`);
      const obsLimpa = b.observacao ? String(b.observacao).trim() : "";
      if (obsLimpa.length > 500) throw erro(400, "A observação pode ter no máximo 500 caracteres.");
      db.contrato.push({ id_contrato: novoId("contrato", "id_contrato"), id_reserva: id, data_hora_assinatura: agora(), condicoes });
      r.status = "RETIRADA";
      if (obsLimpa) {
        db.observacao.push({ id_observacao: novoId("observacao", "id_observacao"), id_reserva: id, data_hora: agora(), momento: "RETIRADA", texto: obsLimpa });
      }
      return { ok: true };
    }],

    ["POST", /^\/reservas\/(\d+)\/devolucao$/, (q, b, id) => {
      const r = db.reserva.find(x => x.id_reserva === id);
      if (!r) throw erro(404, "Reserva não encontrada.");
      if (r.status !== "RETIRADA") throw erro(409, `A reserva está ${r.status}; só reservas retiradas podem ser devolvidas.`);
      const ocs = b.ocorrencias || [];
      if (!Array.isArray(ocs)) throw erro(400, "Lista de ocorrências inválida.");
      const obsLimpa = b.observacao ? String(b.observacao).trim() : "";
      if (obsLimpa.length > 500) throw erro(400, "A observação pode ter no máximo 500 caracteres.");
      const saiu = {};
      db.item_reserva.filter(i => i.id_reserva === id).forEach(i => (saiu[i.id_peca] = (saiu[i.id_peca] || 0) + i.quantidade));
      const acumulado = {};
      const validadas = [];
      const pecasAfetadas = new Set();

      for (const o of ocs) {
        const id_peca = paraIntPositivo(o?.id_peca);
        const quantidade = paraIntPositivo(o?.quantidade);
        const tipo = String(o?.tipo || "").trim();
        const valor = paraValorMonetario(o?.valor);
        if (!id_peca || !quantidade) throw erro(400, "Cada ocorrência precisa de peça válida e quantidade maior que zero.");
        if (!TIPOS_OCORRENCIA.has(tipo)) throw erro(400, "Tipo de ocorrência inválido. Use QUEBRADA ou FALTANDO.");
        if (valor === null) {
          throw erro(400, "Informe um valor válido em reais (até 2 casas decimais, entre R$ 0,00 e R$ 99.999.999,99).");
        }
        acumulado[id_peca] = (acumulado[id_peca] || 0) + quantidade;
        if (!saiu[id_peca] || acumulado[id_peca] > saiu[id_peca]) {
          throw erro(400, "Ocorrência com peça ou quantidade maior do que saiu na lista de reserva.");
        }
        pecasAfetadas.add(id_peca);
        validadas.push({ id_peca, quantidade, tipo, valor });
      }

      validadas.forEach(o => db.ocorrencia.push({
        id_ocorrencia: novoId("ocorrencia", "id_ocorrencia"),
        id_reserva: id,
        id_peca: o.id_peca,
        quantidade: o.quantidade,
        tipo: o.tipo,
        valor_informado: o.valor,
        data_registro: hoje(),
        forma_resolucao: null,
        resolvida: false,
        data_resolucao: null,
      }));
      r.status = validadas.length ? "DEVOLVIDA_COM_OCORRENCIA" : "DEVOLVIDA";
      if (obsLimpa) {
        db.observacao.push({ id_observacao: novoId("observacao", "id_observacao"), id_reserva: id, data_hora: agora(), momento: "DEVOLUCAO", texto: obsLimpa });
      }
      const conflitosFuturos = pecasAfetadas.size ? detectarReservasComprometidas([...pecasAfetadas]) : [];
      return { ok: true, status: r.status, conflitosFuturos };
    }],

    ["GET", /^\/ocorrencias$/, (q) => {
      if (q.situacao && q.situacao !== "abertas" && q.situacao !== "resolvidas") {
        throw erro(400, "Situação inválida. Use abertas, resolvidas ou vazio.");
      }
      const resParam = q.id_reserva ?? q.reserva;
      let rid = null;
      if (resParam !== undefined && String(resParam).trim() !== "") {
        rid = extrairNumeroBusca(resParam) ?? paraIntPositivo(resParam);
        if (!rid) throw erro(400, "Número de reserva inválido.");
      }
      let cid = null;
      if (q.id_cliente !== undefined && q.id_cliente !== "") {
        cid = paraIntPositivo(q.id_cliente);
        if (!cid) throw erro(400, "Identificador de cliente inválido.");
      }
      let pid = null;
      if (q.id_peca !== undefined && q.id_peca !== "") {
        pid = paraIntPositivo(q.id_peca);
        if (!pid) throw erro(400, "Identificador de peça inválido.");
      }

      const conflitos = detectarReservasComprometidas();
      const pecasBloqueando = new Set(conflitos.flatMap(cf => cf.pecas.map(p => p.id_peca)));

      return db.ocorrencia
        .filter(o => q.situacao !== "abertas" || !o.resolvida)
        .filter(o => q.situacao !== "resolvidas" || o.resolvida)
        .filter(o => !rid || o.id_reserva === rid)
        .filter(o => !pid || o.id_peca === pid)
        .map(o => {
          const r = db.reserva.find(x => x.id_reserva === o.id_reserva);
          const c = cliente(r.id_cliente);
          return {
            ...o,
            id_cliente: r.id_cliente,
            data_festa: r.data_festa,
            valor_informado: Number(o.valor_informado),
            resolvida: Boolean(o.resolvida),
            descricao: peca(o.id_peca).descricao,
            cliente: c.nome,
            tipo_cliente: c.tipo_cliente,
            bloqueando_futura: !o.resolvida && pecasBloqueando.has(o.id_peca),
          };
        })
        .filter(o => !cid || o.id_cliente === cid)
        .filter(o => !q.cliente || o.cliente.toLowerCase().includes(q.cliente.toLowerCase()))
        .filter(o => !q.peca || o.descricao.toLowerCase().includes(q.peca.toLowerCase()))
        .sort((a, b) => Number(a.resolvida) - Number(b.resolvida) || b.data_registro.localeCompare(a.data_registro) || b.id_ocorrencia - a.id_ocorrencia);
    }],

    ["POST", /^\/ocorrencias\/(\d+)\/resolver$/, (q, b, id) => {
      const o = db.ocorrencia.find(x => x.id_ocorrencia === id);
      if (!o) throw erro(404, "Ocorrência não encontrada.");
      const forma = String(b.forma || "").trim();
      if (!FORMAS_RESOLUCAO.has(forma)) throw erro(400, "Informe a forma de resolução: CONSERTADA ou REPOSTA.");
      if (o.resolvida) throw erro(409, "Essa ocorrência já foi encerrada.");
      if (forma === "CONSERTADA" && o.tipo !== "QUEBRADA") {
        throw erro(400, "Só peça quebrada pode ser consertada; peça que faltou precisa ser reposta.");
      }
      o.resolvida = true;
      o.data_resolucao = hoje();
      o.forma_resolucao = forma;
      return { ok: true };
    }],
  ];

  window.demoApi = async function (caminho, opcoes = {}) {
    const metodo = opcoes.method || "GET";
    const [rota, qs] = caminho.split("?");
    const q = Object.fromEntries(new URLSearchParams(qs || ""));
    const corpo = opcoes.body ? JSON.parse(JSON.stringify(opcoes.body)) : {};
    for (const [m, re, fn] of rotas) {
      const achou = m === metodo && rota.match(re);
      if (achou) {
        const r = fn(q, corpo, achou[1] ? Number(achou[1]) : undefined);
        if (metodo !== "GET") salvar();
        return copia(r);
      }
    }
    throw erro(404, "Rota não encontrada: " + caminho);
  };

  window.demoReset = function () {
    db = copia(SEED);
    salvar();
  };

  window.demoAtualizarDatas = function () {
    const base = new Date("2026-12-04T12:00:00");
    const atual = new Date(hoje() + "T12:00:00");
    const diffDias = Math.round((atual.getTime() - base.getTime()) / 864e5);
    if (diffDias <= 0) return false;
    const deslocar = str => {
      if (!str) return str;
      const temHora = str.length > 10;
      const d = new Date((temHora ? str.slice(0, 10) : str) + "T12:00:00");
      d.setDate(d.getDate() + diffDias);
      const novaData = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      return temHora ? novaData + str.slice(10) : novaData;
    };
    const novo = copia(SEED);
    novo.reserva.forEach(r => {
      r.data_pedido = deslocar(r.data_pedido);
      r.data_festa = deslocar(r.data_festa);
      r.data_hora_retirada = deslocar(r.data_hora_retirada);
      r.data_hora_devolucao = deslocar(r.data_hora_devolucao);
    });
    novo.contrato.forEach(c => { c.data_hora_assinatura = deslocar(c.data_hora_assinatura); });
    novo.observacao.forEach(o => { o.data_hora = deslocar(o.data_hora); });
    novo.ocorrencia.forEach(o => {
      o.data_registro = deslocar(o.data_registro);
      if (o.data_resolucao) o.data_resolucao = deslocar(o.data_resolucao);
    });
    db = novo;
    salvar();
    return true;
  };
})();
