-- =====================================================================
-- PROJETÃO · PEGUE E MONTE
-- 02_dml.sql — DML: inserção, atualização e exclusão de dados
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
-- 1. INSERT — cadastros
-- ---------------------------------------------------------------------
INSERT INTO cliente (nome, telefone, instagram) VALUES
  ('Mariana Souza',      '(81) 99812-4501', '@mari.souza'),
  ('João Pedro Lima',    '(81) 99733-2210', NULL),
  ('Carla Mendes',       '(81) 98845-9012', '@carlamendes'),
  ('Fernanda Albuquerque','(81) 99120-7788', NULL),
  ('Rafael Cavalcanti',  '(81) 98567-3301', '@rafa.cav'),
  ('Ana Beatriz Rocha',  '(81) 99654-1209', NULL),
  ('Lucas Ferreira',     '(81) 98701-4456', '@lucasf'),
  ('Beatriz Monteiro',   '(81) 99288-6630', '@bia.monteiro');

INSERT INTO peca (descricao, quantidade_estoque) VALUES
  ('Painel redondo 1,5 m',          4),   -- 1
  ('Painel redondo 2 m',            2),   -- 2
  ('Trio de cilindros',             3),   -- 3
  ('Boleira de madeira',            6),   -- 4
  ('Bandeja espelhada',            10),   -- 5
  ('Vaso de cerâmica',             12),   -- 6
  ('Estrutura de arco de balões',   2),   -- 7
  ('Mesa provençal',                3),   -- 8
  ('Tapete verde',                  2),   -- 9
  ('Jogo de bichinhos safári',      2),   -- 10
  ('Arranjo de flores artificiais', 8),   -- 11
  ('Jogo de peixes decorativos',    2),   -- 12
  ('Castelo de MDF',                1),   -- 13
  ('Coroa decorativa',              4),   -- 14
  ('Suporte de doces 3 andares',    5);   -- 15

INSERT INTO kit (nome) VALUES
  ('Kit Safári'), ('Kit Jardim'), ('Kit Fundo do Mar'), ('Kit Princesa');

INSERT INTO item_kit (id_kit, id_peca, quantidade) VALUES
  -- Kit Safári
  (1, 1, 1), (1, 3, 1), (1, 10, 1), (1, 9, 1), (1, 4, 1), (1, 5, 2),
  -- Kit Jardim
  (2, 2, 1), (2, 8, 1), (2, 6, 4), (2, 11, 4), (2, 5, 2), (2, 4, 1),
  -- Kit Fundo do Mar
  (3, 1, 1), (3, 3, 1), (3, 12, 1), (3, 5, 3), (3, 15, 1),
  -- Kit Princesa
  (4, 2, 1), (4, 13, 1), (4, 14, 2), (4, 8, 1), (4, 15, 2), (4, 6, 2);

