-- =====================================================================
-- PROJETÃO · PEGUE E MONTE
-- 03_dql.sql — DQL: consultas
-- Rodar depois do 01_ddl.sql e do 02_dml.sql
-- =====================================================================
USE pegue_e_monte;

SET NAMES utf8mb4;  -- garante acentos corretos ao rodar o script

-- Parâmetros usados nas consultas (troque à vontade na apresentação)
SET @inicio = '2026-12-12 15:00:00';   -- início do período pedido pelo cliente
SET @fim    = '2026-12-14 18:00:00';   -- fim do período
SET @hoje   = '2026-12-06';            -- "hoje" fixo para o resultado não mudar com a data real

-- =====================================================================
-- PARTE A — consultas básicas (requisitos de consulta)
-- =====================================================================

-- A1. Reservas por status (RF07)
SELECT status, COUNT(*) AS quantidade
FROM reserva
GROUP BY status
ORDER BY quantidade DESC;

-- A2. Reservas de um cliente, da mais recente para a mais antiga (RF07)
SELECT r.id_reserva, r.data_festa, r.status
FROM reserva r
JOIN cliente c ON c.id_cliente = r.id_cliente
WHERE c.nome LIKE 'Mariana%'
ORDER BY r.data_festa DESC;

-- A3. Lista de reserva para separar o material (RF08) — reserva 9
SELECT p.descricao AS peca,
       COALESCE(k.nome, 'Avulsa') AS origem,
       ir.quantidade
FROM item_reserva ir
JOIN peca p     ON p.id_peca = ir.id_peca
LEFT JOIN kit k ON k.id_kit  = ir.id_kit
WHERE ir.id_reserva = 9
ORDER BY origem, peca;

-- =====================================================================
-- PARTE B — consultas avançadas (uma por integrante)
-- =====================================================================

-- ---------------------------------------------------------------------
-- B1 · Integrante 1 · Ranking das peças mais alugadas no trimestre
-- Cláusulas: JOIN, WHERE com IN e BETWEEN, GROUP BY, HAVING,
--            função de janela RANK() OVER, tabela derivada, ORDER BY, LIMIT
-- ---------------------------------------------------------------------
SELECT RANK() OVER (ORDER BY t.unidades_alugadas DESC) AS posicao,
       t.peca, t.unidades_alugadas, t.reservas
FROM (
  SELECT p.descricao                   AS peca,
         SUM(ir.quantidade)            AS unidades_alugadas,
         COUNT(DISTINCT ir.id_reserva) AS reservas
  FROM item_reserva ir
  JOIN reserva r ON r.id_reserva = ir.id_reserva
  JOIN peca p    ON p.id_peca    = ir.id_peca
  WHERE r.status IN ('RETIRADA', 'DEVOLVIDA', 'DEVOLVIDA_COM_OCORRENCIA')
    AND r.data_festa BETWEEN '2026-10-01' AND '2026-12-31'
  GROUP BY p.id_peca, p.descricao
  HAVING SUM(ir.quantidade) >= 2
) AS t
ORDER BY posicao, t.peca
LIMIT 10;

-- ---------------------------------------------------------------------
-- B2 · Integrante 2 · Disponibilidade de cada peça no período (RF04 / RN01)
-- livre = estoque - reservado em período que se sobrepõe - preso em ocorrência aberta
-- Cláusulas: subconsulta correlacionada, tabela derivada, LEFT JOIN com VIEW,
--            COALESCE, regra de sobreposição de datas, CASE
-- ---------------------------------------------------------------------
SELECT d.descricao AS peca, d.quantidade_estoque AS estoque, d.reservada, d.em_ocorrencia,
       d.quantidade_estoque - d.reservada - d.em_ocorrencia AS livre,
       CASE
         WHEN d.quantidade_estoque - d.reservada - d.em_ocorrencia <= 0 THEN 'SEM SALDO'
         WHEN d.quantidade_estoque - d.reservada - d.em_ocorrencia = 1  THEN 'ÚLTIMA UNIDADE'
         ELSE 'DISPONÍVEL'
       END AS situacao
