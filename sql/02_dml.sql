-- =====================================================================
-- PROJETÃO · PEGUE E MONTE
-- 02_dml.sql — DML: inserção, atualização e exclusão de dados
-- Volume: >= 30 registros em todas as tabelas de entidades (incluindo
--         superclasse cliente e subclasses cliente_pf / cliente_pj)
-- Rodar depois do 01_ddl.sql
-- =====================================================================
USE pegue_e_monte;

SET NAMES utf8mb4;  -- garante acentos corretos ao rodar o script

-- O MySQL Workbench vem com "Safe Updates" ligado, que bloqueia UPDATE/DELETE
-- cujo WHERE não usa chave (e UPDATE com JOIN). Desliga só durante este script
-- e restaura o valor original no fim.
SET @safe_updates_antes = @@SQL_SAFE_UPDATES;
SET SQL_SAFE_UPDATES = 0;

-- ---------------------------------------------------------------------
-- 1. INSERT — cadastros (60 clientes: 30 PF + 30 PJ; 32 peças; 30 kits)
-- ---------------------------------------------------------------------
-- 1.1 Superclasse CLIENTE (IDs 1..30 = PF; IDs 31..60 = PJ)
INSERT INTO cliente (tipo_cliente, nome, telefone, instagram) VALUES
  -- Clientes Pessoa Física (1..30) — preserva IDs 1..8 originais
  ('PF', 'Mariana Souza',          '(81) 99812-4501', '@mari.souza'),       -- 1
  ('PF', 'João Pedro Lima',        '(81) 99733-2210', NULL),                -- 2
  ('PF', 'Carla Mendes',           '(81) 98845-9012', '@carlamendes'),      -- 3
  ('PF', 'Fernanda Albuquerque',   '(81) 99120-7788', NULL),                -- 4
  ('PF', 'Rafael Cavalcanti',      '(81) 98567-3301', '@rafa.cav'),         -- 5
  ('PF', 'Ana Beatriz Rocha',      '(81) 99654-1209', NULL),                -- 6
  ('PF', 'Lucas Ferreira',         '(81) 98701-4456', '@lucasf'),           -- 7 (tel atualizado na seção 3.5)
  ('PF', 'Beatriz Monteiro',       '(81) 99288-6630', '@bia.monteiro'),     -- 8
  ('PF', 'Camila Vasconcelos',     '(81) 99411-1009', '@camilavasc'),       -- 9
  ('PF', 'Thiago Nogueira',        '(81) 98322-1010', NULL),                -- 10
  ('PF', 'Larissa Moura',          '(81) 99543-1011', '@lari.moura'),       -- 11
  ('PF', 'Bruno Henrique Silva',   '(81) 98611-1012', '@brunohs'),          -- 12
  ('PF', 'Juliana Barros',         '(81) 99187-1013', '@jubarros'),         -- 13
  ('PF', 'Diego Santana',          '(81) 98455-1014', NULL),                -- 14
  ('PF', 'Patrícia Gomes',         '(81) 99304-1015', '@patygomes'),        -- 15
  ('PF', 'Eduardo Teixeira',       '(81) 98762-1016', NULL),                -- 16
  ('PF', 'Aline Correia',          '(81) 99219-1017', '@aline.correia'),    -- 17
  ('PF', 'Gustavo Bezerra',        '(81) 98590-1018', '@gustavobez'),       -- 18
  ('PF', 'Renata Figueiredo',      '(81) 99608-1019', '@renatafig'),        -- 19
  ('PF', 'Felipe Arruda',          '(81) 98234-1020', NULL),                -- 20
  ('PF', 'Vanessa Lins',           '(81) 99741-1021', '@vanessalins'),      -- 21
  ('PF', 'Rodrigo Nascimento',     '(81) 98899-1022', '@rodrigonasc'),      -- 22
  ('PF', 'Isabela Batista',        '(81) 99145-1023', '@isabatista'),       -- 23
  ('PF', 'Matheus Queiroz',        '(81) 98376-1024', NULL),                -- 24
  ('PF', 'Tatiana Medeiros',       '(81) 99502-1025', '@tatimedeiros'),     -- 25
  ('PF', 'André Luiz Peixoto',     '(81) 98643-1026', NULL),                -- 26
  ('PF', 'Débora Carneiro',        '(81) 99270-1027', '@deboracarneiro'),   -- 27
  ('PF', 'Vinícius Tavares',       '(81) 98912-1028', '@vinitavares'),      -- 28 (sem reserva)
  ('PF', 'Sabrina Coutinho',       '(81) 99488-1029', NULL),                -- 29 (sem reserva)
  ('PF', 'Henrique Duarte',        '(81) 98175-1030', '@henriqued'),        -- 30 (sem reserva)

  -- Clientes Pessoa Jurídica (31..60) — buffets, escolas, cerimonialistas, empresas
  ('PJ', 'Buffet Encanto Infantil',    '(81) 3321-4031', '@buffetencanto'),     -- 31
  ('PJ', 'Cerimonial Brilho & Arte',   '(81) 3321-4032', '@brilhoearte.pe'),    -- 32
  ('PJ', 'Colégio Horizonte Recife',   '(81) 3422-4033', '@colegiohorizonte'),  -- 33
  ('PJ', 'Casa de Festas Alegria',     '(81) 3224-4034', '@casafestasalegria'), -- 34
  ('PJ', 'Studio Doce Celebrar',       '(81) 99910-4035', '@docecelebrar'),     -- 35
  ('PJ', 'Igreja Comunidade Vida',     '(81) 3441-4036', NULL),                 -- 36
  ('PJ', 'Clínica Sorriso Pleno',      '(81) 3301-4037', '@clinicasorriso'),    -- 37
  ('PJ', 'Espaço Kids Boa Viagem',     '(81) 3326-4038', '@espacokidsbv'),      -- 38
  ('PJ', 'Confeitaria Flor de Açúcar', '(81) 99820-4039', '@flordeacucar.pe'),  -- 39
  ('PJ', 'Agência Pulso Eventos',      '(81) 3038-4040', '@pulsoeventos'),      -- 40
  ('PJ', 'Escola Mundo Criativo',      '(81) 3268-4041', '@mundocriativo.edu'), -- 41
  ('PJ', 'Restaurante Sabores do Sul', '(81) 3465-4042', NULL),                 -- 42
  ('PJ', 'Associação Moradores Jaqueira','(81) 3241-4043', NULL),               -- 43
  ('PJ', 'Ateliê Festa Pronta',        '(81) 99714-4044', '@ateliefestapronta'),-- 44
  ('PJ', 'Hotel Praia Dourada',        '(81) 3325-4045', '@hotelpraiadourada'), -- 45
  ('PJ', 'Livraria Papel & Cor',       '(81) 3423-4046', '@papelecor.recife'),  -- 46
  ('PJ', 'Academia Corpo em Ritmo',    '(81) 3342-4047', '@corpoemritmo'),      -- 47
  ('PJ', 'Construtora Atlântico Sul',  '(81) 3092-4048', NULL),                 -- 48
  ('PJ', 'Bistrô Jardim Secreto',      '(81) 99630-4049', '@bistrojardim'),     -- 49
  ('PJ', 'Creche Primeiros Passos',    '(81) 3269-4050', '@primeiros.passos'),  -- 50
  ('PJ', 'Clube Náutico Social',       '(81) 3243-4051', '@clubenauticosocial'),-- 51
  ('PJ', 'Studio Foto Luz',            '(81) 99512-4052', '@studiofotoluz'),    -- 52
  ('PJ', 'Café & Prosa Coworking',     '(81) 3049-4053', '@cafeprosacowork'),   -- 53
  ('PJ', 'Espaço Terraço Eventos',     '(81) 99405-4054', '@terracoeventos'),   -- 54
  ('PJ', 'Salão Bella Forma',          '(81) 3327-4055', '@bellaforma.pe'),     -- 55
  ('PJ', 'Instituto Crescer Bem',      '(81) 3428-4056', NULL),                 -- 56
  ('PJ', 'TechNordeste Soluções',      '(81) 3088-4057', '@technordeste'),      -- 57
  ('PJ', 'Pet Boutique Patinhas',      '(81) 99318-4058', '@patinhasboutique'), -- 58 (sem reserva)
  ('PJ', 'Loja Encanto Bebê',          '(81) 3329-4059', '@encantobebe.pe'),    -- 59 (sem reserva)
  ('PJ', 'Produtora Cena Viva',        '(81) 99204-4060', NULL);                -- 60 (sem reserva)