-- ---------------------------------------------------------------------
-- 2. INSERT — reservas (histórico de outubro a dezembro de 2026)
-- ---------------------------------------------------------------------
INSERT INTO reserva (id_cliente, data_pedido, data_festa, data_hora_retirada, data_hora_devolucao, status) VALUES
  (1, '2026-10-02', '2026-10-10', '2026-10-09 16:00', '2026-10-11 18:00', 'DEVOLVIDA'),                 -- 1
  (2, '2026-10-05', '2026-10-17', '2026-10-16 15:00', '2026-10-18 17:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 2
  (3, '2026-10-20', '2026-11-01', '2026-10-31 14:00', '2026-11-02 18:00', 'DEVOLVIDA'),                 -- 3
  (1, '2026-11-03', '2026-11-14', '2026-11-13 16:00', '2026-11-15 17:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 4
  (4, '2026-11-10', '2026-11-21', '2026-11-20 15:00', '2026-11-22 18:00', 'DEVOLVIDA'),                 -- 5
  (5, '2026-11-18', '2026-11-29', '2026-11-28 14:00', '2026-11-30 18:00', 'DEVOLVIDA_COM_OCORRENCIA'),  -- 6
  (6, '2026-11-25', '2026-12-06', '2026-12-05 15:00', '2026-12-07 17:00', 'RESERVADA'),                 -- 7
  (3, '2026-11-26', '2026-12-06', '2026-12-05 16:00', '2026-12-07 18:00', 'RESERVADA'),                 -- 8
  (7, '2026-11-28', '2026-12-13', '2026-12-12 15:00', '2026-12-14 17:00', 'RESERVADA'),                 -- 9
  (8, '2026-11-28', '2026-12-13', '2026-12-12 16:00', '2026-12-14 18:00', 'RESERVADA'),                 -- 10
  (1, '2026-11-29', '2026-12-20', '2026-12-19 14:00', '2026-12-21 18:00', 'RESERVADA'),                 -- 11
  (2, '2026-11-30', '2026-12-27', '2026-12-26 15:00', '2026-12-28 17:00', 'RESERVADA');                 -- 12

-- Lista de reserva (RN02): o kit é desmembrado nas suas peças com INSERT ... SELECT
INSERT INTO item_reserva (id_reserva, id_peca, id_kit, quantidade)
SELECT r.id_reserva, ik.id_peca, ik.id_kit, ik.quantidade
FROM (SELECT 1 AS id_reserva, 1 AS id_kit UNION ALL
      SELECT 2, 2  UNION ALL SELECT 3, 3  UNION ALL SELECT 4, 4  UNION ALL
      SELECT 6, 1  UNION ALL SELECT 7, 2  UNION ALL SELECT 9, 3  UNION ALL
      SELECT 10, 4 UNION ALL SELECT 11, 1 UNION ALL SELECT 12, 2) AS r
JOIN item_kit ik ON ik.id_kit = r.id_kit;

-- Peças avulsas (id_kit = NULL)
INSERT INTO item_reserva (id_reserva, id_peca, id_kit, quantidade) VALUES
  (5, 4, NULL, 2), (5, 3, NULL, 1),                    -- 2 boleiras e 1 trio de cilindros
  (8, 4, NULL, 2), (8, 3, NULL, 1), (8, 5, NULL, 4),   -- avulsas para a festa de 06/12
  (11, 15, NULL, 1);                                   -- suporte de doces além do Kit Safári

-- Contratos das reservas que já foram retiradas
INSERT INTO contrato (id_reserva, data_hora_assinatura, condicoes)
SELECT id_reserva, data_hora_retirada,
       'Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.'
FROM reserva
WHERE status IN ('DEVOLVIDA', 'DEVOLVIDA_COM_OCORRENCIA');

INSERT INTO observacao (id_reserva, data_hora, momento, texto) VALUES
  (1, '2026-10-02 10:15', 'ATENDIMENTO', 'Pedido feito pelo Instagram'),
  (2, '2026-10-18 17:20', 'DEVOLUCAO',   'Voltou 1 bandeja quebrada e faltou 1 vaso; valores informados ao cliente'),
  (3, '2026-10-20 09:40', 'ATENDIMENTO', 'Cliente queria o Kit Jardim, já reservado no período; aceitou o Kit Fundo do Mar'),
  (5, '2026-11-20 15:10', 'RETIRADA',    'Saída conferida pela lista de reserva'),
  (6, '2026-11-30 18:05', 'DEVOLUCAO',   'Duas bandejas voltaram trincadas'),
  (9, '2026-11-28 20:30', 'ATENDIMENTO', 'Pedido pelo WhatsApp; cliente pediu para retirar às 15h'),
  (9, '2026-11-28 20:31', 'ATENDIMENTO', 'teste - anotação duplicada');

INSERT INTO ocorrencia (id_reserva, id_peca, quantidade, tipo, valor_informado, data_registro) VALUES
  (2, 5,  1, 'QUEBRADA', 45.00, '2026-10-18'),
  (2, 6,  1, 'FALTANDO', 60.00, '2026-10-18'),
  (4, 14, 1, 'QUEBRADA', 35.00, '2026-11-15'),
  (6, 5,  2, 'QUEBRADA', 90.00, '2026-11-30');

-- ---------------------------------------------------------------------
-- 3. UPDATE — o processo de negócio acontecendo
-- ---------------------------------------------------------------------
-- 3.1 Retirada das reservas 7 e 8 (05/12): contrato firmado (RN04) e status RETIRADA
INSERT INTO contrato (id_reserva, data_hora_assinatura, condicoes) VALUES
  (7, '2026-12-05 15:20', 'Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.'),
  (8, '2026-12-05 16:15', 'Peças devolvidas quebradas ou faltando serão cobradas pelo valor de reposição informado na devolução.');

UPDATE reserva r
JOIN contrato c ON c.id_reserva = r.id_reserva
SET r.status = 'RETIRADA'
WHERE r.id_reserva IN (7, 8) AND r.status = 'RESERVADA';

-- 3.2 Peça consertada (RF14): a bandeja quebrada da reserva 2 voltou do conserto
UPDATE ocorrencia
SET resolvida = TRUE, data_resolucao = '2026-10-25', forma_resolucao = 'CONSERTADA'
WHERE id_ocorrencia = 1;

-- 3.3 Peça reposta (RF15): o vaso que faltou na reserva 2 foi comprado de novo
UPDATE ocorrencia
SET resolvida = TRUE, data_resolucao = '2026-11-05', forma_resolucao = 'REPOSTA'
WHERE id_ocorrencia = 2;

-- 3.4 Compra de mais coroas para o Kit Princesa (estoque sobe 2)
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

-- Conferência rápida
SELECT 'cliente' AS tabela, COUNT(*) AS linhas FROM cliente UNION ALL
SELECT 'peca', COUNT(*) FROM peca UNION ALL
SELECT 'kit', COUNT(*) FROM kit UNION ALL
SELECT 'item_kit', COUNT(*) FROM item_kit UNION ALL
SELECT 'reserva', COUNT(*) FROM reserva UNION ALL
SELECT 'item_reserva', COUNT(*) FROM item_reserva UNION ALL
SELECT 'contrato', COUNT(*) FROM contrato UNION ALL
SELECT 'observacao', COUNT(*) FROM observacao UNION ALL
SELECT 'ocorrencia', COUNT(*) FROM ocorrencia;