FROM (
  SELECT p.id_peca, p.descricao, p.quantidade_estoque,
         COALESCE((SELECT SUM(ir.quantidade)
                   FROM item_reserva ir
                   JOIN reserva r ON r.id_reserva = ir.id_reserva
                   WHERE ir.id_peca = p.id_peca                       -- correlacionada
                     AND r.status IN ('RESERVADA', 'RETIRADA')
                     AND r.data_hora_retirada  < @fim                  -- os períodos
                     AND r.data_hora_devolucao > @inicio), 0) AS reservada,  -- se sobrepõem
         COALESCE(v.qtd_em_ocorrencia, 0) AS em_ocorrencia
  FROM peca p
  LEFT JOIN vw_peca_indisponivel v ON v.id_peca = p.id_peca
) AS d
ORDER BY livre, peca;

-- ---------------------------------------------------------------------
-- B3 · Integrante 3 · Quais kits podem ser oferecidos no período? (RF04 / RN01)
-- Um kit está livre se nenhuma das suas peças tiver saldo menor do que o kit precisa
-- Cláusulas: CTE (WITH), NOT EXISTS, LEFT JOIN, GROUP_CONCAT, CASE
-- ---------------------------------------------------------------------
WITH saldo AS (
  SELECT p.id_peca, p.descricao,
         p.quantidade_estoque
         - COALESCE((SELECT SUM(ir.quantidade)
                     FROM item_reserva ir
                     JOIN reserva r ON r.id_reserva = ir.id_reserva
                     WHERE ir.id_peca = p.id_peca
                       AND r.status IN ('RESERVADA', 'RETIRADA')
                       AND r.data_hora_retirada < @fim
                       AND r.data_hora_devolucao > @inicio), 0)
         - COALESCE(v.qtd_em_ocorrencia, 0) AS livre
  FROM peca p
  LEFT JOIN vw_peca_indisponivel v ON v.id_peca = p.id_peca
)
SELECT k.nome AS kit,
       CASE WHEN NOT EXISTS (SELECT 1
                             FROM item_kit ik
                             JOIN saldo s ON s.id_peca = ik.id_peca
                             WHERE ik.id_kit = k.id_kit
                               AND s.livre < ik.quantidade)
            THEN 'PODE OFERECER' ELSE 'INDISPONÍVEL' END AS situacao,
       COALESCE(GROUP_CONCAT(CONCAT(s.descricao, ' (precisa ', ik.quantidade, ', livre ', s.livre, ')')
                             ORDER BY s.descricao SEPARATOR '; '), '—') AS pecas_que_faltam
FROM kit k
LEFT JOIN item_kit ik ON ik.id_kit = k.id_kit
LEFT JOIN saldo s     ON s.id_peca = ik.id_peca AND s.livre < ik.quantidade
GROUP BY k.id_kit, k.nome
ORDER BY situacao DESC, kit;

-- ---------------------------------------------------------------------
-- B4 · Integrante 4 · Histórico de ocorrências por cliente (RF13)
-- Cláusulas: JOIN de 4 tabelas, SUM/COUNT, CASE dentro de agregação,
--            GROUP_CONCAT com DISTINCT, HAVING, ORDER BY
-- ---------------------------------------------------------------------
SELECT c.nome                                           AS cliente,
       COUNT(o.id_ocorrencia)                           AS ocorrencias,
       SUM(o.quantidade)                                AS pecas_afetadas,
       SUM(o.valor_informado)                           AS valor_total_informado,
       SUM(CASE WHEN o.resolvida THEN 0 ELSE 1 END)     AS em_aberto,
       GROUP_CONCAT(DISTINCT CONCAT(p.descricao, ' - ', LOWER(o.tipo))
                    ORDER BY p.descricao SEPARATOR '; ') AS pecas
FROM cliente c
JOIN reserva r    ON r.id_cliente = c.id_cliente
JOIN ocorrencia o ON o.id_reserva = r.id_reserva
JOIN peca p       ON p.id_peca    = o.id_peca
GROUP BY c.id_cliente, c.nome
HAVING SUM(o.valor_informado) > 0
ORDER BY valor_total_informado DESC;