-- 1.2 Subclasse CLIENTE_PF (30 registros — PK compartilhada com cliente 1..30)
INSERT INTO cliente_pf (id_cliente, cpf, data_nascimento) VALUES
  (1,  '111.222.333-01', '1991-03-14'),
  (2,  '111.222.333-02', '1988-07-22'),
  (3,  '111.222.333-03', '1993-12-05'),
  (4,  '111.222.333-04', '1990-11-18'),
  (5,  '111.222.333-05', '1986-05-30'),
  (6,  '111.222.333-06', '1995-12-19'),
  (7,  '111.222.333-07', '1992-08-11'),
  (8,  '111.222.333-08', '1997-02-25'),
  (9,  '111.222.333-09', '1989-12-10'),
  (10, '111.222.333-10', NULL),
  (11, '111.222.333-11', '1994-04-03'),
  (12, '111.222.333-12', '1987-09-16'),
  (13, '111.222.333-13', '1996-01-29'),
  (14, '111.222.333-14', NULL),
  (15, '111.222.333-15', '1985-10-08'),
  (16, '111.222.333-16', '1991-06-12'),
  (17, '111.222.333-17', '1993-12-28'),
  (18, '111.222.333-18', '1990-07-04'),
  (19, '111.222.333-19', '1998-03-21'),
  (20, '111.222.333-20', NULL),
  (21, '111.222.333-21', '1992-11-09'),
  (22, '111.222.333-22', '1984-08-27'),
  (23, '111.222.333-23', '1999-05-15'),
  (24, '111.222.333-24', '1991-02-17'),
  (25, '111.222.333-25', '1988-12-02'),
  (26, '111.222.333-26', NULL),
  (27, '111.222.333-27', '1994-06-30'),
  (28, '111.222.333-28', '1995-09-14'),
  (29, '111.222.333-29', NULL),
  (30, '111.222.333-30', '1989-04-20');