-- ---------------------------------------------------------------------
-- B5 · Integrante 5 · Agenda de retiradas dos próximos 15 dias
-- Cláusulas: LEFT JOIN com tabela derivada, BETWEEN com DATE_ADD,
--            DATEDIFF, DATE_FORMAT, IS NULL, COALESCE, CASE, subconsulta escalar
-- ---------------------------------------------------------------------
SELECT r.id_reserva                                      AS reserva,
       c.nome                                            AS cliente,
       c.telefone,
       DATE_FORMAT(r.data_hora_retirada, '%d/%m %H:%i')  AS retirada,
       DATEDIFF(DATE(r.data_hora_retirada), @hoje)       AS dias_ate_retirada,
       COALESCE(k.kits, 'Somente peças avulsas')         AS kits,
       (SELECT SUM(ir.quantidade) FROM item_reserva ir
        WHERE ir.id_reserva = r.id_reserva)              AS total_pecas,
       CASE WHEN ct.id_contrato IS NULL THEN 'Contrato a firmar na retirada'
            ELSE 'Contrato firmado' END                  AS contrato
FROM reserva r
JOIN cliente c       ON c.id_cliente  = r.id_cliente
LEFT JOIN contrato ct ON ct.id_reserva = r.id_reserva
LEFT JOIN (SELECT ir.id_reserva,
                  GROUP_CONCAT(DISTINCT kt.nome SEPARATOR ', ') AS kits
           FROM item_reserva ir
           JOIN kit kt ON kt.id_kit = ir.id_kit
           GROUP BY ir.id_reserva) AS k ON k.id_reserva = r.id_reserva
WHERE r.status = 'RESERVADA'
  AND r.data_hora_retirada BETWEEN @hoje AND DATE_ADD(@hoje, INTERVAL 15 DAY)
ORDER BY r.data_hora_retirada;

-- ---------------------------------------------------------------------
-- B6 · Integrante 6 · Taxa de ocorrência por kit (aluguéis já encerrados)
-- Cláusulas: CTE com dois blocos, COUNT, SUM de expressão booleana,
--            NULLIF para evitar divisão por zero, ROUND, LEFT JOIN, COALESCE
-- ---------------------------------------------------------------------
WITH alugueis_encerrados AS (
  SELECT DISTINCT ir.id_kit, r.id_reserva, r.status
  FROM item_reserva ir
  JOIN reserva r ON r.id_reserva = ir.id_reserva
  WHERE ir.id_kit IS NOT NULL
    AND r.status IN ('DEVOLVIDA', 'DEVOLVIDA_COM_OCORRENCIA')
),
valor_por_kit AS (
  SELECT ir.id_kit, SUM(o.valor_informado) AS valor
  FROM ocorrencia o
  JOIN item_reserva ir ON ir.id_reserva = o.id_reserva AND ir.id_peca = o.id_peca
  WHERE ir.id_kit IS NOT NULL
  GROUP BY ir.id_kit
)
SELECT k.nome                                                   AS kit,
       COUNT(a.id_reserva)                                      AS alugueis_encerrados,
       COALESCE(SUM(a.status = 'DEVOLVIDA_COM_OCORRENCIA'), 0)  AS com_ocorrencia,
       COALESCE(ROUND(100 * SUM(a.status = 'DEVOLVIDA_COM_OCORRENCIA')
                      / NULLIF(COUNT(a.id_reserva), 0), 1), 0) AS taxa_ocorrencia_pct,
       COALESCE(v.valor, 0)                                     AS valor_ocorrencias
FROM kit k
LEFT JOIN alugueis_encerrados a ON a.id_kit = k.id_kit
LEFT JOIN valor_por_kit v       ON v.id_kit = k.id_kit
GROUP BY k.id_kit, k.nome, v.valor
ORDER BY taxa_ocorrencia_pct DESC, kit;