-- 1.3 Subclasse CLIENTE_PJ (30 registros — PK compartilhada com cliente 31..60)
INSERT INTO cliente_pj (id_cliente, cnpj, razao_social, nome_responsavel) VALUES
  (31, '10.200.300/0001-01', 'Encanto Infantil Buffet e Eventos Ltda',         'Cláudia Ribeiro'),
  (32, '10.200.300/0001-02', 'Brilho e Arte Cerimonial ME',                    'Sérgio Cavalcante'),
  (33, '10.200.300/0001-03', 'Instituto Educacional Horizonte S/S',            'Márcia Albuquerque'),
  (34, '10.200.300/0001-04', 'Alegria Casa de Festas Recife Ltda',             'Paulo Roberto Lima'),
  (35, '10.200.300/0001-05', 'Doce Celebrar Produções e Eventos ME',           'Natália Freitas'),
  (36, '10.200.300/0001-06', 'Igreja Evangélica Comunidade Vida',              'Marcos Antônio Silva'),
  (37, '10.200.300/0001-07', 'Sorriso Pleno Odontologia Integrada Ltda',       'Dra. Helena Costa'),
  (38, '10.200.300/0001-08', 'Boa Viagem Recreação Infantil EIRELI',           'Priscila Andrade'),
  (39, '10.200.300/0001-09', 'Flor de Açúcar Confeitaria Artesanal ME',        'Luciana Martins'),
  (40, '10.200.300/0001-10', 'Pulso Marketing e Eventos Corporativos Ltda',    'Gabriel Azevedo'),
  (41, '10.200.300/0001-11', 'Centro Educacional Mundo Criativo Ltda',         'Sandra Regina Moura'),
  (42, '10.200.300/0001-12', 'Sabores do Sul Gastronomia Ltda',                'Ricardo Nóbrega'),
  (43, '10.200.300/0001-13', 'Associação Comunitária dos Moradores Jaqueira',  'Jorge Luiz Barros'),
  (44, '10.200.300/0001-14', 'Ateliê Festa Pronta Decorações ME',              'Daniela Vasconcelos'),
  (45, '10.200.300/0001-15', 'Praia Dourada Hotelaria S/A',                    'Fernando Maciel'),
  (46, '10.200.300/0001-16', 'Papel e Cor Comércio de Livros Ltda',            'Eliane Fonseca'),
  (47, '10.200.300/0001-17', 'Corpo em Ritmo Atividades Físicas Ltda',         'Leandro Queiroz'),
  (48, '10.200.300/0001-18', 'Atlântico Sul Engenharia e Construções Ltda',    'Roberto Magalhães'),
  (49, '10.200.300/0001-19', 'Jardim Secreto Bistrô e Café ME',                'Carolina Pires'),
  (50, '10.200.300/0001-20', 'Creche Escola Primeiros Passos Ltda',            'Simone Teixeira'),
  (51, '10.200.300/0001-21', 'Clube Social e Recreativo Náutico PE',           'Alberto Ferreira'),
  (52, '10.200.300/0001-22', 'Foto Luz Estúdio Fotográfico ME',                'Tiago Mendonça'),
  (53, '10.200.300/0001-23', 'Café e Prosa Espaço Colaborativo Ltda',          'Raquel Siqueira'),
  (54, '10.200.300/0001-24', 'Terraço Recepções e Eventos Ltda',               'Fábio Gusmão'),
  (55, '10.200.300/0001-25', 'Bella Forma Estética e Beleza ME',               'Mônica Brito'),
  (56, '10.200.300/0001-26', 'Instituto Social Crescer Bem',                   'Célia Maria Araújo'),
  (57, '10.200.300/0001-27', 'TechNordeste Tecnologia e Sistemas Ltda',        'Diego Alencar'),
  (58, '10.200.300/0001-28', 'Patinhas Pet Boutique e Banho ME',               'Beatriz Lacerda'),
  (59, '10.200.300/0001-29', 'Encanto Bebê Enxovais Ltda',                     'Cristiane Braga'),
  (60, '10.200.300/0001-30', 'Cena Viva Produções Audiovisuais Ltda',          'Marcelo Farias');

-- 1.4 Peças (32 registros — preserva IDs 1..15 originais + 17 novas peças)
INSERT INTO peca (descricao, quantidade_estoque) VALUES
  ('Painel redondo 1,5 m',                     4),   -- 1
  ('Painel redondo 2 m',                       2),   -- 2
  ('Trio de cilindros',                        3),   -- 3
  ('Boleira de madeira',                       6),   -- 4
  ('Bandeja espelhada',                       10),   -- 5
  ('Vaso de cerâmica',                        12),   -- 6
  ('Estrutura de arco de balões',              2),   -- 7
  ('Mesa provençal',                           3),   -- 8
  ('Tapete verde',                             2),   -- 9
  ('Jogo de bichinhos safári',                 2),   -- 10
  ('Arranjo de flores artificiais',            8),   -- 11
  ('Jogo de peixes decorativos',               2),   -- 12
  ('Castelo de MDF',                           1),   -- 13
  ('Coroa decorativa',                         4),   -- 14 (+2 no UPDATE 3.4 -> 6)
  ('Suporte de doces 3 andares',               5),   -- 15
  ('Painel romano 2 m',                        6),   -- 16
  ('Trio de cubos acrílicos',                  6),   -- 17
  ('Boleira de porcelana branca',             10),   -- 18
  ('Bandeja dourada retangular',              12),   -- 19
  ('Cortina de LED branco quente',             8),   -- 20
  ('Tapete pelúcia branco',                    6),   -- 21
  ('Escada para lembrancinhas',                5),   -- 22
  ('Suporte de balão de chão',                10),   -- 23
  ('Placa neon Parabéns',                      4),   -- 24
  ('Totem de mesa temático',                  12),   -- 25
  ('Vaso dourado alto',                       10),   -- 26
  ('Arranjo de folhagens tropicais',          10),   -- 27
  ('Arco metálico quadrado',                   5),   -- 28
  ('Mesa cavalete madeira pinus',              6),   -- 29
  ('Trio de bandejas rústicas',                8),   -- 30
  ('Letreiro luminoso LED Love',               4),   -- 31 (exclusiva avulsa — sem kit)
  ('Maquete de bolo cenográfico 3 andares',    5);   -- 32 (exclusiva avulsa — sem kit)

-- 1.5 Kits (30 registros — preserva IDs 1..4 originais + 26 novos temas)
INSERT INTO kit (nome) VALUES
  ('Kit Safári'),               -- 1
  ('Kit Jardim'),               -- 2
  ('Kit Fundo do Mar'),         -- 3
  ('Kit Princesa'),             -- 4
  ('Kit Tropical'),             -- 5
  ('Kit Boteco Chic'),          -- 6
  ('Kit Chá Revelação'),        -- 7
  ('Kit Batizado Branco'),      -- 8
  ('Kit Casamento Intimista'),  -- 9
  ('Kit Corporativo Clean'),    -- 10
  ('Kit Neon Balada'),          -- 11
  ('Kit Fazendinha'),           -- 12
  ('Kit Circo Colorido'),       -- 13
  ('Kit Unicórnio Encantado'),  -- 14
  ('Kit Dinossauro Baby'),      -- 15
  ('Kit Boho Terracota'),       -- 16
  ('Kit Chá de Panela'),        -- 17
  ('Kit Formatura Gold'),       -- 18
  ('Kit 15 Anos Rose'),         -- 19
  ('Kit Aquarela Infantil'),    -- 20
  ('Kit Bosque Encantado'),     -- 21
  ('Kit Praia Sunset'),         -- 22
  ('Kit Super-Heróis'),         -- 23
  ('Kit Astronauta Galáxia'),   -- 24
  ('Kit Minnie Clássica'),      -- 25
  ('Kit São João Junino'),      -- 26
  ('Kit Natal Dourado'),        -- 27
  ('Kit Ano Novo Glam'),        -- 28
  ('Kit Páscoa Doce'),          -- 29 (sem locação ainda — útil em RIGHT JOIN)
  ('Kit Primavera Floral');     -- 30 (sem locação ainda — útil em RIGHT JOIN)

-- 1.6 Composição dos 30 kits (item_kit — tabela associativa N:M)
INSERT INTO item_kit (id_kit, id_peca, quantidade) VALUES
  -- Kits 1..4 (composição original preservada)
  (1, 1, 1), (1, 3, 1), (1, 10, 1), (1, 9, 1), (1, 4, 1), (1, 5, 2),
  (2, 2, 1), (2, 8, 1), (2, 6, 4), (2, 11, 4), (2, 5, 2), (2, 4, 1),
  (3, 1, 1), (3, 3, 1), (3, 12, 1), (3, 5, 3), (3, 15, 1),
  (4, 2, 1), (4, 13, 1), (4, 14, 2), (4, 8, 1), (4, 15, 2), (4, 6, 2),
  -- Kits 5..30 (peças 16..30)
  (5,  16, 1), (5,  17, 1), (5,  27, 2), (5,  19, 2), (5,  30, 1),
  (6,  28, 1), (6,  29, 1), (6,  30, 2), (6,  20, 1), (6,  18, 1),
  (7,  16, 1), (7,  17, 1), (7,  21, 1), (7,  18, 2), (7,  23, 2),
  (8,  16, 1), (8,  21, 1), (8,  18, 2), (8,  26, 2), (8,  20, 1),
  (9,  28, 1), (9,  29, 1), (9,  26, 2), (9,  19, 2), (9,  20, 1),
  (10, 16, 1), (10, 17, 1), (10, 19, 2), (10, 26, 2),
  (11, 28, 1), (11, 17, 1), (11, 24, 1), (11, 20, 1), (11, 23, 2),
  (12, 29, 1), (12, 30, 2), (12, 22, 1), (12, 25, 2), (12, 18, 1),
  (13, 16, 1), (13, 17, 1), (13, 23, 2), (13, 25, 2), (13, 18, 1),
  (14, 16, 1), (14, 21, 1), (14, 18, 2), (14, 23, 2), (14, 20, 1),
  (15, 28, 1), (15, 27, 2), (15, 30, 1), (15, 25, 2), (15, 22, 1),
  (16, 28, 1), (16, 29, 1), (16, 27, 2), (16, 30, 2), (16, 26, 1),
  (17, 16, 1), (17, 29, 1), (17, 18, 2), (17, 19, 2), (17, 22, 1),
  (18, 28, 1), (18, 17, 1), (18, 26, 2), (18, 19, 2), (18, 20, 1),
  (19, 16, 1), (19, 21, 1), (19, 24, 1), (19, 19, 2), (19, 26, 2),
  (20, 16, 1), (20, 17, 1), (20, 25, 2), (20, 23, 2), (20, 18, 1),
  (21, 29, 1), (21, 27, 2), (21, 30, 2), (21, 22, 1), (21, 25, 1),
  (22, 28, 1), (22, 27, 2), (22, 30, 1), (22, 20, 1), (22, 23, 1),
  (23, 16, 1), (23, 17, 1), (23, 25, 2), (23, 23, 2), (23, 19, 1),
  (24, 28, 1), (24, 17, 1), (24, 20, 1), (24, 24, 1), (24, 25, 2),
  (25, 16, 1), (25, 17, 1), (25, 18, 2), (25, 19, 2), (25, 25, 1),
  (26, 29, 1), (26, 30, 2), (26, 22, 1), (26, 23, 2), (26, 20, 1),
  (27, 28, 1), (27, 26, 2), (27, 19, 2), (27, 20, 1), (27, 21, 1),
  (28, 16, 1), (28, 21, 1), (28, 26, 2), (28, 19, 2), (28, 24, 1),
  (29, 29, 1), (29, 18, 2), (29, 30, 1), (29, 22, 1), (29, 25, 1),
  (30, 16, 1), (30, 27, 2), (30, 26, 2), (30, 18, 2), (30, 21, 1);

-- ---------------------------------------------------------------------
-- 2. INSERT — reservas (45 reservas: 1..12 originais + 13..45 PF e PJ)
-- ---------------------------------------------------------------------
INSERT INTO reserva (id_cliente, data_pedido, data_festa, data_hora_retirada, data_hora_devolucao, status) VALUES
  -- Reservas 1..12 (originais preservadas integralmente)
  (1,  '2026-10-02', '2026-10-10', '2026-10-09 16:00', '2026-10-11 18:00', 'DEVOLVIDA'),                 -- 1
  (2,  '2026-10-05', '2026-10-17', '2026-10-16 15:00', '2026-10-18 17:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 2
  (3,  '2026-10-20', '2026-11-01', '2026-10-31 14:00', '2026-11-02 18:00', 'DEVOLVIDA'),                 -- 3
  (1,  '2026-11-03', '2026-11-14', '2026-11-13 16:00', '2026-11-15 17:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 4
  (4,  '2026-11-10', '2026-11-21', '2026-11-20 15:00', '2026-11-22 18:00', 'DEVOLVIDA'),                 -- 5
  (5,  '2026-11-18', '2026-11-29', '2026-11-28 14:00', '2026-11-30 18:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 6
  (6,  '2026-11-25', '2026-12-06', '2026-12-05 15:00', '2026-12-07 17:00', 'RESERVADA'),                 -- 7 (-> RETIRADA na 3.1)
  (3,  '2026-11-26', '2026-12-06', '2026-12-05 16:00', '2026-12-07 18:00', 'RESERVADA'),                 -- 8 (-> RETIRADA na 3.1)
  (7,  '2026-11-28', '2026-12-13', '2026-12-12 15:00', '2026-12-14 17:00', 'RESERVADA'),                 -- 9
  (8,  '2026-11-28', '2026-12-13', '2026-12-12 16:00', '2026-12-14 18:00', 'RESERVADA'),                 -- 10
  (1,  '2026-11-29', '2026-12-20', '2026-12-19 14:00', '2026-12-21 18:00', 'RESERVADA'),                 -- 11
  (2,  '2026-11-30', '2026-12-27', '2026-12-26 15:00', '2026-12-28 17:00', 'RESERVADA'),                 -- 12

  -- Reservas 13..23 — Histórico encerrado sem ocorrências (DEVOLVIDA — PF e PJ)
  (9,  '2026-01-05', '2026-01-17', '2026-01-16 15:00', '2026-01-18 17:00', 'DEVOLVIDA'),                 -- 13 (PF)
  (31, '2026-01-12', '2026-01-24', '2026-01-23 14:00', '2026-01-25 18:00', 'DEVOLVIDA'),                 -- 14 (PJ)
  (10, '2026-02-02', '2026-02-14', '2026-02-13 15:00', '2026-02-15 17:00', 'DEVOLVIDA'),                 -- 15 (PF)
  (32, '2026-02-10', '2026-02-21', '2026-02-20 14:00', '2026-02-22 18:00', 'DEVOLVIDA'),                 -- 16 (PJ)
  (11, '2026-03-01', '2026-03-14', '2026-03-13 15:00', '2026-03-15 17:00', 'DEVOLVIDA'),                 -- 17 (PF)
  (33, '2026-03-10', '2026-03-21', '2026-03-20 14:00', '2026-03-22 18:00', 'DEVOLVIDA'),                 -- 18 (PJ)
  (12, '2026-04-02', '2026-04-11', '2026-04-10 15:00', '2026-04-12 17:00', 'DEVOLVIDA'),                 -- 19 (PF)
  (34, '2026-04-14', '2026-04-25', '2026-04-24 14:00', '2026-04-26 18:00', 'DEVOLVIDA'),                 -- 20 (PJ)
  (13, '2026-05-03', '2026-05-16', '2026-05-15 15:00', '2026-05-17 17:00', 'DEVOLVIDA'),                 -- 21 (PF)
  (35, '2026-05-12', '2026-05-23', '2026-05-22 14:00', '2026-05-24 18:00', 'DEVOLVIDA'),                 -- 22 (PJ)
  (36, '2026-06-05', '2026-06-20', '2026-06-19 15:00', '2026-06-21 18:00', 'DEVOLVIDA'),                 -- 23 (PJ)

  -- Reservas 24..36 — Histórico encerrado com ocorrências (DEVOLVIDA_COM_OCORRENCIA — PF e PJ)
  (14, '2026-06-15', '2026-06-27', '2026-06-26 15:00', '2026-06-28 17:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 24 (PF)
  (37, '2026-07-01', '2026-07-11', '2026-07-10 14:00', '2026-07-12 18:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 25 (PJ)
  (15, '2026-07-10', '2026-07-18', '2026-07-17 15:00', '2026-07-19 17:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 26 (PF)
  (38, '2026-07-15', '2026-07-25', '2026-07-24 14:00', '2026-07-26 18:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 27 (PJ)
  (16, '2026-08-01', '2026-08-08', '2026-08-07 15:00', '2026-08-09 17:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 28 (PF)
  (39, '2026-08-08', '2026-08-15', '2026-08-14 14:00', '2026-08-16 18:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 29 (PJ)
  (17, '2026-08-14', '2026-08-22', '2026-08-21 15:00', '2026-08-23 17:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 30 (PF)
  (40, '2026-08-20', '2026-08-29', '2026-08-28 14:00', '2026-08-30 18:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 31 (PJ)
  (18, '2026-09-02', '2026-09-12', '2026-09-11 15:00', '2026-09-13 17:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 32 (PF)
  (41, '2026-09-10', '2026-09-19', '2026-09-18 14:00', '2026-09-20 18:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 33 (PJ)
  (19, '2026-09-16', '2026-09-26', '2026-09-25 15:00', '2026-09-27 17:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 34 (PF)
  (42, '2026-10-12', '2026-10-24', '2026-10-23 14:00', '2026-10-25 18:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 35 (PJ)
  (43, '2026-11-01', '2026-11-07', '2026-11-06 14:00', '2026-11-08 18:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 36 (PJ)

  -- Reservas 37..39 — Em festa agora (serão retiradas via UPDATE na seção 3.1)
  (31, '2026-11-24', '2026-12-06', '2026-12-05 14:00', '2026-12-07 18:00', 'RESERVADA'),                 -- 37 (PJ -> RETIRADA)
  (20, '2026-11-25', '2026-12-06', '2026-12-05 15:30', '2026-12-07 17:30', 'RESERVADA'),                 -- 38 (PF -> RETIRADA)
  (44, '2026-11-26', '2026-12-06', '2026-12-05 16:30', '2026-12-07 18:30', 'RESERVADA'),                 -- 39 (PJ -> RETIRADA)

  -- Reservas 40..45 — Futuras agendadas (RESERVADA — PF e PJ, sem conflito em 12/12–14/12)
  (45, '2026-11-29', '2026-12-11', '2026-12-10 14:00', '2026-12-12 12:00', 'RESERVADA'),                 -- 40 (PJ)
  (21, '2026-11-30', '2026-12-18', '2026-12-17 15:00', '2026-12-19 12:00', 'RESERVADA'),                 -- 41 (PF)
  (46, '2026-12-01', '2026-12-20', '2026-12-19 15:00', '2026-12-21 18:00', 'RESERVADA'),                 -- 42 (PJ)
  (47, '2026-12-02', '2026-12-24', '2026-12-23 14:00', '2026-12-25 18:00', 'RESERVADA'),                 -- 43 (PJ)
  (22, '2026-12-03', '2026-12-31', '2026-12-30 15:00', '2027-01-02 17:00', 'RESERVADA'),                 -- 44 (PF)
  (48, '2026-12-04', '2027-01-09', '2027-01-08 14:00', '2027-01-10 18:00', 'RESERVADA');                 -- 45 (PJ)

-- 2.1 Lista de reserva (RN02): desmembra kits nas peças com INSERT ... SELECT
INSERT INTO item_reserva (id_reserva, id_peca, id_kit, quantidade)
SELECT r.id_reserva, ik.id_peca, ik.id_kit, ik.quantidade
FROM (
  -- Reservas originais (1..12)
  SELECT 1  AS id_reserva, 1  AS id_kit UNION ALL
  SELECT 2,  2  UNION ALL SELECT 3,  3  UNION ALL SELECT 4,  4  UNION ALL
  SELECT 6,  1  UNION ALL SELECT 7,  2  UNION ALL SELECT 9,  3  UNION ALL
  SELECT 10, 4  UNION ALL SELECT 11, 1  UNION ALL SELECT 12, 2  UNION ALL
  -- Reservas 13..23 (DEVOLVIDA)
  SELECT 13, 5  UNION ALL SELECT 14, 6  UNION ALL SELECT 15, 7  UNION ALL
  SELECT 16, 8  UNION ALL SELECT 17, 9  UNION ALL SELECT 18, 10 UNION ALL
  SELECT 19, 11 UNION ALL SELECT 20, 12 UNION ALL SELECT 21, 13 UNION ALL
  SELECT 22, 14 UNION ALL SELECT 23, 15 UNION ALL
  -- Reservas 24..36 (DEVOLVIDA_COM_OCORRENCIA)
  SELECT 24, 16 UNION ALL SELECT 25, 17 UNION ALL SELECT 26, 18 UNION ALL
  SELECT 27, 19 UNION ALL SELECT 28, 20 UNION ALL SELECT 29, 21 UNION ALL
  SELECT 30, 22 UNION ALL SELECT 31, 23 UNION ALL SELECT 32, 24 UNION ALL
  SELECT 33, 25 UNION ALL SELECT 34, 26 UNION ALL SELECT 35, 27 UNION ALL
  SELECT 36, 28 UNION ALL
  -- Reservas 37..39 (RETIRADA em 05/12)
  SELECT 37, 10 UNION ALL SELECT 38, 12 UNION ALL SELECT 39, 9  UNION ALL
  -- Reservas 40..45 (RESERVADA futuras)
  SELECT 40, 18 UNION ALL SELECT 41, 14 UNION ALL SELECT 42, 16 UNION ALL
  SELECT 43, 27 UNION ALL SELECT 44, 28 UNION ALL SELECT 45, 5
) AS r
JOIN item_kit ik ON ik.id_kit = r.id_kit;

-- 2.2 Peças avulsas (id_kit = NULL)
INSERT INTO item_reserva (id_reserva, id_peca, id_kit, quantidade) VALUES
  -- Avulsas das reservas originais
  (5,  4,  NULL, 2), (5,  3,  NULL, 1),
  (8,  4,  NULL, 2), (8,  3,  NULL, 1), (8,  5,  NULL, 4),
  (11, 15, NULL, 1),
  -- Avulsas complementares (incluindo peças exclusivas avulsas 31 e 32)
  (14, 31, NULL, 1),
  (17, 32, NULL, 1),
  (20, 32, NULL, 1),
  (25, 31, NULL, 1),
  (27, 31, NULL, 1),
  (31, 32, NULL, 1),
  (37, 31, NULL, 1),
  (40, 32, NULL, 1),
  (43, 32, NULL, 1),
  (44, 31, NULL, 1);

-- 2.3 Contratos das reservas já devolvidas (30 contratos aqui + 5 retiradas na seção 3.1 = 35 contratos)
INSERT INTO contrato (id_reserva, data_hora_assinatura, condicoes)
SELECT id_reserva, data_hora_retirada,
       'Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.'
FROM reserva
WHERE status IN ('DEVOLVIDA', 'DEVOLVIDA_COM_OCORRENCIA');

-- 2.4 Observações (37 inseridas -> 1 duplicada removida na seção 4 -> 36 mantidas)
INSERT INTO observacao (id_reserva, data_hora, momento, texto) VALUES
  -- Originais (1..7)
  (1,  '2026-10-02 10:15', 'ATENDIMENTO', 'Pedido feito pelo Instagram'),
  (2,  '2026-10-18 17:20', 'DEVOLUCAO',   'Voltou 1 bandeja quebrada e faltou 1 vaso; valores informados ao cliente'),
  (3,  '2026-10-20 09:40', 'ATENDIMENTO', 'Cliente queria o Kit Jardim, já reservado no período; aceitou o Kit Fundo do Mar'),
  (5,  '2026-11-20 15:10', 'RETIRADA',    'Saída conferida pela lista de reserva'),
  (6,  '2026-11-30 18:05', 'DEVOLUCAO',   'Duas bandejas voltaram trincadas'),
  (9,  '2026-11-28 20:30', 'ATENDIMENTO', 'Pedido pelo WhatsApp; cliente pediu para retirar às 15h'),
  (9,  '2026-11-28 20:31', 'ATENDIMENTO', 'teste - anotação duplicada'),
  -- Novas observações (8..37)
  (10, '2026-11-28 21:00', 'ATENDIMENTO', 'Confirmada disponibilidade do Castelo de MDF para o Kit Princesa'),
  (11, '2026-11-29 11:20', 'ATENDIMENTO', 'Cliente recorrente adicionou suporte de doces avulso'),
  (13, '2026-01-16 15:10', 'RETIRADA',    'Kit Tropical conferido completo com a cliente'),
  (14, '2026-01-23 14:15', 'RETIRADA',    'Responsável Cláudia assinou contrato em nome do Buffet Encanto Infantil'),
  (14, '2026-01-25 18:10', 'DEVOLUCAO',   'Devolução pontual e todas as peças intactas'),
  (16, '2026-02-20 14:05', 'RETIRADA',    'Retirada efetuada pelo cerimonial com lista conferida'),
  (18, '2026-03-20 14:10', 'RETIRADA',    'Evento escolar de sábado; contrato firmado pela coordenação'),
  (19, '2026-04-12 17:05', 'DEVOLUCAO',   'Placa neon testada na devolução e funcionando perfeitamente'),
  (20, '2026-04-24 14:20', 'RETIRADA',    'Kit Fazendinha + maquete de bolo retirados em van da casa de festas'),
  (22, '2026-05-24 18:15', 'DEVOLUCAO',   'Tapete devolvido limpo e cortina de LED enrolada corretamente'),
  (24, '2026-06-28 17:15', 'DEVOLUCAO',   'Uma bandeja rústica voltou lascada e faltou um arranjo tropical'),
  (25, '2026-07-12 18:10', 'DEVOLUCAO',   'Boleira de porcelana trincada e letreiro LED com fio danificado'),
  (26, '2026-07-19 17:20', 'DEVOLUCAO',   'Vaso dourado rachado na base e faltou uma bandeja dourada'),
  (27, '2026-07-26 18:25', 'DEVOLUCAO',   'Placa neon apresentou mau contato e tapete voltou manchado'),
  (28, '2026-08-09 17:10', 'DEVOLUCAO',   'Faltou 1 totem temático e 1 suporte de balão de chão'),
  (29, '2026-08-16 18:15', 'DEVOLUCAO',   'Escada de lembrancinhas voltou com degrau solto e bandeja lascada'),
  (30, '2026-08-23 17:15', 'DEVOLUCAO',   'Cortina de LED queimou um trecho e faltou 1 arranjo tropical'),
  (31, '2026-08-30 18:30', 'DEVOLUCAO',   'Totem temático quebrado e maquete de bolo com arranhão profundo'),
  (32, '2026-09-13 17:25', 'DEVOLUCAO',   'Cubo acrílico trincado na quina e faltou 1 totem'),
  (33, '2026-09-20 18:10', 'DEVOLUCAO',   'Boleira de porcelana quebrada e faltou 1 bandeja dourada'),
  (34, '2026-09-27 17:20', 'DEVOLUCAO',   'Escada com dobra solta e faltou 1 suporte de balão'),
  (35, '2026-10-25 18:20', 'DEVOLUCAO',   'Vaso dourado trincado e cortina de LED em curto'),
  (36, '2026-11-08 18:15', 'DEVOLUCAO',   'Bandeja dourada amassada e placa neon com acrílico trincado'),
  (37, '2026-12-05 14:15', 'RETIRADA',    'Evento corporativo parceiro do Buffet Encanto Infantil'),
  (38, '2026-12-05 15:40', 'RETIRADA',    'Cliente conferiu todos os totens do Kit Fazendinha'),
  (39, '2026-12-05 16:40', 'RETIRADA',    'Ateliê Festa Pronta retirou Kit Casamento Intimista'),
  (40, '2026-11-29 14:00', 'ATENDIMENTO', 'Hotel Praia Dourada solicitou Kit Formatura Gold + bolo cenográfico'),
  (42, '2026-12-01 16:10', 'ATENDIMENTO', 'Livraria Papel & Cor reservou Kit Boho Terracota para lançamento'),
  (43, '2026-12-02 10:30', 'ATENDIMENTO', 'Academia Corpo em Ritmo agendou confraternização natalina'),
  (45, '2026-12-04 09:50', 'ATENDIMENTO', 'Construtora Atlântico Sul agendou abertura de ano com Kit Tropical');

-- 2.5 Ocorrências (32 registros — preserva IDs 1..4 originais + 28 novas em reservas 24..36)
-- Todas as peças e quantidades respeitam estritamente o que saiu em item_reserva (RN05)
INSERT INTO ocorrencia (id_reserva, id_peca, quantidade, tipo, valor_informado, data_registro, resolvida, data_resolucao, forma_resolucao) VALUES
  -- Originais (IDs 1 e 2 serão resolvidas via UPDATE nas seções 3.2 e 3.3; 3 e 4 seguem abertas)
  (2,  5,  1, 'QUEBRADA',  45.00, '2026-10-18', FALSE, NULL, NULL),           -- 1 (-> CONSERTADA na 3.2)
  (2,  6,  1, 'FALTANDO',  60.00, '2026-10-18', FALSE, NULL, NULL),           -- 2 (-> REPOSTA na 3.3)
  (4,  14, 1, 'QUEBRADA',  35.00, '2026-11-15', FALSE, NULL, NULL),           -- 3 (aberta)
  (6,  5,  2, 'QUEBRADA',  90.00, '2026-11-30', FALSE, NULL, NULL),           -- 4 (aberta)

  -- Ocorrências já resolvidas (5..28 — mix de QUEBRADA/FALTANDO e CONSERTADA/REPOSTA)
  (24, 30, 1, 'QUEBRADA',  55.00, '2026-06-28', TRUE,  '2026-07-04', 'CONSERTADA'), -- 5
  (24, 27, 1, 'FALTANDO',  40.00, '2026-06-28', TRUE,  '2026-07-08', 'REPOSTA'),    -- 6
  (25, 18, 1, 'QUEBRADA',  75.00, '2026-07-12', TRUE,  '2026-07-20', 'REPOSTA'),    -- 7
  (25, 31, 1, 'QUEBRADA', 120.00, '2026-07-12', TRUE,  '2026-07-18', 'CONSERTADA'), -- 8
  (26, 26, 1, 'QUEBRADA',  85.00, '2026-07-19', TRUE,  '2026-07-26', 'CONSERTADA'), -- 9
  (26, 19, 1, 'FALTANDO',  50.00, '2026-07-19', TRUE,  '2026-07-29', 'REPOSTA'),    -- 10
  (27, 24, 1, 'QUEBRADA', 150.00, '2026-07-26', TRUE,  '2026-08-03', 'CONSERTADA'), -- 11
  (27, 21, 1, 'QUEBRADA',  95.00, '2026-07-26', TRUE,  '2026-08-01', 'CONSERTADA'), -- 12
  (28, 25, 1, 'FALTANDO',  30.00, '2026-08-09', TRUE,  '2026-08-17', 'REPOSTA'),    -- 13
  (28, 23, 1, 'FALTANDO',  42.00, '2026-08-09', TRUE,  '2026-08-19', 'REPOSTA'),    -- 14
  (29, 22, 1, 'QUEBRADA',  65.00, '2026-08-16', TRUE,  '2026-08-22', 'CONSERTADA'), -- 15
  (29, 30, 1, 'QUEBRADA',  55.00, '2026-08-16', TRUE,  '2026-08-25', 'CONSERTADA'), -- 16
  (30, 20, 1, 'QUEBRADA',  70.00, '2026-08-23', TRUE,  '2026-08-31', 'REPOSTA'),    -- 17
  (30, 27, 1, 'FALTANDO',  40.00, '2026-08-23', TRUE,  '2026-09-02', 'REPOSTA'),    -- 18
  (31, 25, 1, 'QUEBRADA',  30.00, '2026-08-30', TRUE,  '2026-09-06', 'REPOSTA'),    -- 19
  (31, 32, 1, 'QUEBRADA', 110.00, '2026-08-30', TRUE,  '2026-09-08', 'CONSERTADA'), -- 20
  (32, 17, 1, 'QUEBRADA', 140.00, '2026-09-13', TRUE,  '2026-09-21', 'CONSERTADA'), -- 21
  (32, 25, 1, 'FALTANDO',  30.00, '2026-09-13', TRUE,  '2026-09-24', 'REPOSTA'),    -- 22
  (33, 18, 1, 'QUEBRADA',  75.00, '2026-09-20', TRUE,  '2026-09-29', 'REPOSTA'),    -- 23
  (33, 19, 1, 'FALTANDO',  50.00, '2026-09-20', TRUE,  '2026-10-01', 'REPOSTA'),    -- 24
  (34, 22, 1, 'QUEBRADA',  65.00, '2026-09-27', TRUE,  '2026-10-03', 'CONSERTADA'), -- 25
  (34, 23, 1, 'FALTANDO',  42.00, '2026-09-27', TRUE,  '2026-10-07', 'REPOSTA'),    -- 26
  (35, 26, 1, 'QUEBRADA',  85.00, '2026-10-25', TRUE,  '2026-11-02', 'CONSERTADA'), -- 27
  (35, 20, 1, 'QUEBRADA',  70.00, '2026-10-25', TRUE,  '2026-11-06', 'REPOSTA'),    -- 28

  -- Ocorrências adicionais em aberto (29..32 — peças com folga de estoque, sem violar RN01)
  (36, 19, 1, 'QUEBRADA',  50.00, '2026-11-08', FALSE, NULL, NULL),           -- 29 (aberta)
  (36, 24, 1, 'QUEBRADA', 150.00, '2026-11-08', FALSE, NULL, NULL),           -- 30 (aberta)
  (35, 21, 1, 'FALTANDO',  95.00, '2026-10-25', FALSE, NULL, NULL),           -- 31 (aberta)
  (34, 30, 1, 'FALTANDO',  55.00, '2026-09-27', FALSE, NULL, NULL);           -- 32 (aberta)

-- ---------------------------------------------------------------------
-- 3. UPDATE — o processo de negócio acontecendo
-- ---------------------------------------------------------------------
-- 3.1 Retirada das reservas 7, 8, 37, 38 e 39 (05/12): contrato firmado (RN04) e status RETIRADA
INSERT INTO contrato (id_reserva, data_hora_assinatura, condicoes) VALUES
  (7,  '2026-12-05 15:20', 'Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.'),
  (8,  '2026-12-05 16:15', 'Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.'),
  (37, '2026-12-05 14:10', 'Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.'),
  (38, '2026-12-05 15:35', 'Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.'),
  (39, '2026-12-05 16:35', 'Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.');

UPDATE reserva r
JOIN contrato c ON c.id_reserva = r.id_reserva
SET r.status = 'RETIRADA'
WHERE r.id_reserva IN (7, 8, 37, 38, 39) AND r.status = 'RESERVADA';

-- 3.2 Peça consertada (RF14): a bandeja quebrada da reserva 2 voltou do conserto
UPDATE ocorrencia
SET resolvida = TRUE, data_resolucao = '2026-10-25', forma_resolucao = 'CONSERTADA'
WHERE id_ocorrencia = 1;

-- 3.3 Peça reposta (RF15): o vaso que faltou na reserva 2 foi comprado de novo
UPDATE ocorrencia
SET resolvida = TRUE, data_resolucao = '2026-11-05', forma_resolucao = 'REPOSTA'
WHERE id_ocorrencia = 2;

-- 3.4 Compra de mais coroas para o Kit Princesa (estoque sobe 2: de 4 para 6)
UPDATE peca SET quantidade_estoque = quantidade_estoque + 2
WHERE descricao = 'Coroa decorativa';

-- 3.5 Cliente trocou de número de WhatsApp
UPDATE cliente SET telefone = '(81) 99777-0102'
WHERE id_cliente = 7;  -- Lucas Ferreira (filtrar pela chave, e não pelo nome)

-- ---------------------------------------------------------------------
-- 4. DELETE — anotação lançada em duplicidade
-- ---------------------------------------------------------------------
DELETE FROM observacao
WHERE id_reserva = 9 AND texto LIKE 'teste%';

SET SQL_SAFE_UPDATES = @safe_updates_antes;

-- Conferência rápida de volumetria (>= 30 em todas as entidades)
SELECT 'cliente'      AS tabela, COUNT(*) AS linhas FROM cliente UNION ALL
SELECT 'cliente_pf',             COUNT(*) FROM cliente_pf UNION ALL
SELECT 'cliente_pj',             COUNT(*) FROM cliente_pj UNION ALL
SELECT 'peca',                   COUNT(*) FROM peca UNION ALL
SELECT 'kit',                    COUNT(*) FROM kit UNION ALL
SELECT 'item_kit',               COUNT(*) FROM item_kit UNION ALL
SELECT 'reserva',                COUNT(*) FROM reserva UNION ALL
SELECT 'item_reserva',           COUNT(*) FROM item_reserva UNION ALL
SELECT 'contrato',               COUNT(*) FROM contrato UNION ALL
SELECT 'observacao',             COUNT(*) FROM observacao UNION ALL
SELECT 'ocorrencia',             COUNT(*) FROM ocorrencia;
